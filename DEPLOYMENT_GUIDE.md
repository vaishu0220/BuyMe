# BuyMe E-Commerce Platform - Deployment Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Local Development Deployment](#local-development-deployment)
4. [Production Deployment](#production-deployment)
5. [Docker Deployment](#docker-deployment)
6. [Cloud Deployment](#cloud-deployment)
7. [Monitoring & Maintenance](#monitoring--maintenance)
8. [Troubleshooting](#troubleshooting)

---

## 🔧 Prerequisites

### System Requirements
- **Operating System**: Linux (Ubuntu 20.04+), macOS (10.15+), or Windows 10+ with WSL2
- **Memory**: Minimum 4GB RAM (8GB recommended)
- **Storage**: Minimum 20GB free space
- **Network**: Internet connection for downloading dependencies

### Required Software
- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Git**: Version 2.20 or higher
- **Node.js**: Version 18+ (for local development)
- **PostgreSQL**: Version 15+ (if running without Docker)

### Installation Commands

#### Ubuntu/Debian
```bash
# Update package index
sudo apt update

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Git
sudo apt install git

# Logout and login to apply Docker group changes
```

#### macOS
```bash
# Install Docker Desktop from https://docker.com/products/docker-desktop
# Or using Homebrew
brew install --cask docker

# Install Git (if not already installed)
brew install git
```

#### Windows (WSL2)
```bash
# Install Docker Desktop for Windows with WSL2 backend
# Download from https://docker.com/products/docker-desktop

# Install Git in WSL2
sudo apt update
sudo apt install git
```

---

## 🌍 Environment Setup

### Environment Variables

Create environment files for different deployment scenarios:

#### Development Environment (`.env.development`)
```bash
# Database Configuration
POSTGRES_DB=buyme_dev
POSTGRES_USER=buyme_user
POSTGRES_PASSWORD=dev_password_123
POSTGRES_HOST=database
POSTGRES_PORT=5432

# JWT Configuration
JWT_SECRET=dev_jwt_secret_key_change_in_production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Service URLs
REACT_APP_BACKEND_URL=http://localhost:3002/api
REACT_APP_AUTH_URL=http://localhost:3001/api/auth
REACT_APP_PAYMENT_URL=http://localhost:3003/api/payment

# Node Environment
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=debug
```

#### Production Environment (`.env.production`)
```bash
# Database Configuration
POSTGRES_DB=buyme_prod
POSTGRES_USER=buyme_prod_user
POSTGRES_PASSWORD=CHANGE_THIS_SECURE_PASSWORD_IN_PRODUCTION
POSTGRES_HOST=database
POSTGRES_PORT=5432

# JWT Configuration
JWT_SECRET=CHANGE_THIS_SECURE_JWT_SECRET_IN_PRODUCTION
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Service URLs
REACT_APP_BACKEND_URL=https://api.yourdomain.com/api
REACT_APP_AUTH_URL=https://auth.yourdomain.com/api/auth
REACT_APP_PAYMENT_URL=https://payment.yourdomain.com/api/payment

# Node Environment
NODE_ENV=production

# CORS Configuration
CORS_ORIGIN=https://yourdomain.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info

# SSL Configuration (if using HTTPS)
SSL_CERT_PATH=/etc/ssl/certs/cert.pem
SSL_KEY_PATH=/etc/ssl/private/key.pem
```

### Security Configuration

#### Generate Secure Secrets
```bash
# Generate JWT Secret (32+ characters)
openssl rand -base64 32

# Generate Database Password
openssl rand -base64 24

# Example secure configuration
JWT_SECRET=YourSecureJWTSecretKeyHere32CharactersMinimum
POSTGRES_PASSWORD=SecureDBPassword123!@#
```

---

## 🏠 Local Development Deployment

### Quick Start
```bash
# 1. Clone the repository
git clone <repository-url>
cd colab2

# 2. Copy environment file
cp .env.example .env

# 3. Start all services
docker-compose up -d

# 4. Check service status
docker-compose ps

# 5. View logs
docker-compose logs -f

# 6. Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:3002
# Auth Service: http://localhost:3001
# Payment Service: http://localhost:3003
```

### Step-by-Step Development Setup

#### 1. Repository Setup
```bash
# Clone repository
git clone <repository-url>
cd colab2

# Create environment file
cp .env.example .env

# Edit environment variables
nano .env  # or use your preferred editor
```

#### 2. Database Initialization
```bash
# Start database first
docker-compose up -d database

# Wait for database to be ready
docker-compose logs -f database

# Verify database connection
docker-compose exec database pg_isready -U buyme_user -d buyme_dev
```

#### 3. Service Startup
```bash
# Start all services
docker-compose up -d

# Or start services individually
docker-compose up -d auth-service
docker-compose up -d backend
docker-compose up -d payment-service
docker-compose up -d frontend
```

#### 4. Development Workflow
```bash
# View real-time logs
docker-compose logs -f [service-name]

# Restart a specific service
docker-compose restart [service-name]

# Rebuild and restart a service
docker-compose up -d --build [service-name]

# Execute commands in a container
docker-compose exec [service-name] bash

# Stop all services
docker-compose down

# Stop and remove volumes (⚠️ This will delete data)
docker-compose down -v
```

---

## 🚀 Production Deployment

### Production Docker Compose

Create `docker-compose.prod.yml`:
```yaml
version: '3.8'

services:
  database:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 30s
      timeout: 10s
      retries: 3

  auth-service:
    build:
      context: ./auth-service
      dockerfile: Dockerfile
    environment:
      NODE_ENV: production
      POSTGRES_HOST: database
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      database:
        condition: service_healthy
    restart: unless-stopped
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 512M
        reservations:
          memory: 256M

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: production
      POSTGRES_HOST: database
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    depends_on:
      database:
        condition: service_healthy
    restart: unless-stopped
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 1G
        reservations:
          memory: 512M

  payment-service:
    build:
      context: ./payment-service
      dockerfile: Dockerfile
    environment:
      NODE_ENV: production
      POSTGRES_HOST: database
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    depends_on:
      database:
        condition: service_healthy
    restart: unless-stopped
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 512M
        reservations:
          memory: 256M

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        REACT_APP_BACKEND_URL: ${REACT_APP_BACKEND_URL}
        REACT_APP_AUTH_URL: ${REACT_APP_AUTH_URL}
        REACT_APP_PAYMENT_URL: ${REACT_APP_PAYMENT_URL}
    restart: unless-stopped
    deploy:
      replicas: 2
      resources:
        limits:
          memory: 256M
        reservations:
          memory: 128M

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - auth-service
      - backend
      - payment-service
    restart: unless-stopped

volumes:
  postgres_data:
    driver: local
```

### Production Nginx Configuration

Create `nginx/nginx.conf`:
```nginx
events {
    worker_connections 1024;
}

http {
    upstream frontend {
        server frontend:80;
    }

    upstream auth-service {
        server auth-service:3001;
    }

    upstream backend {
        server backend:3002;
    }

    upstream payment-service {
        server payment-service:3003;
    }

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=auth:10m rate=5r/s;

    server {
        listen 80;
        server_name yourdomain.com www.yourdomain.com;

        # Redirect HTTP to HTTPS
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name yourdomain.com www.yourdomain.com;

        # SSL Configuration
        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
        ssl_prefer_server_ciphers off;

        # Security Headers
        add_header X-Frame-Options DENY;
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";
        add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload";

        # Frontend
        location / {
            proxy_pass http://frontend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Auth Service
        location /api/auth/ {
            limit_req zone=auth burst=10 nodelay;
            proxy_pass http://auth-service/api/auth/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Backend API
        location /api/ {
            limit_req zone=api burst=20 nodelay;
            proxy_pass http://backend/api/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Payment Service
        location /api/payment/ {
            limit_req zone=api burst=10 nodelay;
            proxy_pass http://payment-service/api/payment/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

### Production Deployment Steps

#### 1. Server Preparation
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker and Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Create application directory
sudo mkdir -p /opt/buyme
sudo chown $USER:$USER /opt/buyme
cd /opt/buyme
```

#### 2. Application Deployment
```bash
# Clone repository
git clone <repository-url> .

# Create production environment file
cp .env.example .env.production

# Edit production configuration
nano .env.production

# Create SSL certificates directory
mkdir -p nginx/ssl

# Copy SSL certificates (obtain from Let's Encrypt or your CA)
sudo cp /path/to/your/cert.pem nginx/ssl/
sudo cp /path/to/your/key.pem nginx/ssl/

# Build and start production services
docker-compose -f docker-compose.prod.yml up -d --build

# Verify deployment
docker-compose -f docker-compose.prod.yml ps
```

#### 3. SSL Certificate Setup (Let's Encrypt)
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal setup
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

---

## 🐳 Docker Deployment

### Multi-Stage Production Dockerfile

#### Frontend Dockerfile (Optimized)
```dockerfile
# Build stage
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
ARG REACT_APP_BACKEND_URL
ARG REACT_APP_AUTH_URL
ARG REACT_APP_PAYMENT_URL
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL
ENV REACT_APP_AUTH_URL=$REACT_APP_AUTH_URL
ENV REACT_APP_PAYMENT_URL=$REACT_APP_PAYMENT_URL
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### Backend Services Dockerfile (Optimized)
```dockerfile
FROM node:18-alpine
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
COPY . .
RUN chown -R nodejs:nodejs /app
USER nodejs
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js
CMD ["node", "server.js"]
```

### Docker Compose Override for Production

Create `docker-compose.override.yml` for production:
```yaml
version: '3.8'

services:
  database:
    volumes:
      - /opt/buyme/data/postgres:/var/lib/postgresql/data
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password

  auth-service:
    environment:
      JWT_SECRET_FILE: /run/secrets/jwt_secret
    secrets:
      - jwt_secret
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  backend:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  payment-service:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

  frontend:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"

secrets:
  db_password:
    file: ./secrets/db_password.txt
  jwt_secret:
    file: ./secrets/jwt_secret.txt
```

---

## ☁️ Cloud Deployment

### AWS Deployment with ECS

#### 1. ECS Task Definition
```json
{
  "family": "buyme-app",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "executionRoleArn": "arn:aws:iam::account:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "frontend",
      "image": "your-account.dkr.ecr.region.amazonaws.com/buyme-frontend:latest",
      "portMappings": [
        {
          "containerPort": 80,
          "protocol": "tcp"
        }
      ],
      "essential": true,
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/buyme-app",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "frontend"
        }
      }
    }
  ]
}
```

#### 2. Deploy to AWS
```bash
# Build and push images to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin your-account.dkr.ecr.us-east-1.amazonaws.com

# Build and tag images
docker build -t buyme-frontend ./frontend
docker tag buyme-frontend:latest your-account.dkr.ecr.us-east-1.amazonaws.com/buyme-frontend:latest

# Push to ECR
docker push your-account.dkr.ecr.us-east-1.amazonaws.com/buyme-frontend:latest

# Update ECS service
aws ecs update-service --cluster buyme-cluster --service buyme-service --force-new-deployment
```

### Google Cloud Platform (GKE)

#### 1. Kubernetes Deployment
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: buyme-frontend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: buyme-frontend
  template:
    metadata:
      labels:
        app: buyme-frontend
    spec:
      containers:
      - name: frontend
        image: gcr.io/your-project/buyme-frontend:latest
        ports:
        - containerPort: 80
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
```

#### 2. Deploy to GKE
```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/your-project/buyme-frontend ./frontend

# Deploy to GKE
kubectl apply -f k8s/
kubectl rollout status deployment/buyme-frontend
```

---

## 📊 Monitoring & Maintenance

### Health Monitoring Script
```bash
#!/bin/bash
# health-check.sh

services=("frontend" "auth-service" "backend" "payment-service" "database")
base_url="http://localhost"

for service in "${services[@]}"; do
    case $service in
        "frontend")
            url="$base_url:3000"
            ;;
        "auth-service")
            url="$base_url:3001/api/auth/health"
            ;;
        "backend")
            url="$base_url:3002/api/health"
            ;;
        "payment-service")
            url="$base_url:3003/api/payment/health"
            ;;
        "database")
            docker-compose exec database pg_isready -U buyme_user -d buyme_dev
            continue
            ;;
    esac
    
    response=$(curl -s -o /dev/null -w "%{http_code}" $url)
    if [ $response -eq 200 ]; then
        echo "✅ $service is healthy"
    else
        echo "❌ $service is unhealthy (HTTP $response)"
    fi
done
```

### Backup Script
```bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/opt/buyme/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Database backup
docker-compose exec -T database pg_dump -U buyme_user buyme_prod > $BACKUP_DIR/db_backup_$DATE.sql

# Application files backup
tar -czf $BACKUP_DIR/app_backup_$DATE.tar.gz \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='logs' \
    /opt/buyme/

# Keep only last 7 days of backups
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed: $DATE"
```

### Log Rotation Setup
```bash
# Create logrotate configuration
sudo tee /etc/logrotate.d/buyme << EOF
/opt/buyme/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 root root
    postrotate
        docker-compose -f /opt/buyme/docker-compose.prod.yml restart
    endscript
}
EOF
```

---

## 🔧 Troubleshooting

### Common Issues and Solutions

#### 1. Database Connection Issues
```bash
# Check database status
docker-compose ps database

# View database logs
docker-compose logs database

# Test database connection
docker-compose exec database psql -U buyme_user -d buyme_dev -c "SELECT 1;"

# Reset database (⚠️ This will delete all data)
docker-compose down -v
docker-compose up -d database
```

#### 2. Service Not Starting
```bash
# Check service logs
docker-compose logs [service-name]

# Check resource usage
docker stats

# Restart specific service
docker-compose restart [service-name]

# Rebuild service
docker-compose up -d --build [service-name]
```

#### 3. Port Conflicts
```bash
# Check port usage
sudo netstat -tulpn | grep :3000

# Kill process using port
sudo kill -9 $(sudo lsof -t -i:3000)

# Use different ports in docker-compose.yml
```

#### 4. Memory Issues
```bash
# Check system memory
free -h

# Check Docker memory usage
docker system df

# Clean up Docker resources
docker system prune -a
docker volume prune
```

#### 5. SSL Certificate Issues
```bash
# Check certificate validity
openssl x509 -in nginx/ssl/cert.pem -text -noout

# Renew Let's Encrypt certificate
sudo certbot renew

# Test SSL configuration
curl -I https://yourdomain.com
```

### Performance Optimization

#### 1. Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_featured ON products(is_featured);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM products WHERE category_id = 1;
```

#### 2. Application Optimization
```bash
# Enable gzip compression in Nginx
gzip on;
gzip_types text/plain text/css application/json application/javascript;

# Optimize Docker images
docker image prune
docker builder prune

# Monitor application performance
docker stats --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

### Emergency Procedures

#### 1. Service Recovery
```bash
# Quick service restart
docker-compose restart

# Full system recovery
docker-compose down
docker-compose up -d

# Rollback to previous version
git checkout previous-tag
docker-compose up -d --build
```

#### 2. Database Recovery
```bash
# Restore from backup
docker-compose exec -T database psql -U buyme_user -d buyme_prod < backup.sql

# Check database integrity
docker-compose exec database pg_dump -U buyme_user --schema-only buyme_prod
```

---

## 📞 Support & Maintenance

### Maintenance Schedule
- **Daily**: Health checks, log monitoring
- **Weekly**: Security updates, backup verification
- **Monthly**: Performance optimization, dependency updates
- **Quarterly**: Security audit, disaster recovery testing

### Contact Information
- **Technical Support**: tech-support@company.com
- **Emergency Contact**: +1-XXX-XXX-XXXX
- **Documentation**: https://docs.company.com/buyme

---

**Last Updated**: December 2024  
**Version**: 1.0.0  
**Maintainer**: DevOps Team