import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Bookmark, BookmarkCheck, History, Home, Leaf, ScanBarcode, Search, Sparkles, User } from "lucide-react";
import { toggleSaveAction } from "@/app/actions";
import { gradeClass, type GradeClass, type Swap } from "@/lib/knowledge";
import type { Product } from "@/lib/products";
import ProductThumb from "@/components/ProductThumb";

export const TONE: Record<GradeClass, { card: string; badge: string; ink: string; pill: string }> = {
  low: { card: "bg-low-bg border-low-line", badge: "bg-low", ink: "text-low-ink", pill: "bg-low-bg text-low-ink" },
  moderate: { card: "bg-mod-bg border-mod-line", badge: "bg-mod", ink: "text-mod-ink", pill: "bg-mod-bg text-mod-ink" },
  notgood: { card: "bg-notgood-bg border-notgood-line", badge: "bg-notgood", ink: "text-notgood-ink", pill: "bg-notgood-bg text-notgood-ink" },
  high: { card: "bg-high-bg border-high-line", badge: "bg-high", ink: "text-high-ink", pill: "bg-high-bg text-high-ink" },
  unrated: { card: "bg-white border-line", badge: "bg-muted", ink: "text-muted", pill: "bg-line text-muted" },
};

export const ICON_BTN =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/5 text-ink transition-colors hover:bg-black/10";
export const BTN_PRIMARY =
  "flex w-full items-center justify-center gap-2 rounded-xl bg-green px-4 py-3.5 text-[0.9rem] font-bold text-white transition-colors hover:bg-[#166638] disabled:opacity-60";
export const BTN_OUTLINE =
  "flex w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-dark bg-white px-4 py-3 text-[0.86rem] font-bold text-dark transition-colors hover:bg-green-light";
export const CARD = "rounded-2xl border border-line bg-white";

export function Logo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <path d="M8.6 12.3l2.4 2.4L15.8 9.6" />
      <circle cx="20" cy="20" r="4.6" />
      <path d="M23.5 23.5l3.8 3.8" strokeWidth="2.6" />
    </svg>
  );
}

/** The "TOT" wordmark with a magnifying-glass O. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span role="img" aria-label="TOT" className={`inline-flex items-center font-extrabold text-dark ${className}`}>
      <span aria-hidden="true">T</span>
      <Search aria-hidden="true" strokeWidth={3.2} className="mx-[-0.02em] h-[0.82em] w-[0.82em] text-green" />
      <span aria-hidden="true">T</span>
    </span>
  );
}

type NavKey = "home" | "history" | "alt" | "profile" | "recipes";

const NAV: { key: NavKey; href: string; label: string; Icon: typeof Home }[] = [
  { key: "home", href: "/", label: "Home", Icon: Home },
  { key: "history", href: "/history", label: "History", Icon: History },
  { key: "alt", href: "/alternatives", label: "Alternatives", Icon: Leaf },
  { key: "profile", href: "/profile", label: "Profile", Icon: User },
];

function NavLink({ item, active }: { item: (typeof NAV)[number]; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-w-[4rem] flex-col items-center gap-0.5 rounded-lg px-1.5 py-1 text-[0.66rem] font-semibold ${active ? "text-green" : "text-muted hover:text-ink"}`}
    >
      <item.Icon className="h-5 w-5" aria-hidden="true" />
      {item.label}
    </Link>
  );
}

export function BottomNav({ active }: { active?: NavKey }) {
  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 z-20 flex items-center justify-around border-t border-line bg-white px-1 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
    >
      <NavLink item={NAV[0]} active={active === "home"} />
      <NavLink item={NAV[1]} active={active === "history"} />
      <Link
        href="/scan"
        aria-label="Scan a product"
        className="-mt-7 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-dark text-white shadow-[0_6px_14px_rgba(11,61,46,0.4)] transition-transform hover:scale-105"
      >
        <ScanBarcode className="h-6 w-6" aria-hidden="true" />
      </Link>
      <NavLink item={NAV[2]} active={active === "alt"} />
      <NavLink item={NAV[3]} active={active === "profile"} />
    </nav>
  );
}

/** App frame: a phone-width column with a title bar and the bottom navigation. */
export function Screen({
  title,
  backHref,
  right,
  active,
  children,
}: {
  title: ReactNode;
  backHref?: string;
  right?: ReactNode;
  active?: NavKey;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-bg shadow-[0_0_40px_rgba(0,0,0,0.08)]">
      <header className="flex items-center gap-3 px-4 pb-3 pt-4">
        {backHref ? (
          <Link href={backHref} aria-label="Back" className={ICON_BTN}>
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        ) : null}
        <h1 className="m-0 min-w-0 flex-1 text-[1.05rem] font-bold">{title}</h1>
        {active !== "recipes" ? (
          <Link
            href="/recipes"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-light px-3 py-1.5 text-[0.74rem] font-bold text-green transition-colors hover:bg-green hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Recipes
          </Link>
        ) : null}
        {right ?? (backHref && active === "recipes" ? <span className="w-10" /> : null)}
      </header>
      <main className="flex-1 pb-8">{children}</main>
      <BottomNav active={active} />
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mx-4 mb-2.5 mt-0 text-[0.85rem] font-bold">{children}</h2>;
}

export function Pill({ tone, children }: { tone: GradeClass; children: ReactNode }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold ${TONE[tone].pill}`}>{children}</span>;
}

export function GradeDot({ grade }: { grade: string | null }) {
  return (
    <span
      role="img"
      aria-label={grade ? `Grade ${grade}` : "Not rated"}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.8rem] font-extrabold text-white ${TONE[gradeClass(grade)].badge}`}
    >
      {grade ?? "?"}
    </span>
  );
}

export function SaveButton({ itemKey, saved, label }: { itemKey: string; saved: boolean; label: string }) {
  return (
    <form action={toggleSaveAction} className="shrink-0">
      <input type="hidden" name="key" value={itemKey} />
      <button
        type="submit"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${label} from saved` : `Save ${label}`}
        title={saved ? "Saved" : "Save"}
        className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${saved ? "bg-green-light text-green" : "text-muted hover:bg-black/5"}`}
      >
        {saved ? <BookmarkCheck className="h-5 w-5" aria-hidden="true" /> : <Bookmark className="h-5 w-5" aria-hidden="true" />}
      </button>
    </form>
  );
}

/** A product in a list. `extra` renders after the grade (e.g. a save button). */
export function ProductRow({ product, sub, extra }: { product: Product; sub: ReactNode; extra?: ReactNode }) {
  return (
    <div className={`mx-4 mb-2.5 flex items-center gap-2 p-2.5 ${CARD}`}>
      <Link href={`/product/${product.barcode}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg">
        <ProductThumb barcode={product.barcode} imageUrl={product.imageUrl} size="md" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.84rem] font-bold">{product.name}</span>
          <span className="block truncate text-[0.72rem] text-muted">{sub}</span>
        </span>
        <GradeDot grade={product.grade} />
      </Link>
      {extra}
    </div>
  );
}

export function SwapCard({ swap, saved, showInstead = true }: { swap: Swap; saved: boolean; showInstead?: boolean }) {
  return (
    <div className={`mx-4 mb-2.5 flex items-start gap-3 p-3 ${CARD}`}>
      <span aria-hidden="true" className="h-[54px] w-11 shrink-0 rounded-[8px_8px_16px_16px]" style={{ background: swap.thumb }} />
      <div className="min-w-0 flex-1">
        <h3 className="m-0 text-[0.84rem] font-bold">{swap.name}</h3>
        {showInstead ? <p className="m-0 text-[0.72rem] text-muted">Instead of {swap.insteadOf}</p> : null}
        <p className="m-0 text-[0.72rem] font-semibold text-green">{swap.tag}</p>
        {swap.note ? <p className="mb-0 mt-1 text-[0.7rem] leading-relaxed text-muted">Good to know: {swap.note}</p> : null}
      </div>
      <SaveButton itemKey={`swap:${swap.id}`} saved={saved} label={swap.name} />
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className={`mx-4 mb-4 flex flex-col items-center gap-2 px-5 py-8 text-center ${CARD}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-light text-green">{icon}</span>
      <h2 className="m-0 text-[0.95rem] font-bold">{title}</h2>
      <div className="text-[0.8rem] leading-relaxed text-muted">{children}</div>
    </div>
  );
}