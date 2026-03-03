"use strict";

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dns = require("dns");

// Set DNS servers to use Google DNS (helps with Windows DNS issues)
dns.setServers(['8.8.8.8', '8.8.4.4']);

const authRoutes = require("./routes/auth");
const agoraRoutes = require("./routes/agora");

const app = express();

// Basic middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Auth routes
app.use("/api/auth", authRoutes);

// Agora token (certificate stays on server)
app.use("/api/agora", agoraRoutes);

// MongoDB connection & server start
const PORT = process.env.PORT || 5000;
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("DATABASE_URL is not defined in .env");
  process.exit(1);
}

// Helper function to convert SRV connection string to standard format if needed
function getConnectionString(url) {
  // If it's already a standard connection string, return as is
  if (url && !url.startsWith('mongodb+srv://')) {
    return url;
  }
  
  // For SRV connections, add options to help with DNS issues
  if (url && url.startsWith('mongodb+srv://')) {
    // Add connection options to the URL
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}retryWrites=true&w=majority`;
  }
  
  return url;
}

// Connection options with retry logic
const connectOptions = {
  serverSelectionTimeoutMS: 15000, // 15 second timeout
  socketTimeoutMS: 45000,
  family: 4, // Force IPv4 to avoid IPv6 DNS issues
  retryWrites: true,
  maxPoolSize: 10,
};

// Try connecting with retry
let retryCount = 0;
const maxRetries = 3;

function connectWithRetry() {
  mongoose
    .connect(getConnectionString(DATABASE_URL), connectOptions)
    .then(() => {
      console.log("Connected to MongoDB");
      app.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
      });
    })
    .catch((err) => {
      retryCount++;
      console.error(`MongoDB connection error (attempt ${retryCount}/${maxRetries}):`, err.message);
      
      if (retryCount < maxRetries && (err.code === 'ECONNREFUSED' || err.syscall === 'querySrv')) {
        console.log(`Retrying connection in 2 seconds...`);
        setTimeout(connectWithRetry, 2000);
        return;
      }
      
      console.error("\nTroubleshooting:");
      if (err.code === 'ECONNREFUSED' || err.syscall === 'querySrv') {
        console.error("DNS resolution failed. Solutions:");
        console.error("1. BEST FIX: Use standard connection string (non-SRV) from MongoDB Atlas:");
        console.error("   - Go to Atlas → Connect → Connect your application");
        console.error("   - Click 'Edit' and select 'Standard connection string'");
        console.error("   - Replace mongodb+srv:// with mongodb:// in your .env");
        console.error("2. Check Windows DNS settings:");
        console.error("   - Run: ipconfig /flushdns");
        console.error("3. Temporarily disable VPN/proxy");
        console.error("4. Check Windows Firewall isn't blocking DNS (port 53)");
      }
      process.exit(1);
    });
}

connectWithRetry();
