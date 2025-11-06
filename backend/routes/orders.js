const express = require('express');
const { body, validationResult, param } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

// Validation middleware for creating orders
const validateOrder = [
  body('user_id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('Valid product ID is required for each item'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1 for each item'),
  body('shipping_address').trim().isLength({ min: 10, max: 500 }).withMessage('Shipping address is required and must be between 10-500 characters'),
  body('payment_method').isIn(['credit_card', 'debit_card', 'paypal', 'bank_transfer']).withMessage('Invalid payment method')
];

// GET /api/orders - Get all orders (with pagination)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const userId = req.query.user_id;
    const status = req.query.status;

    let whereConditions = [];
    let queryParams = [];
    let paramIndex = 1;

    if (userId) {
      whereConditions.push(`o.user_id = $${paramIndex}`);
      queryParams.push(userId);
      paramIndex++;
    }

    if (status) {
      whereConditions.push(`o.status = $${paramIndex}`);
      queryParams.push(status);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM orders o ${whereClause}`;
    const countResult = await db.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].total);

    // Get orders with user information
    const ordersQuery = `
      SELECT 
        o.id, o.user_id, o.total_amount, o.status, o.shipping_address,
        o.payment_status, o.payment_method, o.created_at, o.updated_at,
        u.first_name, u.last_name, u.email
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    queryParams.push(limit, offset);
    const result = await db.query(ordersQuery, queryParams);

    res.json({
      orders: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id - Get single order with items
router.get('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Order ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    
    // Get order details
    const orderQuery = `
      SELECT 
        o.id, o.user_id, o.total_amount, o.status, o.shipping_address,
        o.payment_status, o.payment_method, o.created_at, o.updated_at,
        u.first_name, u.last_name, u.email, u.phone
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      WHERE o.id = $1
    `;
    
    const orderResult = await db.query(orderQuery, [id]);
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Get order items
    const itemsQuery = `
      SELECT 
        oi.id, oi.product_id, oi.quantity, oi.price,
        p.name as product_name, p.image_url as product_image
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
      ORDER BY oi.id
    `;
    
    const itemsResult = await db.query(itemsQuery, [id]);
    
    const order = orderResult.rows[0];
    order.items = itemsResult.rows;
    
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// POST /api/orders - Create new order
router.post('/', validateOrder, async (req, res) => {
  const client = await db.getClient();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    await client.query('BEGIN');

    const { user_id, items, shipping_address, payment_method } = req.body;
    
    // Validate products and calculate total
    let totalAmount = 0;
    const validatedItems = [];

    for (const item of items) {
      const productQuery = 'SELECT id, name, price, stock_quantity FROM products WHERE id = $1 AND active = true';
      const productResult = await client.query(productQuery, [item.product_id]);
      
      if (productResult.rows.length === 0) {
        throw new Error(`Product with ID ${item.product_id} not found`);
      }

      const product = productResult.rows[0];
      
      if (product.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for product ${product.name}. Available: ${product.stock_quantity}, Requested: ${item.quantity}`);
      }

      const itemTotal = parseFloat(product.price) * item.quantity;
      totalAmount += itemTotal;
      
      validatedItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        price: product.price,
        name: product.name
      });
    }

    // Create order
    const orderQuery = `
      INSERT INTO orders (user_id, total_amount, shipping_address, payment_method, status, payment_status)
      VALUES ($1, $2, $3, $4, 'pending', 'pending')
      RETURNING *
    `;
    
    const orderResult = await client.query(orderQuery, [user_id, totalAmount, shipping_address, payment_method]);
    const order = orderResult.rows[0];

    // Create order items and update stock
    for (const item of validatedItems) {
      // Insert order item
      const itemQuery = `
        INSERT INTO order_items (order_id, product_id, quantity, price)
        VALUES ($1, $2, $3, $4)
      `;
      await client.query(itemQuery, [order.id, item.product_id, item.quantity, item.price]);

      // Update product stock
      const updateStockQuery = `
        UPDATE products 
        SET stock_quantity = stock_quantity - $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
      `;
      await client.query(updateStockQuery, [item.quantity, item.product_id]);
    }

    await client.query('COMMIT');
    
    // Fetch complete order with items
    const completeOrderQuery = `
      SELECT 
        o.id, o.user_id, o.total_amount, o.status, o.shipping_address,
        o.payment_status, o.payment_method, o.created_at,
        u.first_name, u.last_name, u.email
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      WHERE o.id = $1
    `;
    
    const completeOrderResult = await client.query(completeOrderQuery, [order.id]);
    const completeOrder = completeOrderResult.rows[0];
    completeOrder.items = validatedItems;

    res.status(201).json({
      message: 'Order created successfully',
      order: completeOrder
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating order:', error);
    res.status(400).json({ error: error.message || 'Failed to create order' });
  } finally {
    client.release();
  }
});

// PUT /api/orders/:id/status - Update order status
router.put('/:id/status', [
  param('id').isInt({ min: 1 }).withMessage('Order ID must be a positive integer'),
  body('status').isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid order status'),
  body('payment_status').optional().isIn(['pending', 'paid', 'failed', 'refunded']).withMessage('Invalid payment status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { status, payment_status } = req.body;
    
    let updateFields = ['status = $2', 'updated_at = CURRENT_TIMESTAMP'];
    let queryParams = [id, status];
    let paramIndex = 3;

    if (payment_status) {
      updateFields.push(`payment_status = $${paramIndex}`);
      queryParams.push(payment_status);
      paramIndex++;
    }

    const query = `
      UPDATE orders 
      SET ${updateFields.join(', ')}
      WHERE id = $1
      RETURNING *
    `;
    
    const result = await db.query(query, queryParams);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json({
      message: 'Order status updated successfully',
      order: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// GET /api/orders/user/:userId - Get orders for specific user
router.get('/user/:userId', [
  param('userId').isInt({ min: 1 }).withMessage('User ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Get total count
    const countQuery = 'SELECT COUNT(*) as total FROM orders WHERE user_id = $1';
    const countResult = await db.query(countQuery, [userId]);
    const total = parseInt(countResult.rows[0].total);

    // Get user orders
    const ordersQuery = `
      SELECT 
        o.id, o.total_amount, o.status, o.payment_status, 
        o.payment_method, o.created_at, o.updated_at,
        COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id = $1
      GROUP BY o.id, o.total_amount, o.status, o.payment_status, o.payment_method, o.created_at, o.updated_at
      ORDER BY o.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await db.query(ordersQuery, [userId, limit, offset]);

    res.json({
      orders: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching user orders:', error);
    res.status(500).json({ error: 'Failed to fetch user orders' });
  }
});

module.exports = router;