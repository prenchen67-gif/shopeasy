/* ==========================================================
   ShopEasy - checkout.js  (checkout.html)
   ========================================================== */
(function () {
    'use strict';

    const API_BASE = window.location.origin;
    const CART_KEY = 'shopeasy-cart';
    const BUY_KEY = 'shopeasy-buynow';
    const DELIVERY_CHARGE = 150;
    const PAY_NUMBER = '01607576586';
    const WA_NUMBER = '8801607576586';
    const FALLBACK_IMG = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80';

    const $ = (id) => document.getElementById(id);
    const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
    const toEn = (s) => String(s).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
    const money = (n) => '৳' + bn(Number(n) || 0);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));

    function readJSON(store, key) {
        try { return JSON.parse(store.getItem(key) || 'null'); } catch (e) { return null; }
    }

    /* ---------- Load items (buy-now or cart) ---------- */
    let source = 'cart';
    let items = [];
    const buy = readJSON(sessionStorage, BUY_KEY);
    if (Array.isArray(buy) && buy.length) {
        items = buy;
        source = 'buy';
    } else {
        const cart = readJSON(localStorage, CART_KEY);
        if (Array.isArray(cart)) items = cart;
    }
    items = items.filter((i) => i && Number(i.qty) > 0 && Number(i.price) >= 0);

    if (!items.length) {
        window.location.replace('index.html');
        return;
    }

    const subtotal = items.reduce((sum, i) => sum + Number(i.price) * Number(i.qty), 0);

    function variantLabel(i) {
        const parts = [];
        if (i.size && i.size !== 'N/A') parts.push('Size: ' + i.size);
        if (i.color && i.color !== 'N/A') parts.push('Color: ' + i.color);
        return parts.length ? parts.join(' | ') : 'N/A';
    }

    /* ---------- Render summary ---------- */
    function renderSummary() {
        $('sumList').innerHTML = items.map((i) => {
            const v = [i.size, i.color].filter((x) => x && x !== 'N/A').join(' / ');
            return `
                <div class="sum-item">
                    <img src="${esc(i.image || FALLBACK_IMG)}" alt="">
                    <div class="sum-info">
                        <div class="sum-title">${esc(i.title)}</div>
                        <div class="sum-var">${v ? esc(v) + ' &middot; ' : ''}${bn(i.qty)} পিস</div>
                    </div>
                    <div class="sum-price">${money(Number(i.price) * Number(i.qty))}</div>
                </div>`;
        }).join('');
        $('subtotal').textContent = money(subtotal);
        $('delivery').textContent = money(DELIVERY_CHARGE);
        $('due').textContent = money(subtotal);
    }
    $('sumList').addEventListener('error', (e) => {
        if (e.target.tagName === 'IMG' && !e.target.dataset.fb) { e.target.dataset.fb = '1'; e.target.src = FALLBACK_IMG; }
    }, true);

    /* ---------- Toast ---------- */
    let toastTimer;
    function toast(msg) {
        const t = $('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
    }

    /* ---------- Copy number ---------- */
    $('copyBtn').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(PAY_NUMBER);
        } catch (e) {
            const tmp = document.createElement('input');
            tmp.value = PAY_NUMBER;
            document.body.appendChild(tmp);
            tmp.select();
            try { document.execCommand('copy'); } catch (_) { /* ignore */ }
            tmp.remove();
        }
        toast('নম্বর কপি হয়েছে ✓');
    });

    /* ---------- Payment method toggle ---------- */
    document.querySelectorAll('input[name="method"]').forEach((radio) => {
        radio.addEventListener('change', () => {
            document.querySelectorAll('.method').forEach((l) => l.classList.remove('selected'));
            radio.closest('.method').classList.add('selected');
            clearError($('methodErr').closest('.field'));
        });
    });

    /* ---------- Validation ---------- */
    function normPhone(v) {
        return toEn(v).replace(/[\s-]/g, '').replace(/^\+?88/, '');
    }
    const PHONE_RE = /^01[3-9]\d{8}$/;
    const TXN_RE = /^[A-Z0-9]{8,14}$/;

    function setError(field, msg) {
        field.classList.add('invalid');
        field.querySelector('.err').textContent = msg;
    }
    function clearError(field) {
        field.classList.remove('invalid');
        field.querySelector('.err').textContent = '';
    }

    ['name', 'phone', 'address', 'senderPhone', 'txnId'].forEach((id) => {
        $(id).addEventListener('input', () => clearError($(id).closest('.field')));
    });

    function validate() {
        let firstBad = null;
        const bad = (field, focusEl, msg) => {
            setError(field, msg);
            if (!firstBad) firstBad = focusEl;
        };

        const name = $('name').value.trim();
        const phone = normPhone($('phone').value);
        const address = $('address').value.trim();
        const note = $('note').value.trim();
        const methodEl = document.querySelector('input[name="method"]:checked');
        const sender = normPhone($('senderPhone').value);
        const txn = toEn($('txnId').value).replace(/\s/g, '').toUpperCase();

        if (name.length < 2) bad($('name').closest('.field'), $('name'), 'আপনার নাম লিখুন।');
        else clearError($('name').closest('.field'));

        if (!PHONE_RE.test(phone)) bad($('phone').closest('.field'), $('phone'), 'সঠিক মোবাইল নম্বর দিন (যেমন 01712345678)।');
        else clearError($('phone').closest('.field'));

        if (address.length < 10) bad($('address').closest('.field'), $('address'), 'সম্পূর্ণ ঠিকানা লিখুন (এলাকা, থানা, জেলাসহ)।');
        else clearError($('address').closest('.field'));

        const methodField = $('methodErr').closest('.field');
        if (!methodEl) bad(methodField, document.querySelector('input[name="method"]'), 'bKash নাকি Nagad, একটি বেছে নিন।');
        else clearError(methodField);

        if (!PHONE_RE.test(sender)) bad($('senderPhone').closest('.field'), $('senderPhone'), 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি লিখুন।');
        else clearError($('senderPhone').closest('.field'));

        if (!TXN_RE.test(txn)) bad($('txnId').closest('.field'), $('txnId'), 'Transaction ID ৮-১৪ অক্ষরের হবে (শুধু ইংরেজি অক্ষর ও সংখ্যা)।');
        else clearError($('txnId').closest('.field'));

        if (firstBad) {
            firstBad.focus();
            firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return null;
        }
        return { name, phone, address, note, method: methodEl.value, sender, txn };
    }

    /* ---------- Submit ---------- */
    let submitting = false;

    function showFormError(msg) {
        const box = $('formError');
        box.textContent = msg;
        box.hidden = false;
    }

    function buildPayload(v) {
        // দাম সার্ভার নিজে ডেটাবেস থেকে হিসাব করে, তাই এখানে দাম পাঠানো হয় না
        return {
            customerName: v.name,
            phone: v.phone,
            address: v.note ? `${v.address} (নোট: ${v.note})` : v.address,
            method: v.method,
            trxId: v.txn,
            senderPhone: v.sender,
            items: items.map((i) => ({
                id: i.id,
                qty: Number(i.qty),
                size: i.size || '',
                color: i.color || ''
            }))
        };
    }

    $('orderForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (submitting) return;
        $('formError').hidden = true;

        const v = validate();
        if (!v) return;

        submitting = true;
        const btn = $('submitBtn');
        btn.disabled = true;
        btn.textContent = 'অর্ডার হচ্ছে…';

        try {
            const res = await fetch(`${API_BASE}/api/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(buildPayload(v))
            });
            let data = {};
            try { data = await res.json(); } catch (_) { /* ignore */ }
            if (!res.ok || !data.success) {
                const e2 = new Error(data.error || 'server');
                if (res.status < 500 && data.error) e2.userMessage = data.error;
                throw e2;
            }
            onSuccess(data.order || {}, v);
        } catch (err) {
            console.error('Order error:', err);
            if (err.userMessage) {
                showFormError(err.userMessage);
            } else if (err instanceof TypeError) {
                showFormError('ইন্টারনেট সংযোগে সমস্যা হচ্ছে। সংযোগ দেখে আবার চেষ্টা করুন। আপনার দেওয়া তথ্য মুছে যায়নি।');
            } else {
                showFormError('অর্ডার করা যায়নি। একটু পরে আবার চেষ্টা করুন, অথবা WhatsApp-এ জানান: ' + PAY_NUMBER);
            }
            submitting = false;
            btn.disabled = false;
            btn.textContent = 'অর্ডার কনফার্ম করুন';
        }
    });

    function onSuccess(order, v) {
        try {
            sessionStorage.removeItem(BUY_KEY);
            if (source === 'cart') localStorage.removeItem(CART_KEY);
        } catch (e) { /* ignore */ }

        const orderNo = String(order._id || order.id || '').slice(-6).toUpperCase() || 'NEW';
        $('orderNo').textContent = '#' + orderNo;
        $('dueAfter').textContent = money(order.price != null ? order.price : subtotal);

        const msg = `আমার অর্ডার #${orderNo} কনফার্ম করছি।\nনাম: ${v.name}\nফোন: ${v.phone}\n${v.method} TrxID: ${v.txn}`;
        $('waBtn').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;

        $('checkoutView').hidden = true;
        $('successView').hidden = false;
        window.scrollTo(0, 0);
    }

    renderSummary();
})();
