# BuyMe E-Commerce Platform - API Documentation

## 📋 Table of Contents
1. [Authentication Service API](#authentication-service-api)
2. [Backend Service API](#backend-service-api)
3. [Payment Service API](#payment-service-api)
4. [Error Handling](#error-handling)
5. [Authentication & Authorization](#authentication--authorization)
6. [Rate Limiting](#rate-limiting)

---

## 🔐 Authentication Service API

**Base URL**: `http://localhost:3001/api/auth`

### Public Endpoints

#### Register User
```http
POST /register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "password": "SecurePassword123!",
  "phone": "+1234567890"
}
```

**Response (201 Created)**:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 1,
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "phone": "+1234567890",
      "isActive": true,
      "createdAt": "2024-12-20T10:00:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "expiresIn": 900
    }
  }
}
```

#### Login User
```http
POST /login
Content-Type: application/json

{
  "email": "john.doe@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "phone": "+1234567890",
      "isActive": true
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "expiresIn": 900
    }
  }
}
```

#### Refresh Token
```http
POST /refresh-token
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```

### Protected Endpoints

#### Get User Profile
```http
GET /profile
Authorization: Bearer <access_token>
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "phone": "+1234567890",
      "isActive": true,
      "createdAt": "2024-12-20T10:00:00Z",
      "updatedAt": "2024-12-20T10:00:00Z"
    }
  }
}
```

#### Update User Profile
```http
PUT /profile
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Smith",
  "phone": "+1234567891"
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "user": {
      "id": 1,
      "firstName": "John",
      "lastName": "Smith",
      "email": "john.doe@example.com",
      "phone": "+1234567891",
      "isActive": true,
      "updatedAt": "2024-12-20T11:00:00Z"
    }
  }
}
```

#### Change Password
```http
POST /change-password
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "currentPassword": "SecurePassword123!",
  "newPassword": "NewSecurePassword456!"
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

#### Logout
```http
POST /logout
Authorization: Bearer <access_token>
```

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## 🛍️ Backend Service API

**Base URL**: `http://localhost:3002/api`

### Products Endpoints

#### Get All Products
```http
GET /products?page=1&limit=10&category=1&search=laptop&featured=true&sort=price_asc
```

**Query Parameters**:
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 50)
- `category` (optional): Category ID filter
- `search` (optional): Search term for product name/description
- `featured` (optional): Filter featured products (true/false)
- `sort` (optional): Sort order (price_asc, price_desc, name_asc, name_desc, newest)

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": 1,
        "name": "MacBook Air M2",
        "description": "Apple MacBook Air with M2 chip, 13-inch display",
        "price": 1199.99,
        "categoryId": 1,
        "categoryName": "Electronics",
        "stockQuantity": 25,
        "imageUrl": "https://example.com/macbook-air.jpg",
        "isFeatured": true,
        "isActive": true,
        "createdAt": "2024-12-20T10:00:00Z",
        "updatedAt": "2024-12-20T10:00:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalItems": 50,
      "itemsPerPage": 10,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

#### Get Single Product
```http
GET /products/1
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "product": {
      "id": 1,
      "name": "MacBook Air M2",
      "description": "Apple MacBook Air with M2 chip, 13-inch display, 8GB RAM, 256GB SSD",
      "price": 1199.99,
      "categoryId": 1,
      "categoryName": "Electronics",
      "stockQuantity": 25,
      "imageUrl": "https://example.com/macbook-air.jpg",
      "isFeatured": true,
      "isActive": true,
      "createdAt": "2024-12-20T10:00:00Z",
      "updatedAt": "2024-12-20T10:00:00Z"
    }
  }
}
```

#### Get Featured Products
```http
GET /products/featured
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": 1,
        "name": "MacBook Air M2",
        "description": "Apple MacBook Air with M2 chip",
        "price": 1199.99,
        "categoryName": "Electronics",
        "imageUrl": "https://example.com/macbook-air.jpg",
        "stockQuantity": 25
      }
    ]
  }
}
```

#### Create Product (Admin)
```http
POST /products
Authorization: Bearer <admin_access_token>
Content-Type: application/json

{
  "name": "iPhone 15 Pro",
  "description": "Latest iPhone with A17 Pro chip",
  "price": 999.99,
  "categoryId": 1,
  "stockQuantity": 50,
  "imageUrl": "https://example.com/iphone-15-pro.jpg",
  "isFeatured": true
}
```

**Response (201 Created)**:
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "product": {
      "id": 2,
      "name": "iPhone 15 Pro",
      "description": "Latest iPhone with A17 Pro chip",
      "price": 999.99,
      "categoryId": 1,
      "stockQuantity": 50,
      "imageUrl": "https://example.com/iphone-15-pro.jpg",
      "isFeatured": true,
      "isActive": true,
      "createdAt": "2024-12-20T12:00:00Z"
    }
  }
}
```

### Categories Endpoints

#### Get All Categories
```http
GET /categories?include_product_count=true
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": 1,
        "name": "Electronics",
        "description": "Electronic devices and gadgets",
        "isActive": true,
        "productCount": 25,
        "createdAt": "2024-12-20T10:00:00Z"
      },
      {
        "id": 2,
        "name": "Clothing",
        "description": "Fashion and apparel",
        "isActive": true,
        "productCount": 15,
        "createdAt": "2024-12-20T10:00:00Z"
      }
    ]
  }
}
```

#### Get Category Products
```http
GET /categories/1/products?page=1&limit=10
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "category": {
      "id": 1,
      "name": "Electronics",
      "description": "Electronic devices and gadgets"
    },
    "products": [
      {
        "id": 1,
        "name": "MacBook Air M2",
        "price": 1199.99,
        "imageUrl": "https://example.com/macbook-air.jpg",
        "stockQuantity": 25
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 3,
      "totalItems": 25,
      "itemsPerPage": 10
    }
  }
}
```

### Cart Endpoints

#### Get User Cart
```http
GET /cart/1
Authorization: Bearer <access_token>
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "cart": {
      "userId": 1,
      "items": [
        {
          "productId": 1,
          "productName": "MacBook Air M2",
          "price": 1199.99,
          "quantity": 1,
          "subtotal": 1199.99,
          "imageUrl": "https://example.com/macbook-air.jpg"
        }
      ],
      "totalItems": 1,
      "totalAmount": 1199.99,
      "updatedAt": "2024-12-20T12:00:00Z"
    }
  }
}
```

#### Add Item to Cart
```http
POST /cart/1/items
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "productId": 1,
  "quantity": 2
}
```

**Response (201 Created)**:
```json
{
  "success": true,
  "message": "Item added to cart successfully",
  "data": {
    "cartItem": {
      "productId": 1,
      "quantity": 2,
      "subtotal": 2399.98
    }
  }
}
```

### Orders Endpoints

#### Create Order
```http
POST /orders
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "items": [
    {
      "productId": 1,
      "quantity": 1,
      "price": 1199.99
    }
  ],
  "shippingAddress": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  },
  "paymentMethod": "credit_card"
}
```

**Response (201 Created)**:
```json
{
  "success": true,
  "message": "Order created successfully",
  "data": {
    "order": {
      "id": 1,
      "userId": 1,
      "totalAmount": 1199.99,
      "status": "pending",
      "items": [
        {
          "productId": 1,
          "productName": "MacBook Air M2",
          "quantity": 1,
          "price": 1199.99,
          "subtotal": 1199.99
        }
      ],
      "shippingAddress": "123 Main St, New York, NY 10001, USA",
      "createdAt": "2024-12-20T12:00:00Z"
    }
  }
}
```

#### Get User Orders
```http
GET /orders/user/1?page=1&limit=10&status=completed
Authorization: Bearer <access_token>
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": 1,
        "totalAmount": 1199.99,
        "status": "completed",
        "itemCount": 1,
        "createdAt": "2024-12-20T12:00:00Z",
        "updatedAt": "2024-12-20T13:00:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 1,
      "itemsPerPage": 10
    }
  }
}
```

---

## 💳 Payment Service API

**Base URL**: `http://localhost:3003/api/payment`

### Process Payment
```http
POST /process
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "orderId": 1,
  "amount": 1199.99,
  "currency": "USD",
  "paymentMethod": {
    "type": "credit_card",
    "cardNumber": "4111111111111111",
    "expiryMonth": "12",
    "expiryYear": "2025",
    "cvv": "123",
    "cardholderName": "John Doe"
  },
  "billingAddress": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  }
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Payment processed successfully",
  "data": {
    "payment": {
      "id": "pay_1234567890",
      "orderId": 1,
      "amount": 1199.99,
      "currency": "USD",
      "status": "completed",
      "transactionId": "txn_9876543210",
      "paymentMethod": "credit_card",
      "processedAt": "2024-12-20T12:30:00Z"
    }
  }
}
```

### Get Payment History
```http
GET /history/1?page=1&limit=10&status=completed
Authorization: Bearer <access_token>
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": "pay_1234567890",
        "orderId": 1,
        "amount": 1199.99,
        "currency": "USD",
        "status": "completed",
        "paymentMethod": "credit_card",
        "processedAt": "2024-12-20T12:30:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 1,
      "itemsPerPage": 10
    }
  }
}
```

### Process Refund
```http
POST /refund
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "paymentId": "pay_1234567890",
  "amount": 1199.99,
  "reason": "Customer request"
}
```

**Response (200 OK)**:
```json
{
  "success": true,
  "message": "Refund processed successfully",
  "data": {
    "refund": {
      "id": "ref_1234567890",
      "paymentId": "pay_1234567890",
      "amount": 1199.99,
      "status": "completed",
      "reason": "Customer request",
      "processedAt": "2024-12-20T14:00:00Z"
    }
  }
}
```

---

## ❌ Error Handling

### Standard Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Email is required"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters"
      }
    ]
  },
  "timestamp": "2024-12-20T12:00:00Z",
  "path": "/api/auth/register"
}
```

### Common Error Codes

#### 400 Bad Request
```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request data"
  }
}
```

#### 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Access token is required"
  }
}
```

#### 403 Forbidden
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient permissions"
  }
}
```

#### 404 Not Found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
```

#### 409 Conflict
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "Email already exists"
  }
}
```

#### 422 Unprocessable Entity
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

#### 500 Internal Server Error
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  }
}
```

---

## 🔐 Authentication & Authorization

### JWT Token Structure
```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": 1,
    "email": "john.doe@example.com",
    "role": "user",
    "iat": 1703073600,
    "exp": 1703074500
  }
}
```

### Authorization Header
```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Token Expiration
- **Access Token**: 15 minutes
- **Refresh Token**: 7 days

### Protected Route Middleware
All protected endpoints require a valid JWT token in the Authorization header. The middleware validates:
1. Token presence
2. Token format
3. Token signature
4. Token expiration
5. User existence and status

---

## 🚦 Rate Limiting

### Rate Limit Headers
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1703074500
```

### Rate Limit Rules
- **Authentication endpoints**: 5 requests per minute per IP
- **General API endpoints**: 100 requests per minute per user
- **Admin endpoints**: 50 requests per minute per admin user

### Rate Limit Exceeded Response
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "retryAfter": 60
  }
}
```

---

## 🔍 Health Check Endpoints

### Service Health Checks
```http
GET /api/auth/health        # Auth Service
GET /api/health             # Backend Service  
GET /api/payment/health     # Payment Service
```

**Response (200 OK)**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-12-20T12:00:00Z",
    "uptime": 3600,
    "version": "1.0.0",
    "database": {
      "status": "connected",
      "responseTime": "5ms"
    }
  }
}
```

---

## 📝 Request/Response Examples

### Pagination Example
```http
GET /api/products?page=2&limit=5&sort=price_desc
```

### Search Example
```http
GET /api/products?search=macbook&category=1&featured=true
```

### Filtering Example
```http
GET /api/products?category=1&price_min=500&price_max=2000
```

---

**Last Updated**: December 2024  
**API Version**: 1.0.0  
**Documentation Version**: 1.0.0