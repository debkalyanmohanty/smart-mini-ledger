package database

import (
	"log"
	"os"
	"strings"
	"time"

	"backend/internal/models"

	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

// InitDB initializes the database connection
func InitDB() *gorm.DB {
	var err error
	dbURL := os.Getenv("DATABASE_URL")

	// If a postgres URL is provided, use it. Otherwise fall back to CGO-free SQLite.
	if dbURL != "" && (strings.HasPrefix(dbURL, "postgres://") || strings.HasPrefix(dbURL, "postgresql://")) {
		log.Println("Connecting to PostgreSQL database...")
		
		maxRetries := 10
		for i := 0; i < maxRetries; i++ {
			DB, err = gorm.Open(postgres.Open(dbURL), &gorm.Config{})
			if err == nil {
				break
			}
			log.Printf("PostgreSQL not ready yet (attempt %d/%d). Retrying in 2 seconds...", i+1, maxRetries)
			time.Sleep(2 * time.Second)
		}
	} else {
		dbPath := os.Getenv("SQLITE_PATH")
		if dbPath == "" {
			dbPath = "ledger.db"
		}
		log.Printf("Connecting to CGO-free SQLite database at %s...", dbPath)
		// glebarez/sqlite is a pure-Go implementation of SQLite, meaning it runs CGO-free
		DB, err = gorm.Open(sqlite.Open(dbPath), &gorm.Config{})
	}

	if err != nil {
		log.Fatalf("Failed to connect to database after retries: %v", err)
	}

	log.Println("Database connection established. Running migrations...")

	// Auto-migrate tables
	err = DB.AutoMigrate(
		&models.Transaction{},
		&models.CategoryRule{},
		&models.NotificationChannel{},
		&models.NotificationLog{},
	)
	if err != nil {
		log.Fatalf("Database auto-migration failed: %v", err)
	}

	log.Println("Database migrations completed successfully.")
	return DB
}
