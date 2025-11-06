import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { cartAPI } from '../services/api';
import toast from 'react-hot-toast';

// Initial state
const initialState = {
  items: [],
  totalItems: 0,
  totalPrice: 0,
  isLoading: false,
  error: null,
};

// Action types
const CART_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_CART: 'SET_CART',
  ADD_ITEM: 'ADD_ITEM',
  UPDATE_ITEM: 'UPDATE_ITEM',
  REMOVE_ITEM: 'REMOVE_ITEM',
  CLEAR_CART: 'CLEAR_CART',
  CALCULATE_TOTALS: 'CALCULATE_TOTALS',
};

// Reducer
const cartReducer = (state, action) => {
  switch (action.type) {
    case CART_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
    case CART_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };
    case CART_ACTIONS.SET_CART:
      // Handle backend response structure
      const cartData = action.payload;
      console.log('SET_CART reducer called with payload:', cartData);
      
      const newState = {
        ...state,
        items: cartData.items || [],
        totalItems: cartData.summary?.item_count || 0,
        totalPrice: parseFloat(cartData.summary?.total || 0),
        isLoading: false,
        error: null,
      };
      
      console.log('SET_CART new state:', newState);
      return newState;
    case CART_ACTIONS.ADD_ITEM:
      const existingItemIndex = state.items.findIndex(
        item => item.product_id === action.payload.product_id
      );
      
      let newItems;
      if (existingItemIndex >= 0) {
        // Update existing item
        newItems = state.items.map((item, index) =>
          index === existingItemIndex
            ? { ...item, quantity: item.quantity + action.payload.quantity }
            : item
        );
      } else {
        // Add new item
        newItems = [...state.items, action.payload];
      }
      
      return {
        ...state,
        items: newItems,
      };
    case CART_ACTIONS.UPDATE_ITEM:
      return {
        ...state,
        items: state.items.map(item =>
          item.product_id === action.payload.product_id
            ? { ...item, quantity: action.payload.quantity }
            : item
        ),
      };
    case CART_ACTIONS.REMOVE_ITEM:
      return {
        ...state,
        items: state.items.filter(item => item.product_id !== action.payload),
      };
    case CART_ACTIONS.CLEAR_CART:
      return {
        ...state,
        items: [],
        totalItems: 0,
        totalPrice: 0,
      };
    case CART_ACTIONS.CALCULATE_TOTALS:
      const totalItems = state.items.reduce((total, item) => total + item.quantity, 0);
      const totalPrice = state.items.reduce(
        (total, item) => total + (item.price * item.quantity),
        0
      );
      
      return {
        ...state,
        totalItems,
        totalPrice: Math.round(totalPrice * 100) / 100, // Round to 2 decimal places
      };
    default:
      return state;
  }
};

// Create context
const CartContext = createContext();

// Local storage key for guest cart
const GUEST_CART_KEY = 'buyme_guest_cart';

// Provider component
export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const { isAuthenticated, user } = useAuth();

  // Helper function to save guest cart to localStorage
  const saveGuestCart = (cartItems) => {
    try {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cartItems));
    } catch (error) {
      console.error('Failed to save guest cart:', error);
    }
  };

  // Helper function to load guest cart from localStorage
  const loadGuestCart = () => {
    try {
      const savedCart = localStorage.getItem(GUEST_CART_KEY);
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (error) {
      console.error('Failed to load guest cart:', error);
      return [];
    }
  };

  // Helper function to clear guest cart from localStorage
  const clearGuestCart = () => {
    try {
      localStorage.removeItem(GUEST_CART_KEY);
    } catch (error) {
      console.error('Failed to clear guest cart:', error);
    }
  };

  // Fetch cart from API (for authenticated users)
  const fetchCart = async () => {
    if (!isAuthenticated || !user) {
      console.log('fetchCart: Not authenticated or no user', { isAuthenticated, user });
      return;
    }

    try {
      console.log('fetchCart: Starting to fetch cart for user:', user.id);
      dispatch({ type: CART_ACTIONS.SET_LOADING, payload: true });
      
      const response = await cartAPI.getCart(user.id);
      console.log('fetchCart: API response:', response.data);
      
      if (response.data) {
        console.log('fetchCart: Setting cart data:', response.data);
        dispatch({
          type: CART_ACTIONS.SET_CART,
          payload: response.data,
        });
      }
    } catch (error) {
      console.error('Failed to fetch cart:', error);
      dispatch({
        type: CART_ACTIONS.SET_ERROR,
        payload: 'Failed to load cart',
      });
    }
  };

  // Add item to cart
  const addToCart = async (product, quantity = 1) => {
    console.log('addToCart called with:', { product, quantity, user, isAuthenticated });
    
    try {
      if (isAuthenticated && user && user.id) {
        console.log('Adding to server cart for user:', user.id);
        // Add to server cart
        const requestData = {
          product_id: product.id,
          quantity,
        };
        console.log('Request data being sent:', requestData);
        console.log('Full API call: cartAPI.addToCart(', user.id, ',', requestData, ')');
        
        const response = await cartAPI.addToCart(user.id, requestData);
        
        console.log('Cart API response:', response.data);
        
        if (response.data) {
          dispatch({
            type: CART_ACTIONS.SET_CART,
            payload: response.data,
          });
          toast.success(`${product.name} added to cart!`);
        }
      } else {
        console.log('Adding to guest cart (not authenticated or no user.id)');
        console.log('isAuthenticated:', isAuthenticated, 'user:', user, 'user.id:', user?.id);
        // Add to guest cart (localStorage)
        const cartItem = {
          product_id: product.id,
          name: product.name,
          price: product.price,
          image_url: product.image_url,
          quantity,
        };
        
        dispatch({
          type: CART_ACTIONS.ADD_ITEM,
          payload: cartItem,
        });
        
        toast.success(`${product.name} added to cart!`);
      }
    } catch (error) {
      console.error('Failed to add to cart:', error);
      const message = error.response?.data?.error || 'Failed to add item to cart';
      toast.error(message);
    }
  };

  // Update item quantity
  const updateQuantity = async (productId, quantity) => {
    if (quantity <= 0) {
      return removeFromCart(productId);
    }

    try {
      if (isAuthenticated && user) {
        // Find the cart item ID for this product
        const cartItem = state.items.find(item => item.product_id === productId);
        if (!cartItem) {
          toast.error('Item not found in cart');
          return;
        }

        // Update server cart using cart item ID
        const response = await cartAPI.updateCartItem(cartItem.id, { quantity });
        
        if (response.data) {
          // Refresh the entire cart after update
          fetchCart();
          toast.success('Cart updated successfully');
        }
      } else {
        // Update guest cart
        dispatch({
          type: CART_ACTIONS.UPDATE_ITEM,
          payload: { product_id: productId, quantity },
        });
      }
    } catch (error) {
      console.error('Failed to update cart item:', error);
      const message = error.response?.data?.error || 'Failed to update item quantity';
      toast.error(message);
    }
  };

  // Remove item from cart
  const removeFromCart = async (productId) => {
    try {
      if (isAuthenticated && user) {
        // Find the cart item ID for this product
        const cartItem = state.items.find(item => item.product_id === productId);
        if (!cartItem) {
          toast.error('Item not found in cart');
          return;
        }

        // Remove from server cart using cart item ID
        const response = await cartAPI.removeFromCart(cartItem.id);
        
        if (response.data) {
          // Refresh the entire cart after removal
          fetchCart();
          toast.success('Item removed from cart');
        }
      } else {
        // Remove from guest cart
        dispatch({
          type: CART_ACTIONS.REMOVE_ITEM,
          payload: productId,
        });
        toast.success('Item removed from cart');
      }
    } catch (error) {
      console.error('Failed to remove from cart:', error);
      const message = error.response?.data?.error || 'Failed to remove item from cart';
      toast.error(message);
    }
  };

  // Clear entire cart
  const clearCart = async () => {
    try {
      if (isAuthenticated && user) {
        // Clear server cart
        await cartAPI.clearCart(user.id);
        
        dispatch({ type: CART_ACTIONS.CLEAR_CART });
        toast.success('Cart cleared');
      } else {
        // Clear guest cart
        dispatch({ type: CART_ACTIONS.CLEAR_CART });
        clearGuestCart();
        toast.success('Cart cleared');
      }
    } catch (error) {
      console.error('Failed to clear cart:', error);
      const message = error.response?.data?.error || 'Failed to clear cart';
      toast.error(message);
    }
  };

  // Sync guest cart with server when user logs in
  const syncGuestCart = async () => {
    if (!isAuthenticated || !user) {
      console.log('syncGuestCart: Not authenticated or no user');
      return;
    }

    try {
      console.log('syncGuestCart: Starting sync for user:', user.id);
      const guestCartItems = loadGuestCart();
      console.log('syncGuestCart: Guest cart items:', guestCartItems);
      
      if (guestCartItems.length > 0) {
        console.log('syncGuestCart: Adding guest cart items to server');
        // Add guest cart items to server
        const response = await cartAPI.bulkAddToCart(user.id, { items: guestCartItems });
        
        if (response.data) {
          console.log('syncGuestCart: Bulk add successful, setting cart data');
          dispatch({
            type: CART_ACTIONS.SET_CART,
            payload: response.data,
          });
          
          // Clear guest cart after sync
          clearGuestCart();
          toast.success('Cart synced successfully!');
        }
      } else {
        console.log('syncGuestCart: No guest cart items, fetching server cart');
        // No guest cart items, just fetch server cart
        fetchCart();
      }
    } catch (error) {
      console.error('Failed to sync guest cart:', error);
      console.log('syncGuestCart: Sync failed, falling back to fetchCart');
      // If sync fails, still fetch the user's cart
      fetchCart();
    }
  };

  // Load cart on component mount and auth changes
  useEffect(() => {
    console.log('CartContext useEffect triggered:', { isAuthenticated, user: user?.id });
    if (isAuthenticated && user) {
      console.log('User is authenticated, syncing guest cart and fetching server cart');
      // User is authenticated, sync guest cart and fetch server cart
      syncGuestCart();
    } else {
      console.log('User not authenticated, loading guest cart from localStorage');
      // User is not authenticated, load guest cart from localStorage
      const guestCartItems = loadGuestCart();
      console.log('Guest cart items loaded:', guestCartItems);
      dispatch({
        type: CART_ACTIONS.SET_CART,
        payload: { items: guestCartItems, total_items: 0, total_price: 0 },
      });
    }
  }, [isAuthenticated, user]);

  // Calculate totals when items change (for guest cart)
  useEffect(() => {
    if (!isAuthenticated) {
      dispatch({ type: CART_ACTIONS.CALCULATE_TOTALS });
      // Save guest cart to localStorage
      saveGuestCart(state.items);
    }
  }, [state.items, isAuthenticated]);

  // Context value
  const value = {
    ...state,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    fetchCart,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

// Custom hook to use cart context
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};