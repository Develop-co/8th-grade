import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AddProductForm } from "@/components/forms";
import { Screen } from "@/components/ui";
import { CATEGORIES } from "@/lib/knowledge";
import { canEdit, findProduct, normalizeBarcode } from "@/lib/products";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add a Product" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AddProductPage({ searchParams }: Props) {
  const query = await searchParams;
  const raw = Array.isArray(query.barcode) ? query.barcode[0] : query.barcode;
  const barcode = normalizeBarcode(raw);
  const [existing, user] = await Promise.all([barcode ? findProduct(barcode) : null, getUser()]);
  if (existing && !canEdit(existing, user?.id)) redirect(`/product/${existing.barcode}`);

  return (
    <Screen title={existing ? "Complete This Product" : "Add a Product"} backHref={existing ? `/product/${existing.barcode}` : "/scan"}>
      <p className="mx-4 mb-5 mt-0 text-[0.82rem] leading-relaxed text-muted">
        {existing
          ? "Fill in what's printed on the pack and TOT will re-analyse this product for everyone."
          : barcode
            ? `Barcode ${barcode} isn't in the product database yet. Add it from the pack and TOT will analyse it straight away — the next person who scans it gets the answer instantly.`
            : "Add a product from its pack and TOT will analyse it straight away. It joins the shared database for everyone."}
      </p>
      <AddProductForm
        lockBarcode={!!barcode}
        categories={CATEGORIES.map(({ key, label }) => ({ key, label }))}
        initial={{
          barcode: existing?.barcode ?? barcode ?? "",
          name: existing?.name === "Unnamed product" ? "" : (existing?.name ?? ""),
          brand: existing?.brand ?? "",
          quantity: existing?.quantity ?? "",
          category: existing && existing.category !== "other" ? existing.category : "auto",
          ingredients: existing?.ingredientsText ?? "",
          claims: existing?.source === "community" ? (existing.claimsText ?? "") : "",
        }}
      />
    </Screen>
  );
}
