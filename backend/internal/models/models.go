package models

import (
	"time"
)

// Transaction represents a financial ledger record
type Transaction struct {
	ID            string     `gorm:"primaryKey;type:varchar(36)" json:"id"`
	Description   string     `gorm:"type:varchar(255);not null" json:"description"`
	Amount        float64    `gorm:"type:decimal(10,2);not null" json:"amount"`
	Type          string     `gorm:"type:varchar(10);not null" json:"type"` // "income" or "expense"
	Category      string     `gorm:"type:varchar(50);not null" json:"category"`
	Date          time.Time  `gorm:"not null" json:"date"`
	RuleAppliedID *string    `gorm:"type:varchar(36)" json:"rule_applied_id,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`
}

// CategoryRule represents a keyword matching rule for auto-categorization
type CategoryRule struct {
	ID        string    `gorm:"primaryKey;type:varchar(36)" json:"id"`
	Pattern   string    `gorm:"type:varchar(100);not null;unique" json:"pattern"` // substring/regex keyword
	Category  string    `gorm:"type:varchar(50);not null" json:"category"`
	IsActive  bool      `gorm:"default:true" json:"is_active"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// NotificationChannel defines an automated budget alert dispatch target
type NotificationChannel struct {
	ID              string    `gorm:"primaryKey;type:varchar(36)" json:"id"`
	Type            string    `gorm:"type:varchar(20);not null" json:"type"`             // "webhook", "email_mock", "browser_toast"
	Target          string    `gorm:"type:varchar(255);not null" json:"target"`           // Webhook URL or Email address
	Category        string    `gorm:"type:varchar(50);not null" json:"category"`         // e.g. "Food", "Entertainment" or "all"
	ThresholdAmount float64   `gorm:"type:decimal(10,2);not null" json:"threshold_amount"` // Monthly budget limit
	IsActive        bool      `gorm:"default:true" json:"is_active"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

// NotificationLog stores dispatch history
type NotificationLog struct {
	ID        string    `gorm:"primaryKey;type:varchar(36)" json:"id"`
	Message   string    `gorm:"type:text;not null" json:"message"`
	SentTo    string    `gorm:"type:varchar(255);not null" json:"sent_to"`
	Status    string    `gorm:"type:varchar(20);not null" json:"status"` // "success", "failed"
	Timestamp time.Time `json:"timestamp"`
}
