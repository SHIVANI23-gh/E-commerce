const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

const app = express();
const PORT = process.env.PORT || 4000;

// =====================
// Middleware
// =====================
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// =====================
// API Routes
// =====================
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// Serve the frontend for any non-API route
app.get('{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// =====================
// Start Server (only when not on Vercel)
// =====================
if (!process.env.VERCEL) {
  const WebSocket = require('ws');
  const server = http.createServer(app);
  const wss = new WebSocket.Server({ server });
  const clients = new Map();

  wss.on('connection', (ws) => {
    console.log('🔌 New WebSocket connection');
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        if (data.type === 'AUTH') {
          clients.set(ws, data.userId);
          console.log(`✅ User ${data.userId} authenticated on WebSocket`);
        }
      } catch (e) {
        console.error('WebSocket message error:', e);
      }
    });
    ws.on('close', () => {
      clients.delete(ws);
      console.log('❌ WebSocket connection closed');
    });
  });

  global.broadcast = (userId, data) => {
    clients.forEach((uid, ws) => {
      if (uid === userId && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
      }
    });
  };

  server.listen(PORT, () => {
    console.log(`
  ╔═══════════════════════════════════════════════╗
  ║   🛒 ShopVerse E-Commerce Server is running!  ║
  ║   📡 http://localhost:${PORT}                    ║
  ║   🔌 WebSocket ready on same port             ║
  ╚═══════════════════════════════════════════════╝
    `);
  });
} else {
  // On Vercel, broadcast is a no-op
  global.broadcast = () => {};
}

// Export for Vercel serverless
module.exports = app;
