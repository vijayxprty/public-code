(() => {
  'use strict';

  const whatsappNumber = '919041961669';
  const french = document.documentElement.lang.toLowerCase().startsWith('fr');

  function whatsappUrl(message) {
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  function sendToWhatsApp(message) {
    window.location.assign(whatsappUrl(message));
  }

  function field(formData, key) {
    return String(formData.get(key) || '').trim();
  }

  function validateText(form, required) {
    for (const name of required) {
      const input = form.elements.namedItem(name);
      input.value = input.value.trim();
    }
    return form.reportValidity();
  }

  for (const form of document.querySelectorAll('form[data-service-form]')) {
    form.setAttribute('data-service-ready', '');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!validateText(form, ['name', 'phone'])) return;
      const fields = new FormData(form);
      const name = field(fields, 'name');
      const phone = field(fields, 'phone');
      const service = field(fields, 'service');
      const date = field(fields, 'date');
      const notes = field(fields, 'notes');
      const business = form.dataset.business || form.dataset.serviceForm || document.title.split('|')[0].trim();
      const names = french
        ? ['Nom', 'Téléphone', 'Service', 'Date souhaitée', 'Précisions']
        : ['Name', 'Phone', 'Service', 'Preferred date', 'Notes'];
      const headline = form.dataset.messageTitle || (french ? 'Demande de service' : 'Service request');
      const info = [name, phone, service, date, notes]
        .map((value, index) => value ? `${names[index]}: ${value}` : '')
        .filter(Boolean);
      sendToWhatsApp([`${headline} — ${business}`, ...info].join('\n'));
    });
  }

  const page = document.body.dataset.orderPage;
  if (!page) return;

  const currency = document.body.dataset.currency;
  const business = document.body.dataset.business || document.title.split('|')[0].trim();
  const formatPrice = new Intl.NumberFormat(document.documentElement.lang || 'en', { style: 'currency', currency });
  const storageKey = `concept-cart:${page}`;
  const cart = new Map();

  function storeCart() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...cart.values()]));
    } catch {
      // The open page can keep the cart in memory if browser storage is unavailable.
    }
  }

  function itemKey(name, price) {
    return JSON.stringify([name, price]);
  }

  function restoreCart() {
    try {
      const items = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(items)) return;
      for (const item of items) {
        if (!item || typeof item.name !== 'string' || !item.name || !Number.isSafeInteger(item.price) || item.price < 0 || !Number.isSafeInteger(item.quantity) || item.quantity < 1) continue;
        cart.set(itemKey(item.name, item.price), item);
      }
    } catch {
      // A stale or malformed cart can safely start empty.
    }
  }

  function priceInCents(raw) {
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
    const [whole, fraction = ''] = raw.split('.');
    const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    return Number.isSafeInteger(amount) ? amount : null;
  }

  function totalPrice() {
    return [...cart.values()].reduce((total, item) => total + item.price * item.quantity, 0);
  }

  function priceText(cents) {
    return formatPrice.format(cents / 100);
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'order-drawer';
  dialog.setAttribute('data-order-dialog', '');
  dialog.setAttribute('aria-labelledby', 'concept-cart-title');
  dialog.innerHTML = `
    <div class="order-drawer__head">
      <h2 id="concept-cart-title">Your cart</h2>
      <button class="order-drawer__close" type="button" data-cart-close aria-label="Close cart" autofocus>×</button>
    </div>
    <div class="order-drawer__body">
      <p class="order-drawer__empty" data-cart-empty>Your cart is empty. Add an item to start an order request.</p>
      <ul class="order-drawer__items" data-cart-items aria-label="Cart items"></ul>
      <form class="order-drawer__form" data-cart-request hidden>
        <div class="order-drawer__subtotal"><span>Items subtotal</span><output data-cart-subtotal></output></div>
        <p class="order-drawer__fineprint">Sample prices. Availability and delivery costs are confirmed separately.</p>
        <div class="order-drawer__fields">
          <label>Full name<input name="name" autocomplete="name" required></label>
          <label>Phone number<input name="phone" type="tel" autocomplete="tel" required></label>
          <label class="order-drawer__address">Delivery or pickup address<textarea name="address" rows="2" autocomplete="street-address" required></textarea></label>
        </div>
        <p class="order-drawer__fineprint">WhatsApp opens a prefilled draft for you to review and send to the concept designer. No payment is collected here.</p>
        <button class="order-drawer__send" type="submit">Send order request on WhatsApp</button>
      </form>
    </div>`;
  const status = document.createElement('div');
  status.className = 'order-status';
  status.setAttribute('role', 'status');
  document.body.append(dialog, status);

  const list = dialog.querySelector('[data-cart-items]');
  const empty = dialog.querySelector('[data-cart-empty]');
  const request = dialog.querySelector('[data-cart-request]');
  const subtotal = dialog.querySelector('[data-cart-subtotal]');
  const close = dialog.querySelector('[data-cart-close]');
  let statusTimeout;

  function announce(message) {
    window.clearTimeout(statusTimeout);
    status.textContent = message;
    status.classList.add('order-status--visible');
    statusTimeout = window.setTimeout(() => status.classList.remove('order-status--visible'), 2700);
  }

  function quantityButton(item, key, change) {
    const decrease = change < 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.cartDelta = change;
    button.dataset.cartKey = key;
    button.textContent = decrease ? '−' : '+';
    const label = decrease && item.quantity === 1 ? `Remove ${item.name}` : `${decrease ? 'Decrease' : 'Increase'} quantity of ${item.name}`;
    button.setAttribute('aria-label', label);
    return button;
  }

  function renderCart(focusKey, focusDelta) {
    const rows = [];
    let restoreFocus;
    let count = 0;
    for (const [key, item] of cart) {
      const row = document.createElement('li');
      row.className = 'order-drawer__item';
      const description = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = item.name;
      const price = document.createElement('span');
      price.className = 'order-drawer__unit';
      price.textContent = `${priceText(item.price)} each`;
      description.append(title, price);
      const quantity = document.createElement('div');
      quantity.className = 'order-drawer__quantity';
      const minus = quantityButton(item, key, -1);
      const plus = quantityButton(item, key, 1);
      const amount = document.createElement('span');
      amount.textContent = item.quantity;
      quantity.append(minus, amount, plus);
      const lineTotal = document.createElement('span');
      lineTotal.className = 'order-drawer__line-price';
      lineTotal.textContent = priceText(item.price * item.quantity);
      row.append(description, lineTotal, quantity);
      rows.push(row);
      count += item.quantity;
      if (key === focusKey) restoreFocus = focusDelta < 0 ? minus : plus;
    }
    list.replaceChildren(...rows);
    empty.hidden = count > 0;
    request.hidden = count === 0;
    subtotal.value = priceText(totalPrice());
    for (const badge of document.querySelectorAll('[data-cart-count]')) badge.textContent = count;
    if (focusKey) (restoreFocus || close).focus();
  }

  document.addEventListener('click', (event) => {
    const add = event.target.closest('[data-cart-add]');
    if (add) {
      const name = add.dataset.name?.trim();
      const price = priceInCents(add.dataset.price || '');
      if (!name || price === null) return;
      const key = itemKey(name, price);
      const quantity = (cart.get(key)?.quantity || 0) + 1;
      cart.set(key, { name, price, quantity });
      storeCart();
      renderCart();
      announce(`Added ${name} to your cart.`);
      return;
    }
    const open = event.target.closest('[data-cart-open]');
    if (open && !dialog.open) dialog.showModal();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-cart-close]')) dialog.close();
    const step = event.target.closest('[data-cart-delta]');
    if (!step) return;
    const key = step.dataset.cartKey;
    const change = Number(step.dataset.cartDelta);
    const item = cart.get(key);
    if (!item) return;
    item.quantity += change;
    if (item.quantity === 0) cart.delete(key);
    storeCart();
    renderCart(key, change);
  });

  request.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!cart.size || !validateText(request, ['name', 'phone', 'address'])) return;
    const data = new FormData(request);
    const rows = [...cart.values()].map((item) => {
      const unit = priceText(item.price);
      const line = priceText(item.price * item.quantity);
      return `${item.quantity} × ${item.name} — ${unit} each · ${line}`;
    });
    sendToWhatsApp([
      `Order request — ${business}`,
      'Sample-price concept. Please confirm availability and delivery charges.',
      '', ...rows, `Items subtotal (${currency}): ${priceText(totalPrice())}`,
      '', `Name: ${field(data, 'name')}`, `Phone: ${field(data, 'phone')}`, `Address: ${field(data, 'address')}`,
    ].join('\n'));
  });

  restoreCart();
  renderCart();
  document.body.setAttribute('data-cart-ready', '');
})();
