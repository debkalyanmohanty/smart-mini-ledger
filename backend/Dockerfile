# ---- Build Stage ----
FROM golang:1.22-alpine AS builder

WORKDIR /app

# Copy the full source tree first, then tidy and download dependencies.
# This ensures go mod tidy can scan all .go imports to resolve the complete dependency graph.
COPY . .
RUN go mod tidy
RUN CGO_ENABLED=0 GOOS=linux go build -o main ./cmd/server


# ---- Runtime Stage ----
FROM alpine:latest

# ca-certificates: needed for outgoing HTTPS (webhook dispatch).
# tzdata: needed for correct time.Now() in non-UTC containers.
RUN apk --no-cache add ca-certificates tzdata

WORKDIR /app

# Copy only the compiled binary — keeps the final image tiny (~15 MB).
COPY --from=builder /app/main .

EXPOSE 8080

CMD ["./main"]
