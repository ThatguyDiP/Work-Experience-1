const path = require('path');
const express = require('express');
const crypto = require('crypto')
const { sendToSupport } = require('./support');

if (!process.env.SUBMISSION_SECRET) {
  console.error('SUBMISSION_SECRET is missing. See README ## Running it locally for env key setup.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/submission-token', (req, res) => {
  const issuedAt = Date.now();
  const signature = crypto.createHmac('sha256', process.env.SUBMISSION_SECRET).update(String(issuedAt)).digest('hex');
  res.json({ issuedAt, signature })
});

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

app.post('/contact', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const message = (req.body.message || '').trim();
  const website = (req.body.website || '').trim();
  const issuedAt = req.body.issuedAt || '';
  const signature = req.body.signature || '';

  if (!!website) {
    return res.json({ ok: true });
  }

  const expected = crypto
    .createHmac('sha256', process.env.SUBMISSION_SECRET)
    .update(String(issuedAt))
    .digest('hex');
  if (signature !== expected) {
    return res.json({ ok: true });
  }

  const elapsed = Date.now() - Number(issuedAt);
  if (elapsed < 3000) {
    return res.json({ ok: true });
  }

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Please fill in your name, email and message.' });
  }


  sendToSupport({ name, email, message });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Calico Media site running at http://localhost:${PORT}`);
});
