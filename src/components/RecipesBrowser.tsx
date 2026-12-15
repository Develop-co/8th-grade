"use client";

import { useState } from "react";
import { Clock, Droplets, Info, Search } from "lucide-react";
import { TRADITIONAL_RECIPES, type RecipeCategory } from "@/lib/recipes";

const CATEGORIES: ("All" | RecipeCategory)[] = [
    "All",
    "Moisturizer",
    "Shampoo",
    "Soap",
    "Lip Care",
];

export default function RecipesBrowser() {
    const [selectedCategory, setSelectedCategory] = useState<"All" | RecipeCategory>("All");
    const [query, setQuery] = useState("");

    const filtered = TRADITIONAL_RECIPES.filter((recipe) => {
        const matchesCategory =
            selectedCategory === "All" || recipe.category === selectedCategory;
        const q = query.trim().toLowerCase();
        const matchesQuery =
            !q ||
            recipe.name.toLowerCase().includes(q) ||
            recipe.category.toLowerCase().includes(q) ||
            recipe.ingredients.some((ing) => ing.item.toLowerCase().includes(q));
        return matchesCategory && matchesQuery;
    });

    return (
        <div className="space-y-4 px-4">
            <p className="m-0 text-[0.78rem] leading-relaxed text-muted">
                Natural home-made alternatives using traditional Indian ingredients—no harsh sulfates or synthetic preservatives.
            </p>

            {/* Search */}
            <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search aloe, haldi, reetha, coconut..."
                    className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-4 text-[0.82rem] focus:border-green focus:outline-none"
                />
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((category) => {
                    const active = selectedCategory === category;
                    return (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setSelectedCategory(category)}
                            className={`rounded-full px-3 py-1 text-[0.74rem] font-bold transition-colors ${active
                                    ? "bg-green text-white"
                                    : "border border-line bg-white text-muted hover:text-ink"
                                }`}
                        >
                            {category}
                        </button>
                    );
                })}
            </div>

            {/* Recipe Cards */}
            <div className="space-y-3">
                {filtered.map((recipe) => (
                    <article
                        key={recipe.id}
                        className="space-y-3.5 rounded-2xl border border-line bg-white p-4"
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="inline-block rounded-full bg-green-light px-2.5 py-0.5 text-[0.68rem] font-bold text-green">
                                    {recipe.category}
                                </span>
                                <h2 className="mb-0 mt-1.5 text-[0.92rem] font-bold text-dark">
                                    {recipe.name}
                                </h2>
                                <p className="m-0 mt-0.5 text-[0.72rem] text-muted">{recipe.tagline}</p>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 text-[0.7rem] font-semibold text-muted">
                                <Clock className="h-3.5 w-3.5" />
                                {recipe.prepTime}
                            </span>
                        </div>

                        {/* Ingredients */}
                        <div className="space-y-2 rounded-xl bg-bg p-3">
                            <h3 className="m-0 flex items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-wider text-muted">
                                <Droplets className="h-3.5 w-3.5 text-green" />
                                Ingredients
                            </h3>
                            <ul className="m-0 list-none space-y-1.5 p-0">
                                {recipe.ingredients.map((ing) => (
                                    <li key={ing.item} className="flex items-start justify-between gap-2 text-[0.78rem]">
                                        <span className="font-semibold text-ink">
                                            {ing.item}
                                            <span className="block text-[0.68rem] font-normal text-muted">
                                                {ing.role}
                                            </span>
                                        </span>
                                        <span className="shrink-0 text-[0.72rem] font-bold text-green">
                                            {ing.amount}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Steps */}
                        <div className="space-y-1.5">
                            <h3 className="m-0 text-[0.68rem] font-bold uppercase tracking-wider text-muted">
                                How to Make &amp; Use
                            </h3>
                            <ol className="m-0 list-inside list-decimal space-y-1 p-0 text-[0.78rem] leading-relaxed text-ink">
                                {recipe.steps.map((step, index) => (
                                    <li key={index}>{step}</li>
                                ))}
                            </ol>
                        </div>

                        {/* Tip */}
                        <div className="flex gap-2 rounded-xl bg-green-light p-2.5 text-[0.72rem] leading-relaxed text-dark">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-green" />
                            <p className="m-0">{recipe.tip}</p>
                        </div>
                    </article>
                ))}

                {filtered.length === 0 && (
                    <div className="rounded-2xl border border-line bg-white p-6 text-center text-[0.8rem] text-muted">
                        No recipes matched &ldquo;{query}&rdquo;. Try aloe, haldi, reetha, or coconut.
                    </div>
                )}
            </div>
        </div>
    );
}