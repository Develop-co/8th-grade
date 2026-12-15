import { index, integer, pgTable, primaryKey, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** A person using TOT. Guests have no email; creating an account fills it in. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  displayName: text("display_name"),
  createdAt: createdAt(),
});

/** Browser sessions. Only a SHA-256 hash of the cookie token is stored. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Product catalogue: cached from Open Beauty Facts or added by the community. */
export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    barcode: text("barcode").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand"),
    quantity: text("quantity"),
    imageUrl: text("image_url"),
    category: text("category").notNull().default("other"),
    ingredientsText: text("ingredients_text"),
    claimsText: text("claims_text"),
    /** "openbeautyfacts" | "community" */
    source: text("source").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    /** Cached result of the analysis, used to find better-rated alternatives. */
    grade: text("grade"),
    riskyCount: integer("risky_count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }),
  },
  (t) => [index("products_category_grade_idx").on(t.category, t.grade)],
);

export const scans = pgTable(
  "scans",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
    reportReadAt: timestamp("report_read_at", { withTimezone: true }),
  },
  (t) => [index("scans_user_idx").on(t.userId, t.scannedAt)],
);

/** Saved alternatives. itemKey is "swap:<id>" or "product:<barcode>". */
export const savedItems = pgTable(
  "saved_items",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemKey] })],
);
