-- =====================================================================
-- Sultana Traders — Wholesale & Retail Provisions SCM Database Schema
-- Compatible with SQLite / Cloudflare D1 (and easily portable to Postgres)
-- SKU Format: ST-XXX-nnnA  (supports 3-digit 101-999 and 4+ digit 1000+)
--   XXX = FRZ (Frozen) | CHL (Chilled) | BRN (Branded/Ambient) | AMB (Unbranded/Ambient)
--   nnn = Serial number (101-999 now, 1000-9999+ later without schema changes)
--   A   = Packing size variant letter (A, B, C, ... Z)
-- =====================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------
-- 1. CATEGORIES (Master lookup — allows adding Category 17, 18, ... later)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    category_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name    TEXT NOT NULL UNIQUE,
    default_storage  TEXT NOT NULL DEFAULT 'AMB'
                     CHECK (default_storage IN ('AMB', 'BRN', 'CHL', 'FRZ')),
    description      TEXT,
    sort_order       INTEGER NOT NULL DEFAULT 0,
    is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 2. SUPPLIERS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suppliers (
    supplier_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name     TEXT NOT NULL,
    contact_person   TEXT,
    phone            TEXT,
    email            TEXT,
    address          TEXT,
    payment_terms    TEXT DEFAULT 'COD',
    notes            TEXT,
    is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 3. CUSTOMERS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    customer_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name    TEXT NOT NULL,
    customer_type    TEXT NOT NULL DEFAULT 'wholesale'
                     CHECK (customer_type IN ('retail', 'wholesale', 'hotel', 'club', 'restaurant')),
    contact_person   TEXT,
    phone            TEXT,
    email            TEXT,
    billing_address  TEXT,
    delivery_address TEXT,
    payment_terms    TEXT DEFAULT 'COD',
    notes            TEXT,
    is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------
-- 4. PRODUCTS (Combined master catalog across all categories)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    product_id       INTEGER PRIMARY KEY AUTOINCREMENT,
    sku              TEXT NOT NULL UNIQUE,       -- e.g. ST-FRZ-101A, ST-BRN-102A, ST-AMB-1001A
    base_sku_num     INTEGER NOT NULL,           -- 101..999 (scales seamlessly to 1000+)
    pack_code        TEXT NOT NULL DEFAULT 'A',  -- 'A', 'B', 'C' ... 'Z'
    category_id      INTEGER NOT NULL,
    product_name     TEXT NOT NULL,
    brand            TEXT,                       -- NULL for unbranded goods
    storage_type     TEXT NOT NULL DEFAULT 'AMB'
                     CHECK (storage_type IN ('AMB', 'BRN', 'CHL', 'FRZ')),
    -- Standardized packing fields + free-text display fallback
    pack_qty         REAL,                       -- numeric size, e.g. 2, 10, 250, 500
    pack_unit        TEXT,                       -- 'g', 'kg', 'ml', 'L', 'pcs'
    pack_container   TEXT,                       -- 'pkt', 'can', 'btl', 'tin', 'jar', 'bag', 'ctn', 'tray', 'box', 'catch_wt'
    packing          TEXT NOT NULL,              -- display text, e.g. '2 kg pkt', '12 x 400 g can', 'Catch weight (kg)'
    remarks          TEXT,                       -- strictly free-text notes (Halal, origin, pre-order, etc.)
    supplier_id      INTEGER,                    -- default/primary supplier (nullable)
    unit_price       REAL DEFAULT 0.0,
    stock_qty        REAL DEFAULT 0.0,
    is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON UPDATE CASCADE ON DELETE SET NULL,
    UNIQUE (storage_type, base_sku_num, pack_code)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_storage  ON products(storage_type);
CREATE INDEX IF NOT EXISTS idx_products_sku      ON products(sku);

-- ---------------------------------------------------------------------
-- 5. PRODUCT_SUPPLIERS (Many-to-many: multiple suppliers per SKU with cost)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_suppliers (
    product_id       INTEGER NOT NULL,
    supplier_id      INTEGER NOT NULL,
    supplier_sku     TEXT,
    cost_price       REAL,
    lead_time_days   INTEGER,
    is_preferred     INTEGER NOT NULL DEFAULT 0 CHECK (is_preferred IN (0, 1)),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (product_id, supplier_id),
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON UPDATE CASCADE ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- 6. INVOICES & INVOICE_ITEMS (Customer sales & historical price snapshots)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
    invoice_id       INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no       TEXT NOT NULL UNIQUE,
    customer_id      INTEGER NOT NULL,
    invoice_date     TEXT NOT NULL DEFAULT (date('now')),
    due_date         TEXT,
    status           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft', 'issued', 'paid', 'overdue', 'cancelled')),
    subtotal         REAL NOT NULL DEFAULT 0.0,
    tax_amount       REAL NOT NULL DEFAULT 0.0,
    total_amount     REAL NOT NULL DEFAULT 0.0,
    notes            TEXT,
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS invoice_items (
    invoice_item_id  INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id       INTEGER NOT NULL,
    product_id       INTEGER NOT NULL,
    sku_snapshot     TEXT NOT NULL,
    product_snapshot TEXT NOT NULL,
    qty              REAL NOT NULL,
    unit_price       REAL NOT NULL,
    line_total       REAL NOT NULL,
    FOREIGN KEY (invoice_id) REFERENCES invoices(invoice_id) ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- 7. PURCHASE_ORDERS & PURCHASE_ORDER_ITEMS (Supplier replenishment)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase_orders (
    po_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    po_no            TEXT NOT NULL UNIQUE,
    supplier_id      INTEGER NOT NULL,
    order_date       TEXT NOT NULL DEFAULT (date('now')),
    expected_date    TEXT,
    status           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft', 'sent', 'received', 'cancelled')),
    total_amount     REAL NOT NULL DEFAULT 0.0,
    notes            TEXT,
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS purchase_order_items (
    po_item_id       INTEGER PRIMARY KEY AUTOINCREMENT,
    po_id            INTEGER NOT NULL,
    product_id       INTEGER NOT NULL,
    qty_ordered      REAL NOT NULL,
    qty_received     REAL NOT NULL DEFAULT 0.0,
    unit_cost        REAL NOT NULL,
    line_total       REAL NOT NULL,
    FOREIGN KEY (po_id) REFERENCES purchase_orders(po_id) ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------
-- SAMPLE SEED DATA (Demonstrates FRZ, CHL, BRN, AMB & A/B pack variants)
-- ---------------------------------------------------------------------
INSERT OR IGNORE INTO categories (category_name, default_storage, sort_order) VALUES
    ('Frozen Poultry',   'FRZ', 1),
    ('Chilled Dairy',    'CHL', 2),
    ('Spices & Herbs',   'BRN', 3),
    ('Rice & Grains',    'AMB', 4);

INSERT OR IGNORE INTO products
    (sku, base_sku_num, pack_code, category_id, product_name, brand, storage_type, pack_qty, pack_unit, pack_container, packing, remarks)
VALUES
    ('ST-FRZ-101A', 101, 'A', 1, 'Chicken Breast Boneless', NULL,    'FRZ', 2,   'kg', 'pkt', '2 kg pkt',          'Frozen'),
    ('ST-FRZ-101B', 101, 'B', 1, 'Chicken Breast Boneless', NULL,    'FRZ', 10,  'kg', 'ctn', '10 kg ctn',         'Frozen'),
    ('ST-CHL-101A', 101, 'A', 2, 'Fresh Whole Milk',        'Farm',  'CHL', 1,   'L',  'btl', '1 L btl',           'Keep chilled'),
    ('ST-BRN-101A', 101, 'A', 3, 'Turmeric Powder',         'Babas', 'BRN', 250, 'g',  'pkt', '250 g pkt',         NULL),
    ('ST-BRN-101B', 101, 'B', 3, 'Turmeric Powder',         'Babas', 'BRN', 1,   'kg', 'pkt', '1 kg pkt',          NULL),
    ('ST-AMB-101A', 101, 'A', 4, 'Basmati Rice',            NULL,    'AMB', 5,   'kg', 'bag', '5 kg bag',          'Loose/unbranded'),
    ('ST-AMB-101B', 101, 'B', 4, 'Basmati Rice',            NULL,    'AMB', 25,  'kg', 'bag', '25 kg bag',         'Bulk sack');
