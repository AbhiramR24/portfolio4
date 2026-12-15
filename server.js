const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MESSAGES_FILE = path.join(__dirname, 'messages.json');

app.use(express.json({ limit: '10kb'}));


const PUBLIC_PATHS = new Set(['/', '/index.html', '/style.css', '/script.js']);
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return next();

  const normalized = path.posix.normalize(req.path);
  const isAllowedStatic =
    PUBLIC_PATHS.has(normalized) || normalized.startsWith('/assets/');

  if (!isAllowedStatic) {
    return res.status(403).send('Forbidden');
  }
  next();
});

app.use(express.static(__dirname, { dotfiles: 'ignore' }));

const rateBucket = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

function contactRateLimiter(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateBucket.get(ip);

  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }

  if (entry.count >= RATE_MAX_REQUESTS) {
    return res.status(429).json({
      error: 'Too many messages sent. Please wait 15 minutes and try again.'
    });
  }

  entry.count += 1;
  next();
}

let writeQueue = Promise.resolve();

function appendMessage(entry) {
  writeQueue = writeQueue.then(async () => {
    let existing = [];
    try {
      const raw = await fs.readFile(MESSAGES_FILE, 'utf8');
      existing = JSON.parse(raw);
      if (!Array.isArray(existing)) existing = [];
    } catch {
      existing = [];
    }

    existing.push(entry);
    await fs.writeFile(MESSAGES_FILE, JSON.stringify(existing, null, 2), 'utf8');
  });

  return writeQueue;
}

const transporter =
  process.env.SMTP_USER && process.env.SMTP_PASS
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      })
    : null;

app.post('/api/contact',contactRateLimiter, async (req, res) => {
  const { name, email, message } = req.body || {};

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof message !== 'string'
  ) {
    return res.status(400).json({ error: 'Invalid input format.' });
  }

  const cleanName = name.replace(/[\r\n]+/g, ' ').trim();
  const cleanEmail = email.replace(/[\r\n]+/g, '').trim();
  const cleanMessage = message.trim();

  if (!cleanName || !cleanEmail || !cleanMessage) {
    return res.status(400).json({ error: 'Please fill in your name, email, and message.' });
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const entry = {
    id: Date.now(),
    name: cleanName.slice(0, 120),
    email: cleanEmail.slice(0, 160),
    message: cleanMessage.slice(0, 3000),
    createdAt: new Date().toISOString()
  };

  try {
    await appendMessage(entry);
    
    if (transporter) {
        await transporter.sendMail({
          from: `"Portfolio Contact" <${process.env.SMTP_USER}>`,
          to: process.env.RECEIVER_EMAIL || 'abvalath@gmail.com',
          replyTo: entry.email,
          subject: `New Portfolio Inquiry from ${entry.name}`,
          text: `Name: ${entry.name}\nEmail: ${entry.email}\n\n${entry.message}`
        });
    }
      
    return res.status(200).json({
      ok: true,
      message: 'Message received — Abhiram will get back to you soon!'
    });
  } catch (err) {
    console.error('Contact API error:', err);
    return res.status(500).json({ error: 'Server error while saving your message.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Portfolio server running at http://localhost:${PORT}`);
});