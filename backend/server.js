const express = require('express');
const cors = require('cors');
const path = require('path');

// Force reload environment variables
delete require.cache[require.resolve('dotenv')];
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://powerlink-pro.vercel.app',
  process.env.FRONTEND_URL || 'http://localhost:3000',
];

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Check if origin is in allowedOrigins
    const isAllowed = allowedOrigins.includes(origin) || 
                     allowedOrigins.some(allowed => origin.includes(allowed));
    
    if (!isAllowed) {
      console.warn(`CORS blocked origin: ${origin}`);
      // For development/debugging, we can allow it anyway
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({
  verify: (req, res, buf) => {
    try {
      // capture raw body only for the Chapa webhook route so we can verify HMAC signatures
      if (req.originalUrl && req.originalUrl.startsWith('/api/payments/chapa/webhook')) {
        req.rawBody = buf;
      }
    } catch (e) {
      // noop
    }
  }
}));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Test database connection
const pool = require('./config/database');

// Test route
app.get('/api/test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({
      message: 'Database connected successfully!',
      timestamp: result.rows[0].now
    });
  } catch (error) {
    res.status(500).json({
      error: 'Database connection failed',
      details: error.message
    });
  }
});

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'PowerLink Ethiopia API Server',
    status: 'running',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      test: '/api/test',
      auth: '/api/auth',
      announcements: '/api/announcements',
      users: '/api/users',
      outages: '/api/outages',
      serviceRequests: '/api/service-requests',
      uploads: '/api/uploads',
      payments: '/api/payments'
    }
  });
});

// Health check endpoint for Render
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Server is running' });
});

// Handle preflight requests
app.options('*', cors());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/users', require('./routes/users'));
app.use('/api/outages', require('./routes/outages'));
app.use('/api/service-requests', require('./routes/service-requests'));
app.use('/api/new-connections', require('./routes/new-connections'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/notifications', require('./routes/notifications'));

// Server-Sent Events endpoint for service-requests (supervisor clients can subscribe)
const sse = require('./sse');
app.get('/api/events/service-requests', (req, res) => sse.addClient(req, res));
// SSE endpoint for chat events
app.get('/api/events/chat', (req, res) => sse.addClient(req, res));
// SSE endpoint for notifications
app.get('/api/events/notifications', (req, res) => sse.addClient(req, res));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
