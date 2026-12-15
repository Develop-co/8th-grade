export type RecipeCategory = "Moisturizer" | "Shampoo" | "Soap" | "Lip Care";

export interface TraditionalRecipe {
    id: string;
    name: string;
    category: RecipeCategory;
    tagline: string;
    prepTime: string;
    ingredients: {
        item: string;
        amount: string;
        role: string;
    }[];
    steps: string[];
    tip: string;
    /** Keywords used to match commercial products for DIY suggestions */
    matchesKeywords: string[];
}

export const TRADITIONAL_RECIPES: TraditionalRecipe[] = [
    {
        id: "aloe-almond-moisturizer",
        name: "Aloe, Jasmine & Almond Moisturizer",
        category: "Moisturizer",
        tagline: "Lightweight hydrating blend for soft, glowing skin",
        prepTime: "3 mins",
        ingredients: [
            { item: "Aloe Vera Gel", amount: "2 tbsp", role: "Hydrating, soothing base" },
            { item: "Almond Oil", amount: "1 tsp", role: "Deep moisture & Vitamin E" },
            { item: "Jasmine Oil", amount: "2–3 drops", role: "Calming aroma & skin conditioning" },
        ],
        steps: [
            "Add fresh or pure aloe vera gel to a clean small bowl.",
            "Mix in the almond oil and whisk until it turns into a smooth, milky gel.",
            "Add 2–3 drops of jasmine oil and stir thoroughly.",
            "Apply a thin layer to damp skin and store leftovers in an airtight jar in the fridge for up to 5 days.",
        ],
        tip: "Stick to just a few drops of jasmine oil if it is an essential oil, and do a quick patch test on your wrist first.",
        matchesKeywords: ["moisturizer", "cream", "lotion", "gel", "hydrat"],
    },
    {
        id: "reetha-besan-shampoo",
        name: "Reetha, Besan & Haldi Herbal Shampoo",
        category: "Shampoo",
        tagline: "Traditional sulfate-free cleanser for scalp & hair",
        prepTime: "5 mins",
        ingredients: [
            { item: "Reetha Powder", amount: "2 tbsp", role: "Natural saponin cleanser" },
            { item: "Besan (Gram Flour)", amount: "1 tbsp", role: "Absorbs excess scalp oil" },
            { item: "Haldi (Turmeric)", amount: "1 tiny pinch", role: "Soothes and purifies scalp" },
        ],
        steps: [
            "Combine reetha powder, besan, and a tiny pinch of haldi in a bowl.",
            "Gradually whisk in warm water until you get a lump-free, pourable paste.",
            "Wet your hair completely, massage the paste gently into your scalp for 2 minutes, and rinse thoroughly with plain water.",
        ],
        tip: "Keep the paste out of your eyes (reetha stings) and use only a small pinch of haldi so it doesn't tint light hair.",
        matchesKeywords: ["shampoo", "cleanser", "hair wash", "scalp"],
    },
    {
        id: "shikakai-jasmine-soap",
        name: "Shikakai, Jasmine & Haldi Cleansing Soap",
        category: "Soap",
        tagline: "Gentle botanical body wash paste or DIY soap bar",
        prepTime: "5–15 mins",
        ingredients: [
            { item: "Shikakai Powder", amount: "2 tbsp", role: "Mild plant-based cleanser" },
            { item: "Jasmine Oil", amount: "3–4 drops", role: "Nourishing floral fragrance" },
            { item: "Haldi (Turmeric)", amount: "1/4 tsp", role: "Traditional brightening & skin clarity" },
        ],
        steps: [
            "For an instant bath wash: mix shikakai powder, haldi, and jasmine oil with enough water or rose water to form a smooth paste, apply gently, and rinse.",
            "For a solid soap bar: melt 100g of plain glycerin soap base in a double boiler, stir in the shikakai, haldi, and jasmine oil, pour into a silicone mold, and let set for 2 hours.",
        ],
        tip: "Use kasturi (wild) turmeric if you have it—it gives the skin benefits without leaving a yellow stain.",
        matchesKeywords: ["soap", "body wash", "bar", "cleanser", "shower gel"],
    },
    {
        id: "coconut-aloe-lipcare",
        name: "Coconut, Sugar & Aloe Lip Care",
        category: "Lip Care",
        tagline: "Exfoliating scrub and moisture lock for dry lips",
        prepTime: "2 mins",
        ingredients: [
            { item: "Coconut Oil", amount: "1 tsp", role: "Locks in moisture and softens" },
            { item: "Fine Sugar", amount: "1 tsp", role: "Gentle physical exfoliant" },
            { item: "Aloe Vera Gel", amount: "1/2 tsp", role: "Soothes chapped skin" },
        ],
        steps: [
            "Mix coconut oil and aloe vera gel together until blended.",
            "Stir in the fine sugar right before use so the granules stay crisp.",
            "Massage gently onto lips in small circles for 30 seconds, then wipe off the sugar with a damp cloth, leaving the nourishing oil layer behind.",
        ],
        tip: "Use 1–2 times a week for exfoliation. Skip the sugar if you want to use the coconut oil + aloe mix as a daily balm.",
        matchesKeywords: ["lip", "balm", "gloss", "chapstick", "scrub"],
    },
];