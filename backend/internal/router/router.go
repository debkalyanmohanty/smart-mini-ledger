package router

import (
	"backend/internal/handlers"
	"github.com/gin-gonic/gin"
)

func SetupRouter(r *gin.Engine) {
	// Base check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "message": "Smart-Flow Ledger API is healthy"})
	})

	// API Group
	api := r.Group("/api")
	{
		// Transactions Routes
		api.GET("/transactions", handlers.GetTransactions)
		api.POST("/transactions", handlers.CreateTransaction)
		api.PUT("/transactions/:id", handlers.UpdateTransaction)
		api.DELETE("/transactions/:id", handlers.DeleteTransaction)
		api.GET("/transactions/summary", handlers.GetSummary)
		api.POST("/transactions/import", handlers.ImportTransactions)

		// Auto-categorization Rules Routes
		api.GET("/rules", handlers.GetRules)
		api.POST("/rules", handlers.CreateRule)
		api.PUT("/rules/:id", handlers.UpdateRule)
		api.DELETE("/rules/:id", handlers.DeleteRule)
		api.POST("/rules/reapply", handlers.ReapplyRules)

		// Recurring Subscriptions Predictor
		api.GET("/recurring", handlers.DetectRecurringTransactions)

		// Notification Channels & Alert Logs
		api.GET("/notifications/channels", handlers.GetNotificationChannels)
		api.POST("/notifications/channels", handlers.CreateNotificationChannel)
		api.DELETE("/notifications/channels/:id", handlers.DeleteNotificationChannel)
		api.GET("/notifications/logs", handlers.GetNotificationLogs)
		api.GET("/notifications/stream", handlers.SSENotificationsStream) // Server-Sent Events stream
	}
}
