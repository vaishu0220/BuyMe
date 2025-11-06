const { Pool } = require('pg');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'buyme_db',
  user: process.env.DB_USER || 'buyme_user',
  password: process.env.DB_PASSWORD || 'buyme_password',
  
  // Connection pool settings
  max: 5, // Smaller pool for payment service
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  
  // SSL configuration for production
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false,
};

// Create connection pool
const pool = new Pool(dbConfig);

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Test database connection
const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('Payment service database connected at:', result.rows[0].now);
    client.release();
    return true;
  } catch (error) {
    console.error('Payment service database connection error:', error);
    throw error;
  }
};

// Execute query with error handling
const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: result.rowCount });
    return result;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
};

// Get a client from the pool for transactions
const getClient = async () => {
  try {
    const client = await pool.connect();
    return client;
  } catch (error) {
    console.error('Error getting database client:', error);
    throw error;
  }
};

// Graceful shutdown
const end = async () => {
  try {
    await pool.end();
    console.log('Payment service database pool has ended');
  } catch (error) {
    console.error('Error ending database pool:', error);
    throw error;
  }
};

module.exports = {
  query,
  getClient,
  testConnection,
  end,
  pool
};