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

  // Sticky right details table card elements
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
      const itemMatch = Array.isArray(cat.items) && cat.items.some((item) =>
        String(item.product || item.product_name || "").toLowerCase().includes(q) ||
        String(item.sku || "").toLowerCase().includes(q) ||
        String(item.packing || "").toLowerCase().includes(q) ||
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

  function renderDetailsCard(cat) {
    if (!cat) {
      if (detailTitle) detailTitle.textContent = "No Category Selected";
      if (detailDesc) detailDesc.textContent = "Adjust your search or storage filter to view items.";
      if (detailItemCount) detailItemCount.textContent = "0 items";
      if (detailTableBody) {
        detailTableBody.innerHTML = `<tr><td colspan="5">No matching products.</td></tr>`;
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

    const items = Array.isArray(cat.items)
      ? cat.items.filter((item) => item.active !== false)
      : [];

    if (detailItemCount) {
      detailItemCount.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
    }

    if (detailTableBody) {
      if (!items.length) {
        detailTableBody.innerHTML = `<tr><td colspan="5">No products listed in this category yet.</td></tr>`;
      } else {
        detailTableBody.innerHTML = items
          .map((item, idx) => {
            const name = item.product || item.product_name || "Unnamed item";
            const sku = item.sku || "—";
            const packing = item.packing || "—";
            const remarks = item.remarks || "—";
            return `
              <tr>
                <td class="col-num">${escapeHtml(String(idx + 1))}</td>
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
        ? `Showing ${filtered.length} of ${allCategories.length} categories (2×8 grid, ~25% width). Click any card to update the table on the right.`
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
        const itemCount = Array.isArray(cat.items)
          ? cat.items.filter((item) => item.active !== false).length
          : 0;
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

  // Event listeners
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

  // Load catalog from products.json
  fetch("products.json")
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      allCategories = Array.isArray(data.categories) ? data.categories : [];
      if (allCategories.length && selectedCategoryId === null) {
        selectedCategoryId = allCategories[0].id;
      }
      renderDropdown();
      renderCategories();
    })
    .catch((err) => {
      console.error("Failed to load products.json:", err);
      if (categoryCountText) {
        categoryCountText.textContent = "Unable to load product catalog. Make sure products.json is in the same folder as index.html.";
      }
    });
})();
