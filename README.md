# BuyMe - Modern E-commerce Platform

A modern, microservices-based e-commerce platform built with React, Node.js, PostgreSQL, and Docker.

## 📚 Documentation

- **[Architecture Documentation](./ARCHITECTURE.md)** - Comprehensive microservices architecture overview
- **[API Documentation](./API_DOCUMENTATION.md)** - Complete API reference for all services
- **[Deployment Guide](./DEPLOYMENT_GUIDE.md)** - Production deployment and DevOps guide

## Architecture Overview

This project demonstrates a refactored monolithic application into a microservices architecture with the following services:

### Services

1. **Frontend Service** (React) - Port 3000
   - Modern, responsive UI
   - Shopping cart functionality
   - User authentication interface
   - Product catalog and search

2. **Backend API Service** (Node.js/Express) - Port 3001
   - Product management
   - Order processing
   - Inventory management
   - RESTful API endpoints

3. **Authentication Service** (Node.js/Express) - Port 3002
   - User registration and login
   - JWT token management
   - Password hashing and validation
   - Session management

4. **Payment Service** (Node.js/Express) - Port 3003
   - Payment processing simulation
   - Order confirmation
   - Transaction logging

5. **Database Service** (PostgreSQL) - Port 5432
   - Persistent data storage
   - User, product, and order data
   - Automated schema initialization

## Refactoring Strategy

### From Monolith to Microservices

**Original Monolithic Issues:**
- Single codebase with tightly coupled components
- Difficult to scale individual features
- Technology stack limitations
- Single point of failure

**Refactoring Boundaries:**
1. **UI Logic Separation**: Frontend as independent React service
2. **Business Logic Separation**: Core API functionality in backend service
3. **Authentication Boundary**: Separate auth service for security isolation
4. **Payment Processing**: Independent payment service for PCI compliance
5. **Data Layer**: Dedicated database service with proper isolation

**Modularity Improvements:**
- Service-oriented architecture with clear boundaries
- Independent deployment and scaling
- Technology diversity (different services can use different tech stacks)
- Fault isolation and resilience
- Better team organization and development workflow

## Features

### 🛍️ E-commerce Functionality
- **Product Catalog**: Browse products with search, filtering, and sorting
- **Product Details**: Detailed product pages with reviews and related products
- **Shopping Cart**: Add/remove items, quantity management
- **User Authentication**: Registration, login, profile management
- **Order Management**: Place orders, view order history
- **Payment Processing**: Secure payment simulation
- **Responsive Design**: Mobile-first, modern UI

### 🏗️ Technical Features
- **Microservices Architecture**: Independent, scalable services
- **Containerized Deployment**: Docker and Docker Compose
- **RESTful APIs**: Well-documented API endpoints
- **JWT Authentication**: Secure token-based authentication
- **Database Integration**: PostgreSQL with proper schema design
- **Error Handling**: Comprehensive error management
- **Health Monitoring**: Service health checks and monitoring

## Quick Start

### Prerequisites
- Docker and Docker Compose installed
- Node.js 18+ (for local development)
- Git

### Running the Application

1. Clone and navigate to the project:
```bash
git clone <repository-url>
cd buyme-ecommerce
```

2. Start all services:
```bash
docker-compose up --build
```

3. Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Auth Service: http://localhost:3002
- Payment Service: http://localhost:3003
- Database: localhost:5432

### Running Services Individually

Each service can be run in isolation for development:

```bash
# Database only
docker-compose up database

# Backend only (requires database)
docker-compose up database backend

# Frontend only (requires backend services)
docker-compose up database backend auth-service frontend
```

## API Endpoints

> **📖 For complete API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**

### Backend Service (Port 3001)
- `GET /api/products` - Get all products with filtering and pagination
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create new product (protected)
- `GET /api/categories` - Get all categories
- `GET /api/orders` - Get user orders (protected)
- `POST /api/orders` - Create new order (protected)

### Authentication Service (Port 3002)
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout (protected)
- `GET /api/auth/profile` - Get user profile (protected)

### Payment Service (Port 3003)
- `POST /api/payment/process` - Process payment (protected)
- `GET /api/payment/status/:id` - Get payment status (protected)

## Development

### Local Development Setup

1. Install dependencies for each service:
```bash
cd frontend && npm install
cd ../backend && npm install
cd ../auth-service && npm install
cd ../payment-service && npm install
```

2. Set up environment variables (see .env.example files)

3. Run services individually or use Docker Compose for development

### Testing

Each service includes its own test suite:
```bash
# Run tests for a specific service
cd backend && npm test
cd frontend && npm test
```

## Deployment

> **🚀 For comprehensive deployment instructions, see [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)**

The application is containerized and ready for deployment to any Docker-compatible platform:

- **Development**: Docker Compose with hot reload
- **Production**: Kubernetes, Docker Swarm, or cloud container services (AWS ECS, GCP GKE, Azure Container Instances)
- **CI/CD**: GitHub Actions, Jenkins, GitLab CI, or similar
- **Monitoring**: Health checks, logging, and metrics collection

## Technology Stack

- **Frontend**: React 18, Material-UI, Axios
- **Backend**: Node.js, Express.js, PostgreSQL
- **Authentication**: JWT, bcrypt
- **Database**: PostgreSQL 15
- **Containerization**: Docker, Docker Compose
- **Development**: ESLint, Prettier, Jest

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details