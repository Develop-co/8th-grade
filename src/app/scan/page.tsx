import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Scanner from "@/components/Scanner";
import { EXAMPLE_BARCODES } from "@/lib/knowledge";

export const metadata: Metadata = { title: "Scan Product" };

export default function ScanPage() {
  return (
    <div className="on-dark mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#14231b] pb-8 text-white">
      <header className="flex items-center gap-3 px-4 pb-4 pt-4">
        <Link href="/" aria-label="Back to home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        </Link>
        <h1 className="m-0 flex-1 text-[1.05rem] font-bold">Scan Product</h1>
        <span className="w-10" />
      </header>
      <Scanner examples={EXAMPLE_BARCODES} />
    </div>
  );
}
