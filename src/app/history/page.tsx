import type { Metadata } from "next";
import Link from "next/link";
import { History, Trash2 } from "lucide-react";
import { removeScanAction } from "@/app/actions";
import { LocalDate } from "@/components/client-bits";
import { BTN_PRIMARY, EmptyState, ProductRow, Screen } from "@/components/ui";
import { GRADE_META, type Grade } from "@/lib/knowledge";
import { getHistory } from "@/lib/products";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "History" };

export default async function HistoryPage() {
  const user = await getUser();
  const items = user ? await getHistory(user.id) : [];

  return (
    <Screen title="History" backHref="/" active="history">
      {items.length === 0 ? (
        <EmptyState icon={<History className="h-6 w-6" aria-hidden="true" />} title="Nothing scanned yet">
          <p className="m-0">Products you scan are saved here so you can check them again later.</p>
          <Link href="/scan" className={`${BTN_PRIMARY} mt-4`}>Scan your first product</Link>
        </EmptyState>
      ) : (
        <>
          <p className="mx-4 mb-4 mt-0 text-[0.82rem] text-muted">
            Everything {user?.displayName ?? "you"} {user?.displayName ? "has" : "have"} scanned so far — {items.length} product{items.length === 1 ? "" : "s"}.
          </p>
          <ul className="m-0 list-none p-0">
            {items.map(({ product, lastScannedAt, timesScanned }) => (
              <li key={product.id}>
                <ProductRow
                  product={product}
                  sub={
                    <>
                      {product.brand ? `${product.brand} · ` : ""}
                      {product.grade ? GRADE_META[product.grade as Grade].label : "Not rated"} · Scanned{" "}
                      <LocalDate iso={lastScannedAt.toISOString()} />
                      {timesScanned > 1 ? ` · ${timesScanned}×` : ""}
                    </>
                  }
                  extra={
                    <form action={removeScanAction}>
                      <input type="hidden" name="productId" value={product.id} />
                      <button
                        type="submit"
                        aria-label={`Remove ${product.name} from history`}
                        title="Remove from history"
                        className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-high-bg hover:text-high-ink"
                      >
                        <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                    </form>
                  }
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Screen>
  );
}
