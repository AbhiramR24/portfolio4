const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const MESSAGES_FILE = path.join(__dirname, 'messages.json');

app.use(express.json());
app.use(express.static(__dirname));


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

app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body || {};

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Please fill in your name, email, and message.' });
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const entry = {
    id: Date.now(),
    name: name.slice(0, 120),
    email: email.slice(0, 160),
    message: message.slice(0, 3000),
    createdAt: new Date().toISOString()
  };

  try {
    let existing = [];
    try {
      const raw = await fs.readFile(MESSAGES_FILE, 'utf8');
      existing = JSON.parse(raw);
    } catch {
      existing = [];
    }

    existing.push(entry);
    await fs.writeFile(MESSAGES_FILE, JSON.stringify(existing, null, 2), 'utf8');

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