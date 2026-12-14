DROP TABLE IF EXISTS reviews, refunds, payments, order_items, orders, cart_items, discounts, skus, products, users CASCADE;

CREATE TABLE users (
  id    TEXT PRIMARY KEY,
  name  TEXT NOT NULL,
  role  TEXT NOT NULL CHECK (role IN ('customer', 'seller', 'admin'))
);

CREATE TABLE products (
  id          SERIAL PRIMARY KEY,
  seller_id   TEXT NOT NULL REFERENCES users(id),
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX products_seller_idx ON products(seller_id);
CREATE INDEX products_category_idx ON products(category);

CREATE TABLE skus (
  id          SERIAL PRIMARY KEY,
  product_id  INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  price_cents INT NOT NULL CHECK (price_cents > 0),
  stock       INT NOT NULL CHECK (stock >= 0)
);
CREATE INDEX skus_product_idx ON skus(product_id);

CREATE TABLE cart_items (
  user_id TEXT NOT NULL REFERENCES users(id),
  sku_id  INT NOT NULL REFERENCES skus(id) ON DELETE CASCADE,
  qty     INT NOT NULL CHECK (qty > 0),
  PRIMARY KEY (user_id, sku_id)
);

CREATE TABLE discounts (
  code      TEXT PRIMARY KEY,
  percent   INT NOT NULL CHECK (percent BETWEEN 1 AND 90),
  max_uses  INT NOT NULL,
  used      INT NOT NULL DEFAULT 0 CHECK (used <= max_uses)
);

CREATE TABLE orders (
  id              SERIAL PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id),
  status          TEXT NOT NULL DEFAULT 'placed'
                  CHECK (status IN ('placed','paid','shipped','delivered','return_requested','refunded','cancelled')),
  subtotal_cents  INT NOT NULL,
  discount_cents  INT NOT NULL DEFAULT 0,
  total_cents     INT NOT NULL,
  discount_code   TEXT REFERENCES discounts(code),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_idx ON orders(user_id);

CREATE TABLE order_items (
  id                SERIAL PRIMARY KEY,
  order_id          INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sku_id            INT NOT NULL REFERENCES skus(id),
  seller_id         TEXT NOT NULL REFERENCES users(id),
  qty               INT NOT NULL CHECK (qty > 0),
  unit_price_cents  INT NOT NULL,
  commission_cents  INT NOT NULL
);
CREATE INDEX order_items_order_idx ON order_items(order_id);
CREATE INDEX order_items_seller_idx ON order_items(seller_id);

CREATE TABLE payments (
  event_id    TEXT PRIMARY KEY,
  order_id    INT NOT NULL REFERENCES orders(id),
  amount_cents INT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE refunds (
  order_id     INT PRIMARY KEY REFERENCES orders(id),
  amount_cents INT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reviews (
  id          SERIAL PRIMARY KEY,
  product_id  INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id),
  rating      INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);
