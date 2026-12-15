import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, ChevronRight, History, Info, LogOut, UserPlus } from "lucide-react";
import { deleteMyDataAction, signOutAction } from "@/app/actions";
import { NameForm } from "@/components/forms";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, Screen } from "@/components/ui";
import { getStats } from "@/lib/products";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

const MENU = [
  { href: "/history", label: "Scan History", Icon: History },
  { href: "/alternatives#saved", label: "Saved Alternatives", Icon: Bookmark },
  { href: "/about", label: "About TOT", Icon: Info },
];

export default async function ProfilePage() {
  const user = await getUser();
  const stats = user ? await getStats(user.id) : { scanned: 0, saved: 0, reportsRead: 0 };
  const signedIn = !!user && !user.isGuest;
  const name = user?.displayName ?? (signedIn ? user.email!.split("@")[0] : "Guest");

  return (
    <Screen title="Profile" backHref="/" active="profile">
      <section className="mb-5 flex flex-col items-center px-4 text-center">
        <span aria-hidden="true" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-dark text-[1.7rem] font-extrabold text-white">
          {name.charAt(0).toUpperCase()}
        </span>
        <h2 className="mb-0 mt-2.5 text-[1.1rem] font-extrabold">{name}</h2>
        <p className="m-0 text-[0.78rem] text-muted">{signedIn ? user.email : "TOT Explorer · Guest on this device"}</p>
      </section>

      <dl className="mx-4 mb-5 grid grid-cols-3 gap-2.5">
        {[
          { n: stats.scanned, label: "Products Scanned" },
          { n: stats.saved, label: "Safer Swaps Saved" },
          { n: stats.reportsRead, label: "Reports Read" },
        ].map((tile) => (
          <div key={tile.label} className={`flex flex-col-reverse items-center justify-end gap-1 px-2 py-3.5 text-center ${CARD}`}>
            <dt className="text-[0.68rem] font-semibold leading-tight text-muted">{tile.label}</dt>
            <dd className="m-0 text-[1.4rem] font-extrabold leading-none text-dark">{tile.n}</dd>
          </div>
        ))}
      </dl>

      <NameForm initialName={user?.displayName ?? ""} />

      <nav aria-label="Profile" className={`mx-4 mb-5 overflow-hidden ${CARD}`}>
        {MENU.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 border-b border-line px-4 py-3.5 text-[0.86rem] font-semibold last:border-b-0 hover:bg-bg">
            <Icon className="h-[18px] w-[18px] text-green" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            <ChevronRight className="h-4 w-4 text-muted" aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <section className={`mx-4 mb-5 p-4 ${CARD}`}>
        <h2 className="m-0 text-[0.9rem] font-bold">Account</h2>
        {signedIn ? (
          <>
            <p className="mb-3 mt-1 text-[0.78rem] leading-relaxed text-muted">
              Signed in as {user.email}. Your history follows you to any device you sign in on.
            </p>
            <form action={signOutAction}>
              <button type="submit" className={BTN_OUTLINE}>
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="mb-3 mt-1 text-[0.78rem] leading-relaxed text-muted">
              You&apos;re using TOT as a guest, so your history lives only in this browser. Create a free account to keep it safe and use it on other devices.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link href="/account?mode=signup" className={BTN_PRIMARY}>
                <UserPlus className="h-4 w-4" aria-hidden="true" /> Create account
              </Link>
              <Link href="/account" className={BTN_OUTLINE}>I already have an account</Link>
            </div>
          </>
        )}
      </section>

      {user ? (
        <details className="mx-4 text-[0.78rem] text-muted">
          <summary className="cursor-pointer rounded-lg py-2 font-semibold">Delete my data</summary>
          <p className="mb-3 mt-1 leading-relaxed">
            This permanently deletes your scan history, saved alternatives{signedIn ? " and account" : ""}. Products you added to the shared database stay. This can&apos;t be undone.
          </p>
          <form action={deleteMyDataAction}>
            <button type="submit" className="rounded-xl border-[1.5px] border-high bg-white px-4 py-2.5 text-[0.82rem] font-bold text-high-ink hover:bg-high-bg">
              Yes, delete everything
            </button>
          </form>
        </details>
      ) : null}
    </Screen>
  );
}
