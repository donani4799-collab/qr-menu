(function () {
  "use strict";
  let allItems = [];
  let activeCategory = "all";
  let activeDiet = "all";
  let searchTerm = "";

  const fallbackImages = {
    beverages: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80",
    mains: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=80",
    desserts: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=80",
    default: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80"
  };

  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? "");
  function toast(message) {
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2200);
  }
  function categoryImage(category) {
    const key = safe(category).toLowerCase();
    return fallbackImages[key] || fallbackImages.default;
  }
  function isVeg(label) {
    const value = safe(label).toLowerCase();
    return value.includes("veg") && !value.includes("non");
  }
  function renderCategories() {
    const nav = $("category-nav");
    nav.replaceChildren();
    const all = ["All items", "all"];
    const categories = [...new Set(allItems.map(x => safe(x.category)).filter(Boolean))];
    [[all[0], all[1]], ...categories.map(x => [x, x])].forEach(([label, value]) => {
      const button = document.createElement("button");
      button.className = "category-chip" + (activeCategory === value ? " active" : "");
      button.textContent = label;
      button.dataset.category = value;
      button.addEventListener("click", () => {
        activeCategory = value;
        renderCategories();
        renderMenu();
      });
      nav.appendChild(button);
    });
  }
  function makeCard(item) {
    const card = document.createElement("article");
    card.className = "food-card";
    const imageWrap = document.createElement("div");
    imageWrap.className = "food-image-wrap";
    const img = document.createElement("img");
    img.className = "food-image";
    img.loading = "lazy";
    img.alt = item.dishName;
    // The current Sheet schema has no ImageURL field. Use a category fallback until Phase 3.1.
    img.src = categoryImage(item.category);
    const badge = document.createElement("span");
    badge.className = "food-badge" + (!item.available ? " sold" : "");
    badge.textContent = item.available ? "Fresh favourite" : "Sold out";
    imageWrap.append(img, badge);

    const body = document.createElement("div");
    body.className = "food-body";
    const meta = document.createElement("div");
    meta.className = "food-meta";
    const dot = document.createElement("span");
    dot.className = "veg-dot" + (isVeg(item.dietLabel) ? "" : " nonveg");
    const label = document.createElement("span");
    label.textContent = item.dietLabel || "Menu pick";
    meta.append(dot, label);

    const title = document.createElement("h3");
    title.className = "food-title";
    title.textContent = item.dishName;
    const desc = document.createElement("p");
    desc.className = "food-description";
    desc.textContent = item.description || "Made fresh and served with care.";
    const bottom = document.createElement("div");
    bottom.className = "food-bottom";
    const price = document.createElement("strong");
    price.className = "food-price";
    price.textContent = window.QRMenuCart.money(item.price);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "add-button";
    add.textContent = item.available ? "+ Add" : "Unavailable";
    add.disabled = !item.available;
    add.addEventListener("click", () => {
      window.QRMenuCart.add(item);
      toast(item.dishName + " added to your cart");
    });
    bottom.append(price, add);
    body.append(meta, title, desc, bottom);
    card.append(imageWrap, body);
    return card;
  }
  function renderMenu() {
    const grid = $("menu-grid");
    const message = $("menu-message");
    grid.replaceChildren();
    const filtered = allItems.filter(item => {
      const categoryMatch = activeCategory === "all" || item.category === activeCategory;
      const veg = isVeg(item.dietLabel);
      const dietMatch = activeDiet === "all" || (activeDiet === "veg" ? veg : !veg);
      const haystack = [item.dishName, item.description, item.category, item.dietLabel].join(" ").toLowerCase();
      return categoryMatch && dietMatch && haystack.includes(searchTerm);
    });
    $("result-count").textContent = filtered.length + (filtered.length === 1 ? " dish" : " dishes");
    if (!filtered.length) {
      message.hidden = false;
      message.textContent = "No dishes match your search. Try another category or search term.";
      return;
    }
    message.hidden = true;
    filtered.forEach(item => grid.appendChild(makeCard(item)));
  }
  function setRestaurant(data) {
    const restaurant = data.restaurant || {};
    const name = restaurant.restaurantName || "The Olive Café";
    $("restaurant-name").textContent = name;
    $("footer-restaurant").textContent = name.toUpperCase();
    document.title = name + " — Menu";
    if (restaurant.themeColor) {
      document.documentElement.style.setProperty("--green", restaurant.themeColor);
    }
    if (restaurant.logoUrl) {
      // Logo integration will be added when we refine the brand header.
    }
    const table = new URLSearchParams(location.search).get("t");
    if (table) {
      $("table-label").hidden = false;
      $("table-label").textContent = "TABLE " + table.toUpperCase();
    }
  }
  async function init() {
    try {
      const data = await window.QRMenuAPI.fetchMenu();
      allItems = data.menu.map(item => ({
        ...item,
        price: Number(item.price),
        available: item.available === true
      }));
      setRestaurant(data);
      renderCategories();
      renderMenu();
    } catch (error) {
      $("menu-grid").replaceChildren();
      $("result-count").textContent = "Menu unavailable";
      $("menu-message").hidden = false;
      $("menu-message").textContent = error.message + " Please refresh in a moment.";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("search-input").addEventListener("input", event => {
      searchTerm = event.target.value.trim().toLowerCase();
      renderMenu();
    });
    document.querySelectorAll(".diet-chip").forEach(button => {
      button.addEventListener("click", () => {
        activeDiet = button.dataset.diet;
        document.querySelectorAll(".diet-chip").forEach(x => x.classList.toggle("active", x === button));
        renderMenu();
      });
    });
    document.addEventListener("keydown", event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); $("search-input").focus();
      }
      if (event.key === "Escape") window.QRMenuCart.close();
    });
    init();
  });

  window.QRMenuCore = { toast };
})();
