package handlers

import (
	"net/http"
	"regexp"
	"strings"
	"time"

	"backend/internal/database"
	"backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// MatchPattern checks if a transaction description matches a rule's pattern.
// It supports case-insensitive substring search and regex matching if the pattern is a valid regex.
func MatchPattern(description, pattern string) bool {
	descLower := strings.ToLower(description)
	patLower := strings.ToLower(pattern)

	// First try: Case-insensitive substring match (simple and common)
	if strings.Contains(descLower, patLower) {
		return true
	}

	// Second try: Treat as Regex (if it compiles)
	rx, err := regexp.Compile("(?i)" + pattern) // Case-insensitive regex
	if err == nil && rx.MatchString(description) {
		return true
	}

	return false
}

// GetRules retrieves all categorization rules
func GetRules(c *gin.Context) {
	var rules []models.CategoryRule
	if err := database.DB.Order("created_at desc").Find(&rules).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch rules"})
		return
	}
	c.JSON(http.StatusOK, rules)
}

// CreateRule creates a new rule and offers to run it on current transactions
func CreateRule(c *gin.Context) {
	var input struct {
		Pattern  string `json:"pattern" binding:"required"`
		Category string `json:"category" binding:"required"`
		IsActive *bool  `json:"is_active"` // Pointer to distinguish "not sent" from "sent as false"
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	rule := models.CategoryRule{
		ID:        uuid.New().String(),
		Pattern:   strings.TrimSpace(input.Pattern),
		Category:  strings.TrimSpace(input.Category),
		IsActive:  true, // Default to active
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}
	// Only override the default if the caller explicitly sent is_active
	if input.IsActive != nil {
		rule.IsActive = *input.IsActive
	}

	if err := database.DB.Create(&rule).Error; err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "unique") {
			c.JSON(http.StatusConflict, gin.H{"error": "A rule with this pattern already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create rule"})
		return
	}

	c.JSON(http.StatusCreated, rule)
}

// UpdateRule updates an existing rule
func UpdateRule(c *gin.Context) {
	id := c.Param("id")
	var rule models.CategoryRule
	if err := database.DB.First(&rule, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Rule not found"})
		return
	}

	var input struct {
		Pattern  string `json:"pattern"`
		Category string `json:"category"`
		IsActive *bool  `json:"is_active"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if input.Pattern != "" {
		rule.Pattern = strings.TrimSpace(input.Pattern)
	}
	if input.Category != "" {
		rule.Category = strings.TrimSpace(input.Category)
	}
	if input.IsActive != nil {
		rule.IsActive = *input.IsActive
	}
	rule.UpdatedAt = time.Now()

	if err := database.DB.Save(&rule).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update rule"})
		return
	}

	c.JSON(http.StatusOK, rule)
}

// DeleteRule deletes a rule
func DeleteRule(c *gin.Context) {
	id := c.Param("id")
	if err := database.DB.Delete(&models.CategoryRule{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete rule"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Rule deleted successfully"})
}

// ReapplyRules scans existing transactions (optionally only "Uncategorized") and applies all active rules
func ReapplyRules(c *gin.Context) {
	var input struct {
		OnlyUncategorized bool `json:"only_uncategorized"`
	}
	_ = c.ShouldBindJSON(&input)

	var rules []models.CategoryRule
	if err := database.DB.Where("is_active = ?", true).Find(&rules).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve rules"})
		return
	}

	var transactions []models.Transaction
	query := database.DB
	if input.OnlyUncategorized {
		query = query.Where("category = ? OR category = ?", "Uncategorized", "")
	}

	if err := query.Find(&transactions).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve transactions"})
		return
	}

	updatedCount := 0
	// Batch processing inside a transaction for performance
	tx := database.DB.Begin()
	for i := range transactions {
		matched := false
		for _, rule := range rules {
			if MatchPattern(transactions[i].Description, rule.Pattern) {
				transactions[i].Category = rule.Category
				transactions[i].RuleAppliedID = &rule.ID
				transactions[i].UpdatedAt = time.Now()
				tx.Save(&transactions[i])
				updatedCount++
				matched = true
				break
			}
		}
		// If it was modified manually earlier or no rules match, leave it
		if !matched && transactions[i].Category == "" {
			transactions[i].Category = "Uncategorized"
			transactions[i].UpdatedAt = time.Now()
			tx.Save(&transactions[i])
		}
	}
	tx.Commit()

	c.JSON(http.StatusOK, gin.H{
		"message":         "Rules re-applied successfully",
		"scanned_count":   len(transactions),
		"updated_count":   updatedCount,
	})
}
