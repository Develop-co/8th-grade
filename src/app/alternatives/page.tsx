import type { Metadata } from "next";
import { Screen, SaveButton, ProductRow, SwapCard, CARD } from "@/components/ui";
import { SWAPS, categoryLabel } from "@/lib/knowledge";
import { getProductsByBarcodes, getSavedKeys, getTopRated } from "@/lib/products";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Safer Alternatives" };

export default async function AlternativesPage() {
  const user = await getUser();
  const [saved, topRated] = await Promise.all([getSavedKeys(user?.id), getTopRated()]);
  const savedSwaps = SWAPS.filter((swap) => saved.has(`swap:${swap.id}`));
  const savedProducts = await getProductsByBarcodes(
    [...saved].filter((key) => key.startsWith("product:")).map((key) => key.slice("product:".length)),
  );
  const hasSaved = savedSwaps.length + savedProducts.length > 0;

  return (
    <Screen title="Safer Alternatives" backHref="/" active="alt">
      <p className="mx-4 mb-5 mt-0 text-[0.82rem] leading-relaxed text-muted">
        Here are some safer choices for you. Tap the bookmark to keep the ones you want to try.
      </p>

      {hasSaved ? (
        <section id="saved" className="mb-6">
          <h2 className="mx-4 mb-2.5 mt-0 text-[0.86rem] font-bold">Saved by you</h2>
          {savedProducts.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              sub={`${product.brand ? `${product.brand} · ` : ""}${categoryLabel(product.category)}`}
              extra={<SaveButton itemKey={`product:${product.barcode}`} saved label={product.name} />}
            />
          ))}
          {savedSwaps.map((swap) => (
            <SwapCard key={swap.id} swap={swap} saved />
          ))}
        </section>
      ) : null}

      <section className="mb-6">
        <h2 className="mx-4 mb-1 mt-0 text-[0.86rem] font-bold">Top rated by TOT</h2>
        <p className="mx-4 mb-2.5 mt-0 text-[0.74rem] leading-relaxed text-muted">
          Products in the TOT catalogue that scored A or B on their ingredient list.
        </p>
        {topRated.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
            sub={`${product.brand ? `${product.brand} · ` : ""}${categoryLabel(product.category)}`}
            extra={<SaveButton itemKey={`product:${product.barcode}`} saved={saved.has(`product:${product.barcode}`)} label={product.name} />}
          />
        ))}
        {topRated.length === 0 ? (
          <p className={`mx-4 p-4 text-[0.8rem] leading-relaxed text-muted ${CARD}`}>
            No A- or B-rated products are in the catalogue yet. As people scan, the best-rated ones appear here.
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="mx-4 mb-1 mt-0 text-[0.86rem] font-bold">🌿 Everyday swaps</h2>
        <p className="mx-4 mb-2.5 mt-0 text-[0.74rem] leading-relaxed text-muted">
          Simple, traditional alternatives to common products.
        </p>
        {SWAPS.map((swap) => (
          <SwapCard key={swap.id} swap={swap} saved={saved.has(`swap:${swap.id}`)} />
        ))}
      </section>
    </Screen>
  );
}
