// TOT knowledge base: ingredient ratings, marketing-claim rules, categories and
// everyday swaps. Ratings follow the published positions of regulators and
// scientific bodies (EU Cosmetics Regulation / SCCS, US FDA, IARC, Minamata
// Convention). They describe hazard, not dose — see the About page.

export type RiskLevel = "high" | "moderate" | "low";
export type Tag = "paraben" | "sulfate" | "silicone" | "fragrance" | "alcohol" | "aluminum";

export interface IngredientEntry {
  name: string;
  level: RiskLevel;
  /** Level to use instead when the product is washed straight off (shampoo, body wash...). */
  rinseOffLevel?: RiskLevel;
  /** Banned or near-banned substances: one of these alone means grade F. */
  severe?: boolean;
  /** Matched as whole words inside an ingredient name (after normalising). */
  aliases: string[];
  /** Require the ingredient to equal the alias exactly. */
  exact?: boolean;
  desc?: string;
  tags?: Tag[];
}

export const INGREDIENTS: IngredientEntry[] = [
  // ---- Severe -------------------------------------------------------------
  {
    name: "Mercury compounds",
    level: "high",
    severe: true,
    aliases: ["mercury", "mercurous chloride", "mercuric chloride", "mercuric iodide", "ammoniated mercury", "calomel", "hydrargyrum", "mercurio"],
    desc: "Illegal skin-lightening agent. Damages the kidneys and nervous system and is banned in cosmetics worldwide under the Minamata Convention.",
  },
  {
    name: "Hydroquinone",
    level: "high",
    severe: true,
    aliases: ["hydroquinone"],
    desc: "Skin-bleaching agent. Can cause irritation and, with long use, blue-black skin darkening (ochronosis). Banned in EU cosmetics and prescription-only in many countries.",
  },
  {
    name: "Topical steroid",
    level: "high",
    severe: true,
    aliases: ["clobetasol propionate", "clobetasol", "betamethasone", "fluocinonide", "mometasone", "fluocinolone"],
    desc: "A prescription medicine, not a cosmetic ingredient. Sometimes added to fairness creams; long use thins the skin and causes acne and dependence.",
  },
  {
    name: "Lead acetate",
    level: "high",
    severe: true,
    aliases: ["lead acetate"],
    desc: "Lead compound once used in gradual hair dyes. Lead is toxic to the nervous system; banned in the EU and no longer permitted by the US FDA.",
  },
  {
    name: "Formaldehyde",
    level: "high",
    severe: true,
    aliases: ["formaldehyde", "formalin", "methylene glycol", "paraformaldehyde"],
    desc: "Classified as a human carcinogen (IARC Group 1) and a strong skin sensitiser. Banned as an ingredient in EU cosmetics.",
  },
  {
    name: "Dibutyl phthalate (DBP)",
    level: "high",
    severe: true,
    aliases: ["dibutyl phthalate", "dbp"],
    desc: "Plasticiser once common in nail polish. Classified as toxic to reproduction and banned in EU cosmetics.",
  },
  {
    name: "DEHP (phthalate)",
    level: "high",
    severe: true,
    aliases: ["diethylhexyl phthalate", "bis 2 ethylhexyl phthalate", "dehp"],
    desc: "Phthalate plasticiser classified as toxic to reproduction; banned in EU cosmetics.",
  },
  // ---- High ---------------------------------------------------------------
  {
    name: "Toluene",
    level: "high",
    aliases: ["toluene"],
    desc: "Nail-polish solvent. Breathing the vapour affects the nervous system; the EU only allows it in nail products, capped at 25%.",
  },
  {
    name: "Toluene-2,5-diamine",
    level: "high",
    aliases: ["toluene 2 5 diamine", "toluene 2 5 diamine sulfate"],
    desc: "Permanent hair-dye ingredient and a strong skin sensitiser that can trigger severe allergic reactions.",
  },
  {
    name: "p-Phenylenediamine (PPD)",
    level: "high",
    aliases: ["p phenylenediamine", "paraphenylenediamine", "phenylenediamine", "ppd"],
    desc: "Permanent hair-dye ingredient. One of the most potent contact allergens in cosmetics; reactions can be severe.",
  },
  {
    name: "Quaternium-15",
    level: "high",
    aliases: ["quaternium 15"],
    desc: "Formaldehyde-releasing preservative. Banned in EU cosmetics.",
  },
  {
    name: "Triclosan",
    level: "high",
    aliases: ["triclosan"],
    desc: "Antibacterial agent. Removed from US consumer antiseptic washes by the FDA and tightly restricted in the EU over hormone and antibiotic-resistance concerns.",
  },
  {
    name: "Isobutylparaben / related parabens",
    level: "high",
    aliases: ["isobutylparaben", "isopropylparaben", "benzylparaben", "pentylparaben", "phenylparaben"],
    desc: "One of five parabens banned in EU cosmetics since 2014 because their safety could not be established.",
    tags: ["paraben"],
  },
  {
    name: "BHA (butylated hydroxyanisole)",
    level: "high",
    aliases: ["bha", "butylated hydroxyanisole"],
    desc: "Antioxidant preservative. Classified as possibly carcinogenic to humans (IARC Group 2B) and under review as a suspected hormone disruptor.",
  },
  {
    name: "Lilial (butylphenyl methylpropional)",
    level: "high",
    aliases: ["butylphenyl methylpropional", "lilial"],
    desc: "Fragrance ingredient banned in EU cosmetics since 2022 after being classified as toxic to reproduction.",
    tags: ["fragrance"],
  },
  {
    name: "Lyral (HICC)",
    level: "high",
    aliases: ["hydroxyisohexyl 3 cyclohexene carboxaldehyde", "lyral", "hicc"],
    desc: "Fragrance ingredient banned in EU cosmetics because it caused so many contact allergies.",
    tags: ["fragrance"],
  },
  {
    name: "Methylisothiazolinone (MIT)",
    level: "high",
    rinseOffLevel: "moderate",
    aliases: ["methylisothiazolinone", "methylchloroisothiazolinone"],
    desc: "Preservative behind a wave of contact allergies. Banned in EU leave-on products and limited to trace levels in rinse-off ones.",
  },
  {
    name: "Cyclotetrasiloxane (D4)",
    level: "high",
    aliases: ["cyclotetrasiloxane"],
    desc: "Silicone classified in the EU as suspected of damaging fertility; banned in EU cosmetics.",
    tags: ["silicone"],
  },
  {
    name: "4-Methylbenzylidene camphor",
    level: "high",
    aliases: ["4 methylbenzylidene camphor", "enzacamene"],
    desc: "UV filter the EU is removing from cosmetics over hormone-disruption concerns.",
  },
  {
    name: "Diethanolamine (DEA)",
    level: "high",
    aliases: ["diethanolamine"],
    desc: "Can react with other ingredients to form nitrosamines, which are carcinogenic. Banned in EU cosmetics.",
  },
  // ---- Moderate -----------------------------------------------------------
  {
    name: "Fragrance (Parfum)",
    level: "moderate",
    aliases: ["fragrance", "parfum", "perfume", "aroma"],
    desc: "An undisclosed blend of scent chemicals. Fragrance is one of the leading causes of cosmetic contact allergy.",
    tags: ["fragrance"],
  },
  {
    name: "Propylparaben / Butylparaben",
    level: "moderate",
    aliases: ["propylparaben", "butylparaben"],
    desc: "Preservative with weak hormone-like activity in lab studies. The EU caps it at 0.14% and bans it in leave-on products for the nappy area.",
    tags: ["paraben"],
  },
  {
    name: "Sodium Lauryl Sulfate (SLS)",
    level: "moderate",
    aliases: ["sodium lauryl sulfate", "sodium dodecyl sulfate", "ammonium lauryl sulfate"],
    desc: "Strong foaming cleanser. A known skin irritant that strips natural oils, especially with frequent use.",
    tags: ["sulfate"],
  },
  {
    name: "Sodium Laureth Sulfate (SLES)",
    level: "moderate",
    aliases: ["sodium laureth sulfate", "ammonium laureth sulfate", "sodium lauryl ether sulfate"],
    desc: "Foaming cleanser, milder than SLS but still drying for some. Manufacturing can leave traces of 1,4-dioxane.",
    tags: ["sulfate"],
  },
  {
    name: "Aluminium antiperspirant salts",
    level: "moderate",
    aliases: ["aluminum chlorohydrate", "aluminum zirconium tetrachlorohydrex gly", "aluminum zirconium", "aluminum chloride", "aluminum sesquichlorohydrate", "aluminum chlorohydrex"],
    desc: "Temporarily plugs sweat ducts. EU scientists consider it safe at permitted levels; avoid on broken or freshly shaved skin. Evidence of wider harm is weak.",
    tags: ["aluminum"],
  },
  {
    name: "Formaldehyde releaser",
    level: "moderate",
    aliases: ["dmdm hydantoin", "imidazolidinyl urea", "diazolidinyl urea", "2 bromo 2 nitropropane 1 3 diol", "bronopol", "sodium hydroxymethylglycinate"],
    desc: "Preservative that slowly releases small amounts of formaldehyde. A recognised cause of contact allergy.",
  },
  {
    name: "Oxybenzone (Benzophenone-3)",
    level: "moderate",
    aliases: ["benzophenone 3", "oxybenzone"],
    desc: "UV filter absorbed through the skin. The EU sharply lowered its limit in 2022 over possible hormone effects; also harmful to coral reefs.",
  },
  {
    name: "Chemical UV filter under review",
    level: "moderate",
    aliases: ["homosalate", "octocrylene", "ethylhexyl methoxycinnamate", "octinoxate", "benzophenone 1", "benzophenone 4"],
    desc: "UV filter with open questions about hormone effects; regulators have lowered limits or requested more safety data.",
  },
  {
    name: "BHT (butylated hydroxytoluene)",
    level: "moderate",
    aliases: ["bht", "butylated hydroxytoluene"],
    desc: "Antioxidant preservative. The EU introduced concentration limits in 2022 after reviewing possible hormone effects.",
  },
  {
    name: "Cyclopentasiloxane (D5)",
    level: "moderate",
    aliases: ["cyclopentasiloxane", "cyclomethicone", "cyclohexasiloxane"],
    desc: "Volatile silicone. Low concern for skin, but it persists in the environment — the EU restricts it in wash-off products.",
    tags: ["silicone"],
  },
  {
    name: "Cocamide DEA",
    level: "moderate",
    aliases: ["cocamide dea", "lauramide dea", "oleamide dea"],
    desc: "Foam booster. Classified as possibly carcinogenic (IARC Group 2B) and can form nitrosamines.",
  },
  {
    name: "Talc",
    level: "moderate",
    aliases: ["talc", "talcum"],
    desc: "Mineral powder. Must be asbestos-free; avoid breathing in loose powder, especially around babies.",
  },
  {
    name: "Resorcinol",
    level: "moderate",
    aliases: ["resorcinol"],
    desc: "Hair-dye coupler. A skin sensitiser under EU review for possible thyroid effects.",
  },
  {
    name: "Triphenyl phosphate (TPHP)",
    level: "moderate",
    aliases: ["triphenyl phosphate"],
    desc: "Nail-polish plasticiser used in place of phthalates; suspected hormone disruptor.",
  },
  {
    name: "Triclocarban",
    level: "moderate",
    aliases: ["triclocarban"],
    desc: "Antibacterial agent removed from US consumer antiseptic washes by the FDA.",
  },
  {
    name: "Plastic microbeads",
    level: "moderate",
    aliases: ["polyethylene"],
    exact: true,
    desc: "Solid plastic particles. Not a skin concern, but they pollute waterways and are banned in rinse-off products in many countries.",
  },
  // ---- Low, with something worth knowing ----------------------------------
  {
    name: "Methylparaben / Ethylparaben",
    level: "low",
    aliases: ["methylparaben", "ethylparaben"],
    desc: "Among the most studied preservatives; EU scientists consider them safe at permitted levels.",
    tags: ["paraben"],
  },
  {
    name: "Dimethicone (silicone)",
    level: "low",
    aliases: ["dimethicone", "dimethiconol", "amodimethicone"],
    desc: "Coats skin or hair for a smooth feel. Not a health concern — but the shine is a coating, not repair.",
    tags: ["silicone"],
  },
  {
    name: "Alcohol denat.",
    level: "low",
    aliases: ["alcohol denat", "sd alcohol", "denatured alcohol"],
    desc: "Can be drying on sensitive skin when high in the list.",
    tags: ["alcohol"],
  },
  { name: "Alcohol", level: "low", aliases: ["alcohol", "ethanol"], exact: true, desc: "Can be drying on sensitive skin when high in the list.", tags: ["alcohol"] },
  {
    name: "Listed fragrance allergen",
    level: "low",
    aliases: ["limonene", "linalool", "citronellol", "geraniol", "citral", "eugenol", "isoeugenol", "coumarin", "farnesol", "cinnamal", "hexyl cinnamal", "benzyl salicylate", "benzyl benzoate", "alpha isomethyl ionone", "hydroxycitronellal", "cinnamyl alcohol", "amyl cinnamal"],
    desc: "Scent component the EU requires on labels because some people are allergic to it.",
  },
  { name: "Phenoxyethanol", level: "low", aliases: ["phenoxyethanol"], desc: "Common preservative; considered safe up to 1%." },
  { name: "Kojic acid", level: "low", aliases: ["kojic acid"], desc: "Brightening agent; the EU limits it to 1% in face and hand products." },
  { name: "Retinol", level: "low", aliases: ["retinol", "retinyl palmitate", "retinyl acetate"], desc: "Vitamin A. Usually avoided during pregnancy; can irritate at first." },
  { name: "Mineral oil", level: "low", aliases: ["paraffinum liquidum", "mineral oil", "petrolatum", "cera microcristallina", "paraffin"], desc: "Highly refined petroleum-derived moisturiser; cosmetic grade is considered safe." },
  { name: "Propellant gas", level: "low", aliases: ["butane", "isobutane", "propane"], desc: "Aerosol propellant. Flammable; avoid breathing the spray." },
];

/** Widely used ingredients considered low risk for typical cosmetic use. */
export const LOW_RISK_NAMES: string[] = [
  "aqua", "water", "eau", "glycerin", "glycerine", "glycerol", "stearic acid", "palmitic acid", "myristic acid", "lauric acid",
  "cetyl alcohol", "cetearyl alcohol", "stearyl alcohol", "behenyl alcohol", "niacinamide", "hyaluronic acid", "sodium hyaluronate",
  "aloe barbadensis", "aloe vera", "ascorbic acid", "sodium ascorbyl phosphate", "tocopherol", "tocopheryl acetate", "panthenol",
  "citric acid", "sodium citrate", "sodium chloride", "cocamidopropyl betaine", "coco betaine", "coco glucoside", "decyl glucoside",
  "lauryl glucoside", "xanthan gum", "carbomer", "glyceryl stearate", "caprylic capric triglyceride", "butyrospermum parkii",
  "cocos nucifera", "helianthus annuus", "prunus amygdalus dulcis", "simmondsia chinensis", "ricinus communis", "castor oil",
  "argania spinosa", "olea europaea", "glycine soja", "theobroma cacao", "mangifera indica", "beeswax", "cera alba", "squalane",
  "allantoin", "urea", "lactic acid", "sodium lactate", "glycolic acid", "salicylic acid", "sodium benzoate", "potassium sorbate",
  "sodium hydroxide", "potassium hydroxide", "titanium dioxide", "zinc oxide", "iron oxides", "ci 77491", "ci 77492", "ci 77499",
  "ci 77891", "mica", "silica", "hydrated silica", "kaolin", "bentonite", "propylene glycol", "butylene glycol", "pentylene glycol",
  "propanediol", "caprylyl glycol", "ethylhexylglycerin", "disodium edta", "tetrasodium edta", "alpha arbutin", "arbutin",
  "isopropyl myristate", "isopropyl palmitate", "lanolin", "lanolin alcohol", "sorbitol", "sodium pca", "betaine", "ceramide np",
  "cholesterol", "lecithin", "polysorbate 20", "polysorbate 60", "polysorbate 80", "sodium cocoyl isethionate",
  "sodium lauroyl sarcosinate", "sodium palmate", "sodium cocoate", "sodium palm kernelate", "sodium tallowate", "cellulose gum",
  "calcium carbonate", "menthol", "sodium bicarbonate", "zinc pca", "magnesium sulfate", "ethylhexyl palmitate", "ethylhexyl stearate",
  "c12 15 alkyl benzoate", "dicaprylyl carbonate", "glyceryl caprylate", "hydroxyethylcellulose", "guar hydroxypropyltrimonium chloride",
  "polyquaternium 10", "polyquaternium 7", "behentrimonium chloride", "cetrimonium chloride", "camellia sinensis", "chamomilla recutita",
  "rosa canina", "curcuma longa", "azadirachta indica", "santalum album", "oryza sativa", "zea mays starch", "cocamide mea",
  "glycol distearate", "sodium cetearyl sulfate", "decyl oleate", "isodecyl oleate", "benzyl alcohol", "sodium fluoride", "sorbic acid",
  "dehydroacetic acid", "sodium gluconate", "glyceryl oleate", "sucrose", "honey", "mel", "maris sal", "cetyl palmitate", "stearate",
];

// ---- Marketing claims -------------------------------------------------------

export interface ClaimRule {
  id: string;
  pattern: RegExp;
  title: string;
  rebut: string;
  /** Only a trick if the product also contains flagged ingredients. */
  needsFlagged?: boolean;
}

export const CLAIM_RULES: ClaimRule[] = [
  {
    id: "fairness",
    pattern: /\b(fairness|fair\s*(?:&|and)\s*lovely|whitening|skin[\s-]?lightening|lightening|bleach(?:ing)?|blanchissant|eclaircissant)\b/i,
    title: "Promises fairer or lighter skin",
    rebut: "This plays on insecurity about skin tone. No cosmetic can safely change your natural skin colour — and products that try have been caught containing mercury, hydroquinone or steroids.",
  },
  {
    id: "speed",
    pattern: /\b(instant(?:ly)?|overnight|in (?:just |only )?\d+\s*(?:days?|hours?|minutes?|weeks?|nights?|uses?|wash(?:es)?)|from the (?:very )?(?:first|1st) (?:use|wash|day))\b/i,
    title: "Promises fast or instant results",
    rebut: "Skin and hair renew over weeks, not days. Time-bound promises are rarely backed by a published study.",
  },
  {
    id: "science",
    pattern: /\b(clinically (?:proven|tested)|scientifically proven|dermatolog\w* (?:tested|approved|recommended)|doctors? recommended|lab(?:oratory)?[\s-]tested|teste dermatologiquement)\b/i,
    title: "Uses science-sounding proof",
    rebut: "\"Clinically proven\" and \"dermatologically tested\" have no legal definition. Unless the pack cites the study, you can't check who ran it, on how many people, or what was measured.",
  },
  {
    id: "antiage",
    pattern: /\b(anti[\s-]?age(?:ing)?|anti[\s-]?aging|anti[\s-]?wrinkles?|anti[\s-]?rides|age[\s-]?defying|rejuvenat\w+|youth\w*)\b/i,
    title: "Promises to stop or reverse ageing",
    rebut: "Cosmetics can moisturise and temporarily smooth skin, but they cannot reverse ageing. Daily sun protection has far stronger evidence.",
  },
  {
    id: "chemfree",
    pattern: /\b(chemical[\s-]?free|no chemicals|toxin[\s-]?free|non[\s-]?toxic|0\s?% chemicals)\b/i,
    title: "Claims to be chemical-free",
    rebut: "Everything — including water — is a chemical. The phrase is meaningless; what matters is which ingredients are used and how much.",
  },
  {
    id: "natural",
    pattern: /\b(100\s?% natural|all[\s-]natural|natural|naturals|naturel(?:le)?|herbal|ayurvedic|botanical|organic)\b/i,
    title: "Leans on \"natural\" or \"herbal\"",
    rebut: "\"Natural\" and \"herbal\" are not regulated terms — a product can use them with only a trace of plant extract.",
    needsFlagged: true,
  },
  {
    id: "detox",
    pattern: /\b(detox\w*|draws? out toxins|removes? toxins)\b/i,
    title: "Detox claims",
    rebut: "Skin and hair products can't \"detox\" your body — your liver and kidneys do that job.",
  },
  {
    id: "duration",
    pattern: /\b(24|48|72|96)\s?(?:h|hr|hrs|hours?)\b/i,
    title: "Long-lasting protection claim",
    rebut: "Hour counts come from controlled lab tests, not a real day of heat, movement and friction. Expect less.",
  },
  {
    id: "hypoallergenic",
    pattern: /\bhypo[\s-]?allergeni\w+\b/i,
    title: "\"Hypoallergenic\"",
    rebut: "There is no legal standard for \"hypoallergenic\". It doesn't guarantee you won't react — the ingredient list tells you more.",
  },
  {
    id: "hype",
    pattern: /\b(miracle|magic\w*|flawless|perfect skin|poreless|glass skin|world'?s best|no\.?\s?1 brand)\b/i,
    title: "Hype words",
    rebut: "Words like \"miracle\" and \"flawless\" describe a feeling, not a tested result. They can't be measured or checked.",
  },
  {
    id: "hairfall",
    pattern: /\b(hair\s?(?:re)?growth|anti[\s-]?hair[\s-]?fall|hair[\s-]?fall (?:control|defen[cs]e|rescue|solution)|stops? hair (?:loss|fall))\b/i,
    title: "Promises to stop hair fall or regrow hair",
    rebut: "Hair fall is mostly driven by genetics, hormones, nutrition and stress. A product that is rinsed off after a minute is unlikely to change that.",
  },
  {
    id: "slimming",
    pattern: /\b(slimming|anti[\s-]?cellulite|fat[\s-]?burn\w*|inch[\s-]?loss)\b/i,
    title: "Slimming or anti-cellulite claims",
    rebut: "No cream or gel has been shown to burn fat or remove cellulite.",
  },
];

/** "X-free" claims that we can check against the ingredient list. */
export const FREE_FROM_PATTERN =
  /\b(?:(paraben|sulfate|sls|sles|silicone|fragrance|perfume|alcohol|aluminum)s?[\s-]free|(?:no|without|sans|0\s?%)\s+(?:added\s+)?(parabens?|sulfates?|silicones?|fragrance|perfume|parfum|alcohol|aluminum)|(unscented))\b/gi;

export const FREE_FROM_TAGS: Record<string, Tag> = {
  paraben: "paraben", parabens: "paraben",
  sulfate: "sulfate", sulfates: "sulfate", sls: "sulfate", sles: "sulfate",
  silicone: "silicone", silicones: "silicone",
  fragrance: "fragrance", perfume: "fragrance", parfum: "fragrance", unscented: "fragrance",
  alcohol: "alcohol",
  aluminum: "aluminum",
};

// ---- Grades -----------------------------------------------------------------

export type Grade = "A" | "B" | "C" | "D" | "E" | "F";
export type GradeClass = "low" | "moderate" | "notgood" | "high" | "unrated";

export const GRADE_META: Record<Grade, { label: string; sub: string; cls: GradeClass }> = {
  A: { label: "Excellent", sub: "No concerns found", cls: "low" },
  B: { label: "Good", sub: "Minor concerns only", cls: "low" },
  C: { label: "Fair", sub: "Use with caution", cls: "moderate" },
  D: { label: "Not Good", sub: "Better to avoid", cls: "notgood" },
  E: { label: "Harmful", sub: "Health risk with regular use", cls: "high" },
  F: { label: "Poor", sub: "Not recommended", cls: "high" },
};

export function gradeClass(grade: string | null | undefined): GradeClass {
  return grade && grade in GRADE_META ? GRADE_META[grade as Grade].cls : "unrated";
}

// ---- Categories & everyday swaps ---------------------------------------------

export interface Category {
  key: string;
  label: string;
  keywords: string[];
  tip?: string;
}

/** Order matters: the first category with a matching keyword wins. */
export const CATEGORIES: Category[] = [
  { key: "nail-polish", label: "Nail polish", keywords: ["nail polish", "nail lacquer", "nail enamel", "nail varnish", "nail paint", "nail color", "nail colour", "vernis"], tip: "Pick a polish labelled toluene-, formaldehyde- and DBP-free that lists all its ingredients." },
  { key: "lipstick", label: "Lipstick", keywords: ["lipstick", "lip stick", "lip color", "lip colour", "lip gloss", "lip tint", "rouge a levres"], tip: "Buy from a brand that tests for heavy metals and prints a full ingredient list." },
  { key: "lip-care", label: "Lip care", keywords: ["lip balm", "lip care", "lip butter", "baume a levres"] },
  { key: "deodorant", label: "Deodorant", keywords: ["deodorant", "deodorants", "antiperspirant", "anti perspirant", "deo", "roll on", "deocreme"], tip: "Fitkari (alum stone) fights odour-causing bacteria without plugging sweat ducts. Add diluted essential oils for fragrance." },
  { key: "shampoo", label: "Shampoo", keywords: ["shampoo", "shampoos", "shampooing", "shampooings", "shampoing", "shampoings", "champoing", "champoings", "champu"], tip: "Reetha and shikakai powder clean hair without stripping its natural oils." },
  { key: "conditioner", label: "Conditioner", keywords: ["conditioner", "conditioners", "apres shampooing", "hair mask"] },
  { key: "hair-oil", label: "Hair oil", keywords: ["hair oil", "hair serum"] },
  { key: "face-wash", label: "Face wash", keywords: ["face wash", "facewash", "facial wash", "cleanser", "cleansing gel", "nettoyant"] },
  { key: "body-wash", label: "Body wash & soap", keywords: ["body wash", "bodywash", "shower gel", "shower cream", "bath gel", "gel douche", "duschgel", "soap", "savon", "soaps"], tip: "For most days, bathing with water is enough. For heavy dust or sweat, try besan (gram flour) powder." },
  { key: "sunscreen", label: "Sunscreen", keywords: ["sunscreen", "sunscreens", "sun screen", "sunblock", "sun cream", "sun lotion", "spf", "solaire"] },
  { key: "toothpaste", label: "Toothpaste", keywords: ["toothpaste", "toothpastes", "dentifrice", "dentifrices", "zahnpasta"] },
  { key: "serum", label: "Serum", keywords: ["serum", "serums"] },
  { key: "cream", label: "Cream & lotion", keywords: ["cream", "creams", "creme", "cremes", "crema", "lotion", "lotions", "moisturiser", "moisturizer", "moisturisers", "moisturizers", "lait", "body butter", "balm"], tip: "Cold-pressed oils are a single ingredient, with no preservatives or added fragrance." },
  { key: "other", label: "Other personal care", keywords: [] },
];

/** Product types that stay on the skin for seconds rather than hours. */
export const RINSE_OFF_CATEGORIES = new Set(["shampoo", "conditioner", "face-wash", "body-wash", "toothpaste"]);

export function categoryLabel(key: string): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? "Other personal care";
}

export interface Swap {
  id: string;
  category: string;
  name: string;
  tag: string;
  insteadOf: string;
  /** Honest caveat shown under the swap. */
  note?: string;
  thumb: string;
}

export const SWAPS: Swap[] = [
  { id: "three-free-polish", category: "nail-polish", name: "\"3-free\" nail polish", tag: "No toluene, formaldehyde or DBP", insteadOf: "regular nail polish", thumb: "linear-gradient(160deg, #f6d3dc, #e9a5b6)" },
  { id: "tested-lipstick", category: "lipstick", name: "Lipstick from a brand that tests for heavy metals", tag: "Heavy-metal tested · Full ingredient list", insteadOf: "regular lipstick", note: "Lead in lipstick is a contaminant, so it never appears on the label — look for published test results.", thumb: "linear-gradient(160deg, #f1c4c4, #d77b84)" },
  { id: "fitkari", category: "deodorant", name: "Fitkari (alum stone)", tag: "Antibacterial · Doesn't plug sweat ducts", insteadOf: "antiperspirant spray", note: "Fitkari is potassium alum — a natural mineral salt that does contain aluminium. It controls odour rather than stopping sweat.", thumb: "linear-gradient(160deg, #eef2f5, #c9d3db)" },
  { id: "essential-oils", category: "deodorant", name: "Essential oils", tag: "Natural fragrance", insteadOf: "synthetic deodorant fragrance", note: "Always dilute in a carrier oil and patch-test — undiluted essential oils can irritate skin.", thumb: "linear-gradient(160deg, #e6efd3, #b8cf8f)" },
  { id: "coconut-oil", category: "cream", name: "Cold-pressed coconut oil", tag: "Single ingredient · No preservatives", insteadOf: "fragranced day cream", note: "Can clog pores on acne-prone facial skin.", thumb: "linear-gradient(160deg, #f7f3e8, #e3d7b4)" },
  { id: "almond-oil", category: "cream", name: "Cold-pressed almond oil", tag: "Single ingredient · No fragrance", insteadOf: "fragranced day cream", note: "Not suitable if you have a nut allergy.", thumb: "linear-gradient(160deg, #f0dcb8, #dcb877)" },
  { id: "reetha", category: "shampoo", name: "Reetha (soapnut) powder", tag: "Natural cleanser · Keeps natural oils", insteadOf: "sulphate shampoo", thumb: "linear-gradient(160deg, #e8dcc6, #b99a6a)" },
  { id: "shikakai", category: "shampoo", name: "Shikakai powder", tag: "Natural cleanser · Gentle on scalp", insteadOf: "sulphate shampoo", thumb: "linear-gradient(160deg, #e2e6c9, #a9b27a)" },
  { id: "plain-water", category: "body-wash", name: "Plain water", tag: "Enough for everyday bathing", insteadOf: "daily body wash", note: "Keep washing your hands with soap — that one matters for hygiene.", thumb: "linear-gradient(160deg, #dff1fb, #9ccde8)" },
  { id: "besan", category: "body-wash", name: "Besan (gram flour) powder", tag: "For heavy dust or sweat", insteadOf: "daily body wash", thumb: "linear-gradient(160deg, #f6e7b8, #e0c06a)" },
];

/** Real barcodes from Open Beauty Facts, offered as examples on the scan page. */
export const EXAMPLE_BARCODES: { code: string; label: string }[] = [
  { code: "42164104", label: "Face cream" },
  { code: "5410076651627", label: "Shampoo" },
  { code: "4066447341942", label: "Deodorant" },
];
