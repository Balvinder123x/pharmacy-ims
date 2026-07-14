-- ============================================================
-- Pharmacy Inventory & Order Management System
-- MySQL schema (InnoDB, normalized to 3NF)
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS inventory_logs;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS medicines;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Roles ----------
CREATE TABLE roles (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(20) NOT NULL UNIQUE          -- ADMIN | PHARMACIST | CUSTOMER
) ENGINE=InnoDB;

-- ---------- Users ----------
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id       INT NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id)
    REFERENCES roles(id) ON DELETE RESTRICT,
  INDEX idx_users_role (role_id)
) ENGINE=InnoDB;

-- ---------- Customers (1:1 profile extension of a CUSTOMER user) ----------
CREATE TABLE customers (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  phone   VARCHAR(20),
  address VARCHAR(255),
  CONSTRAINT fk_customers_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- Categories ----------
CREATE TABLE categories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255)
) ENGINE=InnoDB;

-- ---------- Suppliers ----------
CREATE TABLE suppliers (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  contact_person VARCHAR(100),
  email          VARCHAR(150),
  phone          VARCHAR(20),
  address        VARCHAR(255),
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_suppliers_name (name)
) ENGINE=InnoDB;

-- ---------- Medicines ----------
CREATE TABLE medicines (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  name                VARCHAR(150) NOT NULL,
  manufacturer        VARCHAR(150),
  batch_number        VARCHAR(60) NOT NULL,
  category_id         INT NOT NULL,
  supplier_id         INT,
  price               DECIMAL(10,2) NOT NULL,
  stock               INT NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  expiry_date         DATE NOT NULL,
  image_url           VARCHAR(255),
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT chk_med_price CHECK (price >= 0),
  CONSTRAINT chk_med_stock CHECK (stock >= 0),
  CONSTRAINT fk_med_category FOREIGN KEY (category_id)
    REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_med_supplier FOREIGN KEY (supplier_id)
    REFERENCES suppliers(id) ON DELETE SET NULL,
  CONSTRAINT uq_med_batch UNIQUE (name, batch_number),

  INDEX idx_med_name (name),
  INDEX idx_med_category (category_id),
  INDEX idx_med_supplier (supplier_id),
  INDEX idx_med_expiry (expiry_date),
  INDEX idx_med_stock (stock)
) ENGINE=InnoDB;

-- ---------- Orders ----------
CREATE TABLE orders (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  customer_id  INT NOT NULL,
  order_date   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status       ENUM('PENDING','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',

  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id) ON DELETE RESTRICT,

  INDEX idx_orders_customer (customer_id),
  INDEX idx_orders_date (order_date),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB;

-- ---------- Order Items ----------
CREATE TABLE order_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  medicine_id INT NOT NULL,
  quantity    INT NOT NULL,
  unit_price  DECIMAL(10,2) NOT NULL,                          -- price snapshot
  subtotal    DECIMAL(12,2) AS (quantity * unit_price) STORED,

  CONSTRAINT chk_oi_qty CHECK (quantity > 0),
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_medicine FOREIGN KEY (medicine_id)
    REFERENCES medicines(id) ON DELETE RESTRICT,
  CONSTRAINT uq_oi_order_medicine UNIQUE (order_id, medicine_id),

  INDEX idx_oi_medicine (medicine_id)
) ENGINE=InnoDB;

-- ---------- Inventory Logs (audit trail of every stock movement) ----------
CREATE TABLE inventory_logs (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  medicine_id    INT NOT NULL,
  change_type    ENUM('INITIAL','RESTOCK','SALE','ADJUSTMENT','EXPIRY_REMOVAL') NOT NULL,
  quantity_delta INT NOT NULL,               -- +ve = stock in, -ve = stock out
  stock_after    INT NOT NULL,
  performed_by   INT,                        -- users.id
  order_id       INT,                        -- set when change_type = 'SALE'
  note           VARCHAR(255),
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_log_medicine FOREIGN KEY (medicine_id)
    REFERENCES medicines(id) ON DELETE CASCADE,
  CONSTRAINT fk_log_user FOREIGN KEY (performed_by)
    REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_log_order FOREIGN KEY (order_id)
    REFERENCES orders(id) ON DELETE SET NULL,

  INDEX idx_log_medicine (medicine_id),
  INDEX idx_log_created (created_at),
  INDEX idx_log_type (change_type)
) ENGINE=InnoDB;
