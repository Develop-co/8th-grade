import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

const BARCODE_REGEX = /^\d{8,14}$/;
const USER_AGENT = "TOT-Scanner/1.0 (contact@thepainterboys.com)";

interface OpenFactsProduct {
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  quantity?: string;
  image_url?: string;
  image_front_url?: string;
  ingredients_text?: string;
  ingredients_text_en?: string;
  categories_tags?: string[];
  labels?: string;
}

interface OpenFactsResponse {
  status: number;
  product?: OpenFactsProduct;
}

function normalizeBarcodes(raw: string): string[] {
  const clean = raw.replace(/[\s-]/g, "").trim();
  if (!BARCODE_REGEX.test(clean)) return [];
  return clean.length === 12 ? [clean, `0${clean}`] : [clean];
}

function inferCategory(tags?: string[]): string {
  if (!tags || tags.length === 0) return "other";
  const joined = tags.join(" ").toLowerCase();
  if (joined.includes("sunscreen") || joined.includes("sun-protection")) {
    return "sunscreen";
  }
  if (joined.includes("shampoo") || joined.includes("hair")) {
    return "haircare";
  }
  if (
    joined.includes("cleanser") ||
    joined.includes("face") ||
    joined.includes("serum") ||
    joined.includes("moisturizer")
  ) {
    return "skincare";
  }
  if (
    joined.includes("body-wash") ||
    joined.includes("soap") ||
    joined.includes("lotion")
  ) {
    return "body-care";
  }
  return "other";
}

async function fetchExternalProduct(barcode: string): Promise<OpenFactsProduct | null> {
  const fields =
    "product_name,product_name_en,brands,quantity,image_url,image_front_url,ingredients_text,ingredients_text_en,categories_tags,labels";
  const urls = [
    `https://world.openbeautyfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
    `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
        next: { revalidate: 3600 },
      });
      if (!response.ok) continue;

      const data = (await response.json()) as OpenFactsResponse;
      const item = data.product;
      if (data.status === 1 && item && (item.product_name_en || item.product_name)) {
        return item;
      }
    } catch {
      // Ignore network errors on one endpoint and try the next
    }
  }

  return null;
}

async function findOrCacheProduct(candidates: string[]) {
  // 1. Look up in Neon PostgreSQL first
  const existing = await db
    .select()
    .from(products)
    .where(inArray(products.barcode, candidates))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  // 2. Fallback to Open Beauty Facts / Open Food Facts
  for (const code of candidates) {
    const remote = await fetchExternalProduct(code);
    if (!remote) continue;

    const name = (remote.product_name_en || remote.product_name || "Unknown Product").trim();
    const ingredientsText =
      (remote.ingredients_text_en || remote.ingredients_text || "").trim() || null;

    // 3. Cache into Neon so future scans are instant
    const inserted = await db
      .insert(products)
      .values({
        barcode: code,
        name,
        brand: remote.brands?.trim() || null,
        quantity: remote.quantity?.trim() || null,
        imageUrl: remote.image_front_url || remote.image_url || null,
        category: inferCategory(remote.categories_tags),
        ingredientsText,
        claimsText: remote.labels?.trim() || null,
        source: "openbeautyfacts",
        createdBy: null,
        grade: null,
        riskyCount: 0,
        fetchedAt: new Date(),
      })
      .onConflictDoNothing({ target: products.barcode })
      .returning();

    if (inserted.length > 0) {
      return inserted[0];
    }

    const afterConflict = await db
      .select()
      .from(products)
      .where(eq(products.barcode, code))
      .limit(1);

    if (afterConflict.length > 0) {
      return afterConflict[0];
    }
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { barcode?: unknown } | null;
    const rawBarcode = typeof body?.barcode === "string" ? body.barcode : "";
    const candidates = normalizeBarcodes(rawBarcode);

    if (candidates.length === 0) {
      return NextResponse.json({ status: "invalid" }, { status: 400 });
    }

    const product = await findOrCacheProduct(candidates);

    if (!product) {
      return NextResponse.json({
        status: "not_found",
        barcode: candidates[0],
      });
    }

    return NextResponse.json({
      status: "found",
      barcode: product.barcode,
      saved: true,
      product,
    });
  } catch (err) {
    console.error("POST /api/scan error:", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}