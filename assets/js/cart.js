
/* Olive Cafe — Local cart
   Order submission is not connected yet.
   No payment functionality.
*/
(function () {
  "use strict";

  const KEY = "oliveCafeCartV1";
  let items = [];

  // Restore and validate locally saved cart data.
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");

    if (Array.isArray(saved)) {
      items = saved
        .filter(item =>
          item &&
          typeof item.itemId === "string" &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0
        )
        .map(item => ({
          itemId: item.itemId,
          dishName: String(item.dishName || "Menu item"),
          price: Math.max(0, Number(item.price) || 0),
          quantity: Math.min(99, Number(item.quantity))
        }));
    }
  } catch (_) {
    items = [];
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (error) {
      console.warn("Could not save cart locally:", error);
    }

    render();
  }

  function add(item) {
    if (!item || !item.itemId || item.available !== true) return;

    const found = items.find(x => x.itemId === item.itemId);

    if (found) {
      found.quantity = Math.min(99, found.quantity + 1);
    } else {
      items.push({
        itemId: String(item.itemId),
        dishName: String(item.dishName || "Menu item"),
        price: Math.max(0, Number(item.price) || 0),
        quantity: 1
      });
    }

    save();
    window.dispatchEvent(new CustomEvent("qr-cart-updated"));
  }

  function change(id, delta) {
    const item = items.find(x => x.itemId === id);

    if (!item || !Number.isFinite(delta)) return;

    item.quantity = Math.min(99, item.quantity + delta);

    if (item.quantity <= 0) {
      items = items.filter(x => x.itemId !== id);
    }

    save();
    window.dispatchEvent(new CustomEvent("qr-cart-updated"));
  }

  function clear() {
    items = [];
    save();
    window.dispatchEvent(new CustomEvent("qr-cart-updated"));
  }

  function count() {
    return items.reduce((sum, x) => sum + x.quantity, 0);
  }

  function total() {
    return items.reduce(
      (sum, x) => sum + x.price * x.quantity,
      0
    );
  }

  function money(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  }

  function render() {
    const countEl = document.getElementById("cart-count");
    const subtotalEl = document.getElementById("cart-subtotal");
    const itemsEl = document.getElementById("cart-items");
    const checkout = document.getElementById("checkout-button");

    if (countEl) countEl.textContent = count();
    if (subtotalEl) subtotalEl.textContent = money(total());

    if (checkout) {
      checkout.disabled = items.length === 0;
    }

    if (!itemsEl) return;

    if (!items.length) {
      itemsEl.innerHTML = `
        <div class="cart-empty">
          <span>▱</span>
          <h3>Your cart is waiting</h3>
          <p>Add something delicious from the menu.</p>
        </div>
      `;
      return;
    }

    itemsEl.replaceChildren();

    items.forEach(item => {
      const row = document.createElement("div");
      row.className = "cart-row";

      const details = document.createElement("div");

      const title = document.createElement("h4");
      title.textContent = item.dishName;

      const meta = document.createElement("small");
      meta.textContent = money(item.price) + " each";

      const controls = document.createElement("div");
      controls.className = "qty-control";

      const minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", "Decrease quantity");
      minus.addEventListener("click", () =>
        change(item.itemId, -1)
      );

      const qty = document.createElement("span");
      qty.textContent = item.quantity;

      const plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", "Increase quantity");
      plus.addEventListener("click", () =>
        change(item.itemId, 1)
      );

      controls.append(minus, qty, plus);
      details.append(title, meta, controls);

      const price = document.createElement("div");
      price.className = "cart-row-price";
      price.textContent = money(item.price * item.quantity);

      row.append(details, price);
      itemsEl.appendChild(row);
    });
  }

  function open() {
    document.getElementById("cart-drawer")
      ?.classList.add("open");

    document.getElementById("cart-backdrop")
      ?.classList.add("open");

    document.getElementById("cart-drawer")
      ?.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
  }

  function close() {
    document.getElementById("cart-drawer")
      ?.classList.remove("open");

    document.getElementById("cart-backdrop")
      ?.classList.remove("open");

    document.getElementById("cart-drawer")
      ?.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
  }

  document.addEventListener("DOMContentLoaded", () => {
    render();

    document.getElementById("cart-open")
      ?.addEventListener("click", open);

    document.getElementById("cart-close")
      ?.addEventListener("click", close);

    document.getElementById("cart-backdrop")
      ?.addEventListener("click", close);

    const checkout =
      document.getElementById("checkout-button");

    checkout?.addEventListener("click", () => {
      if (!items.length) return;

      window.QRMenuCore?.toast(
        "Order placement is not connected yet. Your cart is saved."
      );
    });

    const context =
      document.getElementById("cart-context");

    if (context) {
      const table =
        new URLSearchParams(location.search).get("t");

      context.textContent = table
        ? "Table " + table + " · Review your order before submitting."
        : "Review your items before placing your order.";
    }
  });

  window.QRMenuCart = {
    add,
    change,
    clear,
    count,
    total,
    money,
    open,
    close,
    getItems: () => items.map(item => ({ ...item }))
  };
})();
