(() => {
  "use strict";

  let allCategories = [];
  let activeStorage = "all";
  let searchQuery = "";
  let selectedCategoryId = null;

  const categoriesGrid = document.getElementById("categoriesGrid");
  const categoryCountText = document.getElementById("categoryCountText");
  const productsDropdown = document.getElementById("productsDropdown");
  const productsDropBtn = document.getElementById("productsDropBtn");
  const searchInput = document.getElementById("searchInput");
  const hamburgerBtn = document.getElementById("hamburgerBtn");
  const mainNav = document.getElementById("mainNav");
  const storagePills = document.querySelectorAll(".pill-group .pill[data-storage]");

  const detailBadge = document.getElementById("detailBadge");
  const detailItemCount = document.getElementById("detailItemCount");
  const detailTitle = document.getElementById("detailTitle");
  const detailDesc = document.getElementById("detailDesc");
  const detailTableBody = document.getElementById("detailTableBody");

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCategoryItems(cat) {
    if (!cat) return [];
    const raw = Array.isArray(cat.items)
      ? cat.items
      : Array.isArray(cat.products)
      ? cat.products
      : [];
    return raw.filter((item) => item && item.active !== false && item.active !== 0);
  }

  function getFilteredCategories() {
    const q = searchQuery.trim().toLowerCase();
    return allCategories.filter((cat) => {
      const storageMatch =
        activeStorage === "all" ||
        String(cat.storage || "").toLowerCase() === activeStorage;

      if (!storageMatch) return false;
      if (!q) return true;

      const nameMatch = String(cat.name || "").toLowerCase().includes(q);
      const descMatch = String(cat.desc || cat.description || "").toLowerCase().includes(q);
      const items = getCategoryItems(cat);
      const itemMatch = items.some((item) =>
        String(item.product || item.product_name || item.name || "").toLowerCase().includes(q) ||
        String(item.sku || "").toLowerCase().includes(q) ||
        String(item.packing || item.unit_label || "").toLowerCase().includes(q) ||
        String(item.remarks || "").toLowerCase().includes(q)
      );
      return nameMatch || descMatch || itemMatch;
    });
  }

  function renderDropdown() {
    if (!productsDropdown) return;
    productsDropdown.innerHTML = allCategories
      .map(
        (cat) =>
          `<button type="button" data-cat-id="${escapeHtml(cat.id)}">${escapeHtml(
            String(cat.id).padStart(2, "0")
          )}. ${escapeHtml(cat.name)}</button>`
      )
      .join("");

    productsDropdown.querySelectorAll("button[data-cat-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-cat-id"));
        productsDropdown.classList.remove("open");
        if (productsDropBtn) productsDropBtn.setAttribute("aria-expanded", "false");
        selectCategory(id);
        const section = document.getElementById("categories");
        if (section) section.scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function renderDetailsCard(cat, errorMessage = "") {
    if (!cat) {
      if (detailTitle) detailTitle.textContent = "No Category Selected";
      if (detailDesc) detailDesc.textContent = errorMessage || "Adjust your search or storage filter to view items.";
      if (detailItemCount) detailItemCount.textContent = "0 items";
      if (detailTableBody) {
        detailTableBody.innerHTML = `<tr><td colspan="5">${escapeHtml(errorMessage || "No matching products.")}</td></tr>`;
      }
      return;
    }

    const storage = String(cat.storage || "ambient").toLowerCase();
    if (detailBadge) {
      detailBadge.textContent = storage;
      detailBadge.className = `badge badge-${storage}`;
    }
    if (detailTitle) {
      detailTitle.textContent = `${String(cat.id).padStart(2, "0")}. ${cat.name}`;
    }
    if (detailDesc) {
      detailDesc.textContent = cat.desc || cat.description || "";
    }

    const items = getCategoryItems(cat);

    if (detailItemCount) {
      detailItemCount.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
    }

    if (detailTableBody) {
      if (!items.length) {
        detailTableBody.innerHTML = `<tr><td colspan="5">No products listed in this category yet.</td></tr>`;
      } else {
        detailTableBody.innerHTML = items
          .map((item, idx) => {
            const num = item.s_no ?? idx + 1;
            const name = item.product || item.product_name || item.name || "Unnamed item";
            const sku = item.sku || "—";
            const packing = item.packing || item.unit_label || "—";
            const remarks = item.remarks || "—";
            return `
              <tr>
                <td class="col-num">${escapeHtml(String(num))}</td>
                <td class="col-sku">${escapeHtml(sku)}</td>
                <td class="col-product">${escapeHtml(name)}</td>
                <td class="col-packing">${escapeHtml(packing)}</td>
                <td class="col-remarks">${escapeHtml(remarks)}</td>
              </tr>
            `;
          })
          .join("");
      }
    }
  }

  function selectCategory(categoryId) {
    const cat = allCategories.find((c) => Number(c.id) === Number(categoryId));
    if (!cat) return;
    selectedCategoryId = cat.id;
    renderCategories();
    renderDetailsCard(cat);
  }

  function renderCategories() {
    if (!categoriesGrid) return;
    const filtered = getFilteredCategories();

    if (categoryCountText) {
      categoryCountText.textContent = filtered.length
        ? `Showing ${filtered.length} of ${allCategories.length} categories (3-column boxes, 40% width). Click any box to load its table.`
        : "No categories or products match your current filter.";
    }

    if (!filtered.length) {
      categoriesGrid.innerHTML = "";
      renderDetailsCard(null);
      return;
    }

    if (!filtered.some((c) => Number(c.id) === Number(selectedCategoryId))) {
      selectedCategoryId = filtered[0].id;
    }

    categoriesGrid.innerHTML = filtered
      .map((cat) => {
        const num = String(cat.id).padStart(2, "0");
        const storage = String(cat.storage || "ambient").toLowerCase();
        const itemCount = getCategoryItems(cat).length;
        const isActive = Number(cat.id) === Number(selectedCategoryId) ? " active" : "";
        return `
          <button
            type="button"
            class="category-card${isActive}"
            data-cat-id="${escapeHtml(cat.id)}"
            aria-label="Show details for ${escapeHtml(cat.name)}"
          >
            <div class="category-top">
              <span class="category-num">${escapeHtml(num)}</span>
              <span class="badge badge-${escapeHtml(storage)}">${escapeHtml(storage)}</span>
            </div>
            <h3>${escapeHtml(cat.name)}</h3>
            <span class="category-meta">${escapeHtml(String(itemCount))} ${itemCount === 1 ? "item" : "items"}</span>
          </button>
        `;
      })
      .join("");

    categoriesGrid.querySelectorAll("[data-cat-id]").forEach((card) => {
      card.addEventListener("click", () => {
        const id = Number(card.getAttribute("data-cat-id"));
        selectCategory(id);
      });
    });

    const activeCat = filtered.find((c) => Number(c.id) === Number(selectedCategoryId)) || filtered[0];
    renderDetailsCard(activeCat);
  }

  storagePills.forEach((pill) => {
    pill.addEventListener("click", () => {
      storagePills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      activeStorage = pill.getAttribute("data-storage") || "all";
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

    document.addEventListener("click", (e) => {
      if (!productsDropdown.contains(e.target) && e.target !== productsDropBtn) {
        productsDropdown.classList.remove("open");
        productsDropBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (hamburgerBtn && mainNav) {
    hamburgerBtn.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  fetch("products.json", { cache: "no-store" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      const rawCats = Array.isArray(data)
        ? data
        : Array.isArray(data.categories)
        ? data.categories
        : [];
      const flatProducts = Array.isArray(data.products) ? data.products : null;

      allCategories = rawCats.map((cat) => {
        if (Array.isArray(cat.items) || Array.isArray(cat.products)) return cat;
        if (flatProducts) {
          const matched = flatProducts.filter((p) => String(p.category_id) === String(cat.id));
          return { ...cat, items: matched };
        }
        return { ...cat, items: [] };
      });

      if (allCategories.length && selectedCategoryId === null) {
        selectedCategoryId = allCategories[0].id;
      }
      renderDropdown();
      renderCategories();
    })
    .catch((err) => {
      console.error("Failed to load products.json:", err);
      const msg = "Could not load products.json — check that products.json exists next to index.html and is valid JSON.";
      if (categoryCountText) categoryCountText.textContent = msg;
      renderDetailsCard(null, msg);
    });
})();
