CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>0), image TEXT NOT NULL, slug TEXT NOT NULL, description TEXT NOT NULL, finish TEXT NOT NULL, occasions TEXT NOT NULL, stock INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
--> statement-breakpoint
CREATE TABLE bags (user_id TEXT NOT NULL, product_id INTEGER NOT NULL REFERENCES products(id), size TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 10), PRIMARY KEY(user_id,product_id,size));
--> statement-breakpoint
CREATE TABLE wishlist (user_id TEXT NOT NULL, product_id INTEGER NOT NULL REFERENCES products(id), PRIMARY KEY(user_id,product_id));
--> statement-breakpoint
CREATE TABLE orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, request_id TEXT NOT NULL, items TEXT NOT NULL, subtotal INTEGER NOT NULL, discount INTEGER NOT NULL, total INTEGER NOT NULL, promo TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(user_id,request_id));
--> statement-breakpoint
CREATE TABLE stylist_sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, preferences TEXT NOT NULL, result TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE rate_limits (user_id TEXT NOT NULL, bucket INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(user_id,bucket));
