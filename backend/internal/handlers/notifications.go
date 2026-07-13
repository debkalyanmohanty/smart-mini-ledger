package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"
	"time"

	"backend/internal/database"
	"backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// Active SSE client channels
var (
	clients      = make(map[chan string]bool)
	clientsMutex sync.Mutex
	messageChan  = make(chan string, 100)
)

func init() {
	// Start a goroutine to broadcast messages to all connected SSE clients
	go func() {
		for msg := range messageChan {
			clientsMutex.Lock()
			for client := range clients {
				// Send non-blocking
				select {
				case client <- msg:
				default:
					close(client)
					delete(clients, client)
				}
			}
			clientsMutex.Unlock()
		}
	}()
}

// SSENotificationsStream handles the Server-Sent Events endpoint
func SSENotificationsStream(c *gin.Context) {
	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("Access-Control-Allow-Origin", "*")

	// Create channel for this client
	clientChan := make(chan string, 10)

	clientsMutex.Lock()
	clients[clientChan] = true
	clientsMutex.Unlock()

	defer func() {
		clientsMutex.Lock()
		delete(clients, clientChan)
		close(clientChan)
		clientsMutex.Unlock()
	}()

	// Send initial connection heartbeat
	c.SSEvent("message", "connected")
	c.Writer.Flush()

	// Wait for notifications or client disconnect
	ctx := c.Request.Context()
	for {
		select {
		case msg := <-clientChan:
			c.SSEvent("notification", msg)
			c.Writer.Flush()
		case <-ctx.Done():
			return
		}
	}
}

// GetNotificationLogs returns historical notifications
func GetNotificationLogs(c *gin.Context) {
	var logs []models.NotificationLog
	if err := database.DB.Order("timestamp desc").Limit(50).Find(&logs).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch logs"})
		return
	}
	c.JSON(http.StatusOK, logs)
}

// GetNotificationChannels returns configured notification settings
func GetNotificationChannels(c *gin.Context) {
	var channels []models.NotificationChannel
	if err := database.DB.Order("created_at desc").Find(&channels).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch channels"})
		return
	}
	c.JSON(http.StatusOK, channels)
}

// CreateNotificationChannel configures a budget alert channel
func CreateNotificationChannel(c *gin.Context) {
	var input struct {
		Type            string  `json:"type" binding:"required"` // "webhook", "email_mock", "browser_toast"
		Target          string  `json:"target" binding:"required"`
		Category        string  `json:"category" binding:"required"`
		ThresholdAmount float64 `json:"threshold_amount" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	channel := models.NotificationChannel{
		ID:              uuid.New().String(),
		Type:            input.Type,
		Target:          input.Target,
		Category:        input.Category,
		ThresholdAmount: input.ThresholdAmount,
		IsActive:        true,
		CreatedAt:       time.Now(),
		UpdatedAt:       time.Now(),
	}

	if err := database.DB.Create(&channel).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create notification channel"})
		return
	}

	c.JSON(http.StatusCreated, channel)
}

// DeleteNotificationChannel removes a budget alert channel
func DeleteNotificationChannel(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.NotificationChannel{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete channel"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Notification channel deleted"})
}

// CheckBudgetsAndNotify evaluates monthly spending against channels and sends alerts asynchronously
func CheckBudgetsAndNotify(category string) {
	if category == "Uncategorized" || category == "" {
		return
	}

	go func() {
		// Calculate the start of the current month
		now := time.Now()
		startOfMonth := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())

		// Get all active channels monitoring this category (or "all")
		var channels []models.NotificationChannel
		err := database.DB.Where("is_active = ? AND (category = ? OR category = ?)", true, category, "all").Find(&channels).Error
		if err != nil {
			log.Printf("Error fetching notification channels: %v", err)
			return
		}

		if len(channels) == 0 {
			return
		}

		// Calculate sum of expenses for this category in the current month
		var totalSpend float64
		err = database.DB.Model(&models.Transaction{}).
			Where("type = ? AND category = ? AND date >= ?", "expense", category, startOfMonth).
			Select("COALESCE(SUM(amount), 0)").
			Scan(&totalSpend).Error

		if err != nil {
			log.Printf("Error calculating monthly spend for category %s: %v", category, err)
			return
		}

		// Check each channel and fire alert if exceeded
		for _, ch := range channels {
			if totalSpend >= ch.ThresholdAmount {
				msg := fmt.Sprintf("Budget alert! Spending in '%s' has reached $%.2f, exceeding your monthly limit of $%.2f.",
					category, totalSpend, ch.ThresholdAmount)

				// Check if we've already notified for this limit breach in the last 2 hours to avoid spamming
				var recentCount int64
				twoHoursAgo := time.Now().Add(-2 * time.Hour)
				database.DB.Model(&models.NotificationLog{}).
					Where("sent_to = ? AND message LIKE ? AND timestamp >= ?", ch.Target, "%"+category+"%", twoHoursAgo).
					Count(&recentCount)

				if recentCount > 0 {
					// Skip duplicate alert to save webhook limits and spamming
					continue
				}

				// Dispatch notification
				dispatchAlert(ch, msg)
			}
		}
	}()
}

// Dispatch the notification to its configured target
func dispatchAlert(ch models.NotificationChannel, message string) {
	logEntry := models.NotificationLog{
		ID:        uuid.New().String(),
		Message:   message,
		SentTo:    ch.Target,
		Status:    "pending",
		Timestamp: time.Now(),
	}

	// 1. Log in DB first
	database.DB.Create(&logEntry)

	// 2. Stream to SSE (Browser Toast)
	jsonBytes, _ := json.Marshal(logEntry)
	messageChan <- string(jsonBytes)

	// 3. Perform specific channel actions
	go func() {
		status := "success"
		switch ch.Type {
		case "webhook":
			// Send a POST request to Webhook target URL
			body, _ := json.Marshal(gin.H{
				"event":       "budget_exceeded",
				"message":     message,
				"category":    ch.Category,
				"threshold":   ch.ThresholdAmount,
				"timestamp":   time.Now().Format(time.RFC3339),
			})

			resp, err := http.Post(ch.Target, "application/json", bytes.NewBuffer(body))
			if err != nil || resp.StatusCode >= 400 {
				status = "failed"
				if err != nil {
					log.Printf("Webhook failed to send to %s: %v", ch.Target, err)
				} else {
					log.Printf("Webhook failed to send to %s: HTTP %d", ch.Target, resp.StatusCode)
				}
			} else {
				resp.Body.Close()
			}

		case "email_mock":
			// Mock email sending
			log.Printf("[MOCK EMAIL] To: %s\nSubject: Smart Ledger Budget Alert\nBody: %s", ch.Target, message)
			status = "success"

		case "browser_toast":
			// Handled by SSE stream
			status = "success"
		}

		// Update log status
		database.DB.Model(&models.NotificationLog{}).Where("id = ?", logEntry.ID).Update("status", status)
	}()
}
