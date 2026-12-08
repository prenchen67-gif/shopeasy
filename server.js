// ShopEasy server: Express + Mongoose
// Env: MONGO_URI, ADMIN_TOKEN

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const DELIVERY = 150;

/* ---------- Models ---------- */
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true },
  emoji: String,
  images: [String],
  price: { type: Number, required: true },
  oldPrice: { type: Number, required: true },
  colors: [String],
  sizes: [String],
  stock: { type: Number, default: 0 },
  sold: { type: Number, default: 0 },
  rating: { type: Number, default: 4.5 },
  description: String,
  flashSaleEnds: Date,
  active: { type: Boolean, default: true },
}, { timestamps: true });
const Product = mongoose.model("Product", productSchema, "se_products");

const voucherSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  title: String,
  type: { type: String, enum: ["percent", "flat", "freedel"], required: true },
  value: Number,
  maxDiscount: Number,
  minOrder: { type: Number, default: 0 },
  startsAt: Date,
  endsAt: Date,
  usageLimit: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
  active: { type: Boolean, default: false },
}, { timestamps: true });
const Voucher = mongoose.model("Voucher", voucherSchema, "se_vouchers");

const orderSchema = new mongoose.Schema({
  orderNo: { type: String, unique: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: String, price: Number, qty: Number, color: String, size: String
  }],
  customer: { name: String, phone: String, district: String, address: String, note: String },
  subtotal: Number,
  discount: Number,
  delivery: Number,
  total: Number,
  voucher: String,

  payment: { type: String, default: "DELIVERY_ADVANCE_COD" },
  paymentMode: { type: String, enum: ["delivery_advance", "full_advance", "free_delivery_cod"], default: "delivery_advance" },
  paymentMethod: { type: String, default: "bkash" },
  senderPhone: { type: String, default: "" },
  trxId: { type: String, default: "" },
  advanceAmount: { type: Number, default: 0 },
  dueAmount: { type: Number, default: 0 },
  paymentVerified: { type: Boolean, default: false },

  status: { type: String, enum: ["pending", "confirmed", "shipped", "delivered", "cancelled"], default: "pending" },
}, { timestamps: true });
const Order = mongoose.model("Order", orderSchema, "se_orders");

/* ---------- Helpers ---------- */
function discountFor(v, subtotal) {
  if (!v || !v.active) return { err: "ভাউচার কোড সঠিক নয়।" };
  const now = new Date();
  if ((v.startsAt && now < v.startsAt) || (v.endsAt && now > v.endsAt)) return { err: "ভাউচারের মেয়াদ নেই।" };
  if (v.usageLimit && v.used >= v.usageLimit) return { err: "ভাউচারের লিমিট শেষ।" };
  if (subtotal < v.minOrder) return { err: `সর্বনিম্ন ৳${v.minOrder} এর অর্ডার লাগবে।` };
  if (v.type === "freedel") return { discount: 0, freeDelivery: true };
  let d = v.type === "percent" ? Math.round(subtotal * v.value / 100) : v.value;
  if (v.maxDiscount) d = Math.min(d, v.maxDiscount);
  return { discount: Math.min(d, subtotal), freeDelivery: false };
}

const admin = (req, res, next) =>
  process.env.ADMIN_TOKEN && req.headers["x-admin-token"] === process.env.ADMIN_TOKEN
    ? next()
    : res.status(401).json({ error: "Unauthorized" });

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(500).json({ error: e.message }));

/* ---------- Public API (website) ---------- */
app.get("/api/products", wrap(async (req, res) => {
  const { category, q, sort } = req.query;
  const f = { active: true };
  if (category) f.category = category;
  if (q) f.name = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const s = sort === "lo" ? { price: 1 } : sort === "hi" ? { price: -1 } : { createdAt: -1 };
  res.json(await Product.find(f).sort(s).limit(100));
}));

app.get("/api/products/:id", wrap(async (req, res) => {
  const p = await Product.findById(req.params.id);
  p ? res.json(p) : res.status(404).json({ error: "পাওয়া যায়নি" });
}));

app.get("/api/vouchers", wrap(async (req, res) => {
  const now = new Date();
  res.json(await Voucher.find({ active: true, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] })
    .select("code title type value minOrder maxDiscount endsAt"));
}));

async function priceCart(items, code) {
  const ids = items.map((i) => i.product);
  const prods = await Product.find({ _id: { $in: ids }, active: true });
  const map = Object.fromEntries(prods.map((p) => [String(p._id), p]));
  const lines = [];
  for (const i of items) {
    const p = map[i.product];
    if (!p) throw new Error("একটি প্রডাক্ট আর পাওয়া যাচ্ছে না।");
    const qty = Math.max(1, parseInt(i.qty) || 1);
    if (p.stock < qty) throw new Error(`"${p.name}" স্টকে পর্যাপ্ত নেই।`);
    lines.push({ product: p._id, name: p.name, price: p.price, qty, color: i.color, size: i.size });
  }
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  let discount = 0, delivery = DELIVERY, voucher = null, msg = null;
  if (code) {
    const v = await Voucher.findOne({ code: code.toUpperCase() });
    const r = discountFor(v, subtotal);
    if (r.err) msg = r.err;
    else { discount = r.discount; if (r.freeDelivery) delivery = 0; voucher = v.code; }
  }
  return { lines, subtotal, discount, delivery, total: subtotal - discount + delivery, voucher, msg };
}

app.post("/api/cart/price", wrap(async (req, res) => {
  try {
    const r = await priceCart(req.body.items || [], req.body.voucher);
    res.json({ subtotal: r.subtotal, discount: r.discount, delivery: r.delivery, total: r.total, voucher: r.voucher, message: r.msg });
  } catch (e) { res.status(400).json({ error: e.message }); }
}));

app.post("/api/orders", wrap(async (req, res) => {
  const { items, customer, voucher, paymentMode, paymentMethod, senderPhone, trxId } = req.body;
  if (!customer?.name || !/^01\d{9}$/.test(customer.phone || "") || !customer.district || (customer.address || "").length < 8)
    return res.status(400).json({ error: "নাম, ১১ ডিজিটের মোবাইল নম্বর, জেলা ও পূর্ণ ঠিকানা দিন।" });

  let r;
  try { r = await priceCart(items || [], voucher); } catch (e) { return res.status(400).json({ error: e.message }); }
  if (!r.lines.length) return res.status(400).json({ error: "কার্ট খালি।" });

  const mode = paymentMode === "full_advance" ? "full_advance" : "delivery_advance";
  let advanceAmount = mode === "full_advance" ? r.total : r.delivery;
  let dueAmount = Math.max(0, r.total - advanceAmount);
  let finalMode = mode;
  let finalMethod = (paymentMethod || "bkash").toLowerCase();

  if (advanceAmount === 0) {
    finalMode = "free_delivery_cod";
    finalMethod = "cod";
  } else {
    if (!["bkash", "nagad", "bank"].includes(finalMethod)) {
      return res.status(400).json({ error: "পেমেন্ট মাধ্যম (বিকাশ / নগদ / ব্যাংক) নির্বাচন করুন।" });
    }
    const cleanSender = String(senderPhone || "").trim();
    const cleanTrx = String(trxId || "").trim();
    if (cleanSender.length < 6 || cleanTrx.length < 4) {
      return res.status(400).json({ error: `অর্ডার কনফার্ম করতে ৳${advanceAmount} পেমেন্ট করে সঠিক প্রেরকের নম্বর/অ্যাকাউন্ট তথ্য ও TrxID/রেফারেন্স দিন।` });
    }
  }

  const orderNo = "SE" + Date.now().toString().slice(-8);
  const paymentSummary = advanceAmount === 0
    ? "COD (Free Delivery)"
    : `${finalMode === "full_advance" ? "Full Advance" : "Delivery Advance + COD"} (${finalMethod.toUpperCase()} | Adv: ৳${advanceAmount}, Due: ৳${dueAmount})`;

  const order = await Order.create({
    orderNo,
    items: r.lines,
    customer,
    subtotal: r.subtotal,
    discount: r.discount,
    delivery: r.delivery,
    total: r.total,
    voucher: r.voucher,
    payment: paymentSummary,
    paymentMode: finalMode,
    paymentMethod: finalMethod,
    senderPhone: advanceAmount > 0 ? String(senderPhone || "").trim() : "",
    trxId: advanceAmount > 0 ? String(trxId || "").trim() : "",
    advanceAmount,
    dueAmount,
    paymentVerified: false,
  });

  await Promise.all(r.lines.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: -l.qty, sold: l.qty } })));
  if (r.voucher) await Voucher.updateOne({ code: r.voucher }, { $inc: { used: 1 } });

  res.status(201).json({
    orderNo: order.orderNo,
    total: order.total,
    advanceAmount: order.advanceAmount,
    dueAmount: order.dueAmount,
  });
}));

/* ---------- Admin API (header: x-admin-token) ---------- */
app.post("/api/admin/products", admin, wrap(async (req, res) => res.status(201).json(await Product.create(req.body))));
app.put("/api/admin/products/:id", admin, wrap(async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true }))));
app.delete("/api/admin/products/:id", admin, wrap(async (req, res) =>
  res.json(await Product.findByIdAndUpdate(req.params.id, { active: false }, { new: true }))));

app.get("/api/admin/vouchers", admin, wrap(async (req, res) => res.json(await Voucher.find().sort({ createdAt: -1 }))));
app.post("/api/admin/vouchers", admin, wrap(async (req, res) => res.status(201).json(await Voucher.create(req.body))));
app.put("/api/admin/vouchers/:id", admin, wrap(async (req, res) =>
  res.json(await Voucher.findByIdAndUpdate(req.params.id, req.body, { new: true }))));
app.delete("/api/admin/vouchers/:id", admin, wrap(async (req, res) =>
  res.json(await Voucher.findByIdAndDelete(req.params.id))));

app.get("/api/admin/orders", admin, wrap(async (req, res) => {
  const f = req.query.status ? { status: req.query.status } : {};
  res.json(await Order.find(f).sort({ createdAt: -1 }).limit(200));
}));

app.patch("/api/admin/orders/:id", admin, wrap(async (req, res) => {
  const upd = {};
  if (req.body.status) upd.status = req.body.status;
  if (typeof req.body.paymentVerified === "boolean") upd.paymentVerified = req.body.paymentVerified;
  res.json(await Order.findByIdAndUpdate(req.params.id, upd, { new: true }));
}));

app.get("/api/admin/check", admin, (req, res) => res.json({ ok: true }));

app.get("/adr", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

/* ---------- Start ---------- */
async function seed() {
  if ((await Voucher.countDocuments()) === 0) {
    await Voucher.insertMany([
      { code: "EASY10", title: "১০% ছাড়", type: "percent", value: 10, maxDiscount: 200, active: false },
      { code: "WELCOME100", title: "৳১০০ ছাড়", type: "flat", value: 100, minOrder: 1000, active: false },
      { code: "FREEDEL", title: "ফ্রি ডেলিভারি", type: "freedel", minOrder: 1500, active: false },
    ]);
  }
}

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    await seed();
    app.listen(process.env.PORT || 3000, () => console.log("ShopEasy running"));
  })
  .catch((e) => { console.error("MongoDB connect failed:", e.message); process.exit(1); });
  
