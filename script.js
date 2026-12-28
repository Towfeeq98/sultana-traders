// =====================================================================
// Sultana Traders — Product Catalog Frontend (v13)
// Matches index.html (v13), styles.css (v12), and schema.sql (v13)
// Storage/SKU Prefixes: AMB (Ambient/Unbranded) | BRN (Branded/Ambient)
//                       CHL (Chilled) | FRZ (Frozen)
// Table Columns: #, SKU, Category, Product, Brand, Storage, Packing, Remarks
// =====================================================================

const CATEGORIES = [
  {
    id: 1,
    name: "Frozen Poultry",
    defaultStorage: "FRZ",
    description: "Halal frozen chicken cuts, whole birds, and specialty poultry for commercial and home kitchens."
  },
  {
    id: 2,
    name: "Chilled Dairy",
    defaultStorage: "CHL",
    description: "Fresh milk, butter, cheese, ghee, and chilled dairy provisions."
  },
  {
    id: 3,
    name: "Spices & Herbs",
    defaultStorage: "BRN",
    description: "Whole and ground spices, curry powders, and aromatic herbs."
  },
  {
    id: 4,
    name: "Rice & Grains",
    defaultStorage: "AMB",
    description: "Basmati, jasmine, parboiled rice, and staple grains in retail and bulk sacks."
  }
];

const PRODUCTS = [
  { sku: "ST-FRZ-101A", baseSkuNum: 101, packCode: "A", categoryId: 1, name: "Chicken Breast Boneless", brand: null,    storage: "FRZ", packing: "2 kg pkt",  remarks: "Halal certified" },
  { sku: "ST-FRZ-101B", baseSkuNum: 101, packCode: "B", categoryId: 1, name: "Chicken Breast Boneless", brand: null,    storage: "FRZ", packing: "10 kg ctn", remarks: "Bulk carton" },
  { sku: "ST-CHL-101A", baseSkuNum: 101, packCode: "A", categoryId: 2, name: "Fresh Whole Milk",        brand: "Farm",  storage: "CHL", packing: "1 L btl",   remarks: "Keep chilled at 2–4°C" },
  { sku: "ST-BRN-101A", baseSkuNum: 101, packCode: "A", categoryId: 3, name: "Turmeric Powder",         brand: "Babas", storage: "BRN", packing: "250 g pkt", remarks: "" },
  { sku: "ST-BRN-101B", baseSkuNum: 101, packCode: "B", categoryId: 3, name: "Turmeric Powder",         brand: "Babas", storage: "BRN", packing: "1 kg pkt",  remarks: "" },
  { sku: "ST-AMB-101A", baseSkuNum: 101, packCode: "A", categoryId: 4, name: "Basmati Rice",            brand: null,    storage: "AMB", packing: "5 kg bag",  remarks: "Loose/unbranded" },
  { sku: "ST-AMB-101B", baseSkuNum: 101, packCode: "B", categoryId: 4, name: "Basmati Rice",            brand: null,    storage: "AMB", packing: "25 kg bag", remarks: "Bulk sack" }
];

const STORAGE_LABELS = {
  AMB: "Ambient",
  BRN: "Branded",
  CHL: "Chilled",
  FRZ: "Frozen"
};

const STORAGE_BADGE_CLASS = {
  AMB: "badge-ambient",
  BRN: "badge-ambient",
  CHL: "badge-chilled",
  FRZ: "badge-frozen"
};

let activeStorage = "all";
let activeCategoryId = CATEGORIES[0]?.id ?? null;
let searchQuery = "";

// DOM Elements
const categoriesGrid = document.getElementById("categoriesGrid");
const categoryCountText = document.getElementById("categoryCountText");
const detailBadge = document.getElementById("detailBadge");
const detailTitle = document.getElementById("detailTitle");
const detailItemCount = document.getElementById("detailItemCount");
const detailDesc = document.getElementById("detailDesc");
const detailTableBody = document.getElementById("detailTableBody");
const searchInput = document.getElementById("searchInput");
const productsDropBtn = document.getElementById("productsDropBtn");
const productsDropdown = document.getElementById("productsDropdown");
const hamburgerBtn = document.getElementById("hamburgerBtn");
const mainNav = document.getElementById("mainNav");
const pillButtons = document.querySelectorAll(".pill[data-storage]");

function getCategoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}

function getProductsForCategory(categoryId) {
  const q = searchQuery.trim().toLowerCase();
  return PRODUCTS
    .filter((p) => p.categoryId === categoryId)
    .filter((p) => activeStorage === "all" || p.storage === activeStorage)
    .filter((p) => {
      if (!q) return true;
      const cat = getCategoryById(p.categoryId);
      const haystack = [
        p.sku,
        cat?.name || "",
        p.name,
        p.brand || "",
        p.storage,
        STORAGE_LABELS[p.storage] || "",
        p.packing,
        p.remarks || ""
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => a.baseSkuNum - b.baseSkuNum || a.packCode.localeCompare(b.packCode));
}

function renderDropdown() {
  if (!productsDropdown) return;
  productsDropdown.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = cat.name;
    btn.addEventListener("click", () => {
      activeCategoryId = cat.id;
      productsDropdown.classList.remove("open");
      productsDropBtn?.setAttribute("aria-expanded", "false");
      renderCategories();
      renderDetails(cat.id);
      document.getElementById("categories")?.scrollIntoView({ behavior: "smooth" });
    });
    productsDropdown.appendChild(btn);
  });
}

function renderCategories() {
  if (!categoriesGrid) return;
  const q = searchQuery.trim().toLowerCase();

  const filteredCategories = CATEGORIES.filter((cat) => {
    const matchesStorage =
      activeStorage === "all" ||
      cat.defaultStorage === activeStorage ||
      PRODUCTS.some((p) => p.categoryId === cat.id && p.storage === activeStorage);

    if (!matchesStorage) return false;
    if (!q) return true;

    const catMatches = cat.name.toLowerCase().includes(q) || (cat.description || "").toLowerCase().includes(q);
    const hasMatchingProduct = getProductsForCategory(cat.id).length > 0;
    return catMatches || hasMatchingProduct;
  });

  if (categoryCountText) {
    categoryCountText.textContent = `Showing ${filteredCategories.length} of ${CATEGORIES.length} categories. Click any category box on the left to inspect its table.`;
  }

  categoriesGrid.innerHTML = "";

  if (!filteredCategories.some((c) => c.id === activeCategoryId)) {
    activeCategoryId = filteredCategories[0]?.id ?? null;
  }

  filteredCategories.forEach((cat, idx) => {
    const itemCount = getProductsForCategory(cat.id).length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "category-card" + (cat.id === activeCategoryId ? " active" : "");
    card.setAttribute("data-category-id", String(cat.id));

    const badgeClass = STORAGE_BADGE_CLASS[cat.defaultStorage] || "badge-ambient";
    card.innerHTML = `
      <div class="category-top">
        <span class="category-num">${String(idx + 1).padStart(2, "0")}</span>
        <span class="badge ${badgeClass}">${cat.defaultStorage}</span>
      </div>
      <h3>${escapeHtml(cat.name)}</h3>
      <span class="category-meta">${itemCount} ${itemCount === 1 ? "item" : "items"}</span>
    `;

    card.addEventListener("click", () => {
      activeCategoryId = cat.id;
      renderCategories();
      renderDetails(cat.id);
    });

    categoriesGrid.appendChild(card);
  });

  renderDetails(activeCategoryId);
}

function renderDetails(categoryId) {
  if (!detailTableBody || !detailTitle || !detailBadge || !detailItemCount || !detailDesc) return;

  const cat = getCategoryById(categoryId);
  if (!cat) {
    detailTitle.textContent = "No matching category";
    detailDesc.textContent = "Try clearing your search or switching the storage filter.";
    detailBadge.textContent = "AMB";
    detailBadge.className = "badge badge-ambient";
    detailItemCount.textContent = "0 items";
    detailTableBody.innerHTML = `<tr><td colspan="8">No products match the current filter.</td></tr>`;
    return;
  }

  const rows = getProductsForCategory(cat.id);
  const badgeClass = STORAGE_BADGE_CLASS[cat.defaultStorage] || "badge-ambient";

  detailBadge.textContent = cat.defaultStorage;
  detailBadge.className = `badge ${badgeClass}`;
  detailTitle.textContent = cat.name;
  detailDesc.textContent = cat.description || "";
  detailItemCount.textContent = `${rows.length} ${rows.length === 1 ? "item" : "items"}`;

  if (rows.length === 0) {
    detailTableBody.innerHTML = `<tr><td colspan="8">No products match the current filter in this category.</td></tr>`;
    return;
  }

  detailTableBody.innerHTML = rows
    .map((p, i) => {
      const storageClass = STORAGE_BADGE_CLASS[p.storage] || "badge-ambient";
      return `
        <tr>
          <td class="col-num">${i + 1}</td>
          <td class="col-sku">${escapeHtml(p.sku)}</td>
          <td>${escapeHtml(cat.name)}</td>
          <td class="col-product">${escapeHtml(p.name)}</td>
          <td>${p.brand ? escapeHtml(p.brand) : "&mdash;"}</td>
          <td><span class="badge ${storageClass}">${escapeHtml(p.storage)}</span></td>
          <td class="col-packing">${escapeHtml(p.packing)}</td>
          <td class="col-remarks">${p.remarks ? escapeHtml(p.remarks) : "&mdash;"}</td>
        </tr>
      `;
    })
    .join("");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Event Listeners
pillButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    pillButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeStorage = btn.getAttribute("data-storage") || "all";
    renderCategories();
  });
});

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderCategories();
  });
}

if (productsDropBtn && productsDropdown) {
  productsDropBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = productsDropdown.classList.toggle("open");
    productsDropBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", () => {
    productsDropdown.classList.remove("open");
    productsDropBtn.setAttribute("aria-expanded", "false");
  });
}

if (hamburgerBtn && mainNav) {
  hamburgerBtn.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
  });
}

// Initial Render
renderDropdown();
renderCategories();
