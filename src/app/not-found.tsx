import Link from "next/link";
import { SearchX } from "lucide-react";
import { BTN_PRIMARY, EmptyState, Screen } from "@/components/ui";

export default function NotFound() {
  return (
    <Screen title="Page not found" backHref="/">
      <EmptyState icon={<SearchX className="h-6 w-6" aria-hidden="true" />} title="We couldn't find that page">
        <p className="m-0">The link may be mistyped, or the barcode in it isn&apos;t a valid product code.</p>
        <Link href="/" className={`${BTN_PRIMARY} mt-4`}>Back to home</Link>
      </EmptyState>
    </Screen>
  );
}
