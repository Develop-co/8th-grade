import { and, count, countDistinct, desc, eq, gt, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, savedItems, scans } from "@/db/schema";
import { analyzeProduct, detectCategory, type Analysis } from "@/lib/analyze";

export type Product = typeof products.$inferSelect;

export type Lookup =
  | { status: "found"; product: Product }
  | { status: "not_found" }
  | { status: "unavailable" };

const OBF_BASE = "https://world.openbeautyfacts.org/api/v2/product";
const OBF_FIELDS =
  "code,product_name,product_name_en,generic_name,brands,quantity,ingredients_text,ingredients_text_en,image_front_small_url,image_front_url,image_url,categories,labels";
const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

/** Accepts EAN-8, UPC-A, EAN-13 and GTIN-14 codes; returns digits only. */
export function normalizeBarcode(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/[\s-]/g, "");
  return /^\d{8,14}$/.test(digits) ? digits : null;
}

/** UPC-A codes are EAN-13 codes without the leading zero - try both forms. */
function barcodeVariants(code: string): string[] {
  const variants = new Set([code]);
  if (code.length === 12) variants.add(`0${code}`);
  if (code.length === 13 && code.startsWith("0")) variants.add(code.slice(1));
  return [...variants];
}

function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
}

function cleanMultiline(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\r/g, "").replace(/[ \t]+/g, " ").trim();
  return text ? text.slice(0, max) : null;
}

/** Everything printed on the pack that may carry a marketing claim. */
export function packText(product: Pick<Product, "name" | "claimsText">): string {
  return [product.name, product.claimsText].filter(Boolean).join("\n");
}

export function analyze(product: Product): Analysis {
  return analyzeProduct(product.ingredientsText, packText(product), product.category);
}

interface ObfProduct {
  name: string | null;
  brand: string | null;
  quantity: string | null;
  imageUrl: string | null;
  ingredientsText: string | null;
  claimsText: string | null;
  categories: string | null;
}

type ObfResult = { status: "found"; data: ObfProduct } | { status: "not_found" } | { status: "unavailable" };

async function fetchFromOpenBeautyFacts(barcode: string): Promise<ObfResult> {
  try {
    const response = await fetch(`${OBF_BASE}/${barcode}.json?fields=${OBF_FIELDS}`, {
      headers: { "User-Agent": "TOT-TruthOverTrends/1.0 (web app)", Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (response.status === 404) return { status: "not_found" };
    if (!response.ok) return { status: "unavailable" };
    const body = (await response.json()) as { status?: number; product?: Record<string, unknown> };
    const p = body.product;
    if (body.status !== 1 || !p) return { status: "not_found" };

    const image = [p.image_front_small_url, p.image_front_url, p.image_url].find(
      (u): u is string => typeof u === "string" && u.startsWith("https://"),
    );
    return {
      status: "found",
      data: {
        name: clean(p.product_name, 120) ?? clean(p.product_name_en, 120) ?? clean(p.generic_name, 120),
        brand: clean(typeof p.brands === "string" ? p.brands.split(",")[0] : null, 80),
        quantity: clean(p.quantity, 40),
        imageUrl: image ? image.slice(0, 500) : null,
        ingredientsText: cleanMultiline(p.ingredients_text_en, 6000) ?? cleanMultiline(p.ingredients_text, 6000),
        claimsText: cleanMultiline([p.generic_name, p.labels].filter((v) => typeof v === "string" && v).join("\n"), 1000),
        categories: clean(p.categories, 500),
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}

async function saveCatalogueProduct(barcode: string, data: ObfProduct, existing?: Product): Promise<Product> {
  const name = data.name ?? existing?.name ?? (data.brand ? `${data.brand} product` : "Unnamed product");
  // Keep details the community filled in when the catalogue has none.
  const ingredientsText = data.ingredientsText ?? existing?.ingredientsText ?? null;
  const claimsText = existing?.claimsText ?? data.claimsText;
  const detected = detectCategory(name, data.claimsText, data.categories);
  const category = detected === "other" && existing ? existing.category : detected;
  const analysis = analyzeProduct(ingredientsText, [name, claimsText].filter(Boolean).join("\n"), category);
  const now = new Date();
  const values = {
    name,
    brand: data.brand ?? existing?.brand ?? null,
    quantity: data.quantity ?? existing?.quantity ?? null,
    imageUrl: data.imageUrl ?? existing?.imageUrl ?? null,
    category,
    ingredientsText,
    claimsText,
    grade: analysis.grade,
    riskyCount: analysis.risky.length,
    updatedAt: now,
    fetchedAt: now,
  };
  const [row] = await db
    .insert(products)
    .values({ barcode, source: "openbeautyfacts", ...values })
    .onConflictDoUpdate({ target: products.barcode, set: values })
    .returning();
  return row;
}

export async function findProduct(barcode: string): Promise<Product | null> {
  const rows = await db
    .select()
    .from(products)
    .where(inArray(products.barcode, barcodeVariants(barcode)))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Looks a barcode up in our catalogue, falling back to Open Beauty Facts.
 * Distinguishes "nobody knows this product" from "the catalogue is unreachable".
 */
export async function resolveProduct(barcode: string): Promise<Lookup> {
  const existing = await findProduct(barcode);
  const isFresh =
    existing &&
    (existing.source === "community" ||
      (existing.fetchedAt !== null && Date.now() - existing.fetchedAt.getTime() < REFRESH_AFTER_MS));
  if (existing && isFresh) return { status: "found", product: existing };

  let unavailable = false;
  for (const code of existing ? [existing.barcode] : barcodeVariants(barcode)) {
    const result = await fetchFromOpenBeautyFacts(code);
    if (result.status === "found") {
      return { status: "found", product: await saveCatalogueProduct(code, result.data, existing ?? undefined) };
    }
    if (result.status === "unavailable") {
      unavailable = true;
      break;
    }
  }
  if (existing) return { status: "found", product: existing };
  return { status: unavailable ? "unavailable" : "not_found" };
}

/** Saves a scan to the user's history, ignoring repeats within two minutes. */
export async function recordScan(userId: string, productId: number): Promise<void> {
  const recent = await db
    .select({ id: scans.id })
    .from(scans)
    .where(
      and(
        eq(scans.userId, userId),
        eq(scans.productId, productId),
        gt(scans.scannedAt, new Date(Date.now() - 2 * 60 * 1000)),
      ),
    )
    .limit(1);
  if (recent.length === 0) await db.insert(scans).values({ userId, productId });
}

export async function getGlobalScanCount(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(scans);
  return row?.n ?? 0;
}

export interface HistoryItem {
  product: Product;
  lastScannedAt: Date;
  timesScanned: number;
}

/** One entry per product, most recently scanned first. */
export async function getHistory(userId: string, limit = 200): Promise<HistoryItem[]> {
  const rows = await db
    .select({
      product: products,
      lastScannedAt: sql<Date>`max(${scans.scannedAt})`.mapWith(scans.scannedAt),
      timesScanned: count(),
    })
    .from(scans)
    .innerJoin(products, eq(products.id, scans.productId))
    .where(eq(scans.userId, userId))
    .groupBy(products.id)
    .orderBy(desc(sql`max(${scans.scannedAt})`))
    .limit(limit);
  return rows;
}

export async function getLastScan(userId: string, productId: number) {
  const rows = await db
    .select({ scannedAt: scans.scannedAt, reportReadAt: scans.reportReadAt })
    .from(scans)
    .where(and(eq(scans.userId, userId), eq(scans.productId, productId)))
    .orderBy(desc(scans.scannedAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function markReportRead(userId: string, productId: number): Promise<void> {
  await db
    .update(scans)
    .set({ reportReadAt: new Date() })
    .where(and(eq(scans.userId, userId), eq(scans.productId, productId), sql`${scans.reportReadAt} is null`));
}

export async function getStats(userId: string) {
  const [[scanned], [read], [saved]] = await Promise.all([
    db.select({ n: countDistinct(scans.productId) }).from(scans).where(eq(scans.userId, userId)),
    db
      .select({ n: countDistinct(scans.productId) })
      .from(scans)
      .where(and(eq(scans.userId, userId), isNotNull(scans.reportReadAt))),
    db.select({ n: count() }).from(savedItems).where(eq(savedItems.userId, userId)),
  ]);
  return { scanned: scanned?.n ?? 0, reportsRead: read?.n ?? 0, saved: saved?.n ?? 0 };
}

export async function getSavedKeys(userId: string | undefined): Promise<Set<string>> {
  if (!userId) return new Set();
  const rows = await db.select({ key: savedItems.itemKey }).from(savedItems).where(eq(savedItems.userId, userId));
  return new Set(rows.map((r) => r.key));
}

/**
 * Only recommend named products whose grade rests on a reasonably complete,
 * mostly recognised ingredient list - a three-item list proves very little.
 */
function recommendable(candidates: Product[], limit: number): Product[] {
  return candidates
    .filter((p) => {
      if (p.name === "Unnamed product") return false;
      const analysis = analyze(p);
      return !analysis.provisional && analysis.totalIngredients >= 5;
    })
    .slice(0, limit);
}

/** Better-rated products in the same category, from the shared catalogue. */
export async function getBetterProducts(category: string, excludeId: number, limit = 5): Promise<Product[]> {
  if (category === "other") return [];
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.category, category), inArray(products.grade, ["A", "B"]), ne(products.id, excludeId)))
    .orderBy(products.grade, desc(products.updatedAt))
    .limit(limit * 4);
  return recommendable(rows, limit);
}

export async function getTopRated(limit = 12): Promise<Product[]> {
  const rows = await db
    .select()
    .from(products)
    .where(inArray(products.grade, ["A", "B"]))
    .orderBy(products.grade, desc(products.updatedAt))
    .limit(limit * 4);
  return recommendable(rows, limit);
}

export async function getProductsByBarcodes(barcodes: string[]): Promise<Product[]> {
  if (barcodes.length === 0) return [];
  return db.select().from(products).where(inArray(products.barcode, barcodes));
}

export interface ProductInput {
  barcode: string;
  name: string;
  brand: string | null;
  quantity: string | null;
  category: string;
  ingredientsText: string | null;
  claimsText: string | null;
}

/** Creates a community product, or fills in / corrects one the user may edit. */
export async function saveCommunityProduct(input: ProductInput, userId: string, existing: Product | null): Promise<Product> {
  const category = input.category === "auto" ? detectCategory(input.name, input.claimsText) : input.category;
  const analysis = analyzeProduct(input.ingredientsText, [input.name, input.claimsText].filter(Boolean).join("\n"), category);
  const values = {
    name: input.name,
    brand: input.brand,
    quantity: input.quantity,
    category,
    ingredientsText: input.ingredientsText,
    claimsText: input.claimsText,
    grade: analysis.grade,
    riskyCount: analysis.risky.length,
    updatedAt: new Date(),
  };
  if (existing) {
    const [row] = await db.update(products).set(values).where(eq(products.id, existing.id)).returning();
    return row;
  }
  const [row] = await db
    .insert(products)
    .values({ barcode: input.barcode, source: "community", createdBy: userId, ...values })
    .returning();
  return row;
}

/** A user may edit a product they added, or complete one with no ingredient list. */
export function canEdit(product: Product, userId: string | undefined): boolean {
  if (!product.ingredientsText) return true;
  return product.source === "community" && !!userId && product.createdBy === userId;
}
