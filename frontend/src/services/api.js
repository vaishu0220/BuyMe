import axios from 'axios';
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';

// Base URLs for different services
const BASE_URLS = {
  backend: process.env.REACT_APP_BACKEND_URL || '/api',
  auth: process.env.REACT_APP_AUTH_URL || '/api/auth',
  payment: process.env.REACT_APP_PAYMENT_URL || '/api/payment',
};

// Cookie names
const COOKIES = {
  ACCESS_TOKEN: 'buyme_access_token',
  REFRESH_TOKEN: 'buyme_refresh_token',
};

// Create axios instances for different services
const createAxiosInstance = (baseURL, requiresAuth = false) => {
  const instance = axios.create({
    baseURL,
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor to add auth token
  if (requiresAuth) {
    instance.interceptors.request.use(
      (config) => {
        const token = Cookies.get(COOKIES.ACCESS_TOKEN);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );
  }

  // Response interceptor for error handling and token refresh
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      // Handle 401 errors (unauthorized)
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
          // Try to refresh token
          const refreshToken = Cookies.get(COOKIES.REFRESH_TOKEN);
          if (refreshToken) {
            const response = await authAPI.refreshToken({ refresh_token: refreshToken });
            
            if (response.data?.tokens) {
              const { access_token, refresh_token } = response.data.tokens;
              
              // Update cookies
              Cookies.set(COOKIES.ACCESS_TOKEN, access_token, { 
                expires: 1,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
              });
              Cookies.set(COOKIES.REFRESH_TOKEN, refresh_token, { 
                expires: 7,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
              });
              
              // Retry original request with new token
              originalRequest.headers.Authorization = `Bearer ${access_token}`;
              return instance(originalRequest);
            }
          }
        } catch (refreshError) {
          // Refresh failed, redirect to login
          Cookies.remove(COOKIES.ACCESS_TOKEN);
          Cookies.remove(COOKIES.REFRESH_TOKEN);
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }

      // Handle network errors
      if (!error.response) {
        toast.error('Network error. Please check your connection.');
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

// Create API instances
const backendAPI = createAxiosInstance(BASE_URLS.backend);
const authAPIInstance = createAxiosInstance(BASE_URLS.auth);
const protectedBackendAPI = createAxiosInstance(BASE_URLS.backend, true);
const protectedAuthAPI = createAxiosInstance(BASE_URLS.auth, true);
const paymentAPIInstance = createAxiosInstance(BASE_URLS.payment, true);

// Authentication API
export const authAPI = {
  // Public endpoints
  login: (credentials) => authAPIInstance.post('/login', credentials),
  register: (userData) => authAPIInstance.post('/register', userData),
  refreshToken: (data) => authAPIInstance.post('/refresh', data),
  
  // Protected endpoints
  getProfile: () => protectedAuthAPI.get('/profile'),
  updateProfile: (userData) => protectedAuthAPI.put('/profile', userData),
  changePassword: (data) => protectedAuthAPI.post('/change-password', data),
  logout: () => protectedAuthAPI.post('/logout'),
  verifyToken: () => protectedAuthAPI.get('/verify'),
};

// Products API
export const productsAPI = {
  // Public endpoints
  getProducts: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return backendAPI.get(`/products${queryString ? `?${queryString}` : ''}`);
  },
  getProduct: (id) => backendAPI.get(`/products/${id}`),
  getFeaturedProducts: () => backendAPI.get('/products/featured'),
  
  // Protected endpoints (admin)
  createProduct: (productData) => protectedBackendAPI.post('/products', productData),
  updateProduct: (id, productData) => protectedBackendAPI.put(`/products/${id}`, productData),
  deleteProduct: (id) => protectedBackendAPI.delete(`/products/${id}`),
};

// Categories API
export const categoriesAPI = {
  // Public endpoints
  getCategories: (includeProductCount = false) => {
    const params = includeProductCount ? '?include_product_count=true' : '';
    return backendAPI.get(`/categories${params}`);
  },
  getCategory: (id) => backendAPI.get(`/categories/${id}`),
  getCategoryProducts: (id, params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return backendAPI.get(`/categories/${id}/products${queryString ? `?${queryString}` : ''}`);
  },
  
  // Protected endpoints (admin)
  createCategory: (categoryData) => protectedBackendAPI.post('/categories', categoryData),
  updateCategory: (id, categoryData) => protectedBackendAPI.put(`/categories/${id}`, categoryData),
  deleteCategory: (id) => protectedBackendAPI.delete(`/categories/${id}`),
};

// Cart API
export const cartAPI = {
  getCart: (userId) => protectedBackendAPI.get(`/cart/${userId}`),
  addToCart: (userId, data) => protectedBackendAPI.post('/cart', { user_id: userId, ...data }),
  updateCartItem: (cartItemId, data) => 
    protectedBackendAPI.put(`/cart/${cartItemId}`, data),
  removeFromCart: (cartItemId) => 
    protectedBackendAPI.delete(`/cart/${cartItemId}`),
  clearCart: (userId) => protectedBackendAPI.delete(`/cart/user/${userId}`),
  bulkAddToCart: (userId, data) => protectedBackendAPI.post('/cart/bulk', { user_id: userId, ...data }),
};

// Orders API
export const ordersAPI = {
  getOrders: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return protectedBackendAPI.get(`/orders${queryString ? `?${queryString}` : ''}`);
  },
  getOrder: (id) => protectedBackendAPI.get(`/orders/${id}`),
  createOrder: (orderData) => protectedBackendAPI.post('/orders', orderData),
  updateOrderStatus: (id, status) => protectedBackendAPI.put(`/orders/${id}/status`, { status }),
  getUserOrders: (userId, params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return protectedBackendAPI.get(`/orders/user/${userId}${queryString ? `?${queryString}` : ''}`);
  },
};

// Payment API
export const paymentAPI = {
  processPayment: (paymentData) => paymentAPIInstance.post('/process', paymentData),
  getPaymentMethods: () => paymentAPIInstance.get('/methods'),
  validatePayment: (paymentId) => paymentAPIInstance.get(`/validate/${paymentId}`),
  refundPayment: (paymentId, data) => paymentAPIInstance.post(`/refund/${paymentId}`, data),
};

// Health check API
export const healthAPI = {
  checkBackend: () => backendAPI.get('/health'),
  checkAuth: () => authAPIInstance.get('/health'),
  checkPayment: () => paymentAPIInstance.get('/health'),
};

// Export default API object
const api = {
  auth: authAPI,
  products: productsAPI,
  categories: categoriesAPI,
  cart: cartAPI,
  orders: ordersAPI,
  payment: paymentAPI,
  health: healthAPI,
};

export default api;