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
  const CATEGORIES = [
    { name: 'Pruebas de COVID', slug: 'covid-test', icon: 'fa-virus-covid', desc: 'Pruebas de detección SARS-CoV-2 acreditadas y de alta sensibilidad.' },
    { name: 'Equipo de Protección COVID', slug: 'covid-ppe', icon: 'fa-head-side-mask', desc: 'Protección clínica para entornos de riesgo y cuidado de la salud.' },
    { name: 'Insumos Médicos', slug: 'medico', icon: 'fa-stethoscope', desc: 'Equipo e insumos médicos para clínicas, hospitales y consultorios.' },
    { name: 'Insumos de Laboratorio', slug: 'lab', icon: 'fa-flask-vial', desc: 'Material y suministros confiables para laboratorio.' },
    { name: 'Equipo de Protección Personal', slug: 'epp', icon: 'fa-helmet-safety', desc: 'EPP certificado para proteger a tu equipo de trabajo.' },
    { name: 'Insumos Industriales', slug: 'industrial', icon: 'fa-industry', desc: 'Soluciones de mantenimiento, ferretería industrial y herramentales.' },
    { name: 'Soluciones de Empaque', slug: 'empaque', icon: 'fa-boxes-packing', desc: 'Cajas, tarimas y empaque a la medida para tu operación.' },
    { name: 'Soluciones de Limpieza', slug: 'limpieza', icon: 'fa-pump-soap', desc: 'Artículos de limpieza y jarciería por menudeo y mayoreo.' },
    { name: 'Utility Technology', slug: 'tech', icon: 'fa-video', desc: 'Videovigilancia, seguridad, redes y soluciones tecnológicas.' }
  ];

  const CATEGORY_ICONS = Object.fromEntries(CATEGORIES.map(c => [c.name, c.icon]));
  const CATEGORY_DESCS = Object.fromEntries(CATEGORIES.map(c => [c.name, c.desc]));
  const FALLBACK_IMG = 'https://utilityfactors.com/wp-content/uploads/2021/02/Logo-Horizontal-500-Blanco.png';

  // Products come from products.js (global PRODUCTS)
  const allProducts = (window.PRODUCTS || []).map((p, i) => ({
    id: i + 1,
    name: p.name,
    category: p.cat,
    catSlug: p.catSlug,
    img: p.img || FALLBACK_IMG,
    url: p.url || '#'
  }));

  // ---------- STATE ----------
  const state = {
    search: '',
    category: 'all',
    sort: 'featured',
    page: 1,
    perPage: 24,
    cart: loadCart()
  };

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
  function formatMoney(n){
    return '$' + Number(n).toLocaleString('es-MX', {minimumFractionDigits:2, maximumFractionDigits:2});
  }
  function getCartCount(){ return state.cart.reduce((s,i)=>s+i.qty,0); }
  function saveCart(){ localStorage.setItem('uf_cart', JSON.stringify(state.cart)); }
  function loadCart(){
    try { return JSON.parse(localStorage.getItem('uf_cart') || '[]'); } catch(e){ return []; }
  }
  function getProductById(id){ return allProducts.find(p => p.id === id); }

  // ---------- CART ----------
  function addToCart(productId, qty = 1, purchaseType = 'Menudeo') {
    const product = getProductById(productId);
    if (!product) return;
    const existing = state.cart.find(i => i.id === productId && i.purchaseType === purchaseType);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        category: product.category,
        img: product.img,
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
    $('cartTotal').textContent = count > 0 ? 'A cotizar' : '$0.00';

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
        <img class="cart-item-img" src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" onerror="this.src='${FALLBACK_IMG}'">
        <div class="cart-item-info">
          <div class="cart-item-name">${escapeHtml(item.name)}</div>
          <div class="cart-item-cat">${escapeHtml(item.category)} · ${escapeHtml(item.purchaseType)}</div>
          <div class="cart-item-controls">
            <div class="qty-mini">
              <button type="button" aria-label="Menos" data-cart-dec="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}">−</button>
              <input type="number" min="1" value="${item.qty}" data-cart-qty="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}" aria-label="Cantidad">
              <button type="button" aria-label="Más" data-cart-inc="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}">+</button>
            </div>
            <span class="cart-item-price">A cotizar</span>
          </div>
          <button class="cart-remove" data-cart-remove="${item.id}" data-ptype="${escapeHtml(item.purchaseType)}"><i class="fa-solid fa-trash-can"></i> Quitar</button>
        </div>
      </div>
    `).join('');

    // wire events
    container.querySelectorAll('[data-cart-dec]').forEach(btn => {
      btn.addEventListener('click', () => updateCartQty(Number(btn.dataset.cartDec), btn.dataset.ptype, -1));
    });
    container.querySelectorAll('[data-cart-inc]').forEach(btn => {
      btn.addEventListener('click', () => updateCartQty(Number(btn.dataset.cartInc), btn.dataset.ptype, 1));
    });
    container.querySelectorAll('[data-cart-qty]').forEach(inp => {
      inp.addEventListener('change', () => setCartQty(Number(inp.dataset.cartQty), inp.dataset.ptype, parseInt(inp.value, 10)));
    });
    container.querySelectorAll('[data-cart-remove]').forEach(btn => {
      btn.addEventListener('click', () => removeFromCart(Number(btn.dataset.cartRemove), btn.dataset.ptype));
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

  // ---------- CATEGORIES RENDER ----------
  function renderCategories() {
    const grid = $('categoriesGrid');
    grid.innerHTML = CATEGORIES.map((c, idx) => {
      const count = allProducts.filter(p => p.category === c.name).length;
      const featured = c.name === 'Insumos Médicos' ? 'featured' : '';
      return `
        <a class="category-card ${featured} reveal" style="transition-delay:${Math.min(idx*0.05,0.4)}s" href="tienda.html?cat=${encodeURIComponent(c.name)}" data-cat="${escapeHtml(c.name)}">
          <div class="category-icon"><i class="fa-solid ${c.icon}"></i></div>
          <h3>${escapeHtml(c.name)}</h3>
          <p>${escapeHtml(c.desc)}</p>
          <span class="cat-link">Ver productos (${count}) <i class="fa-solid fa-arrow-right"></i></span>
        </a>`;
    }).join('');

    grid.querySelectorAll('[data-cat]').forEach(card => {
      card.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = card.dataset.cat;
        state.category = cat;
        state.page = 1;
        syncCategoryFilters();
        renderProducts();
        document.querySelector('#tienda').scrollIntoView({behavior:'smooth'});
      });
    });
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
    if (state.category && state.category !== 'all') {
      list = list.filter(p => p.category === state.category);
    }
    if (state.search) {
      const q = state.search.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      list = list.filter(p => {
        const hay = (p.name + ' ' + p.category).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        return hay.includes(q);
      });
    }
    if (state.sort === 'az') {
      list.sort((a,b) => a.name.localeCompare(b.name, 'es'));
    } else if (state.sort === 'za') {
      list.sort((a,b) => b.name.localeCompare(a.name, 'es'));
    } else {
      // featured: keep original order but stable
    }
    return list;
  }

  function renderCategoryFilters() {
    const container = $('categoryFilters');
    const cats = CATEGORIES.map(c => {
      const count = allProducts.filter(p => p.category === c.name).length;
      return {name: c.name, count};
    });
    container.innerHTML = `
      <label class="filter-item">
        <input type="radio" name="catFilter" value="all" ${state.category === 'all' ? 'checked' : ''}>
        <span>Todas las categorías</span>
        <span class="count">${allProducts.length}</span>
      </label>
      ${cats.map(c => `
        <label class="filter-item">
          <input type="radio" name="catFilter" value="${escapeHtml(c.name)}" ${state.category === c.name ? 'checked' : ''}>
          <span>${escapeHtml(c.name)}</span>
          <span class="count">${c.count}</span>
        </label>
      `).join('')}
    `;
    container.querySelectorAll('input[name="catFilter"]').forEach(inp => {
      inp.addEventListener('change', () => {
        state.category = inp.value;
        state.page = 1;
        renderProducts();
        renderActiveFilters();
        updateShopUrl();
      });
    });
  }

  function syncCategoryFilters() {
    const inputs = qa('input[name="catFilter"]');
    inputs.forEach(inp => { inp.checked = inp.value === state.category; });
    renderActiveFilters();
  }

  function updateShopUrl() {
    if (pageName() !== 'tienda.html') return;
    const params = new URLSearchParams();
    if (state.category && state.category !== 'all') params.set('cat', state.category);
    if (state.search) params.set('q', state.search);
    if (state.page > 1) params.set('page', String(state.page));
    const q = params.toString();
    const url = 'tienda.html' + (q ? '?' + q : '');
    history.replaceState(null, '', url);
  }

  function applyUrlState() {
    const cat = getParam('cat');
    const q = getParam('q');
    const focus = getParam('focus');
    const pg = parseInt(getParam('page'), 10);
    if (cat && CATEGORIES.some(c => c.name === cat)) state.category = cat;
    if (q) { state.search = q; const si=$('searchInput'); if(si){ si.value=q; const sc=$('searchClear'); if(sc) sc.classList.toggle('show', !!q); } }
    if (pg > 1) state.page = pg;
    if (focus === 'search') { setTimeout(()=>{ const si=$('searchInput'); if(si) si.focus(); }, 400); }
  }

  function renderActiveFilters() {
    const container = $('activeFilters');
    if (!container) return;
    const pills = [];
    if (state.category && state.category !== 'all') {
      pills.push(`<span class="filter-pill">${escapeHtml(state.category)} <button type="button" data-clear="category" aria-label="Quitar filtro"><i class="fa-solid fa-xmark"></i></button></span>`);
    }
    if (state.search) {
      pills.push(`<span class="filter-pill">Búsqueda: "${escapeHtml(state.search)}" <button type="button" data-clear="search" aria-label="Quitar búsqueda"><i class="fa-solid fa-xmark"></i></button></span>`);
    }
    container.innerHTML = pills.join('');
    container.querySelectorAll('[data-clear="category"]').forEach(b => b.addEventListener('click', () => {
      state.category = 'all'; state.page = 1; syncCategoryFilters(); renderProducts(); updateShopUrl();
    }));
    container.querySelectorAll('[data-clear="search"]').forEach(b => b.addEventListener('click', () => {
      state.search = ''; const si=$('searchInput'); if(si) si.value=''; const sc=$('searchClear'); if(sc) sc.classList.remove('show'); state.page = 1; renderProducts(); renderActiveFilters(); updateShopUrl();
    }));
  }

  function renderProducts() {
    const grid = $('productsGrid');
    const filtered = getFilteredProducts();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > totalPages) state.page = totalPages;
    const start = (state.page - 1) * state.perPage;
    const pageItems = filtered.slice(start, start + state.perPage);

    $('resultsCount').textContent = `${total} producto${total === 1 ? '' : 's'}`;
    renderActiveFilters();

    if (pageItems.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-box-open"></i>
          <h3>No encontramos productos</h3>
          <p>Prueba con otra búsqueda o limpia los filtros para ver más resultados.</p>
        </div>`;
      $('pagination').innerHTML = '';
      return;
    }

    grid.innerHTML = pageItems.map(p => `
      <article class="product-card" data-product-id="${p.id}">
        <a class="product-media" href="producto.html?id=${p.id}" data-open-product="${p.id}">
          <span class="product-badge">Menudeo / Mayoreo</span>
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';this.style.objectFit='contain';this.style.padding='30px';">
        </a>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(p.category)}</div>
          <h3 class="product-name" title="${escapeHtml(p.name)}"><a href="producto.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
          <div class="product-meta">
            <div class="product-price">Precio <span>a cotizar</span></div>
            <div class="product-stock"><i class="fa-solid fa-circle"></i> Disponible</div>
          </div>
        </div>
        <div class="product-actions">
          <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver</a>
          <button class="btn btn-primary" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>
        </div>
      </article>
    `).join('');

    // wire
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); addToCart(Number(btn.dataset.add), 1, 'Menudeo'); });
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
    body.innerHTML = `
      <div class="modal-product-media">
        <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';">
      </div>
      <div class="modal-product-info">
        <p class="modal-product-cat">${escapeHtml(p.category)}</p>
        <h2 class="modal-product-title">${escapeHtml(p.name)}</h2>
        <p class="modal-product-desc">
          Producto disponible para venta por <strong>menudeo y mayoreo</strong>. Agrega la cantidad que necesitas y nuestro equipo confirmará precio y disponibilidad según tu volumen.
        </p>
        <div class="modal-product-meta">
          <span class="meta-pill"><i class="fa-solid fa-boxes-stacked"></i> Menudeo y mayoreo</span>
          <span class="meta-pill"><i class="fa-solid fa-truck-fast"></i> Envío disponible</span>
          <span class="meta-pill"><i class="fa-solid fa-circle-check"></i> Disponible</span>
        </div>
        <div class="modal-purchase-box">
          <h4>Configura tu pedido</h4>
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
          <p class="modal-note"><i class="fa-solid fa-circle-info"></i> El precio se confirma según la cantidad y el tipo de compra. Te contactaremos para validar el total antes de procesar el pago.</p>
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
        <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" onerror="this.src='${FALLBACK_IMG}'">
        <div class="summary-item-info">
          <div class="summary-item-name">${escapeHtml(item.name)}</div>
          <div class="summary-item-meta">${escapeHtml(item.purchaseType)} · Cant: ${item.qty}</div>
        </div>
        <div class="summary-item-price">A cotizar</div>
      </div>
    `).join('');
    $('checkoutSubtotal').textContent = state.cart.length ? 'A cotizar' : '$0.00';
    $('checkoutTotal').textContent = state.cart.length ? 'A cotizar' : '$0.00';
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
    lines.push(`Notas: ${formData.notes || '-'}`);
    lines.push('');
    lines.push('PRODUCTOS:');
    state.cart.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} | Cant: ${item.qty} | ${item.purchaseType} | Cat: ${item.category}`);
    });
    lines.push('');
    lines.push(`Total de piezas: ${getCartCount()}`);
    lines.push('Total: A cotizar (confirmar precio por menudeo/mayoreo)');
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

    // Save order locally (demo / record)
    const orderRecord = { id: orderId, date: new Date().toISOString(), customer: data, items: state.cart.slice(), total: 'A cotizar' };
    try {
      const orders = JSON.parse(localStorage.getItem('uf_orders') || '[]');
      orders.unshift(orderRecord);
      localStorage.setItem('uf_orders', JSON.stringify(orders.slice(0, 20)));
    } catch(err) {}

    // Prepare WhatsApp link
    const waMsg = encodeURIComponent(orderText);
    const waLink = `https://wa.me/528124747547?text=${waMsg}`;
    $('successWhatsapp').href = waLink;

    // Also trigger mailto as backup (opens email client)
    const mailSubject = encodeURIComponent(`Nuevo pedido ${orderId} - Utility Factors`);
    const mailBody = encodeURIComponent(orderText);
    const mailLink = `mailto:ventas@utilityfactors.com?subject=${mailSubject}&body=${mailBody}`;

    // Configure success message based on payment method
    const msg = $('successMessage');
    if (data.paymentMethod === 'Tarjeta') {
      msg.textContent = `Gracias ${data.name.split(' ')[0]}. Recibimos tu pedido ${orderId}. Un asesor confirmará disponibilidad y el total final (menudeo/mayoreo) para procesar tu pago de forma segura y coordinar el envío.`;
    } else if (data.paymentMethod === 'Transferencia') {
      msg.textContent = `Gracias ${data.name.split(' ')[0]}. Recibimos tu pedido ${orderId}. Te enviaremos los datos de transferencia/SPEI y el total confirmado por WhatsApp o correo.`;
    } else {
      msg.textContent = `Gracias ${data.name.split(' ')[0]}. Recibimos tu pedido ${orderId}. Te compartiremos el link de pago de Mercado Pago con el total confirmado.`;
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
    if (method === 'Tarjeta') {
      cardFields.style.display = '';
      paymentAlt.style.display = 'none';
    } else {
      cardFields.style.display = 'none';
      paymentAlt.style.display = '';
      const msg = method === 'Transferencia'
        ? '<i class="fa-solid fa-building-columns"></i> Al confirmar, recibirás los datos bancarios para transferencia/SPEI y la confirmación de tu pedido por un canal oficial.'
        : '<i class="fa-solid fa-link"></i> Al confirmar, recibirás un enlace de pago seguro de Mercado Pago junto con el total confirmado.';
      paymentAlt.innerHTML = `<p>${msg}</p>`;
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
    window.location.href = `mailto:ventas@utilityfactors.com?subject=${subject}&body=${body}`;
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
          updateShopUrl();
        }, 250);
      });
      if (clear) clear.addEventListener('click', () => {
        input.value = '';
        state.search = '';
        clear.classList.remove('show');
        state.page = 1;
        renderProducts();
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
    });
  }

  // ---------- FEATURED (HOME) ----------
  function renderFeaturedProducts() {
    const grid = $('featuredProducts');
    if (!grid) return;
    // pick a nice mix: a few from key categories
    const picks = [];
    const want = ['Insumos Médicos','Equipo de Protección Personal','Insumos Industriales','Pruebas de COVID','Soluciones de Limpieza','Utility Technology','Soluciones de Empaque'];
    want.forEach(cat => {
      const items = allProducts.filter(p => p.category === cat);
      for (let i=0;i<2 && i<items.length;i++) picks.push(items[i]);
    });
    // fallback fill
    for (let i=0; picks.length < 8 && i < allProducts.length; i++) {
      if (!picks.find(p=>p.id===allProducts[i].id)) picks.push(allProducts[i]);
    }
    const list = picks.slice(0,8);
    grid.innerHTML = list.map(p => `
      <article class="product-card">
        <a class="product-media" href="producto.html?id=${p.id}">
          <span class="product-badge">Menudeo / Mayoreo</span>
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';this.style.objectFit='contain';this.style.padding='30px';">
        </a>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(p.category)}</div>
          <h3 class="product-name" title="${escapeHtml(p.name)}"><a href="producto.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
          <div class="product-meta">
            <div class="product-price">Precio <span>a cotizar</span></div>
            <div class="product-stock"><i class="fa-solid fa-circle"></i> Disponible</div>
          </div>
        </div>
        <div class="product-actions">
          <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver</a>
          <button class="btn btn-primary" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>
        </div>
      </article>
    `).join('');
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); addToCart(Number(btn.dataset.add), 1, 'Menudeo'); });
    });
  }

  // ---------- PRODUCT DETAIL PAGE ----------
  function renderProductDetail() {
    const container = $('productDetail');
    if (!container) return;
    const id = parseInt(getParam('id'), 10);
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

    container.innerHTML = `
      <div class="product-detail-media reveal">
        <div class="product-detail-media-inner">
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';">
        </div>
      </div>
      <div class="product-detail-info reveal">
        <p class="modal-product-cat">${escapeHtml(p.category)}</p>
        <h2 class="modal-product-title" style="padding-right:0;">${escapeHtml(p.name)}</h2>
        <p class="modal-product-desc">Producto disponible para venta por <strong>menudeo y mayoreo</strong>. Agrega la cantidad que necesitas y nuestro equipo confirmará precio y disponibilidad según tu volumen.</p>
        <div class="modal-product-meta">
          <span class="meta-pill"><i class="fa-solid fa-boxes-stacked"></i> Menudeo y mayoreo</span>
          <span class="meta-pill"><i class="fa-solid fa-truck-fast"></i> Envío a todo México</span>
          <span class="meta-pill"><i class="fa-solid fa-circle-check"></i> Disponible</span>
        </div>
        <div class="modal-purchase-box">
          <h4>Configura tu pedido</h4>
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
            <a class="btn btn-outline" id="detailWhatsApp" target="_blank" rel="noopener noreferrer" href="https://wa.me/528124747547?text=${encodeURIComponent('Hola, me interesa este producto: ' + p.name)}"><i class="fa-brands fa-whatsapp"></i> Cotizar por WhatsApp</a>
          </div>
          <p class="modal-note"><i class="fa-solid fa-circle-info"></i> El precio se confirma según la cantidad y el tipo de compra. Te contactaremos para validar el total antes de procesar el pago.</p>
        </div>
        <div class="product-detail-assurance">
          <div class="assurance-item"><i class="fa-solid fa-shield-halved"></i><span>Pago seguro por link oficial</span></div>
          <div class="assurance-item"><i class="fa-solid fa-headset"></i><span>Asesoría personalizada</span></div>
          <div class="assurance-item"><i class="fa-solid fa-file-invoice"></i><span>Facturación disponible</span></div>
        </div>
      </div>
    `;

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
      if (wa) wa.href = 'https://wa.me/528124747547?text=' + encodeURIComponent(`Hola, me interesa este producto: ${p.name} (Cantidad: ${qty}, ${ptype})`);
    }
    on($('detailQtyDec'), 'click', () => { qty = Math.max(1, qty-1); qtyInput.value = qty; updateWa(); });
    on($('detailQtyInc'), 'click', () => { qty = Math.min(9999, qty+1); qtyInput.value = qty; updateWa(); });
    on(qtyInput, 'input', () => { qty = Math.max(1, Math.min(9999, parseInt(qtyInput.value,10)||1)); updateWa(); });
    on($('detailAddToCart'), 'click', () => {
      qty = Math.max(1, Math.min(9999, parseInt(qtyInput.value,10)||1));
      addToCart(p.id, qty, ptype);
    });

    renderRelatedProducts(p);
  }

  function renderRelatedProducts(product) {
    const grid = $('relatedProducts');
    if (!grid) return;
    const list = allProducts.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
    grid.innerHTML = list.map(p => `
      <article class="product-card">
        <a class="product-media" href="producto.html?id=${p.id}">
          <span class="product-badge">Menudeo / Mayoreo</span>
          <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';this.style.objectFit='contain';this.style.padding='30px';">
        </a>
        <div class="product-body">
          <div class="product-cat">${escapeHtml(p.category)}</div>
          <h3 class="product-name" title="${escapeHtml(p.name)}"><a href="producto.html?id=${p.id}">${escapeHtml(p.name)}</a></h3>
          <div class="product-meta">
            <div class="product-price">Precio <span>a cotizar</span></div>
            <div class="product-stock"><i class="fa-solid fa-circle"></i> Disponible</div>
          </div>
        </div>
        <div class="product-actions">
          <a class="btn btn-outline" href="producto.html?id=${p.id}"><i class="fa-regular fa-eye"></i> Ver</a>
          <button class="btn btn-primary" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Agregar</button>
        </div>
      </article>
    `).join('');
    grid.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); addToCart(Number(btn.dataset.add), 1, 'Menudeo'); });
    });
  }

  // ---------- MISC ----------
  function initBackToTop() {
    const btn = $('backToTop');
    window.addEventListener('scroll', () => {
      btn.classList.toggle('show', window.scrollY > 600);
    }, {passive:true});
    btn.addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));
  }

  function initFooterCategoryLinks() {
    qa('[data-filter-cat]').forEach(link => {
      link.addEventListener('click', (e) => {
        const cat = link.dataset.filterCat;
        if (!cat) return;
        e.preventDefault();
        window.location.href = 'tienda.html?cat=' + encodeURIComponent(cat);
      });
    });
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
      state.category = 'all';
      state.search = '';
      state.page = 1;
      const si=$('searchInput'); if(si) si.value='';
      const sc=$('searchClear'); if(sc) sc.classList.remove('show');
      syncCategoryFilters();
      renderProducts();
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
      applyUrlState();
      bindEvents();
      initHeroSlider();
      initMobileNav();
      initSearch();
      initSort();
      initBackToTop();
      initFooterCategoryLinks();
      renderCategories();
      renderCategoryFilters();
      renderProducts();
      renderFeaturedProducts();
      renderProductDetail();
      renderCart();
      syncPaymentUI();
      initScrollProgress();
      initHeaderScroll();
      initReveal();
      initCounters();
      initParallax();
      window.UF = { addToCart, openCart };
      console.log('Utility Factors store ready. Products:', allProducts.length);
    } catch (err) {
      console.error('UF init error:', err);
      // Never leave the page hidden due to animations
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
