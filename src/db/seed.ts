import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { products } from "./schema";

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing in .env");
}

const db = drizzle(process.env.DATABASE_URL);

const extendedProducts = [
    {
        barcode: "8901030795046",
        name: "Lakmé Sun Expert SPF 50 PA+++ Ultra Matte Lotion",
        brand: "Lakmé",
        quantity: "50 ml",
        imageUrl: null,
        category: "sunscreen",
        ingredientsText: "Aqua, Ethylhexyl Methoxycinnamate, Titanium Dioxide, Glycerin, Phenoxyethanol",
        claimsText: "Broad spectrum UV protection, non-greasy matte finish",
        source: "community",
        createdBy: null,
        grade: null,
        riskyCount: 0,
        fetchedAt: new Date(),
    },
    {
        barcode: "8901030834127",
        name: "Dove Deeply Nourishing Body Wash",
        brand: "Dove",
        quantity: "250 ml",
        imageUrl: null,
        category: "body-care",
        ingredientsText: "Aqua, Cocamidopropyl Betaine, Sodium Laureth Sulfate, Glycerin, Parfum",
        claimsText: "MicroMoisture technology, sulfate-based cleanser",
        source: "community",
        createdBy: null,
        grade: null,
        riskyCount: 0,
        fetchedAt: new Date(),
    },
    {
        barcode: "8901277012345",
        name: "Minimalist 2% Salicylic Acid Face Wash",
        brand: "Minimalist",
        quantity: "100 ml",
        imageUrl: null,
        category: "skincare",
        ingredientsText: "Aqua, Salicylic Acid, Zinc PCA, Cocamidopropyl Betaine, Glycerin",
        claimsText: "Fragrance-free, oil control, blemish care",
        source: "community",
        createdBy: null,
        grade: null,
        riskyCount: 0,
        fetchedAt: new Date(),
    },
    // Add more entries here using the same fields
];

async function seed() {
    await db
        .insert(products)
        .values(extendedProducts)
        .onConflictDoNothing({ target: products.barcode });

    console.log(`Seed attempt complete (${extendedProducts.length} items processed).`);
}

seed()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exit(1);
    });