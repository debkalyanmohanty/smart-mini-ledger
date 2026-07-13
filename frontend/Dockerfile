# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Install packages
COPY package*.json ./
RUN npm install

# Copy source and build distribution
COPY . .
RUN npm run build

# Serve stage using Nginx
FROM nginx:alpine

# Copy built assets to Nginx default folder
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose standard web port
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
