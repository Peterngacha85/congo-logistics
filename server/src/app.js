const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const path = require('path');

const { apiLimiter } = require('./middleware/rateLimiters');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const adminAuthRoutes = require('./routes/adminAuth');
const tripRoutes = require('./routes/trips');
const branchRoutes = require('./routes/branches');
const userRoutes = require('./routes/users');
const invoiceRoutes = require('./routes/invoices');
const reportRoutes = require('./routes/reports');
const auditLogRoutes = require('./routes/auditlogs');
const truckRoutes = require('./routes/trucks');
const transporterRoutes = require('./routes/transporters');
const imageRoutes = require('./routes/images');

function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  // Number of proxies in front of the app, so rate limiting sees each visitor's own IP.
  if (isProd) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 2);

  app.use(helmet());
  app.use(
    cors({
      origin: (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(','),
      credentials: true
    })
  );
  app.use(express.json());
  app.use(cookieParser());
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  app.use('/api/v1', apiLimiter, (req, res, next) => {
    // Responses are per-user: never let a CDN or shared cache store them.
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/health', async (req, res) => {
    const dbState = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({
      status: dbState === 'connected' ? 'ok' : 'error',
      timestamp: new Date(),
      uptime: process.uptime(),
      database: dbState
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/admin/auth', adminAuthRoutes);
  app.use('/api/v1/trips', tripRoutes);
  app.use('/api/v1/branches', branchRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/invoices', invoiceRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1/auditlogs', auditLogRoutes);
  app.use('/api/v1/trucks', truckRoutes);
  app.use('/api/v1/transporters', transporterRoutes);
  app.use('/api/v1/images', imageRoutes);

  // In production this server also hosts the built React app, keeping the API
  // same-origin (required by the sameSite: 'strict' auth cookies).
  if (isProd) {
    const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
    app.use(express.static(clientDist));
    app.get(/^\/(?!api\/|assets\/)/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
