// Basic data keys
const STORAGE_KEYS = {
  MENU: "restaurant_menu",
  CART: "restaurant_cart",
  ORDERS: "restaurant_orders",
};

// Default menu items
const DEFAULT_MENU = [
  {
    id: "idly",
    name: "Idly",
    price: 30,
    imageUrl:
      "https://images.unsplash.com/photo-1741376509109-e9edd6f24f5f?fm=jpg&q=60&w=800&auto=format&fit=crop",
    isAvailable: true,
  },
  {
    id: "dosa",
    name: "Dosa",
    price: 60,
    imageUrl:
      "https://images.unsplash.com/photo-1743517894265-c86ab035adef?fm=jpg&q=60&w=800&auto=format&fit=crop",
    isAvailable: true,
  },
  {
    id: "poori",
    name: "Poori",
    price: 50,
    imageUrl:
      "https://images.unsplash.com/photo-1643892467625-65df6a500524?fm=jpg&q=60&w=800&auto=format&fit=crop",
    isAvailable: true,
  },
  {
    id: "maggi",
    name: "Maggi",
    price: 40,
    imageUrl:
      "https://images.unsplash.com/photo-1692273212247-f5efb3fc9b87?fm=jpg&q=60&w=800&auto=format&fit=crop",
    isAvailable: true,
  },
  {
    id: "vada",
    name: "Vada",
    price: 25,
    imageUrl:
      "https://images.unsplash.com/photo-1683533678059-63c6a0e9e3ef?fm=jpg&q=60&w=800&auto=format&fit=crop",
    isAvailable: true,
  },
  {
    id: "coffee",
    name: "Coffee",
    price: 25,
    imageUrl:
      "https://images.unsplash.com/photo-1587955245893-389f2215c6eb?fm=jpg&q=60&w=800&auto=format&fit=crop",
    isAvailable: true,
  },
];

// Application state (in-memory)
let menuItems = [];
let cartItems = [];
let orders = [];

// ---------- Local Storage Helpers ----------

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to parse storage for", key, e);
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("Failed to save storage for", key, e);
  }
}

function loadInitialData() {
  menuItems = loadFromStorage(STORAGE_KEYS.MENU, DEFAULT_MENU);
  cartItems = loadFromStorage(STORAGE_KEYS.CART, []);
  orders = loadFromStorage(STORAGE_KEYS.ORDERS, []);

  // Ensure new default items like coffee exist even if menu was saved earlier
  if (!menuItems.find((item) => item.id === "coffee")) {
    const coffee = DEFAULT_MENU.find((item) => item.id === "coffee");
    if (coffee) {
      menuItems.push(coffee);
      persistMenu();
    }
  }
}

function persistMenu() {
  saveToStorage(STORAGE_KEYS.MENU, menuItems);
}

function persistCart() {
  saveToStorage(STORAGE_KEYS.CART, cartItems);
}

function persistOrders() {
  saveToStorage(STORAGE_KEYS.ORDERS, orders);
}

// ---------- DOM Helpers ----------

function $(selector) {
  return document.querySelector(selector);
}

function $all(selector) {
  return Array.from(document.querySelectorAll(selector));
}

// ---------- Menu Rendering ----------

function getMenuItemById(id) {
  return menuItems.find((item) => item.id === id);
}

function renderMenu() {
  const grid = $("#menuGrid");
  grid.innerHTML = "";

  if (!menuItems.length) {
    grid.innerHTML = '<p class="muted">No menu items. Add some in Manage Menu.</p>';
    return;
  }

  menuItems.forEach((item) => {
    if (!item.isAvailable) return;

    const card = document.createElement("article");
    card.className = "menu-card";
    card.innerHTML = `
      <div class="menu-image-wrapper">
        <img src="${item.imageUrl || ""}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/200?text=No+Image';" />
      </div>
      <div class="menu-info">
        <h3>${item.name}</h3>
        <p class="price">₹${item.price.toFixed(2)}</p>
        <button class="primary add-to-cart-btn" data-id="${item.id}">Add to Cart</button>
      </div>
    `;
    grid.appendChild(card);
  });

  // Attach handlers
  $all(".add-to-cart-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      addToCart(id);
    });
  });
}

// ---------- Cart & Billing ----------

function addToCart(itemId) {
  const item = getMenuItemById(itemId);
  if (!item) return;

  const existing = cartItems.find((c) => c.itemId === itemId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cartItems.push({
      itemId: item.id,
      name: item.name,
      price: item.price,
      quantity: 1,
    });
  }

  persistCart();
  renderCart();
}

function updateCartQuantity(itemId, newQty) {
  const existing = cartItems.find((c) => c.itemId === itemId);
  if (!existing) return;

  if (newQty <= 0) {
    cartItems = cartItems.filter((c) => c.itemId !== itemId);
  } else {
    existing.quantity = newQty;
  }

  persistCart();
  renderCart();
}

function removeFromCart(itemId) {
  cartItems = cartItems.filter((c) => c.itemId !== itemId);
  persistCart();
  renderCart();
}

function clearCart() {
  cartItems = [];
  persistCart();
  renderCart();
}

function calculateTotals() {
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const tax = 0;
  const total = subtotal;
  return { subtotal, tax, total };
}

function formatCurrency(amount) {
  return `₹${amount.toFixed(2)}`;
}

function renderCart() {
  const body = $("#cartBody");
  const emptyMsg = $("#emptyCartMsg");
  body.innerHTML = "";

  if (!cartItems.length) {
    emptyMsg.style.display = "block";
  } else {
    emptyMsg.style.display = "none";
  }

  cartItems.forEach((item) => {
    const row = document.createElement("tr");
    const lineTotal = item.price * item.quantity;
    row.innerHTML = `
      <td>${item.name}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>
        <div class="qty-controls">
          <button class="icon-btn qty-decrease" data-id="${item.itemId}">-</button>
          <span class="qty-value">${item.quantity}</span>
          <button class="icon-btn qty-increase" data-id="${item.itemId}">+</button>
        </div>
      </td>
      <td>${formatCurrency(lineTotal)}</td>
      <td><button class="danger small remove-item-btn" data-id="${item.itemId}">×</button></td>
    `;
    body.appendChild(row);
  });

  // Update totals
  const { total } = calculateTotals();
  $("#grandTotal").textContent = formatCurrency(total);

  // Enable/disable action buttons
  const disabled = cartItems.length === 0;
  $("#payNowBtn").disabled = disabled;
  $("#printBillBtn").disabled = disabled;
  const downloadBtn = $("#downloadInvoiceBtn");
  if (downloadBtn) {
    downloadBtn.disabled = disabled;
  }
  $("#clearCartBtn").disabled = disabled;

  // Attach qty & remove handlers
  $all(".qty-decrease").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const item = cartItems.find((c) => c.itemId === id);
      if (!item) return;
      updateCartQuantity(id, item.quantity - 1);
    });
  });

  $all(".qty-increase").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const item = cartItems.find((c) => c.itemId === id);
      if (!item) return;
      updateCartQuantity(id, item.quantity + 1);
    });
  });

  $all(".remove-item-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      removeFromCart(id);
    });
  });
}

// ---------- Orders & Reports ----------

function saveCurrentCartAsOrder() {
  if (!cartItems.length) return null;
  const { subtotal, tax, total } = calculateTotals();
  const order = {
    id: `ord_${Date.now()}`,
    items: cartItems.map((item) => ({ ...item })), // shallow copy
    subtotal,
    tax,
    totalAmount: total,
    timestamp: new Date().toISOString(),
  };
  orders.push(order);
  persistOrders();
  return order;
}

function populateReportSelectors() {
  const monthSelect = $("#reportMonth");
  const yearSelect = $("#reportYear");

  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  monthSelect.innerHTML = "";
  months.forEach((m, index) => {
    const opt = document.createElement("option");
    opt.value = index; // 0 based
    opt.textContent = m;
    monthSelect.appendChild(opt);
  });

  // Years based on existing orders or current year
  const currentYear = new Date().getFullYear();
  const years = new Set([currentYear]);
  orders.forEach((o) => {
    const d = new Date(o.timestamp);
    if (!isNaN(d)) years.add(d.getFullYear());
  });

  yearSelect.innerHTML = "";
  Array.from(years)
    .sort()
    .forEach((y) => {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      yearSelect.appendChild(opt);
    });

  // Default: current month/year
  monthSelect.value = String(new Date().getMonth());
  yearSelect.value = String(currentYear);
}

function runMonthlyReport() {
  const month = parseInt($("#reportMonth").value, 10); // 0-based
  const year = parseInt($("#reportYear").value, 10);

  const filtered = orders.filter((o) => {
    const d = new Date(o.timestamp);
    return d.getFullYear() === year && d.getMonth() === month;
  });

  const totalSales = filtered.reduce(
    (sum, o) => sum + o.totalAmount,
    0
  );

  const perItem = {};
  filtered.forEach((o) => {
    o.items.forEach((item) => {
      if (!perItem[item.name]) {
        perItem[item.name] = { qty: 0, revenue: 0 };
      }
      perItem[item.name].qty += item.quantity;
      perItem[item.name].revenue += item.price * item.quantity;
    });
  });

  const summary = $("#reportSummary");
  const details = $("#reportDetails");

  if (!filtered.length) {
    summary.innerHTML =
      "<p class=\"muted\">No orders found for the selected month.</p>";
    details.innerHTML = "";
    return;
  }

  summary.innerHTML = `
    <div class="summary-card">
      <h3>Total Sales</h3>
      <p class="summary-value">${formatCurrency(totalSales)}</p>
      <p class="muted">Orders: ${filtered.length}</p>
    </div>
  `;

  let detailsHtml = `
    <h3>Sales by Item</h3>
    <table class="report-table">
      <thead>
        <tr>
          <th>Item</th>
          <th>Quantity Sold</th>
          <th>Revenue</th>
        </tr>
      </thead>
      <tbody>
  `;

  Object.entries(perItem).forEach(([name, info]) => {
    detailsHtml += `
      <tr>
        <td>${name}</td>
        <td>${info.qty}</td>
        <td>${formatCurrency(info.revenue)}</td>
      </tr>
    `;
  });

  detailsHtml += `
      </tbody>
    </table>
  `;

  details.innerHTML = detailsHtml;
}

// ---------- Manage Menu (CRUD) ----------

function resetMenuForm() {
  $("#menuItemId").value = "";
  $("#menuName").value = "";
  $("#menuPrice").value = "";
  $("#menuImageUrl").value = "";
  $("#menuAvailable").checked = true;
}

function renderAdminMenuList() {
  const body = $("#adminMenuBody");
  body.innerHTML = "";

  if (!menuItems.length) {
    body.innerHTML =
      '<tr><td colspan="4" class="muted">No menu items yet.</td></tr>';
    return;
  }

  menuItems.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.name}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${item.isAvailable ? "Yes" : "No"}</td>
      <td>
        <button class="secondary small edit-menu-btn" data-id="${item.id}">Edit</button>
        <button class="danger small delete-menu-btn" data-id="${item.id}">Delete</button>
      </td>
    `;
    body.appendChild(row);
  });

  $all(".edit-menu-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const item = getMenuItemById(id);
      if (!item) return;
      $("#menuItemId").value = item.id;
      $("#menuName").value = item.name;
      $("#menuPrice").value = item.price;
      $("#menuImageUrl").value = item.imageUrl || "";
      $("#menuAvailable").checked = !!item.isAvailable;
    });
  });

  $all(".delete-menu-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      menuItems = menuItems.filter((m) => m.id !== id);
      // remove from cart if present
      cartItems = cartItems.filter((c) => c.itemId !== id);
      persistMenu();
      persistCart();
      renderMenu();
      renderAdminMenuList();
      renderCart();
    });
  });
}

function handleMenuFormSubmit(event) {
  event.preventDefault();

  const idField = $("#menuItemId");
  const nameField = $("#menuName");
  const priceField = $("#menuPrice");
  const imageField = $("#menuImageUrl");
  const availableField = $("#menuAvailable");

  const name = nameField.value.trim();
  const price = parseFloat(priceField.value);
  const imageUrl = imageField.value.trim();
  const isAvailable = availableField.checked;

  if (!name || !Number.isFinite(price) || price <= 0) {
    alert("Please enter a valid name and positive price.");
    return;
  }

  const existingId = idField.value;

  if (existingId) {
    // Update
    const item = getMenuItemById(existingId);
    if (item) {
      item.name = name;
      item.price = price;
      item.imageUrl = imageUrl || "";
      item.isAvailable = isAvailable;
    }
  } else {
    // Create
    const newId =
      name.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now().toString(36);
    menuItems.push({
      id: newId,
      name,
      price,
      imageUrl: imageUrl || "",
      isAvailable,
    });
  }

  persistMenu();
  renderMenu();
  renderAdminMenuList();
  resetMenuForm();
}

// ---------- QR & Printing ----------

function openQrModal() {
  if (!cartItems.length) return;
  const modal = $("#qrModal");
  const { total } = calculateTotals();
  $("#qrTotalAmount").textContent = formatCurrency(total);

  const paymentText = `Restaurant bill - Total ${total.toFixed(
    2
  )} INR - Pay at counter`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
    paymentText
  )}`;
  $("#qrImage").src = qrUrl;

  modal.classList.add("visible");
}

function closeQrModal() {
  $("#qrModal").classList.remove("visible");
}

function fillPrintAreaFromCart() {
  const { total } = calculateTotals();
  $("#printDate").textContent = new Date().toLocaleString();
  $("#printGrandTotal").textContent = formatCurrency(total);

  const body = $("#printBody");
  body.innerHTML = "";

  cartItems.forEach((item) => {
    const row = document.createElement("tr");
    const lineTotal = item.price * item.quantity;
    row.innerHTML = `
      <td>${item.name}</td>
      <td>${item.quantity}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${formatCurrency(lineTotal)}</td>
    `;
    body.appendChild(row);
  });
}

function handlePrintBill() {
  if (!cartItems.length) return;
  // Save order first so reports work
  saveCurrentCartAsOrder();
  fillPrintAreaFromCart();
  window.print();
  // After printing, clear cart
  clearCart();
}

function handleDownloadInvoice() {
  if (!cartItems.length) return;

  const order = saveCurrentCartAsOrder();
  if (!order) return;

  const lines = [];
  lines.push("South Spice Restaurant");
  lines.push("Invoice");
  lines.push("");
  lines.push(`Invoice ID : ${order.id}`);
  lines.push(`Date       : ${new Date(order.timestamp).toLocaleString()}`);
  lines.push("");
  lines.push("Items:");

  order.items.forEach((item) => {
    const lineTotal = item.price * item.quantity;
    lines.push(
      `  - ${item.name}  x${item.quantity}  @ ₹${item.price.toFixed(
        2
      )}  = ₹${lineTotal.toFixed(2)}`
    );
  });

  lines.push("");
  lines.push(`Total: ₹${order.totalAmount.toFixed(2)}`);
  lines.push("");
  lines.push("Thank you for your order!");

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const ts = new Date(order.timestamp)
    .toISOString()
    .replace(/[:.]/g, "-");
  a.download = `invoice-${ts}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------- Navigation ----------

function setupNav() {
  const buttons = $all(".nav-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-target");
      // Toggle active button
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      // Toggle sections
      $all(".app-section").forEach((section) => {
        if (section.id === target) {
          section.classList.add("visible");
        } else {
          section.classList.remove("visible");
        }
      });
    });
  });
}

// ---------- Init ----------

function init() {
  loadInitialData();

  // Render initial views
  renderMenu();
  renderCart();
  renderAdminMenuList();
  populateReportSelectors();

  // Handlers
  $("#clearCartBtn").addEventListener("click", clearCart);
  $("#payNowBtn").addEventListener("click", openQrModal);
  $("#printBillBtn").addEventListener("click", handlePrintBill);
  const downloadBtn = $("#downloadInvoiceBtn");
  if (downloadBtn) {
    downloadBtn.addEventListener("click", handleDownloadInvoice);
  }
  $("#closeQrModalBtn").addEventListener("click", closeQrModal);

  // Close modal when clicking outside content
  $("#qrModal").addEventListener("click", (e) => {
    if (e.target.id === "qrModal") {
      closeQrModal();
    }
  });

  $("#menuForm").addEventListener("submit", handleMenuFormSubmit);
  $("#resetMenuFormBtn").addEventListener("click", resetMenuForm);
  $("#runReportBtn").addEventListener("click", runMonthlyReport);

  setupNav();
}

document.addEventListener("DOMContentLoaded", init);

