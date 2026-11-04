// server.js — ShopEasy backend (Express + MongoDB Atlas) — secured version
require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();

// Render sits behind a proxy: needed so rate limiting sees the real visitor IP
app.set('trust proxy', 1);

// ---------- CONFIG ----------
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI;

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  // No weak default any more. Without an env value a random secret is used
  // (admin must log in again after every restart).
  JWT_SECRET = crypto.randomBytes(48).toString('hex');
  console.warn('WARNING: JWT_SECRET is not set in environment. Set a long random value on Render!');
}

// ---------- MIDDLEWARE ----------
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '64kb' }));
app.use(cors());

const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
app.use('/api/', apiLimiter);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' }
});

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।' }
});

// Static frontend
app.use(express.static(path.join(__dirname, 'public')));

// ---------- DATABASE ----------
if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch(err => console.error('MongoDB connection error:', err));
} else {
  console.warn('WARNING: MONGO_URI environment variable missing!');
}

const adminSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  password_hash: { type: String, required: true }
});

const productSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true },
  sizes: [{ type: String }],
  color: [{ type: String }],
  price: { type: Number, required: true },
  image: { type: String, required: true },
  desc: { type: String }
}, { timestamps: true });

const orderSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  productName: { type: String, required: true },
  price: { type: Number, required: true },
  size: { type: String },
  address: { type: String, required: true },
  txnId: { type: String, required: true },
  phone: { type: String, required: true },
  status: { type: String, default: 'Pending' }
}, { timestamps: true });

const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

// ---------- ADMIN SEED ----------
async function seedAdmin() {
  if (!MONGO_URI) return;
  try {
    await mongoose.connection.asPromise();
    const username = process.env.ADMIN_USERNAME || 'admin';
    const envPass = process.env.ADMIN_PASSWORD;
    const existing = await Admin.findOne({ username });

    if (!existing) {
      const password = envPass || crypto.randomBytes(9).toString('base64url');
      await Admin.create({ username, password_hash: await bcrypt.hash(password, 10) });
      if (envPass) console.log(`Admin '${username}' created.`);
      else console.log(`Admin '${username}' created with TEMP password: ${password}  (set ADMIN_PASSWORD on Render!)`);
    } else if (envPass) {
      // Changing ADMIN_PASSWORD on Render now really changes the login password
      const same = await bcrypt.compare(envPass, existing.password_hash);
      if (!same) {
        existing.password_hash = await bcrypt.hash(envPass, 10);
        await existing.save();
        console.log(`Admin '${username}' password updated from ADMIN_PASSWORD.`);
      }
    }
  } catch (err) {
    console.error('Error seeding admin:', err);
  }
}
seedAdmin();

// ---------- HELPERS ----------
function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    req.admin = jwt.verify(parts[1], JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const normPhone = (v) => clean(v, 20).replace(/[\s-]/g, '').replace(/^\+?88/, '');
const PHONE_RE = /^01[3-9]\d{8}$/;
const TRX_RE = /^[A-Z0-9]{8,14}$/;
const METHODS = ['bKash', 'Nagad'];
const STATUSES = ['Pending', 'Active', 'Completed', 'Cancelled'];

function toList(v, maxItems, maxLen) {
  const arr = Array.isArray(v) ? v : String(v || '').split(',');
  return arr.map(x => clean(x, maxLen)).filter(Boolean).slice(0, maxItems);
}

async function notifyTelegram(o) {
  const token = process.env.TG_TOKEN;
  const chat = process.env.TG_CHAT_ID;
  if (!token || !chat) return;
  const text = [
    `🛒 নতুন অর্ডার! #${String(o._id).slice(-6).toUpperCase()}`,
    `নাম: ${o.customerName}`,
    `ফোন: ${o.phone}`,
    `ঠিকানা: ${o.address}`,
    `প্রডাক্ট: ${o.productName}`,
    `ভ্যারিয়েন্ট: ${o.size}`,
    `ডেলিভারির সময় নিতে হবে: ৳${o.price}`,
    `অগ্রিম ১৫০ টাকা: ${o.txnId}`
  ].join('\n');
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text })
    });
  } catch (e) {
    console.error('Telegram error:', e.message);
  }
}

// ---------- PUBLIC ROUTES ----------
app.get('/api/health', (req, res) => res.json({ ok: true, timestamp: new Date() }));

// Products (public, read only)
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products' });
  }
});

// Place order (public). Price is calculated HERE from the database,
// so the browser can never change it.
app.post('/api/orders', orderLimiter, async (req, res) => {
  try {
    const customerName = clean(req.body.customerName, 80);
    const phone = normPhone(req.body.phone);
    const address = clean(req.body.address, 400);
    const method = clean(req.body.method, 10);
    const trx = clean(req.body.trxId, 20).toUpperCase();
    const sender = normPhone(req.body.senderPhone);
    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];

    if (customerName.length < 2) return res.status(400).json({ error: 'আপনার নাম লিখুন।' });
    if (!PHONE_RE.test(phone)) return res.status(400).json({ error: 'সঠিক মোবাইল নম্বর দিন।' });
    if (address.length < 10) return res.status(400).json({ error: 'সম্পূর্ণ ঠিকানা লিখুন।' });
    if (!METHODS.includes(method)) return res.status(400).json({ error: 'bKash বা Nagad বেছে নিন।' });
    if (!PHONE_RE.test(sender)) return res.status(400).json({ error: 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি সঠিক নয়।' });
    if (!TRX_RE.test(trx)) return res.status(400).json({ error: 'Transaction ID সঠিক নয়।' });
    if (!rawItems.length || rawItems.length > 20) return res.status(400).json({ error: 'কার্ট খালি।' });

    const ids = [...new Set(rawItems.map(i => String(i && i.id)))];
    if (ids.some(id => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ error: 'প্রডাক্ট পাওয়া যায়নি। কার্ট খালি করে আবার চেষ্টা করুন।' });
    }
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map(p => [String(p._id), p]));

    let total = 0;
    const names = [];
    const variants = [];
    for (const it of rawItems) {
      const p = byId.get(String(it.id));
      const qty = parseInt(it.qty, 10);
      if (!p || !(qty >= 1 && qty <= 20)) {
        return res.status(400).json({ error: 'কিছু প্রডাক্ট আর পাওয়া যাচ্ছে না। কার্ট খালি করে আবার চেষ্টা করুন।' });
      }
      const size = clean(it.size, 20);
      const color = clean(it.color, 30);
      if (p.sizes && p.sizes.length && !p.sizes.includes(size)) {
        return res.status(400).json({ error: `"${p.title}" এর সাইজ বেছে নিন।` });
      }
      total += p.price * qty;
      names.push(`${p.title} x${qty}`);
      const parts = [];
      if (size && size !== 'N/A') parts.push('Size: ' + size);
      if (color && color !== 'N/A') parts.push('Color: ' + color);
      variants.push(parts.length ? parts.join(' | ') : 'N/A');
    }

    // Same Transaction ID can't be used for two orders
    const dup = await Order.findOne({ txnId: new RegExp('\\| ' + trx + ' \\|') });
    if (dup) return res.status(409).json({ error: 'এই Transaction ID দিয়ে আগেই অর্ডার করা হয়েছে।' });

    const order = await Order.create({
      customerName,
      productName: names.join(', '),
      price: total,
      size: variants.join(' || '),
      address,
      txnId: `${method} | ${trx} | ${sender}`,
      phone,
      status: 'Pending'
    });

    notifyTelegram(order); // no await: customer doesn't wait for Telegram
    res.json({ success: true, order: { _id: order._id, price: order.price } });
  } catch (err) {
    console.error('Order error:', err);
    res.status(500).json({ error: 'অর্ডার করা যায়নি। একটু পরে আবার চেষ্টা করুন।' });
  }
});

// ---------- ADMIN ROUTES (all need login token) ----------
app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const username = clean(req.body.username, 60);
  const password = String(req.body.password || '');
  if (!username || !password) {
    return res.status(400).json({ error: 'ইউজারনেম ও পাসওয়ার্ড দিন।' });
  }
  try {
    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(401).json({ error: 'ইউজারনেম বা পাসওয়ার্ড ভুল।' });
    const ok = await bcrypt.compare(password, admin.password_hash);
    if (!ok) return res.status(401).json({ error: 'ইউজারনেম বা পাসওয়ার্ড ভুল।' });

    const token = jwt.sign({ id: admin._id, username: admin.username }, JWT_SECRET, { expiresIn: '1d' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Login server error' });
  }
});

app.get('/api/admin/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// kept for backward compatibility, now protected
app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

app.put('/api/orders/:id', authMiddleware, async (req, res) => {
  try {
    const status = clean(req.body.status, 20);
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid order id' });

    const updated = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json({ success: true, order: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

app.post('/api/products', authMiddleware, async (req, res) => {
  try {
    const title = clean(req.body.title, 120);
    const category = clean(req.body.category, 30);
    const image = clean(req.body.image, 500);
    const desc = String(req.body.desc || '').trim().slice(0, 2000);
    const price = Number(req.body.price);

    if (!title || !category || !image || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ message: 'নাম, ক্যাটাগরি, দাম ও ছবির লিংক সঠিকভাবে দিন।' });
    }
    if (!/^https?:\/\//i.test(image)) {
      return res.status(400).json({ message: 'ছবির লিংক http:// বা https:// দিয়ে শুরু হতে হবে।' });
    }

    const product = await Product.create({
      title,
      category,
      sizes: toList(req.body.sizes, 15, 10),
      color: toList(req.body.color, 15, 30),
      price,
      image,
      desc
    });
    res.status(201).json({ message: 'Product successfully added!', product });
  } catch (error) {
    console.error('Add product error:', error);
    res.status(500).json({ message: 'Error adding product' });
  }
});

// Unknown API paths -> JSON 404
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Fallback HTML route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));

app.listen(PORT, () => {
  console.log(`ShopEasy backend running on port ${PORT}`);
});
