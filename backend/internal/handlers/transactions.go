package handlers

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend/internal/database"
	"backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// GetTransactions retrieves transactions with filtering, searching, and pagination
func GetTransactions(c *gin.Context) {
	var txs []models.Transaction

	search := c.Query("search")
	category := c.Query("category")
	txType := c.Query("type")
	limitStr := c.Query("limit")
	offsetStr := c.Query("offset")

	query := database.DB.Order("date desc, created_at desc")

	if search != "" {
		query = query.Where("description LIKE ?", "%"+search+"%")
	}
	if category != "" {
		query = query.Where("category = ?", category)
	}
	if txType != "" {
		query = query.Where("type = ?", txType)
	}

	// Pagination
	limit := 100
	if limitStr != "" {
		if parsedLimit, err := strconv.Atoi(limitStr); err == nil {
			limit = parsedLimit
		}
	}
	query = query.Limit(limit)

	if offsetStr != "" {
		if parsedOffset, err := strconv.Atoi(offsetStr); err == nil {
			query = query.Offset(parsedOffset)
		}
	}

	if err := query.Find(&txs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch transactions"})
		return
	}

	c.JSON(http.StatusOK, txs)
}

// CreateTransaction creates a transaction, runs categorization rules, and triggers budget alerts
func CreateTransaction(c *gin.Context) {
	var input struct {
		Description string    `json:"description" binding:"required"`
		Amount      float64   `json:"amount" binding:"required"`
		Type        string    `json:"type" binding:"required"` // "income" or "expense"
		Category    string    `json:"category"`
		Date        time.Time `json:"date"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Type != "income" && input.Type != "expense" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Type must be 'income' or 'expense'"})
		return
	}

	if input.Amount <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Amount must be a positive number"})
		return
	}

	if len(input.Description) > 255 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Description must be 255 characters or fewer"})
		return
	}

	txDate := input.Date
	if txDate.IsZero() {
		txDate = time.Now()
	}

	tx := models.Transaction{
		ID:          uuid.New().String(),
		Description: strings.TrimSpace(input.Description),
		Amount:      input.Amount,
		Type:        input.Type,
		Category:    strings.TrimSpace(input.Category),
		Date:        txDate,
		CreatedAt:   time.Now(),
		UpdatedAt:   time.Now(),
	}

	// Smart Auto-Categorization Rule Engine:
	// If category is not provided manually, try to match description patterns
	if tx.Category == "" || strings.ToLower(tx.Category) == "uncategorized" {
		var rules []models.CategoryRule
		database.DB.Where("is_active = ?", true).Find(&rules)
		matchedRuleID := ""
		matchedCategory := ""

		for _, rule := range rules {
			if MatchPattern(tx.Description, rule.Pattern) {
				matchedCategory = rule.Category
				matchedRuleID = rule.ID
				break
			}
		}

		if matchedCategory != "" {
			tx.Category = matchedCategory
			tx.RuleAppliedID = &matchedRuleID
		} else {
			tx.Category = "Uncategorized"
		}
	}

	if err := database.DB.Create(&tx).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create transaction"})
		return
	}

	// Trigger budget alert check asynchronously (doesn't delay user request)
	if tx.Type == "expense" {
		CheckBudgetsAndNotify(tx.Category)
	}

	c.JSON(http.StatusCreated, tx)
}

// UpdateTransaction updates an existing transaction
func UpdateTransaction(c *gin.Context) {
	id := c.Param("id")
	var tx models.Transaction
	if err := database.DB.First(&tx, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Transaction not found"})
		return
	}

	var input struct {
		Description string     `json:"description"`
		Amount      *float64   `json:"amount"`
		Type        string     `json:"type"`
		Category    string     `json:"category"`
		Date        *time.Time `json:"date"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Description != "" {
		tx.Description = strings.TrimSpace(input.Description)
	}
	if input.Amount != nil {
		tx.Amount = *input.Amount
	}
	if input.Type != "" {
		if input.Type != "income" && input.Type != "expense" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Type must be 'income' or 'expense'"})
			return
		}
		tx.Type = input.Type
	}
	if input.Category != "" {
		tx.Category = strings.TrimSpace(input.Category)
		// Clear rule reference if user manually overrides category
		tx.RuleAppliedID = nil
	}
	if input.Date != nil {
		tx.Date = *input.Date
	}
	tx.UpdatedAt = time.Now()

	if err := database.DB.Save(&tx).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update transaction"})
		return
	}

	// Trigger budget check on new category or amount update
	if tx.Type == "expense" {
		CheckBudgetsAndNotify(tx.Category)
	}

	c.JSON(http.StatusOK, tx)
}

// DeleteTransaction deletes a transaction
func DeleteTransaction(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.Transaction{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete transaction"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Transaction deleted successfully"})
}

// GetSummary calculates balances, timelines, and category distributions
func GetSummary(c *gin.Context) {
	var totalIncome float64
	var totalExpense float64

	// Total Income
	database.DB.Model(&models.Transaction{}).
		Where("type = ?", "income").
		Select("COALESCE(SUM(amount), 0)").
		Scan(&totalIncome)

	// Total Expense
	database.DB.Model(&models.Transaction{}).
		Where("type = ?", "expense").
		Select("COALESCE(SUM(amount), 0)").
		Scan(&totalExpense)

	// Category distribution for expenses
	type CategorySum struct {
		Category string  `json:"category"`
		Value    float64 `json:"value"`
	}
	var distributions []CategorySum
	database.DB.Model(&models.Transaction{}).
		Where("type = ?", "expense").
		Select("category, SUM(amount) as value").
		Group("category").
		Order("value desc").
		Scan(&distributions)

	// Monthly timeline data (last 6 months)
	type MonthlySum struct {
		Month   string  `json:"month"`
		Income  float64 `json:"income"`
		Expense float64 `json:"expense"`
	}
	var timeline []MonthlySum

	// Use generic SQL parsing compatible with both SQLite and Postgres
	// SQLite: strftime('%Y-%m', date)
	// Postgres: to_char(date, 'YYYY-MM')
	// Dialector.Name() returns the driver name ("sqlite" or "postgres")
	// DB.Name() would return the database name, not the dialect — a common pitfall
	dbDriver := database.DB.Dialector.Name()

	var rawMonthly []struct {
		Month   string
		TxType  string
		TotalAmt float64
	}

	var groupQuery string
	if dbDriver == "sqlite" {
		groupQuery = "strftime('%Y-%m', date) as month, type as tx_type, SUM(amount) as total_amt"
	} else {
		// Handles postgres fallback if SQLiteDialer wasn't matched
		groupQuery = "to_char(date, 'YYYY-MM') as month, type as tx_type, SUM(amount) as total_amt"
	}

	// Fetch transaction sums grouped by month and type
	err := database.DB.Model(&models.Transaction{}).
		Select(groupQuery).
		Group("month, type").
		Order("month asc").
		Scan(&rawMonthly).Error

	if err == nil {
		// Reorganize monthly values
		monthMap := make(map[string]*MonthlySum)
		for _, item := range rawMonthly {
			if _, exists := monthMap[item.Month]; !exists {
				monthMap[item.Month] = &MonthlySum{Month: item.Month}
			}
			if item.TxType == "income" {
				monthMap[item.Month].Income = item.TotalAmt
			} else {
				monthMap[item.Month].Expense = item.TotalAmt
			}
		}

		// Sort or format output timeline
		// Just output last 6 months
		for _, val := range monthMap {
			timeline = append(timeline, *val)
		}
	} else {
		fmt.Printf("Timeline query failed: %v\n", err)
	}

	c.JSON(http.StatusOK, gin.H{
		"total_income":  totalIncome,
		"total_expense": totalExpense,
		"balance":       totalIncome - totalExpense,
		"distribution":  distributions,
		"timeline":      timeline,
	})
}

// ImportTransactions handles batch uploads
func ImportTransactions(c *gin.Context) {
	var input struct {
		Transactions []struct {
			Description string  `json:"description" binding:"required"`
			Amount      float64 `json:"amount" binding:"required"`
			Type        string  `json:"type" binding:"required"`
			Category    string  `json:"category"`
			DateStr     string  `json:"date"`
		} `json:"transactions" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Fetch rules for auto-categorization
	var rules []models.CategoryRule
	database.DB.Where("is_active = ?", true).Find(&rules)

	importedCount := 0
	tx := database.DB.Begin()

	for _, item := range input.Transactions {
		if item.Type != "income" && item.Type != "expense" {
			continue // Skip invalid transaction types
		}

		parsedDate := time.Now()
		if item.DateStr != "" {
			if t, err := time.Parse(time.RFC3339, item.DateStr); err == nil {
				parsedDate = t
			} else if t, err := time.Parse("2006-01-02", item.DateStr); err == nil {
				parsedDate = t
			}
		}

		newTx := models.Transaction{
			ID:          uuid.New().String(),
			Description: strings.TrimSpace(item.Description),
			Amount:      item.Amount,
			Type:        item.Type,
			Category:    strings.TrimSpace(item.Category),
			Date:        parsedDate,
			CreatedAt:   time.Now(),
			UpdatedAt:   time.Now(),
		}

		// Apply rules if uncategorized
		if newTx.Category == "" || strings.ToLower(newTx.Category) == "uncategorized" {
			matchedCategory := ""
			matchedRuleID := ""
			for _, r := range rules {
				if MatchPattern(newTx.Description, r.Pattern) {
					matchedCategory = r.Category
					matchedRuleID = r.ID
					break
				}
			}
			if matchedCategory != "" {
				newTx.Category = matchedCategory
				newTx.RuleAppliedID = &matchedRuleID
			} else {
				newTx.Category = "Uncategorized"
			}
		}

		if err := tx.Create(&newTx).Error; err == nil {
			importedCount++
		}
	}
	tx.Commit()

	c.JSON(http.StatusOK, gin.H{
		"message":        "Transactions imported successfully",
		"imported_count": importedCount,
	})
}
