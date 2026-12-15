import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Globe, GraduationCap } from "lucide-react";
import { BTN_PRIMARY, CARD, Logo, Screen, Wordmark } from "@/components/ui";

export const metadata: Metadata = { title: "About" };

const PILLS = [
  { label: "Made by the students of Grade 6 & 8 B", Icon: GraduationCap },
  { label: "School PBL Project", Icon: BookOpen },
  { label: "Topic: Global Challenges and Solutions", Icon: Globe },
];

const GRADES = [
  { grade: "A", text: "Excellent — no concerns found", bg: "bg-low" },
  { grade: "B", text: "Good — minor concerns only", bg: "bg-low" },
  { grade: "C", text: "Fair — use with caution", bg: "bg-mod" },
  { grade: "D", text: "Not good — better to avoid", bg: "bg-notgood" },
  { grade: "E", text: "Harmful — health risk with regular use", bg: "bg-high" },
  { grade: "F", text: "Poor — not recommended", bg: "bg-high" },
];

export default function AboutPage() {
  return (
    <Screen title="About TOT" backHref="/">
      <section className="mb-5 flex flex-col items-center px-6 text-center">
        <span className="flex h-[74px] w-[74px] items-center justify-center rounded-[20px] bg-green-light text-green">
          <Logo className="h-10 w-10" />
        </span>
        <Wordmark className="mt-3 text-[2.1rem]" />
        <p className="m-0 text-[0.68rem] font-bold tracking-[0.16em] text-muted">TRUTH OVER TRENDS</p>
        <p className="mb-0 mt-4 text-[0.86rem] leading-relaxed">
          TOT (Truth Over Trends) is an app made to help you make informed choices by exposing harmful ingredients and misleading marketing.
        </p>
      </section>

      <ul className="mx-4 mb-6 flex list-none flex-col gap-2 p-0">
        {PILLS.map(({ label, Icon }) => (
          <li key={label} className={`flex items-center gap-3 px-4 py-3 text-[0.82rem] font-semibold ${CARD}`}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-green-light text-green">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            {label}
          </li>
        ))}
      </ul>

      <section className="mx-4 mb-6 text-[0.8rem] leading-relaxed text-muted [&>p]:mb-3">
        <h2 className="mb-2 mt-0 text-[0.92rem] font-bold text-ink">How ratings work</h2>
        <p className="mt-0">
          When you scan a barcode, TOT looks the product up, reads its ingredient list and checks every ingredient against a database built from the published positions of regulators and scientific bodies (the EU Cosmetics Regulation, the US FDA, the International Agency for Research on Cancer and the Minamata Convention on Mercury).
        </p>
        <p>
          Each flagged ingredient lowers the score. A banned substance such as mercury or hydroquinone means an F on its own. Marketing claims that can&apos;t be checked — or that the product&apos;s own label contradicts — lower it further.
        </p>
        <ul className="my-3 flex list-none flex-col gap-1.5 p-0">
          {GRADES.map((row) => (
            <li key={row.grade} className="flex items-center gap-2.5 text-ink">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.72rem] font-extrabold text-white ${row.bg}`} aria-hidden="true">{row.grade}</span>
              <span><span className="sr-only">Grade {row.grade}: </span>{row.text}</span>
            </li>
          ))}
        </ul>

        <h2 className="mb-2 mt-5 text-[0.92rem] font-bold text-ink">What TOT can&apos;t tell you</h2>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5">
          <li>Ratings describe ingredients, not doses. How much is used, and how often you use it, matters too.</li>
          <li>TOT only sees what is printed. Contaminants that aren&apos;t listed — like traces of heavy metals — can&apos;t be detected.</li>
          <li>Ingredients we haven&apos;t reviewed are shown as “Not rated” and don&apos;t affect the grade.</li>
          <li>TOT is an educational guide, not medical advice. For a skin condition or allergy, ask a doctor or dermatologist.</li>
        </ul>

        <h2 className="mb-2 mt-5 text-[0.92rem] font-bold text-ink">Where product data comes from</h2>
        <p className="m-0">
          Product details come from{" "}
          <a href="https://world.openbeautyfacts.org" target="_blank" rel="noopener noreferrer" className="font-bold text-green underline">Open Beauty Facts</a>
          , a free, volunteer-built database (available under the Open Database Licence), and from TOT users who add products from the pack. Either can contain mistakes — always check the label in your hand.
        </p>
      </section>

      <section className="mx-4 mb-4 rounded-2xl bg-gradient-to-br from-dark to-dark2 px-6 py-7 text-center text-white">
        <p aria-hidden="true" className="m-0 text-[1.8rem]">🌍❤️</p>
        <h2 className="mb-1 mt-2 text-[1.05rem] font-extrabold leading-snug">
          Be an informed consumer.
          <br />
          Be a change maker.
        </h2>
        <p className="m-0 text-[0.8rem] text-white/85">We scan. We analyze. You decide. Because facts matter.</p>
        <Link href="/scan" className={`${BTN_PRIMARY} mt-4 !bg-white !text-dark hover:!bg-green-light`}>Scan a Product</Link>
      </section>

      <p className="m-0 text-center text-[0.72rem] text-muted">© 2026 TOT — Truth Over Trends</p>
    </Screen>
  );
}
