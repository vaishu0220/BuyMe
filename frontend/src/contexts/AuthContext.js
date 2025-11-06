import React, { createContext, useContext, useReducer, useEffect } from 'react';
import Cookies from 'js-cookie';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

// Initial state
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  tokens: null,
};

// Action types
const AUTH_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  UPDATE_USER: 'UPDATE_USER',
  SET_TOKENS: 'SET_TOKENS',
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload.user,
        tokens: action.payload.tokens,
        isAuthenticated: true,
        isLoading: false,
      };
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        tokens: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: action.payload,
      };
    case AUTH_ACTIONS.SET_TOKENS:
      return {
        ...state,
        tokens: action.payload,
      };
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// Cookie names
const COOKIES = {
  ACCESS_TOKEN: 'buyme_access_token',
  REFRESH_TOKEN: 'buyme_refresh_token',
  USER_DATA: 'buyme_user_data',
};

// Provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Helper function to set tokens in cookies
  const setTokensInCookies = (tokens) => {
    if (tokens) {
      Cookies.set(COOKIES.ACCESS_TOKEN, tokens.access_token, { 
        expires: 1, // 1 day
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      Cookies.set(COOKIES.REFRESH_TOKEN, tokens.refresh_token, { 
        expires: 7, // 7 days
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
    }
  };

  // Helper function to clear tokens from cookies
  const clearTokensFromCookies = () => {
    Cookies.remove(COOKIES.ACCESS_TOKEN);
    Cookies.remove(COOKIES.REFRESH_TOKEN);
    Cookies.remove(COOKIES.USER_DATA);
  };

  // Helper function to set user data in cookies
  const setUserDataInCookies = (user) => {
    if (user) {
      Cookies.set(COOKIES.USER_DATA, JSON.stringify(user), { 
        expires: 1, // 1 day
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
    }
  };

  // Login function
  const login = async (email, password) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
      
      const response = await authAPI.login({ email, password });
      
      if (response.data) {
        const { user, tokens } = response.data;
        
        // Set tokens and user data in cookies
        setTokensInCookies(tokens);
        setUserDataInCookies(user);
        
        dispatch({
          type: AUTH_ACTIONS.LOGIN_SUCCESS,
          payload: { user, tokens },
        });
        
        toast.success('Login successful!');
        return { success: true };
      }
    } catch (error) {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      const message = error.response?.data?.error || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
      
      const response = await authAPI.register(userData);
      
      if (response.data) {
        const { user, tokens } = response.data;
        
        // Set tokens and user data in cookies
        setTokensInCookies(tokens);
        setUserDataInCookies(user);
        
        dispatch({
          type: AUTH_ACTIONS.LOGIN_SUCCESS,
          payload: { user, tokens },
        });
        
        toast.success('Registration successful!');
        return { success: true };
      }
    } catch (error) {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      
      // Handle validation errors from API
      let message = 'Registration failed';
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        // Format validation errors into a readable message
        message = error.response.data.errors.map(err => err.msg).join(', ');
      } else if (error.response?.data?.error) {
        message = error.response.data.error;
      } else if (error.response?.data?.message) {
        message = error.response.data.message;
      }
      
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      // Call logout API if user is authenticated
      if (state.isAuthenticated) {
        await authAPI.logout();
      }
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear cookies and state regardless of API call result
      clearTokensFromCookies();
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.success('Logged out successfully');
    }
  };

  // Update profile function
  const updateProfile = async (userData) => {
    try {
      const response = await authAPI.updateProfile(userData);
      
      if (response.data?.user) {
        const updatedUser = response.data.user;
        setUserDataInCookies(updatedUser);
        
        dispatch({
          type: AUTH_ACTIONS.UPDATE_USER,
          payload: updatedUser,
        });
        
        toast.success('Profile updated successfully!');
        return { success: true };
      }
    } catch (error) {
      const message = error.response?.data?.error || 'Profile update failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Change password function
  const changePassword = async (currentPassword, newPassword) => {
    try {
      const response = await authAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      
      if (response.data) {
        toast.success('Password changed successfully!');
        return { success: true };
      }
    } catch (error) {
      const message = error.response?.data?.error || 'Password change failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Refresh token function
  const refreshToken = async () => {
    try {
      const refreshToken = Cookies.get(COOKIES.REFRESH_TOKEN);
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }
      
      const response = await authAPI.refreshToken({ refresh_token: refreshToken });
      
      if (response.data?.tokens) {
        const { tokens } = response.data;
        setTokensInCookies(tokens);
        
        dispatch({
          type: AUTH_ACTIONS.SET_TOKENS,
          payload: tokens,
        });
        
        return tokens;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      // If refresh fails, logout user
      logout();
      throw error;
    }
  };

  // Check authentication status on app load
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const accessToken = Cookies.get(COOKIES.ACCESS_TOKEN);
        const userData = Cookies.get(COOKIES.USER_DATA);
        
        if (accessToken && userData) {
          try {
            // Verify token with backend
            const response = await authAPI.verifyToken();
            
            if (response.data?.valid) {
              const user = JSON.parse(userData);
              const tokens = {
                access_token: accessToken,
                refresh_token: Cookies.get(COOKIES.REFRESH_TOKEN),
              };
              
              dispatch({
                type: AUTH_ACTIONS.LOGIN_SUCCESS,
                payload: { user, tokens },
              });
            } else {
              // Token is invalid, clear cookies
              clearTokensFromCookies();
              dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
            }
          } catch (error) {
            // If verification fails, try to refresh token
            try {
              await refreshToken();
            } catch (refreshError) {
              clearTokensFromCookies();
              dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
            }
          }
        } else {
          dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
        }
      } catch (error) {
        console.error('Auth check error:', error);
        dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: false });
      }
    };

    checkAuthStatus();
  }, []);

  // Context value
  const value = {
    ...state,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    refreshToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};