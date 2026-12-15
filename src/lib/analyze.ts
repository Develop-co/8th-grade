import {
  CATEGORIES,
  CLAIM_RULES,
  FREE_FROM_PATTERN,
  FREE_FROM_TAGS,
  GRADE_META,
  INGREDIENTS,
  LOW_RISK_NAMES,
  RINSE_OFF_CATEGORIES,
  type Grade,
  type GradeClass,
  type IngredientEntry,
  type Tag,
} from "./knowledge";

export interface RiskyIngredient {
  /** Name as printed on the pack. */
  listed: string;
  name: string;
  level: "high" | "moderate";
  severe: boolean;
  desc: string;
}

export interface MarketingClaim {
  title: string;
  /** The words on the pack that triggered this. */
  quote: string;
  rebut: string;
  /** The claim is contradicted by the product's own ingredient list. */
  contradiction: boolean;
}

export interface Analysis {
  rated: boolean;
  grade: Grade | null;
  label: string;
  sub: string;
  cls: GradeClass;
  note: string;
  toxicity: "High" | "Moderate" | "Low" | "Unknown";
  hasIngredientList: boolean;
  totalIngredients: number;
  risky: RiskyIngredient[];
  lowRisk: { listed: string; desc?: string }[];
  unknown: string[];
  claims: MarketingClaim[];
  provisional: boolean;
}

/** Lower-cases, strips accents and punctuation, and unifies UK/US spellings. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/sulph/g, "sulf")
    .replace(/aluminium/g, "aluminum")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const SEPARATORS = new Set([";", "\n", "•", "·", "|", "،", "●", "/"]);

/** Splits a label's ingredient text into individual ingredient names. */
export function splitIngredients(text: string): string[] {
  const cleaned = text
    .replace(/\r/g, "\n")
    .replace(/^\s*(ingredients?|ingrédients?|composition|inci)\s*[:\-–]\s*/i, "");
  const parts: string[] = [];
  let depth = 0;
  let sinceOpen = 0;
  let current = "";
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const prev = cleaned[i - 1] ?? "";
    const next = cleaned[i + 1] ?? "";
    if (ch === "(" || ch === "[") {
      depth++;
      sinceOpen = 0;
    } else if (ch === ")" || ch === "]") {
      depth = Math.max(0, depth - 1);
    } else if (depth > 0 && ++sinceOpen > 60) {
      depth = 0; // an unclosed bracket should not swallow the rest of the list
    }
    const isSeparator =
      depth === 0 &&
      ((SEPARATORS.has(ch) && !(ch === "/" && (prev !== " " || next !== " "))) ||
        (ch === "," && !(/\d/.test(prev) && /\d/.test(next))) ||
        ((ch === "-" || ch === "–" || ch === "—") && prev === " " && next === " "));
    if (isSeparator) {
      parts.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  parts.push(current);

  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of parts) {
    const item = raw
      .replace(/\*/g, "")
      .replace(/\b\d+(?:[.,]\d+)?\s*%/g, "")
      .replace(/[([]\s*[)\]]/g, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s.:\-]+|[\s.:\-]+$/g, "");
    const key = normalize(item);
    if (item.length < 2 || item.length > 80 || key.length < 2 || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= 150) break;
  }
  return out;
}

interface IndexedEntry {
  entry: IngredientEntry;
  aliases: string[];
}

const INDEX: IndexedEntry[] = [
  ...INGREDIENTS.map((entry) => ({ entry, aliases: entry.aliases.map(normalize) })),
  ...LOW_RISK_NAMES.map((name) => ({
    entry: { name, level: "low", aliases: [name] } as IngredientEntry,
    aliases: [normalize(name)],
  })),
];

/** Finds the knowledge-base entry whose alias matches most specifically. */
function matchIngredient(listed: string): IngredientEntry | null {
  const key = normalize(listed);
  const padded = ` ${key} `;
  let best: IngredientEntry | null = null;
  let bestLength = 0;
  for (const { entry, aliases } of INDEX) {
    for (const alias of aliases) {
      const hit = entry.exact ? key === alias : padded.includes(` ${alias} `);
      if (!hit) continue;
      const better =
        alias.length > bestLength ||
        (alias.length === bestLength && best !== null && best.level === "low" && entry.level !== "low");
      if (better) {
        best = entry;
        bestLength = alias.length;
      }
    }
  }
  return best;
}

function prettyName(listed: string): string {
  const letters = listed.replace(/[^A-Za-z]/g, "");
  const isShouting = letters.length > 3 && letters === letters.toUpperCase();
  const isLower = letters === letters.toLowerCase();
  if (!isShouting && !isLower) return listed;
  return listed.toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}

function joinNames(names: string[]): string {
  const unique = [...new Set(names)];
  if (unique.length <= 1) return unique[0] ?? "";
  if (unique.length > 3) return `${unique.slice(0, 3).join(", ")} and ${unique.length - 3} more`;
  return `${unique.slice(0, -1).join(", ")} and ${unique[unique.length - 1]}`;
}

function detectClaims(
  packText: string,
  risky: RiskyIngredient[],
  tagged: Map<Tag, string[]>,
): MarketingClaim[] {
  const text = packText.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const claims: MarketingClaim[] = [];
  /** Quotes the whole line a match sits on, so the claim reads as printed. */
  const lineAround = (index: number, fallback: string): string => {
    const start = text.lastIndexOf("\n", index - 1) + 1;
    const end = text.indexOf("\n", index);
    const line = text.slice(start, end === -1 ? undefined : end).trim();
    return line.length >= fallback.length && line.length <= 90 ? line : fallback.trim();
  };

  for (const rule of CLAIM_RULES) {
    const match = rule.pattern.exec(text);
    if (!match) continue;
    if (rule.needsFlagged && risky.length === 0) continue;
    const rebut = rule.needsFlagged
      ? `${rule.rebut} This product also contains ${joinNames(risky.map((r) => r.name))}.`
      : rule.rebut;
    claims.push({ title: rule.title, quote: lineAround(match.index, match[0]), rebut, contradiction: false });
  }

  const freeFromText = text.toLowerCase().replace(/sulph/g, "sulf").replace(/aluminium/g, "aluminum");
  const seenTags = new Set<Tag>();
  for (const match of freeFromText.matchAll(FREE_FROM_PATTERN)) {
    const word = (match[1] ?? match[2] ?? match[3] ?? "").toLowerCase();
    const tag = FREE_FROM_TAGS[word];
    const offenders = tag ? tagged.get(tag) : undefined;
    if (!tag || !offenders || offenders.length === 0 || seenTags.has(tag)) continue;
    seenTags.add(tag);
    claims.unshift({
      title: `Says "${match[0].trim()}" — but the label disagrees`,
      quote: match[0].trim(),
      rebut: `The ingredient list includes ${joinNames(offenders)}.`,
      contradiction: true,
    });
  }
  return claims;
}

function toGrade(score: number): Grade {
  if (score < 10) return "A";
  if (score < 25) return "B";
  if (score < 40) return "C";
  if (score < 60) return "D";
  if (score < 80) return "E";
  return "F";
}

/**
 * Rates a product from its ingredient list and the claims printed on the pack.
 * `packText` should include the product name plus any claims or labels.
 */
export function analyzeProduct(ingredientsText: string | null, packText: string, category = "other"): Analysis {
  const rinseOff = RINSE_OFF_CATEGORIES.has(category);
  const listed = ingredientsText ? splitIngredients(ingredientsText) : [];
  const risky: RiskyIngredient[] = [];
  const lowRisk: { listed: string; desc?: string }[] = [];
  const unknown: string[] = [];
  const tagged = new Map<Tag, string[]>();

  for (const raw of listed) {
    const name = prettyName(raw);
    const entry = matchIngredient(raw);
    if (!entry) {
      unknown.push(name);
      continue;
    }
    for (const tag of entry.tags ?? []) {
      tagged.set(tag, [...(tagged.get(tag) ?? []), name]);
    }
    const level = rinseOff && entry.rinseOffLevel ? entry.rinseOffLevel : entry.level;
    if (level === "low") {
      lowRisk.push({ listed: name, desc: entry.desc });
    } else {
      risky.push({
        listed: name,
        name: entry.name,
        level,
        severe: !!entry.severe,
        desc: entry.desc ?? "",
      });
    }
  }
  const order = (r: RiskyIngredient) => (r.severe ? 0 : r.level === "high" ? 1 : 2);
  risky.sort((a, b) => order(a) - order(b));

  const claims = detectClaims(packText, risky, tagged);
  const hasIngredientList = listed.length > 0;
  const recognised = risky.length + lowRisk.length;
  const rated = hasIngredientList && recognised > 0;

  if (!rated) {
    return {
      rated: false,
      grade: null,
      label: "Not rated",
      sub: hasIngredientList ? "Ingredient list not recognised" : "No ingredient list yet",
      cls: "unrated",
      note: hasIngredientList
        ? "We couldn't recognise the ingredient list on record for this product, so we can't rate it. If you have the pack, you can add the correct list."
        : "There is no ingredient list on record for this product, so we can't rate it yet. If you have the pack, add the list to get a rating.",
      toxicity: "Unknown",
      hasIngredientList,
      totalIngredients: listed.length,
      risky,
      lowRisk,
      unknown,
      claims,
      provisional: false,
    };
  }

  // Score each substance once, even if the label lists it under several names.
  const substances = [...new Map(risky.map((r) => [r.name, r])).values()];
  const severe = substances.filter((r) => r.severe);
  const high = substances.filter((r) => r.level === "high" && !r.severe);
  const moderate = substances.filter((r) => r.level === "moderate");
  const contradictions = claims.filter((c) => c.contradiction).length;
  const ingredientScore = severe.length * 80 + high.length * 30 + Math.min(moderate.length * 12, 36);
  const marketingScore = Math.min((claims.length - contradictions) * 6, 18) + contradictions * 15;
  // Marketing tricks can cost a product one grade, but never push it into
  // E or F: those are health warnings and must come from the ingredients.
  const GRADES: Grade[] = ["A", "B", "C", "D", "E", "F"];
  const base = GRADES.indexOf(toGrade(ingredientScore));
  const combined = GRADES.indexOf(toGrade(ingredientScore + marketingScore));
  const grade = GRADES[Math.max(base, Math.min(combined, base + 1, 3))];
  const meta = GRADE_META[grade];
  const provisional = unknown.length / listed.length > 0.5;

  let note: string;
  if (severe.length > 0) {
    note = `Contains ${joinNames(severe.map((r) => r.name))} — banned or tightly restricted in cosmetics by major regulators.`;
  } else if (high.length > 0) {
    note = `Contains ${joinNames(high.map((r) => r.name))}, rated high risk.`;
    if (moderate.length > 0) note += ` ${moderate.length} more ingredient${moderate.length > 1 ? "s are" : " is"} worth watching.`;
  } else if (moderate.length > 0) {
    note = `No high-risk ingredients found, but ${moderate.length === 1 ? "one is" : `${moderate.length} are`} worth watching: ${joinNames(moderate.map((r) => r.name))}.`;
  } else {
    note = "No flagged ingredients found in this product.";
  }
  if (claims.length > 0) {
    note += ` It also makes ${claims.length === 1 ? "a marketing claim" : `${claims.length} marketing claims`} worth questioning.`;
  } else if (risky.length === 0) {
    note += " No misleading marketing detected.";
  }
  if (provisional) {
    note += " Many of its ingredients aren't in our database yet, so treat this grade as provisional.";
  }

  return {
    rated: true,
    grade,
    label: meta.label,
    sub: meta.sub,
    cls: meta.cls,
    note,
    toxicity: severe.length + high.length > 0 ? "High" : moderate.length > 0 ? "Moderate" : "Low",
    hasIngredientList,
    totalIngredients: listed.length,
    risky,
    lowRisk,
    unknown,
    claims,
    provisional,
  };
}

/** Guesses a product category from its name and catalogue categories. */
export function detectCategory(...texts: (string | null | undefined)[]): string {
  const haystack = ` ${normalize(texts.filter(Boolean).join(" "))} `;
  for (const category of CATEGORIES) {
    if (category.keywords.some((k) => haystack.includes(` ${normalize(k)} `))) return category.key;
  }
  return "other";
}
