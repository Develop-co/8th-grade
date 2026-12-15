import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/forms";
import { Screen } from "@/components/ui";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AccountPage({ searchParams }: Props) {
  const [user, query] = await Promise.all([getUser(), searchParams]);
  if (user && !user.isGuest) redirect("/profile");

  return (
    <Screen title="Your Account" backHref="/profile" active="profile">
      <p className="mx-4 mb-5 mt-0 text-[0.82rem] leading-relaxed text-muted">
        An account keeps your scan history and saved alternatives safe, and lets you use them on any device. TOT works without one too.
      </p>
      <AccountForm mode={query.mode === "signup" ? "signup" : "signin"} />
    </Screen>
  );
}
