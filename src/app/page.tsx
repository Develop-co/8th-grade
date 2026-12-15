import Link from "next/link";
import { ChevronRight, CircleCheck, Globe, Info, ScanBarcode, Search, Sparkles, Star, TriangleAlert } from "lucide-react";
import { LocalDate } from "@/components/client-bits";
import { CARD, ICON_BTN, Logo, ProductRow, Screen, SectionLabel, Wordmark } from "@/components/ui";
import { getGlobalScanCount, getHistory } from "@/lib/products";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const STEPS = [
  { label: "Scan the barcode", Icon: ScanBarcode },
  { label: "Get the facts", Icon: Search },
  { label: "Check the rating", Icon: Star },
  { label: "Choose better", Icon: CircleCheck },
];

export default async function HomePage() {
  const user = await getUser();
  const [total, recent] = await Promise.all([getGlobalScanCount(), user ? getHistory(user.id, 3) : []]);
  const returning = recent.length > 0;

  return (
    <Screen
      active="home"
      title={
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-green-light text-green">
            <Logo className="h-4 w-4" />
          </span>
          <Wordmark className="text-[1.1rem]" />
          <span className="truncate text-[0.68rem] font-medium tracking-wide text-muted">TRUTH OVER TRENDS</span>
        </span>
      }
      right={
        <Link href="/about" aria-label="About TOT" className={ICON_BTN}>
          <Info className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
      }
    >
      <section className="relative mx-4 mb-4 overflow-hidden rounded-[18px] bg-gradient-to-br from-dark to-dark2 px-5 py-6 text-white">
        <span aria-hidden="true" className="absolute -right-2 -top-3 text-[4.5rem] opacity-15">🌿</span>
        {returning ? (
          <>
            <h2 className="m-0 text-[1.2rem] font-extrabold">Welcome back{user?.displayName ? `, ${user.displayName}` : ""}</h2>
            <p className="mb-4 mt-1 text-[0.82rem] leading-relaxed text-white/85">Your smart choice for a safer tomorrow.</p>
          </>
        ) : (
          <>
            <h2 className="m-0 text-[1.25rem] font-extrabold leading-snug">
              Don&apos;t Trust the Trends.
              <br />
              <span className="text-[#7ee2a3]">Trust the Facts.</span>
            </h2>
            <p className="mb-4 mt-1.5 text-[0.82rem] leading-relaxed text-white/85">
              Scan any cosmetic or personal-care product to see what&apos;s really inside — and what the marketing isn&apos;t telling you.
            </p>
          </>
        )}
        <Link href="/scan" className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3.5 text-[0.9rem] font-bold text-dark hover:bg-green-light">
          <ScanBarcode className="h-[18px] w-[18px]" aria-hidden="true" />
          Scan a Product
        </Link>
      </section>

      <Link
        href="/recipes"
        className={`mx-4 mb-5 flex items-center gap-3 p-3.5 transition-colors hover:bg-green-light/50 ${CARD}`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-light text-green">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.86rem] font-bold text-dark">Traditional Beauty Recipes</span>
          <span className="block truncate text-[0.72rem] text-muted">Aloe, Reetha, Shikakai &amp; Coconut DIY blends</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-green" aria-hidden="true" />
      </Link>

      {returning ? (
        <section className="mb-4">
          <div className="mx-4 mb-2.5 flex items-center justify-between">
            <h2 className="m-0 text-[0.85rem] font-bold">Recent scans</h2>
            <Link href="/history" className="flex items-center text-[0.78rem] font-bold text-green">
              See all <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {recent.map((item) => (
            <ProductRow
              key={item.product.id}
              product={item.product}
              sub={<>{item.product.brand ? `${item.product.brand} · ` : ""}Scanned <LocalDate iso={item.lastScannedAt.toISOString()} /></>}
            />
          ))}
        </section>
      ) : null}

      <SectionLabel>How it works</SectionLabel>
      <ol className="mx-4 mb-5 grid list-none grid-cols-4 gap-2 p-0">
        {STEPS.map(({ label, Icon }) => (
          <li key={label} className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-white px-1.5 py-3 text-center text-[0.68rem] font-semibold leading-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-green-light text-green">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            {label}
          </li>
        ))}
      </ol>

      <SectionLabel>Our impact</SectionLabel>
      <section className={`mx-4 mb-5 flex items-center justify-between gap-4 p-5 ${CARD}`}>
        {total > 0 ? (
          <div>
            <p className="m-0 text-[0.76rem] text-muted">Together, we&apos;ve scanned</p>
            <p className="m-0 text-[1.9rem] font-extrabold leading-tight text-dark">{total.toLocaleString("en-US")}</p>
            <p className="m-0 text-[0.76rem] text-muted">{total === 1 ? "product" : "products"}</p>
          </div>
        ) : (
          <div>
            <p className="m-0 text-[0.95rem] font-bold text-dark">No scans yet</p>
            <p className="m-0 mt-0.5 text-[0.78rem] leading-relaxed text-muted">Be the first — every scan grows the shared database.</p>
          </div>
        )}
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-green-light text-green">
          <Globe className="h-7 w-7" aria-hidden="true" />
        </span>
      </section>

      <p className="mx-4 flex items-start gap-2 rounded-xl bg-mod-bg px-3.5 py-3 text-[0.74rem] leading-relaxed text-mod-ink">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          TOT is an educational guide, not medical advice.{" "}
          <Link href="/about" className="font-bold underline">How ratings work</Link>
        </span>
      </p>
    </Screen>
  );
}