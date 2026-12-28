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

  // Left slide-out drawer elements
  const modalBackdrop = document.getElementById("categoryModal");
  const modalClose = document.getElementById("modalClose");
  const modalBadge = document.getElementById("modalBadge");
  const modalTitle = document.getElementById("modalTitle");
  const modalDesc = document.getElementById("modalDesc");
  const modalItems = document.getElementById("modalItems");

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
        openDrawer(id);
      });
    });
  }

  function renderCategories() {
    if (!categoriesGrid) return;
    const filtered = getFilteredCategories();

    if (categoryCountText) {
      categoryCountText.textContent = filtered.length
        ? `Showing ${filtered.length} of ${allCategories.length} categories. Select any category card to view its full product details on the left.`
        : "No categories or products match your current filter.";
    }

    if (!filtered.length) {
      categoriesGrid.innerHTML = "";
      return;
    }

    categoriesGrid.innerHTML = filtered
      .map((cat) => {
        const num = String(cat.id).padStart(2, "0");
        const storage = String(cat.storage || "ambient").toLowerCase();
        const itemCount = Array.isArray(cat.items)
          ? cat.items.filter((item) => item.active !== false).length
          : 0;
        const isActive = cat.id === selectedCategoryId ? " active" : "";
        return `
          <button
            type="button"
            class="category-card${isActive}"
            data-cat-id="${escapeHtml(cat.id)}"
            aria-label="Open details for ${escapeHtml(cat.name)}"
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
        openDrawer(id);
      });
    });
  }

  function openDrawer(categoryId) {
    const cat = allCategories.find((c) => Number(c.id) === Number(categoryId));
    if (!cat || !modalBackdrop) return;

    selectedCategoryId = cat.id;
    renderCategories();

    const storage = String(cat.storage || "ambient").toLowerCase();
    if (modalBadge) {
      modalBadge.textContent = storage.toUpperCase();
      modalBadge.className = `modal-badge badge-${storage}`;
    }
    if (modalTitle) {
      modalTitle.textContent = `${String(cat.id).padStart(2, "0")}. ${cat.name}`;
    }
    if (modalDesc) {
      modalDesc.textContent = cat.desc || cat.description || "";
    }

    if (modalItems) {
      const items = Array.isArray(cat.items) ? cat.items : [];
      if (!items.length) {
        modalItems.innerHTML = `<div class="modal-item-row"><span>No products listed in this category yet.</span></div>`;
      } else {
        modalItems.innerHTML = items
          .filter((item) => item.active !== false)
          .map((item) => {
            const name = item.product || item.product_name || "Unnamed item";
            const meta = [item.packing, item.remarks].filter(Boolean).join(" · ");
            return `
              <div class="modal-item-row">
                <div>
                  <strong>${escapeHtml(name)}</strong>
                  ${item.sku ? `<div style="font-size:0.76rem;color:var(--muted);">${escapeHtml(item.sku)}</div>` : ""}
                </div>
                <span style="font-size:0.82rem;color:var(--muted);white-space:nowrap;margin-left:0.75rem;">${escapeHtml(meta)}</span>
              </div>
            `;
          })
          .join("");
      }
    }

    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
    selectedCategoryId = null;
    renderCategories();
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

  if (modalClose) {
    modalClose.addEventListener("click", closeDrawer);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) {
        closeDrawer();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) {
      closeDrawer();
    }
  });

  // Load catalog from products.json
  fetch("products.json")
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      allCategories = Array.isArray(data.categories) ? data.categories : [];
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
