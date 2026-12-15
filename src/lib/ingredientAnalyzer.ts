export type SafetyGrade = "A" | "B" | "C" | "D";

export interface IngredientAnalysis {
    grade: SafetyGrade;
    riskyCount: number;
    flaggedIngredients: string[];
    claimWarnings: string[];
}

// Lowercase substrings to flag in personal-care / cosmetic ingredient lists
const HIGH_RISK_TERMS = [
    "methylisothiazolinone",
    "mit",
    "formaldehyde",
    "dmdm hydantoin",
    "diazolidinyl urea",
    "imidazolidinyl urea",
    "quaternium-15",
    "hydroquinone",
    "triclosan",
    "oxybenzone",
    "benzophenone-3",
    "butylated hydroxyanisole",
    "bha",
];

const MODERATE_RISK_TERMS = [
    "sodium lauryl sulfate",
    "sls",
    "sodium laureth sulfate",
    "sles",
    "parfum",
    "fragrance",
    "methylparaben",
    "propylparaben",
    "butylparaben",
    "ethylparaben",
    "peg-",
    "denatured alcohol",
    "alcohol denat",
    "octinoxate",
    "homosalate",
    "avobenzone",
    "phenoxyethanol",
];

function splitIngredients(ingredientsText?: string | null): string[] {
    if (!ingredientsText) return [];
    return ingredientsText
        .toLowerCase()
        .split(/[,;()[\]]+/)
        .map((item) => item.replace(/\s+/g, " ").trim())
        .filter(Boolean);
}

export function analyzeProduct(
    ingredientsText?: string | null,
    claimsText?: string | null,
): IngredientAnalysis {
    const tokens = splitIngredients(ingredientsText);
    const flaggedSet = new Set<string>();
    let riskScore = 0;

    for (const token of tokens) {
        if (HIGH_RISK_TERMS.some((term) => token.includes(term))) {
            flaggedSet.add(token);
            riskScore += 2;
        } else if (MODERATE_RISK_TERMS.some((term) => token.includes(term))) {
            flaggedSet.add(token);
            riskScore += 1;
        }
    }

    const flaggedIngredients = Array.from(flaggedSet);
    const riskyCount = flaggedIngredients.length;

    const claimWarnings: string[] = [];
    const claimsLower = (claimsText ?? "").toLowerCase();
    const rawIngredientsLower = (ingredientsText ?? "").toLowerCase();

    if (
        (claimsLower.includes("fragrance-free") || claimsLower.includes("parfum-free")) &&
        (rawIngredientsLower.includes("parfum") || rawIngredientsLower.includes("fragrance"))
    ) {
        claimWarnings.push("Claims fragrance-free, but ingredients list fragrance/parfum.");
    }

    if (
        claimsLower.includes("sulfate-free") &&
        (rawIngredientsLower.includes("sodium lauryl sulfate") ||
            rawIngredientsLower.includes("sodium laureth sulfate") ||
            /\bsls\b|\bsles\b/.test(rawIngredientsLower))
    ) {
        claimWarnings.push("Claims sulfate-free, but ingredients list a sulfate.");
    }

    let grade: SafetyGrade = "A";
    if (riskScore >= 6 || riskyCount >= 5) {
        grade = "D";
    } else if (riskScore >= 3 || riskyCount >= 3) {
        grade = "C";
    } else if (riskScore >= 1 || riskyCount >= 1) {
        grade = "B";
    }

    return {
        grade,
        riskyCount,
        flaggedIngredients,
        claimWarnings,
    };
}