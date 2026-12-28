const CATEGORIES = [
  { slug: "flour", name: "Flour", desc: "Atta, maida, rice flour & starches" },
  { slug: "fresh-cooked-foods", name: "Fresh Cooked North/South Indian Foods", desc: "Ready gravies, batters & breads" },
  { slug: "fresh-frozen-meats", name: "Fresh/Frozen Meats", desc: "Mutton, poultry, beef & portion cuts" },
  { slug: "frozen-foods", name: "Frozen Foods", desc: "Samosas, parathas, vegetables & seafood" },
  { slug: "heat-n-eat", name: "Heat-n-Eat Products", desc: "Retort pouches & ready meals" },
  { slug: "indian-snacks", name: "Indian Snacks", desc: "Namkeen, mixtures & savories" },
  { slug: "indian-brand-products", name: "Indian-Brand Products", desc: "Packaged goods from leading Indian labels" },
  { slug: "lentils-and-pulses", name: "Lentils and Pulses", desc: "Dals, whole beans & chickpeas" },
  { slug: "middle-east-products", name: "Middle-East Products", desc: "Tahini, couscous, dates & spices" },
  { slug: "miscellaneous", name: "Miscellaneous Products", desc: "Kitchen & packaging essentials" },
  { slug: "oil", name: "Oil", desc: "Mustard, sunflower, sesame oil & ghee" },
  { slug: "rice", name: "Rice", desc: "Basmati, ponni, sonamasuri & jasmine" },
  { slug: "spice-pastes", name: "Spice Pastes", desc: "Ginger-garlic, curry pastes & marinades" },
  { slug: "spice-powders", name: "Spice Powders", desc: "Ground spices, masalas & seasonings" },
  { slug: "syrups", name: "Syrups", desc: "Rose syrup & beverage concentrates" },
  { slug: "thai-products", name: "Thai Products", desc: "Curry pastes, noodles, sauces & coconut cream" }
];

// Sample catalog items (replace with fetch('/api/products') once connected to Cloudflare D1)
const PRODUCTS = [
  { sku: "RICE-BAS-5KG", name: "Premium Basmati Rice", category: "rice", unit: "5kg bag", price: 18.50, storage: "ambient", stockQty: 42, reorderLevel: 10 },
  { sku: "FLR-ATT-10KG", name: "Chakki Whole Wheat Atta", category: "flour", unit: "10kg bag", price: 16.00, storage: "ambient", stockQty: 8, reorderLevel: 12 },
  { sku: "FRZ-PRTH-5P", name: "Frozen Flaky Paratha", category: "frozen-foods", unit: "Pack of 5", price: 5.50, storage: "frozen", stockQty: 30, reorderLevel: 10 },
  { sku: "MEAT-MUT-1KG", name: "Mutton Cubes (Frozen)", category: "fresh-frozen-meats", unit: "1kg pack", price: 19.00, storage: "frozen", stockQty: 0, reorderLevel: 8 },
  { sku: "FRSH-BAT-1KG", name: "Idli & Dosa Batter", category: "fresh-cooked-foods", unit: "1kg tub", price: 4.80, storage: "chilled", stockQty: 15, reorderLevel: 6 },
  { sku: "OIL-SUN-2L", name: "Refined Sunflower Oil", category: "oil", unit: "2L bottle", price: 9.20, storage: "ambient", stockQty: 24, reorderLevel: 8 },
  { sku: "SPC-GAR-500G", name: "Garam Masala Powder", category: "spice-powders", unit: "500g pack", price: 7.40, storage: "ambient", stockQty: 5, reorderLevel: 10 },
  { sku: "THAI-CC-1L", name: "Thai Coconut Cream", category: "thai-products", unit: "1L carton", price: 4.90, storage: "ambient", stockQty: 18, reorderLevel: 6 }
];

let selectedStorage = "all";
let selectedCategory = null;
let inStockOnly = false;
let searchQuery = "";
let cartCount = 0;

const categoriesGrid = document.getElementById("categoriesGrid");
const productsGrid = document.getElementById("productsGrid");
const filterSummary = document.getElementById("filterSummary");
const cartCountEl = document.getElementById("cartCount");

function renderCategories() {
  categoriesGrid.innerHTML = CATEGORIES.map((cat) => `
    <div class="category-card ${selectedCategory === cat.slug ? "active" : ""}" data-slug="${cat.slug}">
      <h3>${cat.name}</h3>
      <p>${cat.desc}</p>
    </div>
  `).join("");

  categoriesGrid.querySelectorAll(".category-card").forEach((card) => {
    card.addEventListener("click", () => {
      const slug = card.dataset.slug;
      selectedCategory = selectedCategory === slug ? null : slug;
      renderCategories();
      renderProducts();
      document.getElementById("featured").scrollIntoView({ behavior: "smooth" });
    });
  });
}

function getStockStatus(item) {
  if (item.stockQty <= 0) return { label: "Out of Stock", cls: "stock-out" };
  if (item.stockQty <= item.reorderLevel) return { label: "Low Stock", cls: "stock-low" };
  return { label: "In Stock", cls: "stock-in" };
}

function renderProducts() {
  const filtered = PRODUCTS.filter((p) => {
    if (selectedStorage !== "all" && p.storage !== selectedStorage) return false;
    if (selectedCategory && p.category !== selectedCategory) return false;
    if (inStockOnly && p.stockQty <= 0) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  filterSummary.textContent = `Showing ${filtered.length} item(s)` +
    (selectedCategory ? ` in "${selectedCategory}"` : "") +
    ` (ready to connect to Cloudflare D1).`;

  if (filtered.length === 0) {
    productsGrid.innerHTML = `<p>No matching products found. Try clearing your filters.</p>`;
    return;
  }

  productsGrid.innerHTML = filtered.map((p) => {
    const status = getStockStatus(p);
    return `
      <article class="product-card">
        <div class="product-top">
          <span class="badge badge-${p.storage}">${p.storage}</span>
          <span class="${status.cls}">${status.label}</span>
        </div>
        <h3>${p.name}</h3>
        <p style="font-size:0.85rem;color:#5a6a62;">${p.sku} · ${p.unit}</p>
        <div class="product-price">$${p.price.toFixed(2)}</div>
        <button
          type="button"
          class="btn-primary"
          ${p.stockQty <= 0 ? "disabled style='opacity:0.5;cursor:not-allowed;'" : ""}
          data-sku="${p.sku}"
        >
          ${p.stockQty <= 0 ? "Out of Stock" : "Add to Quote / Cart"}
        </button>
      </article>
    `;
  }).join("");

  productsGrid.querySelectorAll("button[data-sku]").forEach((btn) => {
    btn.addEventListener("click", () => {
      cartCount += 1;
      cartCountEl.textContent = String(cartCount);
    });
  });
}

// Filters
document.querySelectorAll(".pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    selectedStorage = pill.dataset.storage;
    renderProducts();
  });
});

document.getElementById("inStockOnly").addEventListener("change", (e) => {
  inStockOnly = e.target.checked;
  renderProducts();
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  renderProducts();
});

// Mobile menu
document.getElementById("hamburgerBtn").addEventListener("click", () => {
  document.getElementById("mainNav").classList.toggle("open");
});

// Portal Modal
const portalModal = document.getElementById("portalModal");
const openPortal = () => { portalModal.hidden = false; };
const closePortal = () => { portalModal.hidden = true; };

document.getElementById("portalBtn").addEventListener("click", openPortal);
document.getElementById("heroPortalBtn").addEventListener("click", openPortal);
document.getElementById("footerPortalLink").addEventListener("click", (e) => {
  e.preventDefault();
  openPortal();
});
document.getElementById("closeModalBtn").addEventListener("click", closePortal);
portalModal.addEventListener("click", (e) => {
  if (e.target === portalModal) closePortal();
});

document.getElementById("portalLoginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const role = document.getElementById("loginRole").value;
  document.getElementById("loginMessage").textContent =
    `Demo mode: ready to authenticate as "${role}" via POST /api/auth/login.`;
});

renderCategories();
renderProducts();
