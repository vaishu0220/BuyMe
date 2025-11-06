const express = require('express');
const { body, validationResult, param } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

// Validation middleware for categories
const validateCategory = [
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Category name is required and must be less than 100 characters'),
  body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('image_url').optional().isURL().withMessage('Image URL must be valid')
];

// GET /api/categories - Get all categories
router.get('/', async (req, res) => {
  try {
    const includeProductCount = req.query.include_count === 'true';
    
    let query;
    if (includeProductCount) {
      query = `
        SELECT 
          c.id, c.name, c.description, c.image_url, c.created_at,
          COUNT(p.id) as product_count
        FROM categories c
        LEFT JOIN products p ON c.id = p.category_id AND p.active = true
        GROUP BY c.id, c.name, c.description, c.image_url, c.created_at
        ORDER BY c.name
      `;
    } else {
      query = `
        SELECT id, name, description, image_url, created_at
        FROM categories
        ORDER BY name
      `;
    }
    
    const result = await db.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /api/categories/:id - Get single category by ID
router.get('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Category ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    
    const query = `
      SELECT 
        c.id, c.name, c.description, c.image_url, c.created_at,
        COUNT(p.id) as product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id AND p.active = true
      WHERE c.id = $1
      GROUP BY c.id, c.name, c.description, c.image_url, c.created_at
    `;
    
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching category:', error);
    res.status(500).json({ error: 'Failed to fetch category' });
  }
});

// GET /api/categories/:id/products - Get products in a category
router.get('/:id/products', [
  param('id').isInt({ min: 1 }).withMessage('Category ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const offset = (page - 1) * limit;

    // Check if category exists
    const categoryCheck = await db.query('SELECT id, name FROM categories WHERE id = $1', [id]);
    if (categoryCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Get total count of products in category
    const countQuery = 'SELECT COUNT(*) as total FROM products WHERE category_id = $1 AND active = true';
    const countResult = await db.query(countQuery, [id]);
    const total = parseInt(countResult.rows[0].total);

    // Get products in category
    const productsQuery = `
      SELECT 
        id, name, description, price, stock_quantity, image_url, 
        featured, created_at, updated_at
      FROM products
      WHERE category_id = $1 AND active = true
      ORDER BY featured DESC, created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await db.query(productsQuery, [id, limit, offset]);

    res.json({
      category: categoryCheck.rows[0],
      products: result.rows,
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
    console.error('Error fetching category products:', error);
    res.status(500).json({ error: 'Failed to fetch category products' });
  }
});

// POST /api/categories - Create new category
router.post('/', validateCategory, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, image_url } = req.body;
    
    // Check if category name already exists
    const existingCategory = await db.query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1)', [name]);
    if (existingCategory.rows.length > 0) {
      return res.status(400).json({ error: 'Category name already exists' });
    }

    const query = `
      INSERT INTO categories (name, description, image_url)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    
    const result = await db.query(query, [name, description, image_url]);
    
    res.status(201).json({
      message: 'Category created successfully',
      category: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// PUT /api/categories/:id - Update category
router.put('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
  ...validateCategory
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { name, description, image_url } = req.body;
    
    // Check if category name already exists (excluding current category)
    const existingCategory = await db.query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1) AND id != $2', [name, id]);
    if (existingCategory.rows.length > 0) {
      return res.status(400).json({ error: 'Category name already exists' });
    }

    const query = `
      UPDATE categories 
      SET name = $1, description = $2, image_url = $3
      WHERE id = $4
      RETURNING *
    `;
    
    const result = await db.query(query, [name, description, image_url, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.json({
      message: 'Category updated successfully',
      category: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// DELETE /api/categories/:id - Delete category
router.delete('/:id', [
  param('id').isInt({ min: 1 }).withMessage('Category ID must be a positive integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    
    // Check if category has products
    const productCheck = await db.query('SELECT COUNT(*) as count FROM products WHERE category_id = $1 AND active = true', [id]);
    const productCount = parseInt(productCheck.rows[0].count);
    
    if (productCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete category with active products',
        productCount 
      });
    }

    const query = 'DELETE FROM categories WHERE id = $1 RETURNING id, name';
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.json({
      message: 'Category deleted successfully',
      category: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

module.exports = router;