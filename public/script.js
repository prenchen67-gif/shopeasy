/* ==========================================================
   ShopEasy - script.js  (index.html: products, sheet, cart)
   ========================================================== */
(function () {
    'use strict';

    const API_BASE = window.location.origin;
    const CART_KEY = 'shopeasy-cart';
    const BUY_KEY = 'shopeasy-buynow';
    const FALLBACK_IMG = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80';

    const state = {
        products: [],
        category: 'all',
        selected: null,
        qty: 1,
        size: '',
        color: '',
        cart: loadCart()
    };

    const $ = (id) => document.getElementById(id);
    const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
    const money = (n) => '৳' + bn(Number(n) || 0);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
    const pid = (p) => String(p._id || p.id);

    /* ---------- Storage ---------- */
    function loadCart() {
        try {
            const data = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
            return Array.isArray(data) ? data.filter((i) => i && i.id != null && Number(i.qty) > 0) : [];
        } catch (e) { return []; }
    }
    function saveCart() {
        try { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch (e) { /* ignore */ }
        updateCartCount();
    }
    function updateCartCount() {
        $('cartCount').textContent = bn(state.cart.reduce((sum, i) => sum + Number(i.qty), 0));
    }

    /* ---------- Toast ---------- */
    let toastTimer;
    function toast(msg) {
        const t = $('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
    }

    /* ---------- Status box ---------- */
    function showStatus(html, isError) {
        const box = $('statusBox');
        box.innerHTML = html;
        box.className = 'status-box' + (isError ? ' error' : '');
        box.hidden = false;
    }
    function hideStatus() { $('statusBox').hidden = true; }

    /* ---------- Products ---------- */
    async function fetchProducts() {
        $('productsGrid').innerHTML = '<div class="empty-box">প্রডাক্ট লোড হচ্ছে…</div>';
        const slowTimer = setTimeout(() => {
            showStatus('সার্ভার চালু হচ্ছে, কয়েক সেকেন্ড অপেক্ষা করুন…', false);
        }, 4000);
        try {
            const res = await fetch(`${API_BASE}/api/products`);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            state.products = Array.isArray(data) ? data : [];
            hideStatus();
            renderProducts();
        } catch (err) {
            console.error('Product fetch failed:', err);
            $('productsGrid').innerHTML = '';
            showStatus('প্রডাক্ট লোড করা যায়নি। <button type="button" id="retryBtn">আবার চেষ্টা করুন</button>', true);
            const retry = $('retryBtn');
            if (retry) retry.addEventListener('click', () => { hideStatus(); fetchProducts(); });
        } finally {
            clearTimeout(slowTimer);
        }
    }

    function getSizes(p) {
        return Array.isArray(p.sizes) ? p.sizes.map((s) => String(s).trim()).filter(Boolean) : [];
    }
    function getColors(p) {
        if (!p.color) return [];
        const arr = Array.isArray(p.color) ? p.color : String(p.color).split(',');
        return arr.map((c) => String(c).trim()).filter(Boolean);
    }
    const hasOptions = (p) => getSizes(p).length > 0 || getColors(p).length > 0;

    function renderProducts() {
        const grid = $('productsGrid');
        const list = state.category === 'all'
            ? state.products
            : state.products.filter((p) => String(p.category || '').toLowerCase() === state.category);

        if (!list.length) {
            grid.innerHTML = '<div class="empty-box">এই ক্যাটাগরিতে এখন কোনো প্রডাক্ট নেই।</div>';
            return;
        }

        grid.innerHTML = list.map((p) => `
            <div class="product-card" data-id="${esc(pid(p))}" role="button" tabindex="0" aria-label="${esc(p.title)}">
                <img class="product-img" src="${esc(p.image || FALLBACK_IMG)}" alt="${esc(p.title)}" loading="lazy">
                <div class="product-info">
                    <div class="product-title">${esc(p.title)}</div>
                    <div class="product-price">${money(p.price)}</div>
                    <button class="add-cart-small" type="button" data-add="${esc(pid(p))}">কার্টে যোগ</button>
                </div>
            </div>
        `).join('');
    }

    /* ---------- Bottom sheet ---------- */
    let lastFocus = null;

    function openOverlay() {
        $('overlay').classList.add('show');
        document.body.classList.add('no-scroll');
    }
    function closeOverlay() {
        $('overlay').classList.remove('show');
        document.body.classList.remove('no-scroll');
    }

    function renderChips(groupId, chipsId, values, current) {
        const group = $(groupId);
        if (!values.length) { group.hidden = true; return; }
        group.hidden = false;
        $(chipsId).innerHTML = values.map((v) =>
            `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${v === current}">${esc(v)}</button>`
        ).join('');
    }

    function bindChips(chipsId, key) {
        $(chipsId).addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            state[key] = btn.dataset.v;
            $(chipsId).querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === btn)));
        });
    }

    function updateSheetTotal() {
        $('qtyValue').textContent = bn(state.qty);
        $('sheetTotal').textContent = 'মোট ' + money(Number(state.selected.price) * state.qty);
    }

    function openSheet(id) {
        const p = state.products.find((x) => pid(x) === String(id));
        if (!p) return;
        state.selected = p;
        state.qty = 1;
        const sizes = getSizes(p);
        const colors = getColors(p);
        state.size = sizes[0] || '';
        state.color = colors[0] || '';

        $('sheetImg').src = p.image || FALLBACK_IMG;
        $('sheetImg').alt = p.title || '';
        $('sheetTitle').textContent = p.title || '';
        $('sheetPrice').textContent = money(p.price);
        $('sheetDesc').textContent = p.desc || '';
        $('sheetDesc').hidden = !p.desc;
        renderChips('sizeGroup', 'sizeChips', sizes, state.size);
        renderChips('colorGroup', 'colorChips', colors, state.color);
        updateSheetTotal();

        lastFocus = document.activeElement;
        $('sheet').classList.add('open');
        openOverlay();
        $('sheetClose').focus();
    }

    function closeSheet() {
        $('sheet').classList.remove('open');
        if (!$('cartDrawer').classList.contains('open')) closeOverlay();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    /* ---------- Cart ---------- */
    const itemKey = (i) => [i.id, i.size || '', i.color || ''].join('|');

    function addToCart(p, size, color, qty) {
        const item = {
            id: pid(p), title: p.title, price: Number(p.price), image: p.image || '',
            size: size || '', color: color || '', qty: qty
        };
        const existing = state.cart.find((i) => itemKey(i) === itemKey(item));
        if (existing) existing.qty += qty; else state.cart.push(item);
        saveCart();
        toast('কার্টে যোগ হয়েছে ✓');
    }

    function variantText(i) {
        return [i.size, i.color].filter((v) => v && v !== 'N/A').join(' / ');
    }

    function renderCart() {
        const box = $('cartItems');
        const btn = $('checkoutBtn');
        if (!state.cart.length) {
            box.innerHTML = '<div class="cart-empty">আপনার কার্ট খালি</div>';
            $('cartTotal').textContent = money(0);
            btn.disabled = true;
            return;
        }
        btn.disabled = false;
        let total = 0;
        box.innerHTML = state.cart.map((i, idx) => {
            total += Number(i.price) * Number(i.qty);
            const v = variantText(i);
            return `
                <div class="cart-item">
                    <img src="${esc(i.image || FALLBACK_IMG)}" alt="">
                    <div>
                        <div class="cart-item-title">${esc(i.title)}</div>
                        ${v ? `<div class="cart-item-var">${esc(v)}</div>` : ''}
                        <div class="cart-item-row">
                            <div class="qty">
                                <button type="button" data-act="dec" data-i="${idx}" aria-label="কমান">&minus;</button>
                                <span>${bn(i.qty)}</span>
                                <button type="button" data-act="inc" data-i="${idx}" aria-label="বাড়ান">+</button>
                            </div>
                            <div class="cart-item-price">${money(Number(i.price) * Number(i.qty))}</div>
                            <button class="del-btn" type="button" data-act="del" data-i="${idx}" aria-label="মুছুন"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                </div>`;
        }).join('');
        $('cartTotal').textContent = money(total);
    }

    function openCart() {
        renderCart();
        lastFocus = document.activeElement;
        $('cartDrawer').classList.add('open');
        openOverlay();
        $('cartClose').focus();
    }
    function closeCart() {
        $('cartDrawer').classList.remove('open');
        if (!$('sheet').classList.contains('open')) closeOverlay();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    /* ---------- Banner text: right-to-left slide (JS driven) ---------- */
    function startBannerMarquee() {
        const h1 = document.querySelector('.hero h1');
        if (!h1) return;
        // CSS অ্যানিমেশন বা ফোনের "animation off" সেটিং-এর ওপর নির্ভর না করে নিজে চালানো হয়
        h1.style.animation = 'none';
        h1.style.whiteSpace = 'nowrap';
        h1.style.padding = '0';
        const DURATION = 8000; // ms
        let start = null;
        function frame(ts) {
            if (start === null) start = ts;
            const p = ((ts - start) % DURATION) / DURATION; // 0 → 1
            h1.style.transform = 'translateX(' + (100 - 200 * p) + '%)';
            h1.style.opacity = p < 0.1 ? p / 0.1 : (p > 0.9 ? (1 - p) / 0.1 : 1);
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    /* ---------- Events ---------- */
    function init() {
        startBannerMarquee();

        // categories
        $('categoryBar').addEventListener('click', (e) => {
            const btn = e.target.closest('.cat-btn');
            if (!btn) return;
            document.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            state.category = btn.dataset.cat;
            renderProducts();
        });

        // product grid
        const grid = $('productsGrid');
        grid.addEventListener('click', (e) => {
            const addBtn = e.target.closest('[data-add]');
            if (addBtn) {
                e.stopPropagation();
                const p = state.products.find((x) => pid(x) === addBtn.dataset.add);
                if (!p) return;
                if (hasOptions(p)) openSheet(pid(p));
                else addToCart(p, '', '', 1);
                return;
            }
            const card = e.target.closest('.product-card');
            if (card) openSheet(card.dataset.id);
        });
        grid.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const card = e.target.closest('.product-card');
            if (card && e.target === card) { e.preventDefault(); openSheet(card.dataset.id); }
        });
        grid.addEventListener('error', (e) => {
            const img = e.target;
            if (img.tagName === 'IMG' && !img.dataset.fb) { img.dataset.fb = '1'; img.src = FALLBACK_IMG; }
        }, true);

        // sheet
        bindChips('sizeChips', 'size');
        bindChips('colorChips', 'color');
        $('sheetClose').addEventListener('click', closeSheet);
        $('qtyMinus').addEventListener('click', () => { state.qty = Math.max(1, state.qty - 1); updateSheetTotal(); });
        $('qtyPlus').addEventListener('click', () => { state.qty = Math.min(20, state.qty + 1); updateSheetTotal(); });
        $('addBtn').addEventListener('click', () => {
            addToCart(state.selected, state.size, state.color, state.qty);
            closeSheet();
        });
        $('buyBtn').addEventListener('click', () => {
            const p = state.selected;
            const item = {
                id: pid(p), title: p.title, price: Number(p.price), image: p.image || '',
                size: state.size, color: state.color, qty: state.qty
            };
            try { sessionStorage.setItem(BUY_KEY, JSON.stringify([item])); } catch (e) { /* ignore */ }
            window.location.href = 'checkout.html';
        });
        $('sheet').addEventListener('error', (e) => {
            if (e.target.tagName === 'IMG' && !e.target.dataset.fb) { e.target.dataset.fb = '1'; e.target.src = FALLBACK_IMG; }
        }, true);

        // cart
        $('cartBtn').addEventListener('click', openCart);
        $('cartClose').addEventListener('click', closeCart);
        $('cartItems').addEventListener('click', (e) => {
            const btn = e.target.closest('[data-act]');
            if (!btn) return;
            const i = Number(btn.dataset.i);
            const item = state.cart[i];
            if (!item) return;
            if (btn.dataset.act === 'inc') item.qty = Math.min(20, Number(item.qty) + 1);
            if (btn.dataset.act === 'dec') item.qty = Number(item.qty) - 1;
            if (btn.dataset.act === 'del' || item.qty <= 0) state.cart.splice(i, 1);
            saveCart();
            renderCart();
        });
        $('cartItems').addEventListener('error', (e) => {
            if (e.target.tagName === 'IMG' && !e.target.dataset.fb) { e.target.dataset.fb = '1'; e.target.src = FALLBACK_IMG; }
        }, true);
        $('checkoutBtn').addEventListener('click', () => {
            if (!state.cart.length) return;
            try { sessionStorage.removeItem(BUY_KEY); } catch (e) { /* ignore */ }
            window.location.href = 'checkout.html';
        });

        // overlay + keyboard
        $('overlay').addEventListener('click', () => {
            if ($('sheet').classList.contains('open')) closeSheet();
            if ($('cartDrawer').classList.contains('open')) closeCart();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if ($('sheet').classList.contains('open')) closeSheet();
            else if ($('cartDrawer').classList.contains('open')) closeCart();
        });

        // coming back from checkout (back button) -> refresh cart
        window.addEventListener('pageshow', () => {
            state.cart = loadCart();
            updateCartCount();
            if ($('cartDrawer').classList.contains('open')) renderCart();
        });

        updateCartCount();
        fetchProducts();
    }

    init();
})();
