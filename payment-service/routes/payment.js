const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const db = require('../config/database');

const router = express.Router();

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// Simulate payment processing delay
const simulateProcessingDelay = () => {
  return new Promise(resolve => {
    const delay = Math.random() * 2000 + 1000; // 1-3 seconds
    setTimeout(resolve, delay);
  });
};

// Simulate payment gateway responses
const simulatePaymentGateway = (amount, paymentMethod) => {
  // Simulate different scenarios based on amount or card number
  const random = Math.random();
  
  // Test card numbers for different scenarios
  if (paymentMethod.cardNumber === '4000000000000002') {
    return { success: false, error: 'Card declined', code: 'CARD_DECLINED' };
  }
  
  if (paymentMethod.cardNumber === '4000000000000119') {
    return { success: false, error: 'Processing error', code: 'PROCESSING_ERROR' };
  }
  
  if (amount > 10000) { // Amounts over $100
    if (random < 0.1) { // 10% failure rate for high amounts
      return { success: false, error: 'Insufficient funds', code: 'INSUFFICIENT_FUNDS' };
    }
  }
  
  if (random < 0.05) { // 5% general failure rate
    return { success: false, error: 'Network error', code: 'NETWORK_ERROR' };
  }
  
  // Success case
  return {
    success: true,
    transactionId: `txn_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
    authCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
    processorResponse: 'Approved'
  };
};

// Get available payment methods
router.get('/methods', async (req, res) => {
  try {
    const paymentMethods = [
      {
        id: 'credit_card',
        name: 'Credit Card',
        types: ['visa', 'mastercard', 'amex', 'discover'],
        fees: {
          percentage: 2.9,
          fixed: 30 // cents
        }
      },
      {
        id: 'debit_card',
        name: 'Debit Card',
        types: ['visa', 'mastercard'],
        fees: {
          percentage: 1.5,
          fixed: 25 // cents
        }
      },
      {
        id: 'paypal',
        name: 'PayPal',
        fees: {
          percentage: 3.49,
          fixed: 49 // cents
        }
      },
      {
        id: 'apple_pay',
        name: 'Apple Pay',
        fees: {
          percentage: 2.9,
          fixed: 30 // cents
        }
      },
      {
        id: 'google_pay',
        name: 'Google Pay',
        fees: {
          percentage: 2.9,
          fixed: 30 // cents
        }
      }
    ];

    res.json({
      success: true,
      methods: paymentMethods
    });
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    res.status(500).json({
      error: 'Failed to fetch payment methods'
    });
  }
});

// Process payment
router.post('/process', [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('currency').isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('paymentMethod.type').isIn(['credit_card', 'debit_card', 'paypal', 'apple_pay', 'google_pay']).withMessage('Invalid payment method'),
  body('paymentMethod.cardNumber').optional().isLength({ min: 13, max: 19 }).withMessage('Invalid card number'),
  body('paymentMethod.expiryMonth').optional().isInt({ min: 1, max: 12 }).withMessage('Invalid expiry month'),
  body('paymentMethod.expiryYear').optional().isInt({ min: new Date().getFullYear() }).withMessage('Invalid expiry year'),
  body('paymentMethod.cvv').optional().isLength({ min: 3, max: 4 }).withMessage('Invalid CVV'),
  body('orderId').isUUID().withMessage('Invalid order ID'),
  body('customerId').optional().isUUID().withMessage('Invalid customer ID'),
  body('billingAddress.country').isLength({ min: 2, max: 2 }).withMessage('Country must be 2 characters'),
  body('billingAddress.postalCode').notEmpty().withMessage('Postal code is required')
], handleValidationErrors, async (req, res) => {
  const client = await db.getClient();
  
  try {
    await client.query('BEGIN');
    
    const {
      amount,
      currency,
      paymentMethod,
      orderId,
      customerId,
      billingAddress,
      description
    } = req.body;

    // Create payment record
    const paymentId = uuidv4();
    const createdAt = new Date();

    await client.query(`
      INSERT INTO payments (
        id, order_id, customer_id, amount, currency, 
        payment_method_type, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      paymentId,
      orderId,
      customerId,
      amount,
      currency,
      paymentMethod.type,
      'processing',
      createdAt,
      createdAt
    ]);

    // Simulate processing delay
    await simulateProcessingDelay();

    // Simulate payment gateway
    const gatewayResponse = simulatePaymentGateway(amount * 100, paymentMethod); // Convert to cents

    let status, transactionId, authCode, errorCode, errorMessage;

    if (gatewayResponse.success) {
      status = 'completed';
      transactionId = gatewayResponse.transactionId;
      authCode = gatewayResponse.authCode;
    } else {
      status = 'failed';
      errorCode = gatewayResponse.code;
      errorMessage = gatewayResponse.error;
    }

    // Update payment record
    await client.query(`
      UPDATE payments 
      SET status = $1, transaction_id = $2, auth_code = $3, 
          error_code = $4, error_message = $5, updated_at = $6
      WHERE id = $7
    `, [
      status,
      transactionId,
      authCode,
      errorCode,
      errorMessage,
      new Date(),
      paymentId
    ]);

    // Create payment log
    await client.query(`
      INSERT INTO payment_logs (
        id, payment_id, action, status, details, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      uuidv4(),
      paymentId,
      'process_payment',
      status,
      JSON.stringify({
        gateway_response: gatewayResponse,
        billing_address: billingAddress,
        description
      }),
      new Date()
    ]);

    await client.query('COMMIT');

    if (gatewayResponse.success) {
      res.json({
        success: true,
        paymentId,
        transactionId,
        authCode,
        status: 'completed',
        amount,
        currency,
        processedAt: new Date().toISOString()
      });
    } else {
      res.status(400).json({
        success: false,
        paymentId,
        status: 'failed',
        error: errorMessage,
        errorCode,
        amount,
        currency
      });
    }

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Payment processing error:', error);
    res.status(500).json({
      error: 'Payment processing failed',
      details: process.env.NODE_ENV !== 'production' ? error.message : undefined
    });
  } finally {
    client.release();
  }
});

// Validate payment
router.get('/validate/:paymentId', [
  param('paymentId').isUUID().withMessage('Invalid payment ID')
], handleValidationErrors, async (req, res) => {
  try {
    const { paymentId } = req.params;

    const result = await db.query(`
      SELECT 
        id, order_id, customer_id, amount, currency,
        payment_method_type, status, transaction_id, auth_code,
        error_code, error_message, created_at, updated_at
      FROM payments 
      WHERE id = $1
    `, [paymentId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Payment not found'
      });
    }

    const payment = result.rows[0];

    res.json({
      success: true,
      payment: {
        id: payment.id,
        orderId: payment.order_id,
        customerId: payment.customer_id,
        amount: parseFloat(payment.amount),
        currency: payment.currency,
        paymentMethodType: payment.payment_method_type,
        status: payment.status,
        transactionId: payment.transaction_id,
        authCode: payment.auth_code,
        errorCode: payment.error_code,
        errorMessage: payment.error_message,
        createdAt: payment.created_at,
        updatedAt: payment.updated_at
      }
    });

  } catch (error) {
    console.error('Payment validation error:', error);
    res.status(500).json({
      error: 'Failed to validate payment'
    });
  }
});

// Process refund
router.post('/refund/:paymentId', [
  param('paymentId').isUUID().withMessage('Invalid payment ID'),
  body('amount').optional().isFloat({ min: 0.01 }).withMessage('Refund amount must be greater than 0'),
  body('reason').notEmpty().withMessage('Refund reason is required')
], handleValidationErrors, async (req, res) => {
  const client = await db.getClient();
  
  try {
    await client.query('BEGIN');
    
    const { paymentId } = req.params;
    const { amount: refundAmount, reason } = req.body;

    // Get original payment
    const paymentResult = await client.query(`
      SELECT * FROM payments WHERE id = $1 AND status = 'completed'
    `, [paymentId]);

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Payment not found or not eligible for refund'
      });
    }

    const payment = paymentResult.rows[0];
    const originalAmount = parseFloat(payment.amount);
    const finalRefundAmount = refundAmount || originalAmount;

    if (finalRefundAmount > originalAmount) {
      return res.status(400).json({
        error: 'Refund amount cannot exceed original payment amount'
      });
    }

    // Check existing refunds
    const refundResult = await client.query(`
      SELECT COALESCE(SUM(amount), 0) as total_refunded 
      FROM refunds 
      WHERE payment_id = $1 AND status = 'completed'
    `, [paymentId]);

    const totalRefunded = parseFloat(refundResult.rows[0].total_refunded);
    
    if (totalRefunded + finalRefundAmount > originalAmount) {
      return res.status(400).json({
        error: 'Total refund amount would exceed original payment amount'
      });
    }

    // Create refund record
    const refundId = uuidv4();
    const refundTransactionId = `ref_${uuidv4().replace(/-/g, '').substring(0, 16)}`;

    await client.query(`
      INSERT INTO refunds (
        id, payment_id, amount, currency, transaction_id,
        reason, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      refundId,
      paymentId,
      finalRefundAmount,
      payment.currency,
      refundTransactionId,
      reason,
      'completed',
      new Date(),
      new Date()
    ]);

    // Create refund log
    await client.query(`
      INSERT INTO payment_logs (
        id, payment_id, action, status, details, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      uuidv4(),
      paymentId,
      'process_refund',
      'completed',
      JSON.stringify({
        refund_id: refundId,
        amount: finalRefundAmount,
        reason
      }),
      new Date()
    ]);

    await client.query('COMMIT');

    res.json({
      success: true,
      refundId,
      transactionId: refundTransactionId,
      amount: finalRefundAmount,
      currency: payment.currency,
      status: 'completed',
      processedAt: new Date().toISOString()
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Refund processing error:', error);
    res.status(500).json({
      error: 'Refund processing failed',
      details: process.env.NODE_ENV !== 'production' ? error.message : undefined
    });
  } finally {
    client.release();
  }
});

// Get payment history for a customer
router.get('/history/:customerId', [
  param('customerId').isUUID().withMessage('Invalid customer ID')
], handleValidationErrors, async (req, res) => {
  try {
    const { customerId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const offset = (page - 1) * limit;

    const result = await db.query(`
      SELECT 
        p.id, p.order_id, p.amount, p.currency,
        p.payment_method_type, p.status, p.transaction_id,
        p.created_at, p.updated_at,
        COALESCE(SUM(r.amount), 0) as refunded_amount
      FROM payments p
      LEFT JOIN refunds r ON p.id = r.payment_id AND r.status = 'completed'
      WHERE p.customer_id = $1
      GROUP BY p.id, p.order_id, p.amount, p.currency, p.payment_method_type, 
               p.status, p.transaction_id, p.created_at, p.updated_at
      ORDER BY p.created_at DESC
      LIMIT $2 OFFSET $3
    `, [customerId, limit, offset]);

    const countResult = await db.query(`
      SELECT COUNT(*) FROM payments WHERE customer_id = $1
    `, [customerId]);

    const totalPayments = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalPayments / limit);

    res.json({
      success: true,
      payments: result.rows.map(payment => ({
        id: payment.id,
        orderId: payment.order_id,
        amount: parseFloat(payment.amount),
        currency: payment.currency,
        paymentMethodType: payment.payment_method_type,
        status: payment.status,
        transactionId: payment.transaction_id,
        refundedAmount: parseFloat(payment.refunded_amount),
        createdAt: payment.created_at,
        updatedAt: payment.updated_at
      })),
      pagination: {
        currentPage: page,
        totalPages,
        totalPayments,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Payment history error:', error);
    res.status(500).json({
      error: 'Failed to fetch payment history'
    });
  }
});

module.exports = router;