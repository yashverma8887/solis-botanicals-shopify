/**
 * Solis Botanicals — Storefront Simulator & Build-Your-Box Cart State
 * Mirrors the exact Shopify Dawn /cart/add.js + _box_id grouping flow.
 */

const CATALOG = [
  {
    id: 44101,
    title: 'Saffron Glow Serum',
    type: 'Serum',
    image: 'assets/images/prod-serum.svg',
    variants: [
      { id: 441011, label: '30ml', price: 899 },
      { id: 441012, label: '50ml', price: 1299 }
    ]
  },
  {
    id: 44102,
    title: 'Vetiver Mist Toner',
    type: 'Toner',
    image: 'assets/images/prod-mist.svg',
    variants: [
      { id: 441021, label: '100ml', price: 650 },
      { id: 441022, label: '200ml', price: 950 }
    ]
  },
  {
    id: 44103,
    title: 'Wild Rose Lip Balm',
    type: 'Lip Care',
    image: 'assets/images/prod-balm.svg',
    variants: [
      { id: 441031, label: 'Tinted Rose', price: 450 },
      { id: 441032, label: 'Clear Botanical', price: 450 }
    ]
  },
  {
    id: 44104,
    title: 'Cedarwood Soy Candle',
    type: 'Home Ritual',
    image: 'assets/images/prod-candle.svg',
    variants: [{ id: 441041, label: '180g', price: 799 }]
  },
  {
    id: 44105,
    title: 'Oat & Honey Cleanser',
    type: 'Cleanser',
    image: 'assets/images/prod-cleanser.svg',
    variants: [{ id: 441051, label: '120ml', price: 699 }]
  },
  {
    id: 44106,
    title: 'Jasmine Night Cream',
    type: 'Moisturizer',
    image: 'assets/images/prod-cream.svg',
    variants: [{ id: 441061, label: '50g', price: 950 }]
  }
];

const STORAGE_KEY = 'solis_cart_boxes_v1';
let selectedSlots = [];
let cartBoxes = loadCart();

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cartBoxes));
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initHomeFeatured();
  initBoxBuilder();
  initCartDrawer();
  renderCart();
});

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-menu-drawer');
  if (!btn || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close mobile menu' : 'Open mobile menu');
    btn.innerHTML = open ? '&times;' : '&#9776;';
  };

  btn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
}

function initHomeFeatured() {
  const grid = document.getElementById('home-featured-grid');
  if (!grid) return;

  grid.innerHTML = CATALOG.map((p) => `
    <article class="prod-card">
      <div class="prod-media">
        <img src="${p.image}" alt="${p.title}">
        <span class="prod-tag">${p.type}</span>
      </div>
      <div class="prod-body">
        <div class="prod-head">
          <h3 class="prod-title">${p.title}</h3>
          <span class="prod-price">₹${p.variants[0].price}</span>
        </div>
        <a href="build-your-box.html" class="prod-add-btn" style="text-align: center;">Add via Box Builder &rarr;</a>
      </div>
    </article>
  `).join('');
}

function initBoxBuilder() {
  const grid = document.getElementById('byb-product-grid');
  if (!grid) return;

  grid.innerHTML = CATALOG.map((p, idx) => `
    <article class="prod-card">
      <div class="prod-media">
        <img src="${p.image}" alt="${p.title}">
        <span class="prod-tag">${p.type}</span>
      </div>
      <div class="prod-body">
        <div class="prod-head">
          <h3 class="prod-title">${p.title}</h3>
          <span class="prod-price" id="price-${idx}">₹${p.variants[0].price}</span>
        </div>
        <select class="prod-select" id="select-${idx}" aria-label="Choose option for ${p.title}">
          ${p.variants.map((v, vIdx) => `<option value="${vIdx}">${v.label} — ₹${v.price}</option>`).join('')}
        </select>
        <button type="button" class="prod-add-btn" data-add-idx="${idx}">+ Add to Box</button>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('select').forEach((sel, idx) => {
    sel.addEventListener('change', () => {
      const v = CATALOG[idx].variants[Number(sel.value)];
      document.getElementById(`price-${idx}`).textContent = `₹${v.price}`;
    });
  });

  grid.querySelectorAll('[data-add-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (selectedSlots.length >= 3) {
        alert('Your box already has 3 items. Remove one or click Add Box to Cart.');
        return;
      }
      const idx = Number(btn.dataset.addIdx);
      const p = CATALOG[idx];
      const vIdx = Number(document.getElementById(`select-${idx}`).value);
      const v = p.variants[vIdx];
      selectedSlots.push({
        productTitle: p.title,
        variantLabel: v.label,
        variantId: v.id,
        price: v.price,
        image: p.image
      });
      renderBuilderSlots();
    });
  });

  document.getElementById('reset-box-btn')?.addEventListener('click', () => {
    selectedSlots = [];
    renderBuilderSlots();
  });

  document.getElementById('submit-box-btn')?.addEventListener('click', () => {
    if (selectedSlots.length !== 3) return;
    const boxId = 'BOX-' + Math.floor(1000 + Math.random() * 9000);
    const note = document.getElementById('gift-note-input')?.value.trim() || '';

    const shopifyPayload = {
      items: selectedSlots.map((item, i) => ({
        id: item.variantId,
        quantity: 1,
        properties: {
          _box_id: boxId,
          _box_name: 'Custom 3-Piece Ritual Box',
          _box_slot: `${i + 1} of 3`,
          ...(note ? { 'Gift Note': note } : {})
        }
      }))
    };

    const logEl = document.getElementById('api-payload-log');
    if (logEl) {
      logEl.classList.add('visible');
      logEl.textContent = 'POST /cart/add.js\n' + JSON.stringify(shopifyPayload, null, 2);
    }

    cartBoxes.push({
      boxId,
      note,
      qty: 1,
      items: [...selectedSlots]
    });
    saveCart();

    selectedSlots = [];
    if (document.getElementById('gift-note-input')) {
      document.getElementById('gift-note-input').value = '';
    }
    renderBuilderSlots();
    renderCart();
    setCartOpen(true);
  });

  renderBuilderSlots();
}

function renderBuilderSlots() {
  const container = document.getElementById('box-slots-container');
  if (!container) return;

  let html = '';
  for (let i = 0; i < 3; i += 1) {
    const item = selectedSlots[i];
    if (item) {
      html += `
        <div class="slot-item">
          <div class="slot-left">
            <img class="slot-thumb" src="${item.image}" alt="">
            <div style="min-width: 0;">
              <div style="font-size: 0.88rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.productTitle}</div>
              <div style="font-size: 0.78rem; color: var(--ink-muted);">${item.variantLabel} &middot; ₹${item.price}</div>
            </div>
          </div>
          <button type="button" data-rm-slot="${i}" style="background: none; border: none; color: #b91c1c; font-size: 0.8rem;">Remove</button>
        </div>
      `;
    } else {
      html += `<div class="slot-empty">Slot ${i + 1}: Pick a product</div>`;
    }
  }
  container.innerHTML = html;

  container.querySelectorAll('[data-rm-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSlots.splice(Number(btn.dataset.rmSlot), 1);
      renderBuilderSlots();
    });
  });

  const count = selectedSlots.length;
  const total = selectedSlots.reduce((s, it) => s + it.price, 0);
  document.getElementById('box-count-el').textContent = String(count);
  document.getElementById('box-meter-fill').style.width = `${Math.round((count / 3) * 100)}%`;
  document.getElementById('box-total-el').textContent = `₹${total}`;

  const btn = document.getElementById('submit-box-btn');
  if (count === 3) {
    btn.disabled = false;
    btn.textContent = `Add Box to Cart · ₹${total}`;
  } else {
    btn.disabled = true;
    btn.textContent = `Pick ${3 - count} more item${3 - count === 1 ? '' : 's'}`;
  }
}

function initCartDrawer() {
  const backdrop = document.getElementById('cart-drawer-backdrop');
  if (!backdrop) return;

  document.querySelectorAll('[data-open-cart]').forEach((btn) => {
    btn.addEventListener('click', () => setCartOpen(true));
  });
  document.getElementById('close-cart-btn')?.addEventListener('click', () => setCartOpen(false));
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) setCartOpen(false);
  });
  document.getElementById('checkout-demo-btn')?.addEventListener('click', () => {
    alert('In the live Shopify Dawn store, all 3 items are grouped by _box_id in the Cart Drawer and proceed together to Shopify Checkout.');
  });
}

function setCartOpen(open) {
  document.getElementById('cart-drawer-backdrop')?.classList.toggle('open', open);
}

function renderCart() {
  const totalBoxes = cartBoxes.reduce((sum, b) => sum + b.qty, 0);
  document.querySelectorAll('[data-bag-count]').forEach((el) => {
    el.textContent = String(totalBoxes);
  });

  const list = document.getElementById('cart-items-container');
  const subtotalEl = document.getElementById('cart-subtotal-el');
  if (!list || !subtotalEl) return;

  if (!cartBoxes.length) {
    list.innerHTML = '<div class="slot-empty">Your bag is empty. Pick 3 items on Build Your Box to see them grouped as one box!</div>';
    subtotalEl.textContent = '₹0';
    return;
  }

  let subtotal = 0;
  list.innerHTML = cartBoxes.map((box, idx) => {
    const unitTotal = box.items.reduce((s, it) => s + it.price, 0);
    const lineTotal = unitTotal * box.qty;
    subtotal += lineTotal;
    return `
      <div class="cart-box-card">
        <div class="cart-collage">
          ${box.items.map((it) => `<img src="${it.image}" alt="${it.productTitle}">`).join('')}
        </div>
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
          <div>
            <div style="font-weight: 700; font-size: 0.95rem;">Custom 3-Piece Ritual Box</div>
            <div style="font-size: 0.76rem; color: var(--ink-muted); font-family: monospace;">_box_id: ${box.boxId}</div>
            ${box.note ? `<div style="font-size: 0.8rem; color: var(--accent-bronze); margin-top: 3px;">Gift Note: &ldquo;${box.note}&rdquo;</div>` : ''}
          </div>
          <strong>₹${lineTotal}</strong>
        </div>
        <ul class="cart-items-ul">
          ${box.items.map((it, i) => `<li>${i + 1}. ${it.productTitle} (${it.variantLabel}) — ₹${it.price}</li>`).join('')}
        </ul>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div class="qty-stepper">
            <button type="button" data-box-dec="${idx}" aria-label="Decrease box quantity">&minus;</button>
            <span style="padding: 0 10px; font-weight: 600;">${box.qty}</span>
            <button type="button" data-box-inc="${idx}" aria-label="Increase box quantity">+</button>
          </div>
          <button type="button" data-box-rm="${idx}" style="background: none; border: none; color: #b91c1c; text-decoration: underline; font-size: 0.84rem;">Remove Box</button>
        </div>
      </div>
    `;
  }).join('');

  subtotalEl.textContent = `₹${subtotal}`;

  list.querySelectorAll('[data-box-dec]').forEach((b) => {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.boxDec);
      cartBoxes[i].qty -= 1;
      if (cartBoxes[i].qty <= 0) cartBoxes.splice(i, 1);
      saveCart();
      renderCart();
    });
  });

  list.querySelectorAll('[data-box-inc]').forEach((b) => {
    b.addEventListener('click', () => {
      cartBoxes[Number(b.dataset.boxInc)].qty += 1;
      saveCart();
      renderCart();
    });
  });

  list.querySelectorAll('[data-box-rm]').forEach((b) => {
    b.addEventListener('click', () => {
      cartBoxes.splice(Number(b.dataset.boxRm), 1);
      saveCart();
      renderCart();
    });
  });
}
