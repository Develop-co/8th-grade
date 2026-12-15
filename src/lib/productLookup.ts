import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { analyzeProduct } from "./ingredientAnalyzer";

type ProductRow = typeof products.$inferSelect;

interface OpenFactsResponse {
    status: number;
    product?: {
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
    };
}

const USER_AGENT = "TOT-Scanner/1.0 (contact@thepainterboys.com)";

function normalizeBarcodes(raw: string): string[] {
    const clean = raw.trim().replace(/\s+/g, "");
    if (!clean) return [];
    return clean.length === 12 ? [clean, `0${clean}`] : [clean];
}

function inferCategory(tags?: string[]): string {
    if (!tags || tags.length === 0) return "other";
    const joined = tags.join(" ").toLowerCase();
    if (joined.includes("sunscreen") || joined.includes("sun-protection")) return "sunscreen";
    if (joined.includes("shampoo") || joined.includes("hair")) return "haircare";
    if (
        joined.includes("cleanser") ||
        joined.includes("face") ||
        joined.includes("serum") ||
        joined.includes("moisturizer")
    ) {
        return "skincare";
    }
    if (joined.includes("body-wash") || joined.includes("soap") || joined.includes("lotion")) {
        return "body-care";
    }
    return "other";
}

async function fetchFromExternalCatalog(
    barcode: string,
): Promise<OpenFactsResponse["product"] | null> {
    const fields =
        "product_name,product_name_en,brands,quantity,image_url,image_front_url,ingredients_text,ingredients_text_en,categories_tags,labels";
    const endpoints = [
        `https://world.openbeautyfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
        `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`,
    ];

    for (const url of endpoints) {
        try {
            const res = await fetch(url, {
                headers: { "User-Agent": USER_AGENT },
                next: { revalidate: 3600 },
            });
            if (!res.ok) continue;

            const data = (await res.json()) as OpenFactsResponse;
            if (
                data.status === 1 &&
                data.product &&
                (data.product.product_name || data.product.product_name_en)
            ) {
                return data.product;
            }
        } catch {
            // Try next catalog on network timeout
        }
    }

    return null;
}

export async function findOrFetchProduct(rawBarcode: string): Promise<ProductRow | null> {
    const candidates = normalizeBarcodes(rawBarcode);
    if (candidates.length === 0) return null;

    // 1. Check local Neon PostgreSQL database first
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
        const remote = await fetchFromExternalCatalog(code);
        if (!remote) continue;

        const name = (remote.product_name_en || remote.product_name || "Unknown Product").trim();
        const ingredientsText =
            (remote.ingredients_text_en || remote.ingredients_text || "").trim() || null;
        const claimsText = remote.labels?.trim() || null;

        // 3. Rate ingredients and marketing claims before saving
        const analysis = analyzeProduct(ingredientsText, claimsText);

        // 4. Insert into Neon so all future scans resolve from your DB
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
                claimsText,
                source: "openbeautyfacts",
                createdBy: null,
                grade: analysis.grade,
                riskyCount: analysis.riskyCount,
                fetchedAt: new Date(),
            })
            .onConflictDoNothing({ target: products.barcode })
            .returning();

        if (inserted.length > 0) {
            return inserted[0];
        }

        // Handle race condition if two users scanned the same new barcode simultaneously
        const raceWinner = await db
            .select()
            .from(products)
            .where(eq(products.barcode, code))
            .limit(1);

        if (raceWinner.length > 0) {
            return raceWinner[0];
        }
    }

    return null;
}