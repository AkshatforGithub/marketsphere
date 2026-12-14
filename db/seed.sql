INSERT INTO users (id, name, role) VALUES
  ('alice', 'Alice', 'customer'),
  ('bob', 'Bob', 'customer'),
  ('seller-a', 'Northwind Goods', 'seller'),
  ('seller-b', 'Urban Threads', 'seller'),
  ('admin', 'Admin', 'admin');

INSERT INTO products (seller_id, name, description, category) VALUES
  ('seller-a', 'Wireless Headphones', 'Over-ear bluetooth headphones with noise cancelling and 30h battery.', 'electronics'),
  ('seller-a', 'Mechanical Keyboard', 'Compact 75% keyboard with hot-swappable switches.', 'electronics'),
  ('seller-a', 'USB-C Charger', 'Fast 65W charger for laptops and phones.', 'electronics'),
  ('seller-a', 'Ceramic Coffee Mug', 'Handmade 350ml mug, dishwasher safe.', 'home'),
  ('seller-a', 'Desk Lamp', 'Dimmable LED desk lamp with warm and cool light.', 'home'),
  ('seller-a', 'Limited Edition Vinyl', 'Signed limited pressing. Only one left!', 'music'),
  ('seller-b', 'Cotton T-Shirt', 'Soft organic cotton crew-neck tee.', 'clothing'),
  ('seller-b', 'Denim Jacket', 'Classic light-wash denim jacket.', 'clothing'),
  ('seller-b', 'Running Shoes', 'Lightweight running shoes with breathable mesh.', 'clothing'),
  ('seller-b', 'Canvas Backpack', 'Water resistant 20L backpack with laptop sleeve.', 'accessories'),
  ('seller-b', 'Wool Beanie', 'Warm merino wool beanie for winter.', 'accessories'),
  ('seller-b', 'Yoga Mat', 'Non-slip 6mm yoga mat.', 'sports');

INSERT INTO skus (product_id, label, price_cents, stock) VALUES
  (1, 'Black', 8999, 20), (1, 'White', 8999, 15),
  (2, 'Red switches', 7499, 10), (2, 'Brown switches', 7499, 10),
  (3, 'Standard', 2999, 50),
  (4, 'Blue', 1499, 30), (4, 'Green', 1499, 30),
  (5, 'Standard', 3999, 12),
  (6, 'Standard', 4999, 1),
  (7, 'S', 1999, 25), (7, 'M', 1999, 25), (7, 'L', 1999, 25),
  (8, 'M', 6999, 8), (8, 'L', 6999, 8),
  (9, 'Size 9', 9499, 10), (9, 'Size 10', 9499, 10),
  (10, 'Standard', 4499, 15),
  (11, 'Grey', 1799, 40),
  (12, 'Purple', 2999, 18);

INSERT INTO discounts (code, percent, max_uses) VALUES
  ('WELCOME10', 10, 100),
  ('FLASH50', 50, 1);

INSERT INTO reviews (product_id, user_id, rating, body) VALUES
  (1, 'bob', 5, 'Great sound and the battery lasts forever.'),
  (7, 'alice', 4, 'Comfy shirt, runs slightly large.');
