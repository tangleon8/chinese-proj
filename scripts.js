// Retriever Baozi — simple client-side cart + animations
(function () {
  const STORAGE_KEY = 'baozi_cart_v1';

  const CATALOG = {
    // Classics
    pork: { zh: '鲜肉包', en: 'Pork Bao', price: 3.25 },
    curry_chicken: { zh: '咖喱鸡包', en: 'Curry Chicken Bao', price: 3.5 },
    veggie_mushroom: { zh: '香菇青菜包', en: 'Mushroom Veggie Bao', price: 3.25 },
    egg_chive: { zh: '鸡蛋香葱包', en: 'Egg & Chive Bao', price: 3.0 },
    red_bean: { zh: '红豆沙包', en: 'Red Bean Sweet Bao', price: 2.9 },
    beef_onion: { zh: '牛肉洋葱包', en: 'Beef & Onion Bao', price: 3.6 },
    char_siu: { zh: '叉烧包', en: 'Char Siu Bao', price: 3.5 },
    kimchi_pork: { zh: '泡菜猪肉包', en: 'Kimchi Pork Bao', price: 3.6 },
    custard: { zh: '奶黄包', en: 'Custard Bao', price: 3.1 },
    black_sesame: { zh: '黑芝麻包', en: 'Black Sesame Bao', price: 3.1 },
    mapo_tofu: { zh: '麻婆豆腐包(素)', en: 'Mapo Tofu (Veg)', price: 3.4 },

    // Sides
    cucumber: { zh: '拍黄瓜', en: 'Smashed Cucumber', price: 3.2 },
    seaweed: { zh: '海带丝', en: 'Seaweed Salad', price: 3.0 },

    // Drinks
    milk_tea: { zh: '黑糖奶茶', en: 'Brown Sugar Milk Tea', price: 4.25 },
    jasmine_tea: { zh: '茉莉绿茶', en: 'Jasmine Green Tea', price: 3.25 },
    soy_milk: { zh: '热豆浆', en: 'Hot Soy Milk', price: 2.5 },
    sparkling: { zh: '气泡水', en: 'Sparkling Water', price: 2.0 },
  };

  const cart = {
    load() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
    },
    save(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); },
    add(id, qty = 1) {
      if (!CATALOG[id]) return;
      const c = this.load();
      c[id] = (c[id] || 0) + qty;
      this.save(c); updateBadge();
    },
    set(id, qty) {
      const c = this.load();
      if (qty <= 0) delete c[id]; else c[id] = qty;
      this.save(c); updateBadge();
    },
    remove(id) { const c = this.load(); delete c[id]; this.save(c); updateBadge(); },
    count() { const c = this.load(); return Object.values(c).reduce((a,b)=>a+b,0); },
    total() { const c = this.load(); return Object.entries(c).reduce((sum,[id,qty])=> sum + (CATALOG[id]?.price||0)*qty, 0); },
    items() { const c = this.load(); return Object.entries(c).map(([id, qty]) => ({ id, qty, ...CATALOG[id] })); }
  };

  function formatUSD(n){ return `$${n.toFixed(2)}`; }

  function updateBadge(){
    const countEl = document.getElementById('cart-count');
    if (countEl) countEl.textContent = String(cart.count());
    else {
      const el = document.getElementById('cart-link');
      if (el) el.textContent = `购物车 Cart (${cart.count()})`;
    }
  }

  function bindMenuButtons(){
    document.querySelectorAll('[data-add]')
      .forEach(btn => btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-add');
        cart.add(id, 1);
        btn.classList.add('added');
        setTimeout(()=>btn.classList.remove('added'), 600);
      }));
  }

  function renderCheckout(){
    const tbody = document.querySelector('#cart-body');
    const totalEl = document.querySelector('#cart-total');
    if (!tbody || !totalEl) return;
    const items = cart.items();
    tbody.innerHTML = '';
    if (items.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="muted">购物车为空 · Cart is empty</td></tr>`;
    } else {
      for (const it of items) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td class="zh">${it.zh}<div class="en muted">${it.en}</div></td>
          <td>${formatUSD(it.price)}</td>
          <td><input type="number" min="0" step="1" value="${it.qty}" data-qty="${it.id}" style="width:70px"/></td>
          <td>${formatUSD(it.price * it.qty)}</td>
          <td><button data-remove="${it.id}">×</button></td>
        `;
        tbody.appendChild(tr);
      }
    }
    totalEl.textContent = formatUSD(cart.total());

    // Bind qty and remove
    tbody.querySelectorAll('[data-qty]').forEach(inp => {
      inp.addEventListener('change', () => {
        const id = inp.getAttribute('data-qty');
        const v = Math.max(0, parseInt(inp.value || '0', 10));
        cart.set(id, v); renderCheckout();
      });
    });
    tbody.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', () => { cart.remove(btn.getAttribute('data-remove')); renderCheckout(); });
    });
  }

  function handleCheckoutSubmit(){
    const form = document.querySelector('#checkout-form');
    const receipt = document.querySelector('#order-receipt');
    if (!form || !receipt) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const items = cart.items();
      if (items.length === 0) { alert('购物车为空 · Cart is empty'); return; }
      const data = Object.fromEntries(new FormData(form).entries());
      const orderId = 'RB' + Math.floor(Math.random()*1e6).toString().padStart(6,'0');
      const order = { id: orderId, at: new Date().toISOString(), items, total: cart.total(), customer: data };
      localStorage.setItem('baozi_last_order', JSON.stringify(order));
      cart.save({});
      updateBadge();
      // Show receipt
      receipt.innerHTML = `
        <h2 class="zh">下单成功 · <span class="en">Order Confirmed</span></h2>
        <p class="zh">订单号：<strong>${orderId}</strong></p>
        <p class="en">Pickup Name: ${data.name || ''} · Time: ${data.time || ''}</p>
        <table><thead><tr><th>商品</th><th>单价</th><th>数量</th><th>小计</th></tr></thead>
        <tbody>
          ${items.map(it => `<tr><td>${it.zh}</td><td>${formatUSD(it.price)}</td><td>${it.qty}</td><td>${formatUSD(it.price*it.qty)}</td></tr>`).join('')}
        </tbody></table>
        <h3>合计 Total: ${formatUSD(order.total)}</h3>
        <p class="muted">请在取餐时间到摊位报订单号取餐。Please come to the stand with your order number.</p>
      `;
      document.querySelector('#checkout-section').style.display = 'none';
      document.querySelector('#confirmation-section').style.display = 'block';
      // Smooth scroll
      receipt.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function revealOnScroll(){
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(el=>el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('is-visible'); io.unobserve(e.target);} });
    }, { threshold: 0.2 });
    els.forEach(el=>io.observe(el));
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateBadge();
    bindMenuButtons();
    renderCheckout();
    handleCheckoutSubmit();
    revealOnScroll();

    // Mobile nav toggle
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('primary-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const isOpen = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }
  });

  // Expose minimal API for console debugging if needed
  window.baozi = { cart, CATALOG };
})();
