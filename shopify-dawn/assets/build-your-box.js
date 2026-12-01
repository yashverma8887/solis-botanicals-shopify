/**
 * Solis Botanicals — Dawn "Build Your Box" & Grouped Cart Controller
 * Zero external libraries or Shopify apps. Uses native /cart/add.js and /cart/update.js.
 */

(function () {
  const moneyFormatFallback = (cents) => {
    if (window.Shopify && typeof Shopify.formatMoney === 'function') {
      return Shopify.formatMoney(cents);
    }
    return `₹${(Number(cents) / 100).toFixed(0)}`;
  };

  class SolisBoxBuilder {
    constructor(root) {
      this.root = root;
      this.boxSize = Number(root.dataset.boxSize || 3);
      this.boxTitle = root.dataset.boxTitle || 'Custom 3-Piece Ritual Box';
      this.items = [];

      this.slotsEl = root.querySelector('[data-box-slots]');
      this.countEl = root.querySelector('[data-box-count]');
      this.meterEl = root.querySelector('[data-box-meter]');
      this.totalEl = root.querySelector('[data-box-total]');
      this.submitBtn = root.querySelector('[data-submit-box]');
      this.statusEl = root.querySelector('[data-box-status]');
      this.noteInput = root.querySelector('[data-gift-note]');

      this.bindEvents();
      this.render();
    }

    bindEvents() {
      // Update displayed price when shopper picks a different variant
      this.root.querySelectorAll('[data-variant-select]').forEach((select) => {
        select.addEventListener('change', (e) => {
          const opt = e.target.selectedOptions[0];
          const card = e.target.closest('.solis-byb-card');
          const priceEl = card.querySelector('[data-variant-price]');
          if (priceEl && opt?.dataset.priceFormatted) {
            priceEl.textContent = opt.dataset.priceFormatted;
          }
        });
      });

      // Add selected product/variant into the 3-slot tray
      this.root.querySelectorAll('[data-add-to-box]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.items.length >= this.boxSize) {
            this.setStatus(`Box is full (${this.boxSize}/${this.boxSize}). Remove an item or click Add Box to Cart.`, true);
            return;
          }
          const card = btn.closest('.solis-byb-card');
          const select = card.querySelector('[data-variant-select]');
          const single = card.querySelector('[data-single-variant]');
          const source = select ? select.selectedOptions[0] : single;
          if (!source) return;

          this.items.push({
            variantId: Number(select ? select.value : single.value),
            productTitle: card.dataset.productTitle,
            variantTitle: source.dataset.variantTitle || 'Default',
            priceCents: Number(source.dataset.priceCents || 0),
            priceFormatted: source.dataset.priceFormatted || '',
            image: source.dataset.image || ''
          });

          this.setStatus('');
          this.render();
        });
      });

      this.root.querySelector('[data-reset-box]')?.addEventListener('click', () => {
        this.items = [];
        this.setStatus('');
        this.render();
      });

      this.submitBtn?.addEventListener('click', () => this.submitBox());
    }

    render() {
      const slots = [];
      for (let i = 0; i < this.boxSize; i += 1) {
        const item = this.items[i];
        if (item) {
          slots.push(`
            <div class="solis-byb-slot">
              <div class="solis-byb-slot__left">
                ${item.image ? `<img class="solis-byb-slot__thumb" src="${item.image}" alt="">` : ''}
                <div style="min-width: 0;">
                  <div class="solis-byb-slot__name">${this.escapeHtml(item.productTitle)}</div>
                  <div class="solis-byb-slot__meta">${this.escapeHtml(item.variantTitle)} &middot; ${this.escapeHtml(item.priceFormatted)}</div>
                </div>
              </div>
              <button type="button" class="solis-byb-slot__remove" data-remove-slot="${i}">Remove</button>
            </div>
          `);
        } else {
          slots.push(`<div class="solis-byb-slot solis-byb-slot--empty">Slot ${i + 1}: Pick a product</div>`);
        }
      }

      this.slotsEl.innerHTML = slots.join('');
      this.slotsEl.querySelectorAll('[data-remove-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.items.splice(Number(btn.dataset.removeSlot), 1);
          this.render();
        });
      });

      const count = this.items.length;
      const totalCents = this.items.reduce((sum, item) => sum + item.priceCents, 0);
      this.countEl.textContent = String(count);
      this.meterEl.style.width = `${Math.round((count / this.boxSize) * 100)}%`;
      this.totalEl.textContent = moneyFormatFallback(totalCents);

      if (count === this.boxSize) {
        this.submitBtn.disabled = false;
        this.submitBtn.textContent = `Add Box to Cart · ${moneyFormatFallback(totalCents)}`;
      } else {
        const remaining = this.boxSize - count;
        this.submitBtn.disabled = true;
        this.submitBtn.textContent = `Pick ${remaining} more item${remaining === 1 ? '' : 's'}`;
      }
    }

    async submitBox() {
      if (this.items.length !== this.boxSize) return;
      this.submitBtn.disabled = true;
      this.submitBtn.textContent = 'Adding your box...';

      const boxId = `BOX-${Date.now().toString(36).toUpperCase()}`;
      const giftNote = this.noteInput ? this.noteInput.value.trim() : '';

      const payload = {
        items: this.items.map((item, idx) => ({
          id: item.variantId,
          quantity: 1,
          properties: {
            _box_id: boxId,
            _box_name: this.boxTitle,
            _box_slot: `${idx + 1} of ${this.boxSize}`,
            ...(giftNote ? { 'Gift Note': giftNote } : {})
          }
        })),
        sections: ['cart-drawer', 'cart-icon-bubble'],
        sections_url: window.location.pathname
      };

      try {
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.description || 'Could not add box to cart');
        }

        // Reset builder state
        this.items = [];
        if (this.noteInput) this.noteInput.value = '';
        this.render();
        this.setStatus('Box added to cart!');

        // Open Dawn's native Cart Drawer with updated sections
        const cartDrawer = document.querySelector('cart-drawer');
        if (cartDrawer && typeof cartDrawer.renderContents === 'function' && data.sections) {
          cartDrawer.classList.remove('is-empty');
          cartDrawer.renderContents(data);
        } else {
          window.location.href = '/cart';
        }
      } catch (err) {
        this.setStatus(err.message || 'Something went wrong. Please try again.', true);
        this.render();
      }
    }

    setStatus(msg, isError = false) {
      if (!this.statusEl) return;
      this.statusEl.textContent = msg;
      this.statusEl.style.color = isError ? '#b91c1c' : '#166534';
    }

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  /**
   * Handles unified + / - and Remove actions on grouped boxes inside Dawn Cart Drawer / Cart Page.
   * Updates all 3 line keys proportionally in one POST /cart/update.js call.
   */
  document.addEventListener('click', async (event) => {
    const actionBtn = event.target.closest('[data-box-action]');
    if (!actionBtn) return;

    const groupEl = actionBtn.closest('[data-box-keys]');
    if (!groupEl) return;

    const keys = (groupEl.dataset.boxKeys || '').split(',').filter(Boolean);
    const currentQty = Number(groupEl.dataset.boxQty || 1);
    const action = actionBtn.dataset.boxAction;

    let nextQty = currentQty;
    if (action === 'increase') nextQty = currentQty + 1;
    if (action === 'decrease') nextQty = Math.max(0, currentQty - 1);
    if (action === 'remove') nextQty = 0;

    const updates = {};
    keys.forEach((key) => {
      updates[key] = nextQty;
    });

    actionBtn.disabled = true;

    try {
      const res = await fetch('/cart/update.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          updates,
          sections: ['cart-drawer', 'main-cart-items', 'main-cart-footer', 'cart-icon-bubble']
        })
      });

      const cartState = await res.json();
      if (!res.ok) throw new Error('Cart update failed');

      if (cartState.sections?.['cart-drawer']) {
        const doc = new DOMParser().parseFromString(cartState.sections['cart-drawer'], 'text/html');
        const nextDrawer = doc.querySelector('#CartDrawer');
        const curDrawer = document.querySelector('#CartDrawer');
        if (nextDrawer && curDrawer) {
          curDrawer.innerHTML = nextDrawer.innerHTML;
          document.querySelector('cart-drawer')?.classList.toggle('is-empty', cartState.item_count === 0);
        }
      }

      if (cartState.sections?.['cart-icon-bubble']) {
        const bubble = document.querySelector('#cart-icon-bubble');
        if (bubble) bubble.innerHTML = cartState.sections['cart-icon-bubble'];
      }

      if (window.location.pathname === '/cart') {
        window.location.reload();
      }
    } catch (e) {
      actionBtn.disabled = false;
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.solis-byb').forEach((el) => new SolisBoxBuilder(el));
  });
})();
