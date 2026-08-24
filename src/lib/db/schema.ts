import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
};

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [uniqueIndex("categories_slug_unique").on(table.slug)],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    description: text("description").notNull(),
    price: integer("price").notNull(),
    originalPrice: integer("original_price"),
    rating: integer("rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    imageUrl: text("image_url").notNull(),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("products_slug_unique").on(table.slug),
    index("products_category_idx").on(table.categoryId),
    index("products_brand_idx").on(table.brand),
    check("products_price_nonnegative", sql`${table.price} >= 0`),
    check(
      "products_original_price_nonnegative",
      sql`${table.originalPrice} IS NULL OR ${table.originalPrice} >= 0`,
    ),
    check("products_rating_range", sql`${table.rating} BETWEEN 0 AND 50`),
  ],
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    size: text("size").notNull(),
    color: text("color").notNull().default("Default"),
    stock: integer("stock").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("product_variants_sku_unique").on(table.sku),
    uniqueIndex("product_variants_identity_unique").on(
      table.productId,
      table.size,
      table.color,
    ),
    index("product_variants_product_idx").on(table.productId),
    check("product_variants_stock_nonnegative", sql`${table.stock} >= 0`),
  ],
);

export const recommendationGroups = sqliteTable(
  "recommendation_groups",
  {
    id: text("id").primaryKey(),
    strategy: text("strategy", {
      enum: ["content", "collaborative", "hybrid"],
    }).notNull(),
    placement: text("placement", { enum: ["home", "product", "cart", "products"] }).notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    signal: text("signal").notNull(),
    helpText: text("help_text").notNull(),
    contextProductId: text("context_product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    contextCategoryId: text("context_category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [
    index("recommendation_groups_placement_idx").on(table.placement, table.sortOrder),
  ],
);

export const recommendationGroupItems = sqliteTable(
  "recommendation_group_items",
  {
    groupId: text("group_id")
      .notNull()
      .references(() => recommendationGroups.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    tag: text("tag"),
    tagColor: text("tag_color"),
    explanation: text("explanation"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.productId] }),
    index("recommendation_items_order_idx").on(table.groupId, table.sortOrder),
  ],
);

export const coupons = sqliteTable(
  "coupons",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    description: text("description").notNull().default(""),
    discountType: text("discount_type", { enum: ["percent", "fixed"] }).notNull(),
    discountValue: integer("discount_value").notNull(),
    minSubtotal: integer("min_subtotal").notNull().default(0),
    maxDiscount: integer("max_discount"),
    startsAt: integer("starts_at", { mode: "timestamp_ms" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    maxRedemptions: integer("max_redemptions"),
    redemptionCount: integer("redemption_count").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("coupons_code_unique").on(table.code),
    check("coupons_discount_value_positive", sql`${table.discountValue} > 0`),
    check(
      "coupons_discount_type_range",
      sql`${table.discountType} != 'percent' OR ${table.discountValue} <= 100`,
    ),
    check("coupons_min_subtotal_nonnegative", sql`${table.minSubtotal} >= 0`),
  ],
);

export const anonymousSessions = sqliteTable(
  "anonymous_sessions",
  {
    id: text("id").primaryKey(),
    tokenHash: text("token_hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [uniqueIndex("anonymous_sessions_token_hash_unique").on(table.tokenHash)],
);

export const carts = sqliteTable(
  "carts",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => anonymousSessions.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["active", "completed", "expired"] })
      .notNull()
      .default("active"),
    couponId: text("coupon_id").references(() => coupons.id, { onDelete: "set null" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ...timestamps,
  },
  (table) => [
    index("carts_session_status_idx").on(table.sessionId, table.status),
    index("carts_user_status_idx").on(table.userId, table.status),
  ],
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    id: text("id").primaryKey(),
    cartId: text("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    productVariantId: text("product_variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("cart_items_variant_unique").on(table.cartId, table.productVariantId),
    index("cart_items_cart_idx").on(table.cartId),
    check("cart_items_quantity_range", sql`${table.quantity} BETWEEN 1 AND 20`),
    check("cart_items_price_nonnegative", sql`${table.unitPrice} >= 0`),
  ],
);

export const wishlistItems = sqliteTable(
  "wishlist_items",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => anonymousSessions.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex("wishlist_items_session_product_unique").on(table.sessionId, table.productId),
    index("wishlist_items_product_idx").on(table.productId),
  ],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    publicTokenHash: text("public_token_hash").notNull(),
    sessionId: text("session_id").references(() => anonymousSessions.id, {
      onDelete: "set null",
    }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    orderNumber: text("order_number").notNull(),
    status: text("status", {
      enum: ["confirmed", "processing", "shipped", "delivered", "cancelled"],
    })
      .notNull()
      .default("confirmed"),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email").notNull(),
    guestPhone: text("guest_phone").notNull(),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2").notNull().default(""),
    city: text("city").notNull(),
    state: text("state").notNull(),
    postalCode: text("postal_code").notNull(),
    subtotal: integer("subtotal").notNull(),
    delivery: integer("delivery").notNull().default(0),
    couponCode: text("coupon_code"),
    discount: integer("discount").notNull().default(0),
    total: integer("total").notNull(),
    paymentProvider: text("payment_provider").notNull().default("razorpay"),
    paymentStatus: text("payment_status", { enum: ["pending", "paid", "failed"] })
      .notNull()
      .default("pending"),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    razorpaySignature: text("razorpay_signature"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("orders_public_token_unique").on(table.publicTokenHash),
    uniqueIndex("orders_number_unique").on(table.orderNumber),
    index("orders_session_idx").on(table.sessionId),
    index("orders_user_idx").on(table.userId),
    check(
      "orders_totals_nonnegative",
      sql`${table.subtotal} >= 0 AND ${table.delivery} >= 0 AND ${table.discount} >= 0 AND ${table.total} >= 0`,
    ),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    productVariantId: text("product_variant_id").references(() => productVariants.id, {
      onDelete: "set null",
    }),
    productName: text("product_name").notNull(),
    brand: text("brand").notNull(),
    sku: text("sku").notNull(),
    size: text("size").notNull(),
    color: text("color").notNull(),
    imageUrl: text("image_url").notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (table) => [
    index("order_items_order_idx").on(table.orderId),
    check("order_items_quantity_positive", sql`${table.quantity} > 0`),
  ],
);

export const adminSessions = sqliteTable(
  "admin_sessions",
  {
    id: text("id").primaryKey(),
    tokenHash: text("token_hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
  },
  (table) => [uniqueIndex("admin_sessions_token_hash_unique").on(table.tokenHash)],
);

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    name: text("name").notNull(),
    avatarUrl: text("avatar_url"),
    emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const oauthAccounts = sqliteTable(
  "oauth_accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider", { enum: ["google", "facebook"] }).notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [
    uniqueIndex("oauth_accounts_provider_unique").on(table.provider, table.providerAccountId),
    index("oauth_accounts_user_idx").on(table.userId),
  ],
);

export const userSessions = sqliteTable(
  "user_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    uniqueIndex("user_sessions_token_hash_unique").on(table.tokenHash),
    index("user_sessions_user_idx").on(table.userId),
  ],
);

export const addresses = sqliteTable(
  "addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull().default(""),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2").notNull().default(""),
    city: text("city").notNull(),
    state: text("state").notNull(),
    postalCode: text("postal_code").notNull(),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    ...timestamps,
  },
  (table) => [index("addresses_user_idx").on(table.userId)],
);
