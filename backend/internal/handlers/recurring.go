package handlers

import (
	"math"
	"net/http"
	"regexp"
	"sort"
	"strings"
	"time"
	"unicode"

	"backend/internal/database"
	"backend/internal/models"

	"github.com/gin-gonic/gin"
)

// DetectedSubscription represents a suspected recurring billing agreement
type DetectedSubscription struct {
	Merchant        string    `json:"merchant"`
	Category        string    `json:"category"`
	AverageAmount   float64   `json:"average_amount"`
	Period          string    `json:"period"` // "weekly", "bi-weekly", "monthly", "yearly", "irregular"
	LastDate        time.Time `json:"last_date"`
	NextProjected   time.Time `json:"next_projected"`
	Count           int       `json:"count"`
	ConfidenceScore float64   `json:"confidence_score"` // 0.0 to 1.0
}

// NormalizeMerchant strips digits, transaction IDs, common card codes, and punctuation
func NormalizeMerchant(desc string) string {
	cleaned := strings.ToLower(desc)

	// Remove card details like "card 1234", "xxxx-1234"
	cardRegex := regexp.MustCompile(`(card|visa|mc|ax|xxxx|ref)\s*#?\d*`)
	cleaned = cardRegex.ReplaceAllString(cleaned, "")

	// Remove symbols and numbers
	numRegex := regexp.MustCompile(`[^a-zA-Z\s]`)
	cleaned = numRegex.ReplaceAllString(cleaned, " ")

	// Trim extra spaces and split into words
	words := strings.Fields(cleaned)
	if len(words) == 0 {
		return "unknown"
	}

	// Remove common transaction suffix filler words
	stopWords := map[string]bool{
		"com": true, "ca": true, "inc": true, "ltd": true, "corp": true,
		"co": true, "store": true, "market": true, "purchase": true,
		"online": true, "pay": true, "payment": true,
	}

	var filtered []string
	for i, w := range words {
		if !stopWords[w] {
			filtered = append(filtered, w)
		}
		// Limit to first two words to capture core brand name (e.g. "Spotify Premium" -> "spotify premium")
		if len(filtered) >= 2 {
			break
		}
		// If first word is enough, but don't cut off if it's too short
		if i == 0 && len(w) > 8 {
			break
		}
	}

	if len(filtered) == 0 {
		return words[0]
	}

	return strings.Join(filtered, " ")
}

// DetectRecurringTransactions analyzes historical transactions for billing cycles
func DetectRecurringTransactions(c *gin.Context) {
	var txs []models.Transaction

	// Pull all expense transactions
	if err := database.DB.Where("type = ?", "expense").Order("date asc").Find(&txs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch transactions"})
		return
	}

	// Group transactions by normalized merchant name
	merchantGroups := make(map[string][]models.Transaction)
	for _, tx := range txs {
		norm := NormalizeMerchant(tx.Description)
		merchantGroups[norm] = append(merchantGroups[norm], tx)
	}

	var subscriptions []DetectedSubscription

	for merchant, group := range merchantGroups {
		// Heuristics require at least 3 entries to establish a pattern
		if len(group) < 3 {
			continue
		}

		// Sort transactions by date ascending
		sort.Slice(group, func(i, j int) bool {
			return group[i].Date.Before(group[j].Date)
		})

		// 1. Calculate average interval in days
		var intervals []float64
		var totalAmount float64
		for i := 0; i < len(group)-1; i++ {
			diff := group[i+1].Date.Sub(group[i].Date).Hours() / 24.0
			intervals = append(intervals, diff)
		}
		for _, tx := range group {
			totalAmount += tx.Amount
		}
		avgAmount := totalAmount / float64(len(group))

		// Get median or mean interval
		var sumInterval float64
		for _, v := range intervals {
			sumInterval += v
		}
		avgInterval := sumInterval / float64(len(intervals))

		// 2. Compute variance in intervals and amount
		var varInterval float64
		for _, v := range intervals {
			varInterval += math.Pow(v-avgInterval, 2)
		}
		stdDevInterval := math.Sqrt(varInterval / float64(len(intervals)))

		var varAmount float64
		for _, tx := range group {
			varAmount += math.Pow(tx.Amount-avgAmount, 2)
		}
		stdDevAmount := math.Sqrt(varAmount / float64(len(group)))

		// 3. Classify recurrence period
		period := "irregular"
		expectedDays := 0.0

		switch {
		case avgInterval >= 5 && avgInterval <= 9:
			period = "weekly"
			expectedDays = 7
		case avgInterval >= 11 && avgInterval <= 17:
			period = "bi-weekly"
			expectedDays = 14
		case avgInterval >= 25 && avgInterval <= 33:
			period = "monthly"
			expectedDays = 30
		case avgInterval >= 350 && avgInterval <= 375:
			period = "yearly"
			expectedDays = 365
		}

		if period == "irregular" {
			// Skip transactions that don't match typical schedules
			continue
		}

		// 4. Calculate Confidence Score
		// Higher consistency of both timing (interval) and pricing (amount) yields a higher confidence score
		timingScore := math.Max(0, 1-(stdDevInterval/expectedDays))
		pricingScore := 1.0
		if avgAmount > 0 {
			pricingScore = math.Max(0, 1-(stdDevAmount/avgAmount))
		}

		// Weight timing heavily for subscription verification
		confidence := (timingScore * 0.7) + (pricingScore * 0.3)

		// Threshold: only return high-confidence recurring logs (e.g. > 0.6)
		if confidence > 0.6 {
			lastTx := group[len(group)-1]
			nextDate := lastTx.Date.AddDate(0, 0, int(math.Round(avgInterval)))

			// Check if next projected date has already passed. If so, move forward.
			for nextDate.Before(time.Now()) {
				nextDate = nextDate.AddDate(0, 0, int(math.Round(avgInterval)))
			}

			// Format merchant to look nicer (Capitalized)
			// strings.Title() is deprecated since Go 1.18, so we capitalize manually
			displayMerchant := capitalizeWords(merchant)

			subscriptions = append(subscriptions, DetectedSubscription{
				Merchant:        displayMerchant,
				Category:        lastTx.Category,
				AverageAmount:   math.Round(avgAmount*100) / 100, // round to 2 decimals
				Period:          period,
				LastDate:        lastTx.Date,
				NextProjected:   nextDate,
				Count:           len(group),
				ConfidenceScore: math.Round(confidence*100) / 100,
			})
		}
	}

	// Sort subscriptions by next billing date
	sort.Slice(subscriptions, func(i, j int) bool {
		return subscriptions[i].NextProjected.Before(subscriptions[j].NextProjected)
	})

	c.JSON(http.StatusOK, subscriptions)
}

// capitalizeWords capitalizes the first letter of each word in a string.
// This replaces the deprecated strings.Title() without pulling in golang.org/x/text.
func capitalizeWords(s string) string {
	words := strings.Fields(s)
	for i, w := range words {
		if len(w) > 0 {
			runes := []rune(w)
			runes[0] = unicode.ToUpper(runes[0])
			words[i] = string(runes)
		}
	}
	return strings.Join(words, " ")
}
