/* ==========================================
   UTILITY FACTORS - STORE APP
   ========================================== */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  // failsafe: if something fails, never leave page blank
  setTimeout(() => {
    document.querySelectorAll('.reveal:not(.visible)').forEach(el => el.classList.add('visible'));
  }, 1400);

  // ---------- DATA / CONFIG ----------
  const FALLBACK_IMG = 'product-placeholder.svg';
  // === CONFIGURACIÓN ===
  // Para recibir pedidos automáticamente por correo, crea un formulario gratis en https://formspree.io
  // y pega aquí tu endpoint (ej: 'https://formspree.io/f/xxxxxxx'). Déjalo vacío para usar solo WhatsApp/correo manual.
  const ORDER_ENDPOINT = '';
  const WHATSAPP_NUMBER = '528115879131';
  const STORE_EMAIL = 'ventas@utilityfactors.com';
  // (categories handled via CATALOG_CATEGORIES)

  // Products come from products.js (Excel catalog) plus curated web-sourced items.
  const allProducts = (window.PRODUCTS || []).map((p, i) => {
    const id = String(p.id || p.code || (i + 1));
    const category = String(p.cat || p.lab || 'Utility Farma');
    const section = String(p.section || (String(p.id || '').startsWith('uf-') ? 'Insumos de Seguridad Personal' : 'Farmacia'));
    const price = Number(p.price) || 0;
    const quoteOnly = !!p.quoteOnly || (price === 0 && String(p.id || '').startsWith('uf-'));
    return {
      id,
      code: String(p.code || id),
      name: String(p.name || 'Producto sin nombre'),
      category,
      section,
      catSlug: p.catSlug || slugify(category),
      img: p.img || FALLBACK_IMG,
      url: p.url || `producto.html?id=${encodeURIComponent(id)}`,
      sourceUrl: p.sourceUrl || '',
      lab: String(p.lab || category),
      tax: String(p.tax || ''),
      stock: Number(p.stock) || 0,
      price,
      quoteOnly
    };
  });

  const productMap = new Map(allProducts.map(p => [p.id, p]));

  // Simple shortcuts used on the home page.
  const QUICK_LINKS = [
    { name: 'Ver todo el catálogo', icon: 'fa-pills', desc: 'Todos los productos en un solo lugar.', href: 'tienda.html', link: 'Ver productos' },
    { name: 'Insumos médicos', icon: 'fa-stethoscope', desc: 'Equipo e insumos médicos con foto y ficha.', href: 'tienda.html?cat=Insumos%20M%C3%A9dicos', link: 'Ver insumos' },
    { name: 'Seguridad personal', icon: 'fa-helmet-safety', desc: 'Equipo de protección e insumos de seguridad personal.', href: 'tienda.html?cat=Insumos%20de%20Seguridad%20Personal', link: 'Ver seguridad' },
    { name: 'Tecnología', icon: 'fa-video', desc: 'Videovigilancia y soluciones Utility Technology.', href: 'tienda.html?cat=Utility%20Technology', link: 'Ver tecnología' }
  ];

  // ---------- STATE ----------
  const state = {
    search: '',
    cat: 'all',
    onlyAvailable: false,
    sort: 'featured',
    page: 1,
    perPage: 24,
    cart: loadCart()
  };

  const CATALOG_CATEGORIES = [
    { value: 'all', label: 'Todas las categorías' },
    { value: 'Farmacia', label: 'Farmacia' },
    { value: 'Insumos Médicos', label: 'Insumos médicos' },
    { value: 'Insumos de Seguridad Personal', label: 'Insumos de seguridad personal' },
    { value: 'Pruebas rápidas de laboratorio', label: 'Pruebas rápidas de laboratorio' },
    { value: 'Equipo de protección para la salud', label: 'Equipo de protección para la salud' },
    { value: 'Insumos de Laboratorio', label: 'Insumos de laboratorio' },
    { value: 'Insumos Industriales', label: 'Insumos industriales' },
    { value: 'Soluciones de Empaque', label: 'Soluciones de empaque' },
    { value: 'Soluciones de Limpieza', label: 'Soluciones de limpieza' },
    { value: 'Utility Technology', label: 'Utility Technology' }
  ];

  // ---------- HELPERS ----------
  function $(id) { return document.getElementById(id); }
  function q(sel, ctx=document) { return ctx.querySelector(sel); }
  function qa(sel, ctx=document) { return Array.from(ctx.querySelectorAll(sel)); }
  function on(el, ev, fn){ if(el) el.addEventListener(ev, fn); }
  function getParam(name){ return new URLSearchParams(window.location.search).get(name) || ''; }
  function pageName(){ return (location.pathname.split('/').pop() || 'index.html').toLowerCase(); }
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  }
  function slugify(s){ return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-'); }
  function normalizeText(value){ return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
  function formatMoney(n){
    const num = Number(n) || 0;
    return '$' + num.toLocaleString('es-MX', {minimumFractionDigits:2, maximumFractionDigits:2});
  }
  function priceLabel(p){
    if (!p) return '';
    if (p.quoteOnly || (Number(p.price) || 0) <= 0) return 'A cotizar';
    return formatMoney(p.price);
  }
  function hasBuyPrice(p){
    return !!p && !p.quoteOnly && (Number(p.price) || 0) > 0;
  }
  function getCartCount(){ return state.cart.reduce((s,i)=>s+i.qty,0); }
  function saveCart(){ localStorage.setItem('uf_cart', JSON.stringify(state.cart)); }
  function loadCart(){
    try {
      const saved = JSON.parse(localStorage.getItem('uf_cart') || '[]');
      if (!Array.isArray(saved)) return [];
      return saved
        .filter(item => item && productMap.has(String(item.id)) && Number(item.qty) > 0)
        .map(item => ({
          id: String(item.id),
          name: getProductById(item.id).name,
          category: getProductById(item.id).category,
          img: getProductById(item.id).img,
          qty: Math.min(9999, parseInt(item.qty, 10) || 1),
          purchaseType: ['Menudeo','Mayoreo','Mixto'].includes(item.purchaseType) ? item.purchaseType : 'Menudeo'
        }));
    } catch(e){ return []; }
  }
  function getProductById(id){ return productMap.get(String(id)); }
  function getItemPrice(item){
    const p = getProductById(item.id);
    if (p) return p.quoteOnly ? 0 : p.price;
    return (Number(item.price) || 0);
  }
  function getCartSubtotal(){
    return state.cart.reduce((sum, item) => sum + getItemPrice(item) * (Number(item.qty) || 0), 0);
  }

  // ---------- CART ----------
  function addToCart(productId, qty = 1, purchaseType = 'Menudeo') {
    const product = getProductById(productId);
    if (!product) return;
    if (!hasBuyPrice(product)) {
      const msg = encodeURIComponent(`Hola, me interesa cotizar este producto: ${product.name} (Código: ${product.code})`);
      window.open(`https://wa.me/528115879131?text=${msg}`, '_blank', 'noopener');
      return;
    }
    const existing = state.cart.find(i => i.id === productId && i.purchaseType === purchaseType);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        id: product.id,
        code: product.code,
        name: product.name,
        category: product.category,
        img: product.img,
        price: product.price,
        qty: qty,
        purchaseType: purchaseType
      });
    }
    saveCart();
    renderCart();
    showToast(`<i class="fa-solid fa-circle-check"></i> Producto agregado al carrito`);
    openCart();
  }

  function updateCartQty(productId, purchaseType, delta) {
    const item = state.cart.find(i => i.id === productId && i.purchaseType === purchaseType);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart = state.cart.filter(i => !(i.id === productId && i.purchaseType === purchaseType));
    }
    saveCart();
    renderCart();
  }

  function setCartQty(productId, purchaseType, qty) {
    const item = state.cart.find(i => i.id === productId && i.purchaseType === purchaseType);
    if (!item) return;
    item.qty = Math.max(1, Math.min(9999, qty || 1));
    saveCart();
    renderCart();
  }

  function removeFromCart(productId, purchaseType) {
    state.cart = state.cart.filter(i => !(i.id === productId && i.purchaseType === purchaseType));
    saveCart();
    renderCart();
  }

  function renderCart() {
    const container = $('cartItems');
    const badge = $('cartBadge');
    const count = getCartCount();
    badge.textContent = count;
    badge.classList.toggle('empty', count === 0);
    $('cartItemsCount').textContent = count;
    $('cartTotal').textContent = count > 0 ? formatMoney(getCartSubtotal()) : '$0.00';

    if (state.cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <i class="fa-solid fa-cart-shopping"></i>
          <h3 style="color:var(--navy);margin-bottom:8px;">Tu carrito está vacío</h3>
          <p>Explora nuestro catálogo y agrega los productos que necesitas.</p>
          <a href="#tienda" class="btn btn-primary" id="emptyCartShop">Ir a la tienda</a>
        </div>`;
      const btn = $('emptyCartShop');
      if (btn) btn.addEventListener('click', (e) => { e.preventDefault(); closeCart(); const t=document.querySelector('#tienda'); if(t) t.scrollIntoView({behavior:'smooth'}); else window.location.href='tienda.html'; });
      return;
    }

    container.innerHTML = state.cart.map(item => `
      <div class="cart-item">
        <img class="cart-item-img" src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}">
        <div class="cart-item-info">
          <div class="cart-item-name">${escapeHtml(item.name)}</div>
          <div class="cart-item-cat">${escapeHtml(item.purchaseType)}</div>
          <div class="cart-item-controls">
            <div class="qty-mini">
              <button type="button" aria-label="Menos" data-cart-dec="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}">−</button>
              <input type="number" min="1" value="${item.qty}" data-cart-qty="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}" aria-label="Cantidad">
              <button type="button" aria-label="Más" data-cart-inc="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}">+</button>
            </div>
            <span class="cart-item-price">${formatMoney(getItemPrice(item) * item.qty)}</span>
          </div>
          <button class="cart-remove" data-cart-remove="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}"><i class="fa-solid fa-trash-can"></i> Quitar</button>
        </div>
      </div>
    `).join('');

    // wire events
    container.querySelectorAll('[data-cart-dec]').forEach(btn => {
      btn.addEventListener('click', () => updateCartQty(btn.dataset.cartDec, btn.dataset.ptype, -1));
    });
    container.querySelectorAll('[data-cart-inc]').forEach(btn => {
      btn.addEventListener('click', () => updateCartQty(btn.dataset.cartInc, btn.dataset.ptype, 1));
    });
    container.querySelectorAll('[data-cart-qty]').forEach(inp => {
      inp.addEventListener('change', () => setCartQty(inp.dataset.cartQty, inp.dataset.ptype, parseInt(inp.value, 10)));
    });
    container.querySelectorAll('[data-cart-remove]').forEach(btn => {
      btn.addEventListener('click', () => removeFromCart(btn.dataset.cartRemove, btn.dataset.ptype));
    });
  }

  function openCart() {
    $('cartOverlay').classList.add('open');
    $('cartDrawer').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    $('cartOverlay').classList.remove('open');
    $('cartDrawer').classList.remove('open');
    document.body.style.overflow = '';
  }

  // ---------- UI: TOAST ----------
  function showToast(html) {
    const container = $('toastContainer');
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = html;
    container.appendChild(t);
    setTimeout(() => { t.remove(); }, 2800);
  }

  // ---------- QUICK LINKS RENDER ----------
  function renderCategories() {
    const grid = $('categoriesGrid');
    if (!grid) return;
    grid.innerHTML = QUICK_LINKS.map((c, idx) => `
      <a class="category-card ${idx === 0 ? 'featured' : ''} reveal" style="transition-delay:${Math.min(idx*0.05,0.4)}s" href="${c.href}">
        <div class="category-icon"><i class="fa-solid ${c.icon}"></i></div>
        <h3>${escapeHtml(c.name)}</h3>
        <p>${escapeHtml(c.desc)}</p>
        <span class="cat-link">${escapeHtml(c.link)} <i class="fa-solid fa-arrow-right"></i></span>
      </a>
    `).join('');

    // trigger reveal for dynamically added cards
    requestAnimationFrame(() => {
      grid.querySelectorAll('.reveal').forEach((el, i) => {
        setTimeout(() => el.classList.add('visible'), 30 + i * 40);
      });
    });
  }

  // ---------- FILTERS / PRODUCTS ----------
  function getFilteredProducts() {
    let list = allProducts.slice();
    if (state.cat && state.cat !== 'all') {
      if (state.cat === 'Farmacia') {
        list = list.filter(p => !p.sourceUrl && !String(p.id).startsWith('uf-'));
      } else {
        list = list.filter(p => p.category === state.cat);
      }
    }
    if (state.onlyAvailable) {
      list = list.filter(p => p.stock > 0);
    }
    if (state.search) {
      const q = normalizeText(state.search);
      list = list.filter(p => normalizeText(`${p.name} ${p.code} ${p.category} ${p.section || ''}`).includes(q));
    }
    if (state.sort === 'az') {
      list.sort((a,b) => a.name.localeCompare(b.name, 'es'));
    } else if (state.sort === 'za') {
      list.sort((a,b) => b.name.localeCompare(a.name, 'es'));
    } else if (state.sort === 'price-asc') {
      list.sort((a,b) => (hasBuyPrice(a) ? a.price : Number.POSITIVE_INFINITY) - (hasBuyPrice(b) ? b.price : Number.POSITIVE_INFINITY));
    } else if (state.sort === 'price-desc') {
      list.sort((a,b) => (hasBuyPrice(b) ? b.price : -1) - (hasBuyPrice(a) ? a.price : -1));
    } else {
      // featured: keep original order but stable
    }
    return list;
  }

  function syncAvailabilityUI() {
    const box = $('stockFilter');
    if (box) box.checked = state.onlyAvailable;
  }

  function initAvailability() {
    const box = $('stockFilter');
    if (!box) return;
    syncAvailabilityUI();
    box.addEventListener('change', () => {
      state.onlyAvailable = box.checked;
      state.page = 1;
      renderProducts();
      renderActiveFilters();
      updateShopUrl();
    });
  }

  function syncCatUI() {
    const sel = $('categorySelect');
    if (sel) sel.value = state.cat || 'all';
  }

  function initCategoryFilter() {
    const sel = $('categorySelect');
    if (!sel) return;
    syncCatUI();
    sel.addEventListener('change', () => {
      state.cat = sel.value || 'all';
      state.page = 1;
      renderProducts();
      renderActiveFilters();
      updateShopUrl();
    });
  }

  function updateShopUrl() {
    if (pageName() !== 'tienda.html') return;
    const params = new URLSearchParams();
    if (state.search) params.set('q', state.search);
    if (state.cat && state.cat !== 'all') params.set('cat', state.cat);
    if (state.onlyAvailable) params.set('stock', '1');
    if (state.sort && state.sort !== 'featured') params.set('sort', state.sort);
    if (state.page > 1) params.set('page', String(state.page));
    const q = params.toString();
    const url = 'tienda.html' + (q ? '?' + q : '');
    history.replaceState(null, '', url);
  }

  function applyUrlState() {
    const q = getParam('q');
    // support new ?cat= and legacy ?section=
    let cat = getParam('cat') || '';
    const legacySection = getParam('section');
    if (!cat && legacySection) {
      const map = { 'Otros productos': 'Insumos de Seguridad Personal', 'Insumos Médicos': 'Insumos Médicos', 'Farmacia': 'Farmacia' };
      cat = map[legacySection] || legacySection;
    }
    const sort = getParam('sort');
    const focus = getParam('focus');
    const pg = parseInt(getParam('page'), 10);
    const allowed = new Set(CATALOG_CATEGORIES.map(c => c.value));
    if (cat === 'Pruebas de COVID' || cat === 'Pruebas rápidas') cat = 'Pruebas rápidas de laboratorio';
    if (cat === 'Equipo de Protección COVID' || cat === 'Equipo de protección COVID') cat = 'Equipo de protección para la salud';
    state.cat = allowed.has(cat) ? cat : 'all';
    state.onlyAvailable = getParam('stock') === '1';
    syncAvailabilityUI();
    syncCatUI();
    if (q) { state.search = q; const si=$('searchInput'); if(si){ si.value=q; const sc=$('searchClear'); if(sc) sc.classList.toggle('show', !!q); } }
    if (['az','za','price-asc','price-desc'].includes(sort)) {
      state.sort = sort;
      const ss = $('sortSelect'); if (ss) ss.value = sort;
    }
    if (pg > 1) state.page = pg;
    if (focus === 'search') { setTimeout(()=>{ const si=$('searchInput'); if(si) si.focus(); }, 400); }
  }

  function renderActiveFilters() {
    const container = $('activeFilters');
    if (!container) return;
    const pills = [];
    if (state.cat && state.cat !== 'all') {
      pills.push(`<span class="filter-pill">Categoría: ${escapeHtml(state.cat)} <button type="button" data-clear="cat" aria-label="Quitar categoría"><i class="fa-solid fa-xmark"></i></button></span>`);
    }
    if (state.search) {
      pills.push(`<span class="filter-pill">Búsqueda: "${escapeHtml(state.search)}" <button type="button" data-clear="search" aria-label="Quitar búsqueda"><i class="fa-solid fa-xmark"></i></button></span>`);
    }
    if (state.onlyAvailable) {
      pills.push(`<span class="filter-pill">Solo disponibles <button type="button" data-clear="stock" aria-label="Mostrar todos"><i class="fa-solid fa-xmark"></i></button></span>`);
    }
    container.innerHTML = pills.join('');
    container.querySelectorAll('[data-clear="cat"]').forEach(b => b.addEventListener('click', () => {
      state.cat = 'all'; syncCatUI(); state.page = 1; renderProducts(); renderActiveFilters(); updateShopUrl();
    }));
    container.querySelectorAll('[data-clear="search"]').forEach(b => b.addEventListener('click', () => {
      state.search = ''; const si=$('searchInput'); if(si) si.value=''; const sc=$('searchClear'); if(sc) sc.classList.remove('show'); state.page = 1; renderProducts(); renderActiveFilters(); updateShopUrl();
    }));
    container.querySelectorAll('[data-clear="stock"]').forEach(b => b.addEventListener('click', () => {
      state.onlyAvailable = false; syncAvailabilityUI(); state.page = 1; renderProducts(); renderActiveFilters(); updateShopUrl();
    }));
  }

  function renderProducts() {
    const grid = $('productsGrid');
    if (!grid) return;
    const filtered = getFilteredProducts();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * state.perPage;
    const pageItems = filtered.slice(start, start + state.perPage);

    const resultsCount = $('resultsCount');
    if (resultsCount) resultsCount.textContent = `${total} producto${total === 1 ? '' : 's'}`;
    renderActiveFilters();

    if (pageItems.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-box-open"></i>
          <h3>No encontramos productos</h3>
          <p>Prueba con otra búsqueda o limpia los filtros para ver más resultados.</p>
        </div>`;
      const paginationEmpty = $('pagination');
      if (paginationEmpty) paginationEmpty.innerHTML = '';
      return;
    }

    grid.innerHTML = pageItems.map(p => {
      const quote = !hasBuyPrice(p);
      const stockLabel = p.stock > 0 ? 'Disponible' : (quote ? 'Bajo pedido' : 'Sin existencia');
      const stockClass = p.stock > 0 ? '' : (quote ? 'quote' : 'out');
      return `
      <article class="product-card" data-product-id="${p.id}">
        <a class="product-media" href="producto.html?id=${p.id}" data-open-product="${p.id}">
          <span class="product-badge">${quote ? escapeHtml(p.category) : 'Menudeo / Mayoreo'}</span>
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy">
        </a>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(p.category || 'Utility Farma')}</div>
          <h3 class="product-name" title="${escapeHtml(p.name)}"><a href="producto.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
          <div class="product-meta">
            <div class="product-price ${quote ? 'is-quote' : ''}">${priceLabel(p)}</div>
            <div class="product-stock ${stockClass}"><i class="fa-solid fa-circle"></i> ${stockLabel}</div>
          </div>
        </div>
        <div class="product-actions">
          <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver</a>
          ${quote
            ? `<a class="btn btn-primary" href="https://wa.me/528115879131?text=${encodeURIComponent(`Hola, me interesa cotizar: ${p.name} (Código: ${p.code})`)}" target="_blank" rel="noopener noreferrer" data-quote="${p.id}"><i class="fa-brands fa-whatsapp"></i> Cotizar</a>`
            : `<button class="btn btn-primary" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>`}
        </div>
      </article>
    `;}).join('');

    // wire
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); addToCart(btn.dataset.add, 1, 'Menudeo'); });
    });

    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    const container = $('pagination');
    if (totalPages <= 1) { container.innerHTML = ''; return; }
    const page = state.page;
    const pages = [];
    const push = (v) => pages.push(v);
    // build page list with ellipses
    const windowSize = 1;
    const addPage = (n) => { if (n>=1 && n<=totalPages) pages.push(n); };
    const set = new Set();
    [1, totalPages, page, page-1, page+1, page-2, page+2].forEach(n => { if(n>=1 && n<=totalPages) set.add(n); });
    const list = Array.from(set).sort((a,b)=>a-b);
    let html = '';
    html += `<button class="page-btn" data-page="${page-1}" ${page===1?'disabled':''} aria-label="Anterior"><i class="fa-solid fa-chevron-left"></i></button>`;
    for (let i=0;i<list.length;i++){
      const n=list[i];
      if(i>0 && n - list[i-1] > 1) html += `<span class="page-ellipsis">…</span>`;
      html += `<button class="page-btn ${n===page?'active':''}" data-page="${n}">${n}</button>`;
    }
    html += `<button class="page-btn" data-page="${page+1}" ${page===totalPages?'disabled':''} aria-label="Siguiente"><i class="fa-solid fa-chevron-right"></i></button>`;
    container.innerHTML = html;
    container.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = Number(btn.dataset.page);
        if (p>=1 && p<=totalPages) {
          state.page = p;
          renderProducts();
          updateShopUrl();
          const tienda = document.querySelector('#tienda');
          if (tienda) tienda.scrollIntoView({behavior:'smooth', block:'start'});
          else window.scrollTo({top:0, behavior:'smooth'});
        }
      });
    });
  }

  // ---------- PRODUCT MODAL ----------
  let modalProductId = null;
  let modalQty = 1;
  let modalPurchaseType = 'Menudeo';

  function openProductModal(productId) {
    const p = getProductById(productId);
    if (!p) return;
    modalProductId = productId;
    modalQty = 1;
    modalPurchaseType = 'Menudeo';
    const body = $('productModalBody');
    const quote = !hasBuyPrice(p);
    const waQuote = `https://wa.me/528115879131?text=${encodeURIComponent(`Hola, me interesa cotizar: ${p.name} (Código: ${p.code})`)}`;
    body.innerHTML = `
      <div class="modal-product-media">
        <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}">
      </div>
      <div class="modal-product-info">
        <p class="modal-product-cat">${escapeHtml(p.category || 'Utility Farma')}</p>
        <h2 class="modal-product-title">${escapeHtml(p.name)}</h2>
        <div class="detail-price-wrap">
          <div class="detail-price ${quote ? 'is-quote' : ''}">${priceLabel(p)}</div>
          <div class="detail-price-note">${quote ? 'Precio sujeto a cotización' : 'Precio en MXN'} · Código ${escapeHtml(p.code)}${p.tax ? ' · ' + escapeHtml(p.tax) : ''}</div>
        </div>
        <p class="modal-product-desc">
          ${quote
            ? `Producto de <strong>${escapeHtml(p.category)}</strong> disponible para cotización. Te atendemos por WhatsApp para confirmar precio, existencia y tiempo de entrega.`
            : `Producto del catálogo Utility Factors, disponible para venta por <strong>menudeo y mayoreo</strong>. El total se calcula automáticamente en el carrito y se confirma antes del cobro.`}
        </p>
        <div class="modal-product-meta">
          <span class="meta-pill"><i class="fa-solid fa-boxes-stacked"></i> ${quote ? 'Cotización personalizada' : 'Menudeo y mayoreo'}</span>
          <span class="meta-pill"><i class="fa-solid fa-truck-fast"></i> Envío disponible</span>
          <span class="meta-pill"><i class="fa-solid ${p.stock > 0 ? 'fa-circle-check' : (quote ? 'fa-clock' : 'fa-circle-xmark')}"></i> ${p.stock > 0 ? `${p.stock} disponibles` : (quote ? 'Bajo pedido' : 'Sin existencia')}</span>
        </div>
        <div class="modal-purchase-box">
          <h4>${quote ? 'Solicita tu cotización' : 'Configura tu pedido'}</h4>
          ${quote ? `
            <p class="modal-note" style="margin-top:0;"><i class="fa-solid fa-circle-info"></i> Este producto se cotiza por WhatsApp para darte precio y disponibilidad actualizados.</p>
            <div class="modal-actions">
              <a class="btn btn-primary" href="${waQuote}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp"></i> Cotizar por WhatsApp</a>
              <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver detalle</a>
            </div>
          ` : `
          <div class="purchase-type-row">
            <button type="button" class="purchase-type active" data-ptype="Menudeo">Menudeo</button>
            <button type="button" class="purchase-type" data-ptype="Mayoreo">Mayoreo</button>
          </div>
          <div class="modal-qty-row">
            <label for="modalQty">Cantidad</label>
            <div class="qty-control">
              <button type="button" id="modalQtyDec" aria-label="Disminuir">−</button>
              <input type="number" id="modalQty" min="1" value="1" />
              <button type="button" id="modalQtyInc" aria-label="Aumentar">+</button>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn btn-primary" id="modalAddToCart"><i class="fa-solid fa-cart-plus"></i> Agregar al carrito</button>
            <button class="btn btn-outline" id="modalBuyNow"><i class="fa-solid fa-bolt"></i> Comprar ahora</button>
          </div>
          <p class="modal-note"><i class="fa-solid fa-circle-info"></i> Precios publicados en MXN. Los precios y existencias pueden cambiar sin previo aviso; el total se confirma antes del cobro.</p>
          `}
        </div>
      </div>
    `;

    // wire
    body.querySelectorAll('[data-ptype]').forEach(btn => {
      btn.addEventListener('click', () => {
        body.querySelectorAll('[data-ptype]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        modalPurchaseType = btn.dataset.ptype;
      });
    });
    const qtyInput = $('modalQty');
    $('modalQtyDec').addEventListener('click', () => { modalQty = Math.max(1, modalQty - 1); qtyInput.value = modalQty; });
    $('modalQtyInc').addEventListener('click', () => { modalQty = Math.min(9999, modalQty + 1); qtyInput.value = modalQty; });
    qtyInput.addEventListener('input', () => { modalQty = Math.max(1, Math.min(9999, parseInt(qtyInput.value,10) || 1)); });
    $('modalAddToCart').addEventListener('click', () => {
      modalQty = Math.max(1, Math.min(9999, parseInt(qtyInput.value,10) || 1));
      addToCart(modalProductId, modalQty, modalPurchaseType);
      closeProductModal();
    });
    $('modalBuyNow').addEventListener('click', () => {
      modalQty = Math.max(1, Math.min(9999, parseInt(qtyInput.value,10) || 1));
      addToCart(modalProductId, modalQty, modalPurchaseType);
      closeProductModal();
      closeCart();
      openCheckout();
    });

    $('productModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    $('productModal').classList.remove('open');
    if (!$('cartDrawer').classList.contains('open') && !$('checkoutModal').classList.contains('open') && !$('successModal').classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  // ---------- CHECKOUT ----------
  function openCheckout() {
    if (state.cart.length === 0) {
      showToast('<i class="fa-solid fa-circle-info"></i> Tu carrito está vacío');
      openCart();
      return;
    }
    renderCheckoutSummary();
    $('checkoutModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCheckout() {
    $('checkoutModal').classList.remove('open');
    if (!$('cartDrawer').classList.contains('open') && !$('productModal').classList.contains('open') && !$('successModal').classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  function renderCheckoutSummary() {
    const container = $('checkoutSummaryItems');
    container.innerHTML = state.cart.map(item => `
      <div class="summary-item">
        <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}">
        <div class="summary-item-info">
          <div class="summary-item-name">${escapeHtml(item.name)}</div>
          <div class="summary-item-meta">${escapeHtml(item.purchaseType)} · Cant: ${item.qty}</div>
        </div>
        <div class="summary-item-price">${formatMoney(getItemPrice(item) * item.qty)}</div>
      </div>
    `).join('');
    const subtotal = getCartSubtotal();
    $('checkoutSubtotal').textContent = formatMoney(subtotal);
    $('checkoutTotal').textContent = formatMoney(subtotal);
  }

  function getOrderText(orderId, formData) {
    const lines = [];
    lines.push(`PEDIDO ${orderId} - Utility Factors`);
    lines.push('--------------------------------');
    lines.push(`Nombre: ${formData.name}`);
    lines.push(`Empresa: ${formData.company || '-'}`);
    lines.push(`Correo: ${formData.email}`);
    lines.push(`Teléfono: ${formData.phone}`);
    lines.push(`Dirección: ${formData.address}`);
    lines.push(`Tipo de compra: ${formData.purchaseType}`);
    lines.push(`Método de pago: ${formData.paymentMethod}`);
    if (formData.paymentMethod === 'Openpay') lines.push('Pasarela: Openpay (checkout seguro)');
    lines.push(`Notas: ${formData.notes || '-'}`);
    lines.push('');
    lines.push('PRODUCTOS:');
    state.cart.forEach((item, idx) => {
      const unit = getItemPrice(item);
      lines.push(`${idx + 1}. ${item.name} | Código: ${item.code || item.id} | Cant: ${item.qty} | P. unit: ${formatMoney(unit)} | Subtotal: ${formatMoney(unit * item.qty)}`);
    });
    lines.push('');
    lines.push(`Total de piezas: ${getCartCount()}`);
    lines.push(`Subtotal: ${formatMoney(getCartSubtotal())} MXN`);
    lines.push('Envío: por calcular');
    return lines.join('\n');
  }

  function handleCheckoutSubmit(e) {
    e.preventDefault();
    if (state.cart.length === 0) {
      showToast('<i class="fa-solid fa-circle-info"></i> Tu carrito está vacío');
      return;
    }
    const form = e.target;
    const fd = new FormData(form);
    const data = {
      name: fd.get('name').trim(),
      company: (fd.get('company') || '').trim(),
      email: fd.get('email').trim(),
      phone: fd.get('phone').trim(),
      address: fd.get('address').trim(),
      purchaseType: fd.get('purchaseType'),
      paymentMethod: fd.get('paymentMethod'),
      notes: (fd.get('notes') || '').trim()
    };

    // No card data is collected on-site for security. Payment is completed via secure payment link.

    const orderId = 'UF-' + Date.now().toString().slice(-8);
    const orderText = getOrderText(orderId, data);

    // Save a minimal local order record (no sensitive customer data)
    const orderRecord = {
      id: orderId,
      date: new Date().toISOString(),
      total: formatMoney(getCartSubtotal()),
      itemCount: getCartCount(),
      paymentMethod: data.paymentMethod
    };
    try {
      localStorage.setItem('uf_last_order', JSON.stringify(orderRecord));
    } catch(err) {}

    // Prepare WhatsApp link
    const waMsg = encodeURIComponent(orderText);
    const waLink = `https://wa.me/528115879131?text=${waMsg}`;
    $('successWhatsapp').href = waLink;

    // Also trigger mailto as backup (opens email client)
    const mailSubject = encodeURIComponent(`Nuevo pedido ${orderId} - Utility Factors`);
    const mailBody = encodeURIComponent(orderText);
    const mailLink = `mailto:?subject=${mailSubject}&body=${mailBody}`;

    // Configure success message based on payment method
    const msg = $('successMessage');
    const orderSubtotal = formatMoney(getCartSubtotal());
    if (data.paymentMethod === 'Openpay') {
      msg.textContent = `Gracias ${data.name.split(' ')[0]}. Recibimos tu pedido ${orderId} por ${orderSubtotal} MXN. Un asesor confirmará disponibilidad y te enviará el enlace oficial de pago de Openpay para completar la transacción de forma segura.`;
    } else {
      msg.textContent = `Gracias ${data.name.split(' ')[0]}. Recibimos tu pedido ${orderId} por ${orderSubtotal} MXN. Te enviaremos los datos de transferencia/SPEI y la confirmación por WhatsApp o correo.`;
    }

    // clear cart
    state.cart = [];
    saveCart();
    renderCart();
    closeCheckout();
    closeCart();

    // show success
    $('successModal').classList.add('open');
    document.body.style.overflow = 'hidden';

    // store mail link for the success modal button
    const mailBtn = document.getElementById('successMail');
    if (mailBtn) mailBtn.href = mailLink;

    form.reset();
  }

  // ---------- PAYMENT UI ----------
  function syncPaymentUI() {
    const method = $('paymentMethod').value;
    const cardFields = $('cardFields');
    const paymentAlt = $('paymentAlt');
    if (method === 'Openpay') {
      cardFields.style.display = '';
      paymentAlt.style.display = 'none';
    } else {
      cardFields.style.display = 'none';
      paymentAlt.style.display = '';
      paymentAlt.innerHTML = '<p><i class="fa-solid fa-building-columns"></i> Al confirmar, recibirás los datos bancarios para transferencia/SPEI y la confirmación de tu pedido por un canal oficial. Para pago en línea con tarjeta u otros métodos, elige Openpay.</p>';
    }
  }

  // ---------- CONTACT FORM ----------
  function handleContactSubmit(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = (fd.get('name')||'').trim();
    const company = (fd.get('company')||'').trim();
    const email = (fd.get('email')||'').trim();
    const phone = (fd.get('phone')||'').trim();
    const type = fd.get('type') || 'Menudeo';
    const message = (fd.get('message')||'').trim();
    const subject = encodeURIComponent(`Contacto web - ${name} (${type})`);
    const body = encodeURIComponent(
`Nombre: ${name}
Empresa: ${company || '-'}
Correo: ${email}
Teléfono: ${phone || '-'}
Tipo de compra: ${type}

Mensaje:
${message}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    showToast('<i class="fa-solid fa-paper-plane"></i> Abriendo tu correo para enviar el mensaje...');
    e.target.reset();
  }

  // ---------- HERO SLIDER ----------
  function initHeroSlider() {
    const slides = qa('.hero-slide');
    const dots = qa('.dot[data-slide]');
    if (slides.length === 0) return;
    let current = 0;
    let timer = null;

    function goTo(n) {
      slides[current].classList.remove('active');
      dots[current].classList.remove('active');
      current = (n + slides.length) % slides.length;
      slides[current].classList.add('active');
      dots[current].classList.add('active');
    }
    function start() { stop(); timer = setInterval(() => goTo(current + 1), 5000); }
    function stop() { if (timer) clearInterval(timer); }

    dots.forEach(dot => {
      dot.addEventListener('click', () => { goTo(Number(dot.dataset.slide)); start(); });
    });
    start();
  }

  // ---------- MOBILE NAV ----------
  function initMobileNav() {
    const btn = $('mobileMenuBtn');
    const nav = $('mobileNav');
    if (!btn || !nav) return;
    btn.addEventListener('click', () => {
      nav.classList.toggle('open');
      const icon = btn.querySelector('i');
      if (icon) icon.className = nav.classList.contains('open') ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    });
    qa('.mobile-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        const icon = btn.querySelector('i');
        if (icon) icon.className = 'fa-solid fa-bars';
      });
    });
  }

  // ---------- SEARCH ----------
  function initSearch() {
    const input = $('searchInput');
    const clear = $('searchClear');
    if (input) {
      let t = null;
      input.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          state.search = input.value.trim();
          state.page = 1;
          if (clear) clear.classList.toggle('show', state.search.length > 0);
          renderProducts();
          renderActiveFilters();
          updateShopUrl();
        }, 250);
      });
      if (clear) clear.addEventListener('click', () => {
        input.value = '';
        state.search = '';
        clear.classList.remove('show');
        state.page = 1;
        renderProducts();
        renderActiveFilters();
        updateShopUrl();
        input.focus();
      });
    }

    const openBtn = $('openSearchBtn');
    if (openBtn) openBtn.addEventListener('click', () => {
      const tienda = document.querySelector('#tienda');
      if (tienda && input) { tienda.scrollIntoView({behavior:'smooth'}); setTimeout(() => input.focus(), 350); }
      else { window.location.href = 'tienda.html?focus=search'; }
    });
  }

  // ---------- SORT ----------
  function initSort() {
    const sel = $('sortSelect');
    if (sel) sel.addEventListener('change', (e) => {
      state.sort = e.target.value;
      state.page = 1;
      renderProducts();
      updateShopUrl();
    });
  }

  // ---------- FEATURED (HOME) ----------
  function renderFeaturedProducts() {
    const grid = $('featuredProducts');
    if (!grid) return;
    // simple: show the first products with stock. No lab grouping.
    const picks = allProducts.filter(p => p.stock > 0).slice(0, 8);
    for (let i=0; picks.length < 8 && i < allProducts.length; i++) {
      if (!picks.find(p=>p.id===allProducts[i].id)) picks.push(allProducts[i]);
    }
    const list = picks.slice(0,8);
    grid.innerHTML = list.map(p => `
      <article class="product-card">
        <a class="product-media" href="producto.html?id=${p.id}">
          <span class="product-badge">Menudeo / Mayoreo</span>
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy">
        </a>
        <div class="product-body">
          <div class="product-cat">Utility Farma</div>
          <h3 class="product-name" title="${escapeHtml(p.name)}"><a href="producto.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
          <div class="product-meta">
            <div class="product-price">${formatMoney(p.price)}</div>
            <div class="product-stock ${p.stock > 0 ? '' : 'out'}"><i class="fa-solid fa-circle"></i> ${p.stock > 0 ? 'Disponible' : 'Sin existencia'}</div>
          </div>
        </div>
        <div class="product-actions">
          <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver</a>
          <button class="btn btn-primary" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>
        </div>
      </article>
    `).join('');
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); addToCart(btn.dataset.add, 1, 'Menudeo'); });
    });
  }

  // ---------- PRODUCT DETAIL PAGE ----------
  function renderProductDetail() {
    const container = $('productDetail');
    if (!container) return;
    const id = getParam('id');
    const p = getProductById(id);
    const titleEl = $('productPageTitle');
    const bc = $('breadcrumbProduct');
    if (!p) {
      if (titleEl) titleEl.textContent = 'Producto no encontrado';
      if (bc) bc.textContent = 'No encontrado';
      container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <i class="fa-solid fa-box-open"></i>
          <h3>No encontramos este producto</h3>
          <p>Puede que el enlace haya cambiado o el producto ya no esté disponible.</p>
          <div style="margin-top:18px;"><a class="btn btn-primary" href="tienda.html">Ir a la tienda</a></div>
        </div>`;
      return;
    }
    if (titleEl) titleEl.textContent = p.name;
    if (bc) bc.textContent = p.name;
    document.title = p.name + ' | Utility Factors';

    const quote = !hasBuyPrice(p);
    const waQuote = `https://wa.me/528115879131?text=${encodeURIComponent(`Hola, me interesa cotizar: ${p.name} (Código: ${p.code})`)}`;
    container.innerHTML = `
      <div class="product-detail-media reveal">
        <div class="product-detail-media-inner">
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}">
        </div>
      </div>
      <div class="product-detail-info reveal">
        <div class="detail-top-actions">
          <button type="button" class="btn btn-outline btn-sm detail-back-btn" id="detailBackBtn"><i class="fa-solid fa-arrow-left"></i> Volver atrás</button>
        </div>
        <p class="modal-product-cat">${escapeHtml(p.category || 'Utility Farma')}</p>
        <h2 class="modal-product-title" style="padding-right:0;">${escapeHtml(p.name)}</h2>
        <div class="detail-price-wrap">
          <div class="detail-price ${quote ? 'is-quote' : ''}">${priceLabel(p)}</div>
          <div class="detail-price-note">${quote ? 'Precio sujeto a cotización' : 'Precio en MXN'} · Código ${escapeHtml(p.code)}${p.tax ? ' · ' + escapeHtml(p.tax) : ''}</div>
        </div>
        <p class="modal-product-desc">${quote
          ? `Producto de <strong>${escapeHtml(p.category)}</strong> disponible para cotización. Escríbenos por WhatsApp y te confirmamos precio, existencia y entrega.`
          : `Producto del catálogo Utility Factors, disponible para venta por <strong>menudeo y mayoreo</strong>. El total se calcula automáticamente en el carrito y se confirma antes del cobro.`}</p>
        <div class="modal-product-meta">
          <span class="meta-pill"><i class="fa-solid fa-boxes-stacked"></i> ${quote ? 'Cotización personalizada' : 'Menudeo y mayoreo'}</span>
          <span class="meta-pill"><i class="fa-solid fa-truck-fast"></i> Envío a todo México</span>
          <span class="meta-pill"><i class="fa-solid ${p.stock > 0 ? 'fa-circle-check' : (quote ? 'fa-clock' : 'fa-circle-xmark')}"></i> ${p.stock > 0 ? `${p.stock} disponibles` : (quote ? 'Bajo pedido' : 'Sin existencia')}</span>
        </div>
        <div class="modal-purchase-box">
          <h4>${quote ? 'Solicita tu cotización' : 'Configura tu pedido'}</h4>
          ${quote ? `
            <p class="modal-note" style="margin-top:0;"><i class="fa-solid fa-circle-info"></i> Este producto se cotiza por WhatsApp para darte precio y disponibilidad actualizados.</p>
            <div class="modal-actions">
              <a class="btn btn-primary" id="detailWhatsApp" href="${waQuote}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp"></i> Cotizar por WhatsApp</a>
              <a class="btn btn-outline" href="tienda.html"><i class="fa-solid fa-store"></i> Ver tienda</a>
            </div>
          ` : `
          <div class="purchase-type-row" id="detailPurchaseTypes">
            <button type="button" class="purchase-type active" data-ptype="Menudeo">Menudeo</button>
            <button type="button" class="purchase-type" data-ptype="Mayoreo">Mayoreo</button>
          </div>
          <div class="modal-qty-row">
            <label for="detailQty">Cantidad</label>
            <div class="qty-control">
              <button type="button" id="detailQtyDec" aria-label="Disminuir">−</button>
              <input type="number" id="detailQty" min="1" value="1" />
              <button type="button" id="detailQtyInc" aria-label="Aumentar">+</button>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn btn-primary" id="detailAddToCart"><i class="fa-solid fa-cart-plus"></i> Agregar al carrito</button>
            <a class="btn btn-outline" id="detailWhatsApp" target="_blank" rel="noopener noreferrer" href="https://wa.me/528115879131?text=${encodeURIComponent(`Hola, me interesa este producto: ${p.name} (Código ${p.code}, ${formatMoney(p.price)} MXN)`)}"><i class="fa-brands fa-whatsapp"></i> Cotizar por WhatsApp</a>
          </div>
          <p class="modal-note"><i class="fa-solid fa-circle-info"></i> Precios publicados en MXN. Los precios y existencias pueden cambiar sin previo aviso; el total se confirma antes del cobro.</p>
          `}
        </div>
        <div class="product-detail-assurance">
          <div class="assurance-item"><i class="fa-solid fa-shield-halved"></i><span>Atención confiable</span></div>
          <div class="assurance-item"><i class="fa-solid fa-headset"></i><span>Asesoría personalizada</span></div>
          <div class="assurance-item"><i class="fa-solid fa-file-invoice"></i><span>Facturación disponible</span></div>
        </div>
      </div>
    `;

    on($('detailBackBtn'), 'click', () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = 'tienda.html';
    });

    let ptype = 'Menudeo';
    let qty = 1;
    const qtyInput = $('detailQty');
    container.querySelectorAll('[data-ptype]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-ptype]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ptype = btn.dataset.ptype;
        updateWa();
      });
    });
    function updateWa(){
      const wa = $('detailWhatsApp');
      if (wa && !quote) wa.href = 'https://wa.me/528115879131?text=' + encodeURIComponent(`Hola, me interesa este producto: ${p.name} (Cantidad: ${qty}, ${ptype})`);
    }
    on($('detailQtyDec'), 'click', () => { qty = Math.max(1, qty-1); if (qtyInput) qtyInput.value = qty; updateWa(); });
    on($('detailQtyInc'), 'click', () => { qty = Math.min(9999, qty+1); if (qtyInput) qtyInput.value = qty; updateWa(); });
    on(qtyInput, 'input', () => { qty = Math.max(1, Math.min(9999, parseInt(qtyInput?.value,10)||1)); updateWa(); });
    on($('detailAddToCart'), 'click', () => {
      qty = Math.max(1, Math.min(9999, parseInt(qtyInput?.value,10)||1));
      addToCart(p.id, qty, ptype);
    });

    renderRelatedProducts(p);
  }

  function renderRelatedProducts(product) {
    const grid = $('relatedProducts');
    if (!grid) return;
    const sameCat = allProducts.filter(p => p.id !== product.id && p.category === product.category);
    const sameSection = allProducts.filter(p => p.id !== product.id && p.section === product.section && p.category !== product.category);
    const fallback = allProducts.filter(p => p.id !== product.id);
    const list = (sameCat.length ? sameCat : []).concat(sameSection, fallback)
      .filter((p, i, arr) => arr.findIndex(x => x.id === p.id) === i)
      .slice(0, 4);
    grid.innerHTML = list.map(p => {
      const quote = !hasBuyPrice(p);
      const stockLabel = p.stock > 0 ? 'Disponible' : (quote ? 'Bajo pedido' : 'Sin existencia');
      const stockClass = p.stock > 0 ? '' : (quote ? 'quote' : 'out');
      return `
      <article class="product-card">
        <a class="product-media" href="producto.html?id=${p.id}">
          <span class="product-badge">${quote ? escapeHtml(p.category) : 'Menudeo / Mayoreo'}</span>
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy">
        </a>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(p.category || 'Utility Farma')}</div>
          <h3 class="product-name" title="${escapeHtml(p.name)}"><a href="producto.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
          <div class="product-meta">
            <div class="product-price ${quote ? 'is-quote' : ''}">${priceLabel(p)}</div>
            <div class="product-stock ${stockClass}"><i class="fa-solid fa-circle"></i> ${stockLabel}</div>
          </div>
        </div>
        <div class="product-actions">
          <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver</a>
          ${quote
            ? `<a class="btn btn-primary" href="https://wa.me/528115879131?text=${encodeURIComponent(`Hola, me interesa cotizar: ${p.name} (Código: ${p.code})`)}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp"></i> Cotizar</a>`
            : `<button class="btn btn-primary" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>`}
        </div>
      </article>
    `;}).join('');
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); addToCart(btn.dataset.add, 1, 'Menudeo'); });
    });
  }

  // ---------- MISC ----------
  function initImageFallback() {
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG' || img.dataset.ufFallback === '1') return;
      img.dataset.ufFallback = '1';
      img.src = FALLBACK_IMG;
      img.style.objectFit = 'contain';
      img.style.padding = '24px';
    }, true);
  }

  function initBackToTop() {
    const btn = $('backToTop');
    window.addEventListener('scroll', () => {
      btn.classList.toggle('show', window.scrollY > 600);
    }, {passive:true});
    btn.addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));
  }

  function initSmoothAnchors() {
    qa('a[href^="#"]').forEach(a => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({behavior:'smooth', block:'start'});
        }
      });
    });
  }

  // ---------- INIT ----------
  function bindEvents() {
    // cart
    on($('cartTrigger'), 'click', openCart);
    on($('closeCart'), 'click', closeCart);
    on($('cartOverlay'), 'click', closeCart);
    on($('continueShopping'), 'click', () => { closeCart(); const t=document.querySelector('#tienda'); if(t) t.scrollIntoView({behavior:'smooth'}); else window.location.href='tienda.html'; });
    on($('checkoutBtn'), 'click', () => { closeCart(); openCheckout(); });

    // product modal
    on($('closeProductModal'), 'click', closeProductModal);
    on($('productModal'), 'click', (e) => { if (e.target === $('productModal')) closeProductModal(); });

    // checkout modal
    on($('closeCheckoutModal'), 'click', closeCheckout);
    on($('checkoutModal'), 'click', (e) => { if (e.target === $('checkoutModal')) closeCheckout(); });
    on($('checkoutForm'), 'submit', handleCheckoutSubmit);
    on($('paymentMethod'), 'change', syncPaymentUI);

    // success
    on($('successClose'), 'click', () => { $('successModal').classList.remove('open'); document.body.style.overflow=''; window.location.href='tienda.html'; });
    on($('successModal'), 'click', (e) => { if (e.target === $('successModal')) { $('successModal').classList.remove('open'); document.body.style.overflow=''; } });

    // contact
    on($('contactForm'), 'submit', handleContactSubmit);

    // clear filters
    on($('clearFilters'), 'click', () => {
      state.search = '';
      state.onlyAvailable = false;
      state.sort = 'featured';
      state.cat = 'all';
      state.page = 1;
      const si=$('searchInput'); if(si) si.value='';
      const sc=$('searchClear'); if(sc) sc.classList.remove('show');
      const ss=$('sortSelect'); if(ss) ss.value='featured';
      syncAvailabilityUI();
      syncCatUI();
      renderProducts();
      renderActiveFilters();
      updateShopUrl();
    });

    // escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCart();
        closeProductModal();
        closeCheckout();
        if ($('successModal')) $('successModal').classList.remove('open');
        if (!$('cartDrawer') || !$('cartDrawer').classList.contains('open')) document.body.style.overflow = '';
      }
    });
  }

  // ---------- VISUAL ENHANCEMENTS ----------
  function initScrollProgress() {
    const bar = document.getElementById('scrollProgress');
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  }

  function initHeaderScroll() {
    const header = document.getElementById('header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 20);
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  }

  function initReveal() {
    const els = Array.from(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    // stagger elements that are in grids
    document.querySelectorAll('.trust-bar-inner, .hero-stats').forEach(group => {
      Array.from(group.querySelectorAll('.reveal')).forEach((el, i) => {
        el.style.transitionDelay = (i * 0.08) + 's';
      });
    });
    const show = (el) => el.classList.add('visible');
    // make hero elements visible immediately with a slight stagger
    document.querySelectorAll('.hero .reveal').forEach((el, i) => {
      el.style.transitionDelay = (0.15 + i * 0.12) + 's';
      requestAnimationFrame(() => show(el));
    });
    if (!('IntersectionObserver' in window)) { els.forEach(show); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          show(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, {threshold: 0.12, rootMargin: '0px 0px -40px 0px'});
    els.forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  }

  function initCounters() {
    const counters = Array.from(document.querySelectorAll('[data-count]'));
    if (!counters.length) return;
    const animate = (el) => {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      const target = parseInt(el.dataset.count, 10) || 0;
      const suffix = el.dataset.suffix || '';
      const duration = 1600;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.floor(ease * target) + suffix;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target + suffix;
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { counters.forEach(animate); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) { animate(entry.target); io.unobserve(entry.target); } });
    }, {threshold: 0.5});
    counters.forEach(c => io.observe(c));
  }

  function initParallax() {
    const shapes = Array.from(document.querySelectorAll('.hshape'));
    if (!shapes.length) return;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > window.innerHeight * 1.2) return;
      shapes.forEach((s, i) => {
        const speed = (i % 2 === 0 ? 0.18 : 0.1) + i * 0.02;
        s.style.marginTop = (y * speed) + 'px';
      });
    };
    window.addEventListener('scroll', onScroll, {passive:true});
  }

  function init() {
    try {
      bindEvents();
      initHeroSlider();
      initMobileNav();
      initSearch();
      initSort();
      initAvailability();
      initCategoryFilter();
      applyUrlState();
      initBackToTop();
      renderCategories();
      renderProducts();
      renderFeaturedProducts();
      renderProductDetail();
      renderCart();
      initImageFallback();
      syncPaymentUI();
      initScrollProgress();
      initHeaderScroll();
      initReveal();
      initCounters();
      initParallax();
      // Re-apply URL state after all init listeners are attached.
      applyUrlState();
      renderActiveFilters();
      renderProducts();
      window.UF = { addToCart, openCart };
      console.log('Utility Factors store ready. Products:', allProducts.length);
    } catch (err) {
      console.error('UF init error:', err);
      // Never leave the page hidden due to animations
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    }
  }

  let _didInit = false;
  function safeInit(){ if (_didInit) return; _didInit = true; init(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', safeInit);
  } else {
    safeInit();
  }

})();
