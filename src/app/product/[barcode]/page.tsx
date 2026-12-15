import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, CircleCheck, CloudOff, Megaphone, PackageSearch, TriangleAlert } from "lucide-react";
import { LocalDate, ShareButton } from "@/components/client-bits";
import ProductThumb from "@/components/ProductThumb";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, EmptyState, ICON_BTN, Pill, ProductRow, SaveButton, Screen, SwapCard, TONE } from "@/components/ui";
import type { Analysis } from "@/lib/analyze";
import { CATEGORIES, SWAPS, categoryLabel, type GradeClass } from "@/lib/knowledge";
import {
  analyze,
  canEdit,
  findProduct,
  getBetterProducts,
  getLastScan,
  getSavedKeys,
  markReportRead,
  normalizeBarcode,
  resolveProduct,
  type Product,
} from "@/lib/products";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ barcode: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const VIEWS = ["overview", "ingredients", "marketing", "alternatives"] as const;
type View = (typeof VIEWS)[number];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const barcode = normalizeBarcode((await params).barcode);
  const product = barcode ? await findProduct(barcode) : null;
  return { title: product ? product.name : "Product" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ barcode: rawBarcode }, query] = await Promise.all([params, searchParams]);
  const barcode = normalizeBarcode(rawBarcode);
  if (!barcode) notFound();

  const lookup = await resolveProduct(barcode);
  if (lookup.status === "not_found") {
    return (
      <Screen title="Product Result" backHref="/">
        <EmptyState icon={<PackageSearch className="h-6 w-6" aria-hidden="true" />} title="We don't know this product yet">
          <p className="m-0">Barcode {barcode} isn&apos;t in the product database. If you have the pack, add it and TOT will analyse it straight away.</p>
          <Link href={`/add?barcode=${barcode}`} className={`${BTN_PRIMARY} mt-4`}>Add this product</Link>
        </EmptyState>
      </Screen>
    );
  }
  if (lookup.status === "unavailable") {
    return (
      <Screen title="Product Result" backHref="/">
        <EmptyState icon={<CloudOff className="h-6 w-6" aria-hidden="true" />} title="Couldn't reach the product database">
          <p className="m-0">We couldn&apos;t look up barcode {barcode} just now. Check your connection and try again in a moment.</p>
          <Link href={`/product/${barcode}`} className={`${BTN_PRIMARY} mt-4`}>Try again</Link>
        </EmptyState>
      </Screen>
    );
  }

  const product = lookup.product;
  const analysis = analyze(product);
  const requested = first(query.view) as View | undefined;
  const view: View = requested && VIEWS.includes(requested) ? requested : "overview";
  const base = `/product/${product.barcode}`;
  const user = await getUser();
  const lastScan = user ? await getLastScan(user.id, product.id) : null;
  const editable = canEdit(product, user?.id);

  if (view === "ingredients") {
    if (user && lastScan && !lastScan.reportReadAt) await markReportRead(user.id, product.id);
    return (
      <Screen title="Ingredients" backHref={base}>
        <IngredientsView product={product} analysis={analysis} base={base} tab={first(query.tab) === "meaning" ? "meaning" : "list"} editable={editable} />
      </Screen>
    );
  }
  if (view === "marketing") {
    return (
      <Screen title="Marketing Alert" backHref={base}>
        <MarketingView analysis={analysis} product={product} editable={editable} />
      </Screen>
    );
  }
  if (view === "alternatives") {
    const [better, saved] = await Promise.all([getBetterProducts(product.category, product.id), getSavedKeys(user?.id)]);
    const swaps = SWAPS.filter((swap) => swap.category === product.category);
    return (
      <Screen title="Safer Alternatives" backHref={base} active="alt">
        <p className="mx-4 mb-4 mt-0 text-[0.82rem] text-muted">Instead of {product.name}, try:</p>
        {better.map((item) => (
          <ProductRow
            key={item.id}
            product={item}
            sub={`${item.brand ? `${item.brand} · ` : ""}${item.riskyCount === 0 ? "No flagged ingredients" : `${item.riskyCount} flagged ingredient${item.riskyCount > 1 ? "s" : ""}`}`}
            extra={<SaveButton itemKey={`product:${item.barcode}`} saved={saved.has(`product:${item.barcode}`)} label={item.name} />}
          />
        ))}
        {better.length === 0 ? (
          <p className={`mx-4 mb-4 p-4 text-[0.8rem] leading-relaxed text-muted ${CARD}`}>
            {product.category === "other"
              ? "We couldn't work out what type of product this is, so we can't match it with better-rated ones yet."
              : `No better-rated products in “${categoryLabel(product.category)}” are in the catalogue yet. Every scan adds to the shared database, so check back.`}
          </p>
        ) : null}
        {swaps.length > 0 ? (
          <>
            <h2 className="mx-4 mb-2.5 mt-5 text-[0.85rem] font-bold">🌿 Everyday swaps</h2>
            {swaps.map((swap) => (
              <SwapCard key={swap.id} swap={swap} saved={saved.has(`swap:${swap.id}`)} showInstead={false} />
            ))}
          </>
        ) : null}
        <div className="mx-4 mt-5">
          <Link href="/alternatives" className={BTN_OUTLINE}>See More Alternatives</Link>
        </div>
      </Screen>
    );
  }

  const tip = analysis.cls !== "low" ? CATEGORIES.find((c) => c.key === product.category)?.tip : undefined;
  const toxTone: GradeClass =
    analysis.toxicity === "High" ? "high" : analysis.toxicity === "Moderate" ? "moderate" : analysis.toxicity === "Low" ? "low" : "unrated";
  const tone = TONE[analysis.cls];

  return (
    <Screen
      title="Product Result"
      backHref="/"
      right={
        <ShareButton
          className={ICON_BTN}
          title={`${product.name} · TOT`}
          text={analysis.grade ? `${product.name} is rated ${analysis.grade} (${analysis.label}) on TOT — Truth Over Trends.` : `${product.name} on TOT — Truth Over Trends.`}
        />
      }
    >
      <section className={`mx-4 mb-4 flex items-center gap-3.5 p-4 ${CARD}`}>
        <ProductThumb barcode={product.barcode} imageUrl={product.imageUrl} size="lg" />
        <div className="min-w-0">
          <h2 className="m-0 text-[0.98rem] font-bold leading-snug">{product.name}</h2>
          <p className="m-0 mt-0.5 text-[0.74rem] leading-relaxed text-muted">
            {[product.brand, product.quantity].filter(Boolean).join(" · ") || `Barcode ${product.barcode}`}
            <br />
            {lastScan ? <>Scanned on <LocalDate iso={lastScan.scannedAt.toISOString()} /></> : categoryLabel(product.category)}
          </p>
        </div>
      </section>

      <section aria-label="Rating" className={`mx-4 mb-4 flex items-center gap-4 rounded-2xl border p-4 ${tone.card}`}>
        <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl font-extrabold text-white ${tone.badge}`} aria-hidden="true">
          {analysis.grade ?? "?"}
        </span>
        <div>
          <p className={`m-0 text-base font-extrabold ${tone.ink}`}>
            <span className="sr-only">{analysis.grade ? `Grade ${analysis.grade}: ` : ""}</span>
            {analysis.label}
          </p>
          <p className={`m-0 text-[0.76rem] font-semibold ${tone.ink}`}>{analysis.sub}</p>
        </div>
      </section>

      <p className="mx-4 mb-4 mt-0 text-[0.8rem] leading-relaxed text-muted">{analysis.note}</p>

      {first(query.saved) === "0" ? (
        <p role="status" className="mx-4 mb-4 mt-0 rounded-xl bg-mod-bg px-3.5 py-3 text-[0.76rem] leading-relaxed text-mod-ink">
          This scan wasn&apos;t saved to your history because your browser is blocking cookies for this page. Opening TOT in its own tab usually fixes that.
        </p>
      ) : null}

      {!analysis.rated && editable ? (
        <div className="mx-4 mb-4">
          <Link href={`/add?barcode=${product.barcode}`} className={BTN_PRIMARY}>Add the ingredient list</Link>
        </div>
      ) : null}

      {tip ? (
        <Link href={`${base}?view=alternatives`} className="mx-4 mb-4 block rounded-[14px] border border-low-line bg-green-light px-4 py-3 text-[0.78rem] leading-relaxed">
          <strong className="mb-0.5 block text-[0.82rem] text-green">🌿 Safer alternative</strong>
          {tip}
        </Link>
      ) : null}

      <div className={`mx-4 mb-5 overflow-hidden rounded-[14px] border border-line bg-white text-[0.8rem]`}>
        <StatLink href={`${base}?view=ingredients`} label="Risky Ingredients">
          <span className={`font-bold ${analysis.rated ? tone.ink : "text-muted"}`}>{analysis.rated ? analysis.risky.length : "—"}</span>
        </StatLink>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="font-semibold text-muted">Toxicity Risk</span>
          <Pill tone={toxTone}>{analysis.toxicity}</Pill>
        </div>
        <StatLink href={`${base}?view=marketing`} label="Marketing Tricks">
          <Pill tone={analysis.claims.length > 0 ? "moderate" : "low"}>{analysis.claims.length > 0 ? "Detected" : "Not Detected"}</Pill>
        </StatLink>
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-semibold text-muted">Overall Safety</span>
          <Pill tone={analysis.cls}>{analysis.label}</Pill>
        </div>
      </div>

      <div className="mx-4 flex flex-col gap-2.5">
        <Link href={`${base}?view=ingredients`} prefetch={false} className={BTN_PRIMARY}>View Full Report</Link>
        <Link href={`${base}?view=alternatives`} className={BTN_OUTLINE}>Safer Alternatives</Link>
        <Link href="/scan" className={BTN_OUTLINE}>Scan Another Product</Link>
      </div>

      <p className="mx-4 mb-0 mt-5 text-center text-[0.7rem] leading-relaxed text-muted">
        {product.source === "community" ? "Product details added by a TOT user." : "Product details from Open Beauty Facts."}{" "}
        Barcode {product.barcode}.
        {editable && analysis.rated ? (
          <> <Link href={`/add?barcode=${product.barcode}`} className="font-bold text-green underline">Edit details</Link></>
        ) : null}
      </p>
    </Screen>
  );
}

function StatLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="flex items-center justify-between border-b border-line px-4 py-3 hover:bg-bg">
      <span className="font-semibold text-muted">{label}</span>
      <span className="flex items-center gap-1.5">
        {children}
        <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
      </span>
    </Link>
  );
}

function IngredientCard({ tone, name, desc, badge }: { tone: "high" | "moderate" | "low" | "unrated"; name: string; desc?: string; badge: string }) {
  const style = tone === "low" || tone === "unrated" ? "border-line bg-white" : TONE[tone].card;
  return (
    <li className={`mx-4 mb-2 flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 ${style}`}>
      <div className="min-w-0">
        <p className="m-0 break-words text-[0.85rem] font-bold">{name}</p>
        {desc ? <p className="m-0 mt-1 text-[0.74rem] leading-relaxed text-muted">{desc}</p> : null}
      </div>
      <span className={`shrink-0 whitespace-nowrap pt-0.5 text-[0.68rem] font-extrabold ${TONE[tone].ink}`}>{badge}</span>
    </li>
  );
}

function IngredientsView({ product, analysis, base, tab, editable }: { product: Product; analysis: Analysis; base: string; tab: "list" | "meaning"; editable: boolean }) {
  const tabClass = (active: boolean) =>
    `-mb-px border-b-2 pb-2.5 text-[0.82rem] font-bold ${active ? "border-green text-dark" : "border-transparent text-muted"}`;
  return (
    <>
      <nav aria-label="Report sections" className="mx-4 mb-4 flex gap-6 border-b border-line">
        <Link href={`${base}?view=ingredients`} aria-current={tab === "list" ? "page" : undefined} className={tabClass(tab === "list")}>Ingredients List</Link>
        <Link href={`${base}?view=ingredients&tab=meaning`} aria-current={tab === "meaning" ? "page" : undefined} className={tabClass(tab === "meaning")}>What they mean?</Link>
      </nav>

      {tab === "meaning" ? (
        <dl className="mx-4 my-0 flex flex-col gap-4 text-[0.78rem] leading-relaxed">
          <div>
            <dt className="text-[0.84rem] font-bold text-high-ink">High Risk</dt>
            <dd className="m-0 text-muted">Linked to real, documented health concerns (e.g. organ damage, hormone disruption) or banned by major regulators. TOT recommends avoiding these.</dd>
          </div>
          <div>
            <dt className="text-[0.84rem] font-bold text-mod-ink">Moderate Risk</dt>
            <dd className="m-0 text-muted">Some evidence of concern, often dose- or frequency-dependent. Worth knowing about, not automatically a dealbreaker.</dd>
          </div>
          <div>
            <dt className="text-[0.84rem] font-bold text-low-ink">Low Risk</dt>
            <dd className="m-0 text-muted">Widely considered safe for typical cosmetic use, based on current research.</dd>
          </div>
          <div>
            <dt className="text-[0.84rem] font-bold">Not rated</dt>
            <dd className="m-0 text-muted">Not in the TOT database yet. That says nothing about whether it is safe or risky — we simply haven&apos;t reviewed it.</dd>
          </div>
          <div>
            <dt className="text-[0.84rem] font-bold">What TOT can&apos;t see</dt>
            <dd className="m-0 text-muted">Ratings come from the printed ingredient list. They don&apos;t know the concentration used, and they can&apos;t detect contaminants that aren&apos;t listed, such as traces of lead in lipstick.</dd>
          </div>
        </dl>
      ) : !analysis.hasIngredientList ? (
        <div className="mx-4 rounded-xl border border-high-line bg-high-bg px-4 py-3.5 text-[0.8rem] leading-relaxed text-high-ink">
          <strong className="mb-0.5 flex items-center gap-1.5"><TriangleAlert className="h-4 w-4" aria-hidden="true" /> No ingredient list on record</strong>
          Without a full list you can&apos;t check what&apos;s inside {product.name}. If the pack doesn&apos;t print one either, that is a warning sign in itself.
          {editable ? <Link href={`/add?barcode=${product.barcode}`} className={`${BTN_PRIMARY} mt-3`}>Add the ingredient list</Link> : null}
        </div>
      ) : (
        <>
          {analysis.risky.length > 0 ? (
            <>
              <h2 className="mx-4 mb-2.5 mt-0 flex items-center gap-1.5 text-[0.86rem] font-bold text-high-ink">
                <TriangleAlert className="h-4 w-4" aria-hidden="true" /> Risky Ingredients Found
              </h2>
              <ul className="m-0 list-none p-0">
                {analysis.risky.map((item) => (
                  <IngredientCard key={item.listed} tone={item.level} name={item.listed} desc={item.desc} badge={item.level === "high" ? "High Risk" : "Moderate Risk"} />
                ))}
              </ul>
            </>
          ) : (
            <p className="mx-4 mb-3 mt-0 flex items-center gap-2 rounded-xl border border-low-line bg-low-bg px-4 py-3.5 text-[0.84rem] font-bold text-low-ink">
              <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              {analysis.rated ? "No risky ingredients found in this product." : "No known risky ingredients — but we couldn't recognise this list."}
            </p>
          )}
          {analysis.lowRisk.length > 0 ? (
            <>
              <h2 className="mx-4 mb-2.5 mt-5 text-[0.86rem] font-bold">Other Ingredients</h2>
              <ul className="m-0 list-none p-0">
                {analysis.lowRisk.map((item) => (
                  <IngredientCard key={item.listed} tone="low" name={item.listed} desc={item.desc} badge="Low Risk" />
                ))}
              </ul>
            </>
          ) : null}
          {analysis.unknown.length > 0 ? (
            <>
              <h2 className="mx-4 mb-1 mt-5 text-[0.86rem] font-bold">Not rated yet</h2>
              <p className="mx-4 mb-2.5 mt-0 text-[0.74rem] leading-relaxed text-muted">These aren&apos;t in the TOT database yet, so they don&apos;t count towards the grade either way.</p>
              <ul className="m-0 list-none p-0">
                {analysis.unknown.map((name) => (
                  <IngredientCard key={name} tone="unrated" name={name} badge="Not rated" />
                ))}
              </ul>
            </>
          ) : null}
        </>
      )}
    </>
  );
}

function MarketingView({ analysis, product, editable }: { analysis: Analysis; product: Product; editable: boolean }) {
  const detected = analysis.claims.length > 0;
  return (
    <>
      <section className={`mx-4 mb-4 flex items-start gap-3.5 rounded-2xl border p-4 ${detected ? "border-mod-line bg-mod-bg" : "border-low-line bg-low-bg"}`}>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${detected ? "bg-mod" : "bg-low"}`}>
          {detected ? <Megaphone className="h-5 w-5" aria-hidden="true" /> : <CircleCheck className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div>
          <h2 className={`m-0 text-[0.98rem] font-extrabold ${detected ? "text-mod-ink" : "text-low-ink"}`}>
            {detected ? "Misleading Marketing Detected!" : "No Misleading Marketing Detected"}
          </h2>
          <p className="m-0 mt-1 text-[0.78rem] leading-relaxed text-muted">
            {detected
              ? "This product uses marketing tactics that may play on insecurities or can't be checked."
              : "We found no marketing tricks in the name and claims on record for this product."}
          </p>
        </div>
      </section>
      <ul className="m-0 list-none p-0">
        {analysis.claims.map((claim) => (
          <li key={claim.title} className={`mx-4 mb-2.5 p-4 ${CARD} ${claim.contradiction ? "border-high-line" : ""}`}>
            <p className="m-0 text-[0.86rem] font-bold">{claim.title}</p>
            <p className="m-0 mt-1 text-[0.74rem] font-semibold text-mod-ink">On the pack: “{claim.quote}”</p>
            <p className="m-0 mt-1.5 text-[0.78rem] leading-relaxed text-muted">{claim.rebut}</p>
          </li>
        ))}
      </ul>
      <p className="mx-4 mb-0 mt-4 text-[0.72rem] leading-relaxed text-muted">
        TOT checks the product name and the claims on record. Promises made only in adverts — or shown with before-and-after photos — can&apos;t be scanned, so stay sceptical of those too.
        {editable ? (
          <> <Link href={`/add?barcode=${product.barcode}`} className="font-bold text-green underline">Add claims from the pack</Link></>
        ) : null}
      </p>
    </>
  );
}
