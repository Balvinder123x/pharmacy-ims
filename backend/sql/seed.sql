-- ============================================================
-- Seed data
-- Demo passwords (all): Password@123
-- `npm run db:init` replaces the __SEED_HASH__ placeholder with a real bcrypt hash.
-- ============================================================

INSERT INTO roles (id, name) VALUES (1,'ADMIN'), (2,'PHARMACIST'), (3,'CUSTOMER');

INSERT INTO users (name, email, password_hash, role_id) VALUES
  ('Aditi Rao',      'admin@pharma.com',      '__SEED_HASH__', 1),
  ('Rahul Menon',    'pharmacist@pharma.com', '__SEED_HASH__', 2),
  ('Sneha Kapoor',   'customer@pharma.com',   '__SEED_HASH__', 3),
  ('Vikram Iyer',    'vikram@pharma.com',     '__SEED_HASH__', 3);

INSERT INTO customers (user_id, phone, address) VALUES
  (3, '9876500011', '221B Green Park, New Delhi'),
  (4, '9876500022', '14 MG Road, Bengaluru');

INSERT INTO categories (name, description) VALUES
  ('Antibiotics',    'Treat bacterial infections'),
  ('Analgesics',     'Pain relief'),
  ('Antipyretics',   'Fever reduction'),
  ('Cardiovascular', 'Heart and blood pressure'),
  ('Vitamins',       'Supplements and micronutrients'),
  ('Dermatology',    'Skin and topical care');

INSERT INTO suppliers (name, contact_person, email, phone, address) VALUES
  ('MedSupply Co.',    'R. Sharma', 'contact@medsupply.in',  '9876543210', 'Okhla Phase II, New Delhi'),
  ('PharmaDist Ltd',   'A. Verma',  'sales@pharmadist.in',   '9812345670', 'Andheri East, Mumbai'),
  ('HealWell Traders', 'P. Nair',   'orders@healwell.in',    '9900112233', 'Whitefield, Bengaluru');

INSERT INTO medicines
  (name, manufacturer, batch_number, category_id, supplier_id, price, stock, low_stock_threshold, expiry_date)
VALUES
  ('Amoxicillin 500mg', 'Cipla',      'AMX-2401', 1, 1, 120.00,  180, 30, '2027-04-30'),
  ('Azithromycin 250mg','Sun Pharma', 'AZI-2402', 1, 1, 210.50,   24, 30, '2026-11-15'),
  ('Paracetamol 650mg', 'GSK',        'PCM-2403', 3, 2,  35.00,  520, 50, '2028-01-31'),
  ('Ibuprofen 400mg',   'Abbott',     'IBU-2404', 2, 2,  48.75,   12, 25, '2026-09-30'),
  ('Diclofenac 50mg',   'Novartis',   'DIC-2405', 2, 3,  62.00,   95, 20, '2027-07-31'),
  ('Atorvastatin 10mg', 'Zydus',      'ATV-2406', 4, 1, 145.25,  140, 25, '2027-12-31'),
  ('Amlodipine 5mg',    'Torrent',    'AML-2407', 4, 3,  88.00,    8, 20, '2026-08-31'),
  ('Vitamin D3 60K',    'USV',        'VTD-2408', 5, 2,  95.00,  260, 40, '2028-06-30'),
  ('Vitamin B-Complex', 'Mankind',    'VBC-2409', 5, 2,  55.00,  310, 40, '2027-10-31'),
  ('Cetirizine 10mg',   'Dr Reddys',  'CTZ-2410', 2, 1,  25.50,  400, 50, '2027-03-31'),
  ('Clotrimazole Cream','Glenmark',   'CLT-2411', 6, 3,  78.00,   65, 15, '2026-05-31'),
  ('Betamethasone Oint','Cipla',      'BTM-2412', 6, 3, 110.00,   40, 15, '2026-02-28');

-- Opening stock audit entries
INSERT INTO inventory_logs (medicine_id, change_type, quantity_delta, stock_after, performed_by, note)
SELECT id, 'INITIAL', stock, stock, 1, 'Opening stock' FROM medicines;

-- Historical orders (spread across months so the sales chart is not empty)
INSERT INTO orders (customer_id, order_date, total_amount, status) VALUES
  (1, DATE_SUB(NOW(), INTERVAL 150 DAY), 0, 'COMPLETED'),
  (2, DATE_SUB(NOW(), INTERVAL 120 DAY), 0, 'COMPLETED'),
  (1, DATE_SUB(NOW(), INTERVAL  90 DAY), 0, 'COMPLETED'),
  (2, DATE_SUB(NOW(), INTERVAL  60 DAY), 0, 'COMPLETED'),
  (1, DATE_SUB(NOW(), INTERVAL  30 DAY), 0, 'COMPLETED'),
  (2, DATE_SUB(NOW(), INTERVAL  10 DAY), 0, 'PENDING'),
  (1, DATE_SUB(NOW(), INTERVAL   2 DAY), 0, 'COMPLETED');

INSERT INTO order_items (order_id, medicine_id, quantity, unit_price) VALUES
  (1, 3, 10,  35.00), (1, 1,  2, 120.00),
  (2, 6,  4, 145.25), (2, 8,  3,  95.00),
  (3, 3, 20,  35.00), (3, 10, 6,  25.50),
  (4, 5,  5,  62.00), (4, 9,  4,  55.00),
  (5, 1,  6, 120.00), (5, 4,  2,  48.75),
  (6, 8,  5,  95.00), (6, 3, 12,  35.00),
  (7, 6,  3, 145.25), (7, 10, 8,  25.50), (7, 11, 2, 78.00);

-- Recompute order totals from their items (single source of truth)
UPDATE orders o
JOIN (SELECT order_id, SUM(subtotal) AS total FROM order_items GROUP BY order_id) t
  ON t.order_id = o.id
SET o.total_amount = t.total;
