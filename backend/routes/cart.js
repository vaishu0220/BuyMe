const express = require('express');
const { body, validationResult, param } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

// Validation middleware for cart operations
const validateCartItem = [
  body('user_id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  body('product_id').isInt({ min: 1 }).withMessage('Valid product ID is required'),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99')
];

// GET /api/cart/:userId - Get user's shopping cart
router.get('/:userId', [
  param('userId').isInt({ min: 1 }).withMessage('User ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    
    const query = `
      SELECT 
        sc.id, sc.user_id, sc.product_id, sc.quantity, sc.created_at, sc.updated_at,
        p.name as product_name, p.description as product_description, 
        p.price as product_price, p.image_url as product_image,
        p.stock_quantity as available_stock,
        (sc.quantity * p.price) as item_total
      FROM shopping_cart sc
      JOIN products p ON sc.product_id = p.id
      WHERE sc.user_id = $1 AND p.active = true
      ORDER BY sc.created_at DESC
    `;
    
    const result = await db.query(query, [userId]);
    
    // Calculate cart totals
    const cartItems = result.rows;
    const subtotal = cartItems.reduce((sum, item) => sum + parseFloat(item.item_total), 0);
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    
    res.json({
      user_id: parseInt(userId),
      items: cartItems,
      summary: {
        item_count: itemCount,
        subtotal: subtotal.toFixed(2),
        tax: (subtotal * 0.08).toFixed(2), // 8% tax
        shipping: subtotal > 50 ? '0.00' : '9.99', // Free shipping over $50
        total: (subtotal + (subtotal * 0.08) + (subtotal > 50 ? 0 : 9.99)).toFixed(2)
      }
    });
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// POST /api/cart - Add item to cart
router.post('/', validateCartItem, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { user_id, product_id, quantity } = req.body;
    
    // Check if product exists and is active
    const productCheck = await db.query(
      'SELECT id, name, price, stock_quantity FROM products WHERE id = $1 AND active = true',
      [product_id]
    );
    
    if (productCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found or inactive' });
    }

    const product = productCheck.rows[0];
    
    // Check stock availability
    if (product.stock_quantity < quantity) {
      return res.status(400).json({ 
        error: 'Insufficient stock',
        available: product.stock_quantity,
        requested: quantity
      });
    }

    // Check if item already exists in cart
    const existingItem = await db.query(
      'SELECT id, quantity FROM shopping_cart WHERE user_id = $1 AND product_id = $2',
      [user_id, product_id]
    );

    let result;
    if (existingItem.rows.length > 0) {
      // Update existing item
      const newQuantity = existingItem.rows[0].quantity + quantity;
      
      // Check if new quantity exceeds stock
      if (product.stock_quantity < newQuantity) {
        return res.status(400).json({ 
          error: 'Insufficient stock for updated quantity',
          available: product.stock_quantity,
          current_in_cart: existingItem.rows[0].quantity,
          requested_additional: quantity
        });
      }

      const updateQuery = `
        UPDATE shopping_cart 
        SET quantity = $1, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $2 AND product_id = $3
        RETURNING *
      `;
      result = await db.query(updateQuery, [newQuantity, user_id, product_id]);
    } else {
      // Insert new item
      const insertQuery = `
        INSERT INTO shopping_cart (user_id, product_id, quantity)
        VALUES ($1, $2, $3)
        RETURNING *
      `;
      result = await db.query(insertQuery, [user_id, product_id, quantity]);
    }

    // Get updated cart item with product details
    const cartItemQuery = `
      SELECT 
        sc.id, sc.user_id, sc.product_id, sc.quantity, sc.created_at, sc.updated_at,
        p.name as product_name, p.price as product_price, p.image_url as product_image,
        (sc.quantity * p.price) as item_total
      FROM shopping_cart sc
      JOIN products p ON sc.product_id = p.id
      WHERE sc.id = $1
    `;
    
    const cartItemResult = await db.query(cartItemQuery, [result.rows[0].id]);
    
    res.status(201).json({
      message: existingItem.rows.length > 0 ? 'Cart item updated successfully' : 'Item added to cart successfully',
      item: cartItemResult.rows[0]
    });
  } catch (error) {
    console.error('Error adding to cart:', error);
    if (error.code === '23505') { // Unique constraint violation
      return res.status(400).json({ error: 'Item already in cart' });
    }
    res.status(500).json({ error: 'Failed to add item to cart' });
  }
});

// PUT /api/cart/:id - Update cart item quantity
router.put('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Cart item ID must be a positive integer'),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { quantity } = req.body;
    
    // Get current cart item with product info
    const cartItemQuery = `
      SELECT sc.*, p.stock_quantity, p.name as product_name
      FROM shopping_cart sc
      JOIN products p ON sc.product_id = p.id
      WHERE sc.id = $1 AND p.active = true
    `;
    
    const cartItemResult = await db.query(cartItemQuery, [id]);
    
    if (cartItemResult.rows.length === 0) {
      return res.status(404).json({ error: 'Cart item not found' });
    }

    const cartItem = cartItemResult.rows[0];
    
    // Check stock availability
    if (cartItem.stock_quantity < quantity) {
      return res.status(400).json({ 
        error: 'Insufficient stock',
        available: cartItem.stock_quantity,
        requested: quantity,
        product: cartItem.product_name
      });
    }

    // Update cart item
    const updateQuery = `
      UPDATE shopping_cart 
      SET quantity = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;
    
    const result = await db.query(updateQuery, [quantity, id]);
    
    // Get updated cart item with product details
    const updatedItemQuery = `
      SELECT 
        sc.id, sc.user_id, sc.product_id, sc.quantity, sc.updated_at,
        p.name as product_name, p.price as product_price, p.image_url as product_image,
        (sc.quantity * p.price) as item_total
      FROM shopping_cart sc
      JOIN products p ON sc.product_id = p.id
      WHERE sc.id = $1
    `;
    
    const updatedItemResult = await db.query(updatedItemQuery, [id]);
    
    res.json({
      message: 'Cart item updated successfully',
      item: updatedItemResult.rows[0]
    });
  } catch (error) {
    console.error('Error updating cart item:', error);
    res.status(500).json({ error: 'Failed to update cart item' });
  }
});

// DELETE /api/cart/:id - Remove item from cart
router.delete('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Cart item ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    
    const query = `
      DELETE FROM shopping_cart 
      WHERE id = $1
      RETURNING id, user_id, product_id, quantity
    `;
    
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    
    res.json({
      message: 'Item removed from cart successfully',
      removed_item: result.rows[0]
    });
  } catch (error) {
    console.error('Error removing cart item:', error);
    res.status(500).json({ error: 'Failed to remove cart item' });
  }
});

// DELETE /api/cart/user/:userId - Clear entire cart for user
router.delete('/user/:userId', [
  param('userId').isInt({ min: 1 }).withMessage('User ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    
    const query = `
      DELETE FROM shopping_cart 
      WHERE user_id = $1
      RETURNING COUNT(*) as removed_count
    `;
    
    const result = await db.query(query, [userId]);
    
    res.json({
      message: 'Cart cleared successfully',
      user_id: parseInt(userId),
      items_removed: result.rowCount
    });
  } catch (error) {
    console.error('Error clearing cart:', error);
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

// POST /api/cart/bulk - Add multiple items to cart
router.post('/bulk', [
  body('user_id').isInt({ min: 1 }).withMessage('Valid user ID is required'),
  body('items').isArray({ min: 1 }).withMessage('Items array is required'),
  body('items.*.product_id').isInt({ min: 1 }).withMessage('Valid product ID is required for each item'),
  body('items.*.quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99 for each item')
], async (req, res) => {
  const client = await db.getClient();
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    await client.query('BEGIN');

    const { user_id, items } = req.body;
    const addedItems = [];
    const errors_list = [];

    for (const item of items) {
      try {
        // Check product availability
        const productCheck = await client.query(
          'SELECT id, name, stock_quantity FROM products WHERE id = $1 AND active = true',
          [item.product_id]
        );

        if (productCheck.rows.length === 0) {
          errors_list.push(`Product ${item.product_id} not found or inactive`);
          continue;
        }

        const product = productCheck.rows[0];
        
        if (product.stock_quantity < item.quantity) {
          errors_list.push(`Insufficient stock for product ${product.name}. Available: ${product.stock_quantity}, Requested: ${item.quantity}`);
          continue;
        }

        // Check if item exists in cart
        const existingItem = await client.query(
          'SELECT id, quantity FROM shopping_cart WHERE user_id = $1 AND product_id = $2',
          [user_id, item.product_id]
        );

        if (existingItem.rows.length > 0) {
          // Update existing item
          const newQuantity = existingItem.rows[0].quantity + item.quantity;
          
          if (product.stock_quantity < newQuantity) {
            errors_list.push(`Insufficient stock for updated quantity of product ${product.name}`);
            continue;
          }

          await client.query(
            'UPDATE shopping_cart SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [newQuantity, existingItem.rows[0].id]
          );
          
          addedItems.push({ product_id: item.product_id, quantity: newQuantity, action: 'updated' });
        } else {
          // Insert new item
          await client.query(
            'INSERT INTO shopping_cart (user_id, product_id, quantity) VALUES ($1, $2, $3)',
            [user_id, item.product_id, item.quantity]
          );
          
          addedItems.push({ product_id: item.product_id, quantity: item.quantity, action: 'added' });
        }
      } catch (itemError) {
        errors_list.push(`Error processing product ${item.product_id}: ${itemError.message}`);
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Bulk cart operation completed',
      successful_items: addedItems,
      errors: errors_list,
      summary: {
        total_requested: items.length,
        successful: addedItems.length,
        failed: errors_list.length
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error in bulk cart operation:', error);
    res.status(500).json({ error: 'Failed to process bulk cart operation' });
  } finally {
    client.release();
  }
});

module.exports = router;