import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const OrdersPage = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 10 });

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user?.id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await api.orders.getUserOrders(user.id, { page, limit: 10 });
        const data = res.data;
        setOrders(data.orders || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: (data.orders || []).length, limit: 10 });
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load orders');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user?.id, page]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Your Orders</h1>
        <button
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded"
          onClick={() => setPage(1)}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {loading && (
        <div className="text-center py-12 text-gray-600">Loading orders...</div>
      )}

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded mb-6">{error}</div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="text-center py-12 text-gray-600">No orders yet. Place your first order from the checkout page.</div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="bg-white shadow rounded-lg divide-y">
          {orders.map((order) => (
            <div key={order.id} className="p-6 flex items-start gap-6">
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-lg font-semibold">Order #{order.id}</p>
                    <p className="text-sm text-gray-600">Placed on {new Date(order.created_at || order.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block px-3 py-1 rounded-full text-sm bg-gray-100">{order.status}</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Items</p>
                    <p className="font-medium">{order.item_count || order.itemCount || 0}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total</p>
                    <p className="font-medium">${parseFloat(order.total_amount || order.totalAmount || 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment</p>
                    <p className="font-medium capitalize">{order.payment_method || 'unknown'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment Status</p>
                    <p className="font-medium capitalize">{order.payment_status || 'pending'}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            className="px-3 py-2 bg-gray-100 rounded disabled:opacity-50"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">Page {pagination.page} of {pagination.pages}</span>
          <button
            className="px-3 py-2 bg-gray-100 rounded disabled:opacity-50"
            onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
            disabled={page >= pagination.pages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
