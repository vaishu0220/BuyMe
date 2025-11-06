import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { items, totalItems, totalPrice, clearCart } = useCart();
  const { user } = useAuth();

  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('credit_card');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const cartSubtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      const price = parseFloat(item.product_price || item.price || 0);
      return sum + price * (item.quantity || 1);
    }, 0);
  }, [items]);

  const shippingFee = useMemo(() => (cartSubtotal > 0 ? 0 : 0), [cartSubtotal]);
  const tax = useMemo(() => {
    return cartSubtotal > 0 ? Math.round(cartSubtotal * 0.08 * 100) / 100 : 0; // 8% tax
  }, [cartSubtotal]);
  const grandTotal = useMemo(() => cartSubtotal + shippingFee + tax, [cartSubtotal, shippingFee, tax]);

  const handlePlaceOrder = async () => {
    if (!user?.id) {
      toast.error('You must be logged in to place an order');
      return;
    }
    if (!items.length) {
      toast.error('Your cart is empty');
      return;
    }
    if (!shippingAddress || shippingAddress.length < 10) {
      toast.error('Please enter a valid shipping address (min 10 characters)');
      return;
    }

    try {
      setIsPlacingOrder(true);

      const orderPayload = {
        user_id: user.id,
        shipping_address: shippingAddress,
        payment_method: paymentMethod,
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity || 1,
        })),
      };

      const response = await api.orders.createOrder(orderPayload);

      if (response.data?.order) {
        toast.success('Order placed successfully');
        // Clear cart after placing order
        try { await clearCart(); } catch {}
        // Navigate to orders page
        navigate('/orders');
      } else {
        toast.error('Failed to place order');
      }
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to place order';
      toast.error(message);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
        <Link to="/cart" className="text-blue-600 hover:underline">Back to Cart</Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Shipping Address</h2>
            <textarea
              className="w-full border rounded-md p-3 focus:outline-none focus:ring"
              rows={4}
              placeholder="Enter your full shipping address"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
            />
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Payment Method</h2>
            <div className="space-y-3">
              {['credit_card', 'debit_card', 'paypal', 'bank_transfer'].map((method) => (
                <label key={method} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={paymentMethod === method}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <span className="capitalize">{method.replace('_', ' ')}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div>
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
            <div className="space-y-4">
              <div className="divide-y">
                {items.map((item) => (
                  <div key={`${item.product_id}-${item.id || 'cart'}`} className="py-3 flex items-center gap-3">
                    <img src={item.product_image || item.imageUrl} alt={item.product_name || item.name} className="w-16 h-16 object-cover rounded" />
                    <div className="flex-1">
                      <p className="font-medium">{item.product_name || item.name}</p>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                    <div className="font-medium">${parseFloat(item.product_price || item.price || 0).toFixed(2)}</div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>${cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (8%)</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>${shippingFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total</span>
                  <span>${grandTotal.toFixed(2)}</span>
                </div>
                <button
                  onClick={handlePlaceOrder}
                  disabled={isPlacingOrder || !items.length}
                  className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-md disabled:opacity-50"
                >
                  {isPlacingOrder ? 'Placing Order...' : 'Place Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
