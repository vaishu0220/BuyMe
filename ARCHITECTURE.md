# BuyMe E-Commerce Platform - Architecture Documentation

## 🏗️ System Architecture Overview

BuyMe is a modern, scalable e-commerce platform built using a microservices architecture. The system is designed for high availability, scalability, and maintainability using containerized services orchestrated with Docker Compose.

### Architecture Diagram
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Auth Service  │    │  Backend API    │
│   (React)       │    │   (Node.js)     │    │   (Node.js)     │
│   Port: 3000    │    │   Port: 3001    │    │   Port: 3002    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
         ┌─────────────────┐    │    ┌─────────────────┐
         │ Payment Service │    │    │   PostgreSQL    │
         │   (Node.js)     │    │    │   Database      │
         │   Port: 3003    │    │    │   Port: 5432    │
         └─────────────────┘    │    └─────────────────┘
                                │
                    ┌─────────────────┐
                    │   Nginx Proxy   │
                    │   (Load Balancer)│
                    └─────────────────┘
```

## 🔧 Technology Stack

### Frontend
- **Framework**: React 18 with Hooks
- **Styling**: Tailwind CSS
- **State Management**: Context API + useReducer
- **HTTP Client**: Axios
- **Routing**: React Router v6
- **UI Components**: Heroicons, Framer Motion
- **Build Tool**: Create React App
- **Web Server**: Nginx (Production)

### Backend Services
- **Runtime**: Node.js 18
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: express-validator
- **Security**: bcryptjs, CORS, Helmet
- **Health Monitoring**: Custom health check endpoints

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx
- **Database**: PostgreSQL with persistent volumes
- **Environment**: Multi-stage Docker builds

## 🏢 Microservices Architecture

### 1. Frontend Service (`frontend/`)
**Purpose**: User interface and client-side application
- **Technology**: React with Nginx
- **Port**: 3000
- **Features**:
  - Responsive design with Tailwind CSS
  - Authentication pages (Login, Register, Profile)
  - Product listing and detail pages
  - Shopping cart functionality
  - Search and filtering capabilities
  - Review system

### 2. Authentication Service (`auth-service/`)
**Purpose**: User authentication and authorization
- **Technology**: Node.js + Express
- **Port**: 3001
- **Database**: PostgreSQL (users table)
- **Features**:
  - User registration and login
  - JWT token generation and validation
  - Password hashing with bcrypt
  - Token refresh mechanism
  - Profile management

### 3. Backend API Service (`backend/`)
**Purpose**: Core business logic and data management
- **Technology**: Node.js + Express
- **Port**: 3002
- **Database**: PostgreSQL (products, categories, orders, cart tables)
- **Features**:
  - Product management (CRUD operations)
  - Category management
  - Shopping cart operations
  - Order processing
  - Search and filtering
  - Pagination support

### 4. Payment Service (`payment-service/`)
**Purpose**: Payment processing and transaction management
- **Technology**: Node.js + Express
- **Port**: 3003
- **Database**: PostgreSQL (payments, transactions tables)
- **Features**:
  - Payment processing
  - Transaction history
  - Payment method management
  - Refund processing

### 5. Database Service
**Purpose**: Data persistence layer
- **Technology**: PostgreSQL 15
- **Port**: 5432
- **Features**:
  - ACID compliance
  - Persistent data storage
  - Optimized queries with indexes
  - Data integrity constraints

## 🗄️ Database Schema

### Core Tables

#### Users Table (auth-service)
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Products Table (backend)
```sql
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category_id INTEGER REFERENCES categories(id),
    stock_quantity INTEGER DEFAULT 0,
    image_url VARCHAR(500),
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Categories Table (backend)
```sql
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Orders Table (backend)
```sql
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    shipping_address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔐 Security Implementation

### Authentication & Authorization
- **JWT Tokens**: Stateless authentication with access and refresh tokens
- **Password Security**: bcrypt hashing with salt rounds
- **Token Expiration**: Short-lived access tokens (15 minutes) with refresh tokens
- **Protected Routes**: Middleware-based route protection
- **CORS Configuration**: Proper cross-origin resource sharing setup

### API Security
- **Input Validation**: express-validator for request validation
- **SQL Injection Prevention**: Parameterized queries
- **Rate Limiting**: Protection against brute force attacks
- **Helmet.js**: Security headers configuration
- **Environment Variables**: Sensitive data protection

## 🌐 API Endpoints Documentation

### Authentication Service (Port 3001)

#### Public Endpoints
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh-token
GET  /api/auth/health
```

#### Protected Endpoints
```
GET    /api/auth/profile
PUT    /api/auth/profile
POST   /api/auth/change-password
POST   /api/auth/logout
POST   /api/auth/verify-token
```

### Backend Service (Port 3002)

#### Products
```
GET    /api/products              # List products with pagination/filtering
GET    /api/products/:id          # Get single product
GET    /api/products/featured     # Get featured products
POST   /api/products              # Create product (admin)
PUT    /api/products/:id          # Update product (admin)
DELETE /api/products/:id          # Delete product (admin)
```

#### Categories
```
GET    /api/categories            # List all categories
GET    /api/categories/:id        # Get single category
GET    /api/categories/:id/products # Get products in category
POST   /api/categories            # Create category (admin)
PUT    /api/categories/:id        # Update category (admin)
DELETE /api/categories/:id        # Delete category (admin)
```

#### Cart
```
GET    /api/cart/:userId          # Get user's cart
POST   /api/cart/:userId/items    # Add item to cart
PUT    /api/cart/:userId/items/:productId # Update cart item
DELETE /api/cart/:userId/items/:productId # Remove from cart
```

#### Orders
```
GET    /api/orders                # List all orders (admin)
GET    /api/orders/user/:userId   # Get user's orders
POST   /api/orders                # Create new order
PUT    /api/orders/:id            # Update order status
```

### Payment Service (Port 3003)

#### Payment Endpoints
```
POST   /api/payment/process       # Process payment
GET    /api/payment/history/:userId # Payment history
POST   /api/payment/refund        # Process refund
GET    /api/payment/health        # Health check
```

## 🚀 Deployment Strategy

### Development Environment
```bash
# Clone repository
git clone <repository-url>
cd colab2

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production Deployment

#### Prerequisites
- Docker Engine 20.10+
- Docker Compose 2.0+
- 4GB+ RAM
- 20GB+ Storage

#### Environment Configuration
```bash
# Create production environment file
cp .env.example .env.production

# Configure production variables
POSTGRES_DB=buyme_prod
POSTGRES_USER=buyme_user
POSTGRES_PASSWORD=<secure-password>
JWT_SECRET=<secure-jwt-secret>
NODE_ENV=production
```

#### Production Build
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Deploy with production configuration
docker-compose -f docker-compose.prod.yml up -d

# Monitor services
docker-compose -f docker-compose.prod.yml ps
```

### Scaling Strategy

#### Horizontal Scaling
```yaml
# docker-compose.scale.yml
services:
  backend:
    deploy:
      replicas: 3
  auth-service:
    deploy:
      replicas: 2
  payment-service:
    deploy:
      replicas: 2
```

#### Load Balancing
- Nginx reverse proxy for load distribution
- Health check endpoints for service discovery
- Circuit breaker pattern for fault tolerance

## 📊 Monitoring & Health Checks

### Health Check Endpoints
- **Frontend**: `http://localhost:3000/health`
- **Auth Service**: `http://localhost:3001/api/auth/health`
- **Backend**: `http://localhost:3002/api/health`
- **Payment Service**: `http://localhost:3003/api/payment/health`
- **Database**: Connection status via service health checks

### Monitoring Strategy
```bash
# Check all service status
docker-compose ps

# View service logs
docker-compose logs -f [service-name]

# Monitor resource usage
docker stats

# Database health
docker-compose exec database pg_isready
```

## 🔄 Development Workflow

### Local Development Setup
1. **Prerequisites**: Docker, Node.js 18+, Git
2. **Environment Setup**: Copy `.env.example` to `.env`
3. **Database Initialization**: Run `docker-compose up database` first
4. **Service Startup**: Run `docker-compose up -d`
5. **Development**: Services auto-reload on code changes

### Code Organization
```
colab2/
├── frontend/           # React application
├── auth-service/       # Authentication microservice
├── backend/           # Core API microservice
├── payment-service/   # Payment processing microservice
├── database/          # Database initialization scripts
├── docker-compose.yml # Development orchestration
└── docs/             # Additional documentation
```

### Best Practices
- **Containerization**: Each service in isolated containers
- **Environment Variables**: Configuration via environment files
- **Health Checks**: Comprehensive service monitoring
- **Error Handling**: Graceful error responses and logging
- **API Versioning**: Future-proof API design
- **Security**: JWT authentication and input validation

## 🚦 Performance Optimization

### Frontend Optimization
- **Code Splitting**: Lazy loading of routes and components
- **Image Optimization**: Responsive images and lazy loading
- **Caching**: Browser caching and service worker implementation
- **Bundle Size**: Tree shaking and dependency optimization

### Backend Optimization
- **Database Indexing**: Optimized queries with proper indexes
- **Connection Pooling**: Efficient database connection management
- **Caching Layer**: Redis for session and data caching
- **API Rate Limiting**: Protection against abuse

### Infrastructure Optimization
- **Container Optimization**: Multi-stage builds for smaller images
- **Resource Limits**: Proper CPU and memory allocation
- **Network Optimization**: Service mesh for inter-service communication
- **Storage Optimization**: Persistent volumes and backup strategies

---

## 📞 Support & Maintenance

For technical support, deployment assistance, or feature requests, please refer to the project documentation or contact the development team.

**Last Updated**: December 2024
**Version**: 1.0.0
**Maintainer**: Development Team