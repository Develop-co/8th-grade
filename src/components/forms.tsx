"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { addProductAction, signInAction, signUpAction, updateNameAction, type FormState } from "@/app/actions";

const INPUT =
  "mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[0.9rem] text-ink placeholder:text-muted/70";
const LABEL = "block text-[0.8rem] font-bold";
const HINT = "mt-1 text-[0.72rem] leading-relaxed text-muted";
const SUBMIT =
  "flex w-full items-center justify-center gap-2 rounded-xl bg-green px-4 py-3.5 text-[0.9rem] font-bold text-white transition-colors hover:bg-[#166638] disabled:opacity-60";

function ErrorNote({ state, id }: { state: FormState; id: string }) {
  if (!state.error) return null;
  return (
    <p id={id} role="alert" className="m-0 rounded-xl border border-high-line bg-high-bg px-3.5 py-2.5 text-[0.8rem] font-semibold leading-relaxed text-high-ink">
      {state.error}
    </p>
  );
}

function Pending({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return pending ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {busy}
    </>
  ) : (
    <>{idle}</>
  );
}

export interface ProductDraft {
  barcode: string;
  name: string;
  brand: string;
  quantity: string;
  category: string;
  ingredients: string;
  claims: string;
}

export function AddProductForm({
  initial,
  lockBarcode,
  categories,
}: {
  initial: ProductDraft;
  lockBarcode: boolean;
  categories: { key: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(addProductAction, {});
  const [draft, setDraft] = useState(initial);
  const set = (key: keyof ProductDraft) => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }));

  return (
    <form action={action} className="mx-4 flex flex-col gap-4" aria-describedby={state.error ? "add-error" : undefined}>
      <div>
        <label htmlFor="barcode" className={LABEL}>Barcode number</label>
        <input
          id="barcode" name="barcode" value={draft.barcode} onChange={set("barcode")} readOnly={lockBarcode}
          inputMode="numeric" autoComplete="off" required placeholder="8 to 14 digits"
          className={`${INPUT} ${lockBarcode ? "bg-line/50 text-muted" : ""}`}
        />
      </div>
      <div>
        <label htmlFor="name" className={LABEL}>Product name</label>
        <input id="name" name="name" value={draft.name} onChange={set("name")} required maxLength={120} placeholder="As printed on the front of the pack" className={INPUT} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="brand" className={LABEL}>Brand <span className="font-normal text-muted">(optional)</span></label>
          <input id="brand" name="brand" value={draft.brand} onChange={set("brand")} maxLength={80} className={INPUT} />
        </div>
        <div>
          <label htmlFor="quantity" className={LABEL}>Size <span className="font-normal text-muted">(optional)</span></label>
          <input id="quantity" name="quantity" value={draft.quantity} onChange={set("quantity")} maxLength={40} placeholder="e.g. 50 g" className={INPUT} />
        </div>
      </div>
      <div>
        <label htmlFor="category" className={LABEL}>Product type</label>
        <select id="category" name="category" value={draft.category} onChange={set("category")} className={INPUT}>
          <option value="auto">Work it out from the name</option>
          {categories.map((category) => (
            <option key={category.key} value={category.key}>{category.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="ingredients" className={LABEL}>Ingredient list</label>
        <textarea
          id="ingredients" name="ingredients" value={draft.ingredients} onChange={set("ingredients")} required rows={6} maxLength={6000}
          aria-describedby="ingredients-hint" placeholder="Aqua, Glycerin, Parfum, …" className={INPUT}
        />
        <p id="ingredients-hint" className={HINT}>
          Copy it exactly from the back of the pack, separated by commas. This is what TOT analyses.
        </p>
      </div>
      <div>
        <label htmlFor="claims" className={LABEL}>Claims on the pack <span className="font-normal text-muted">(optional)</span></label>
        <textarea
          id="claims" name="claims" value={draft.claims} onChange={set("claims")} rows={3} maxLength={1000}
          aria-describedby="claims-hint" placeholder={"Instant fairness in 7 days\nClinically proven"} className={INPUT}
        />
        <p id="claims-hint" className={HINT}>One promise per line, word for word. TOT checks them for marketing tricks.</p>
      </div>
      <ErrorNote state={state} id="add-error" />
      <button type="submit" disabled={pending} className={SUBMIT}>
        <Pending pending={pending} idle="Save & analyse" busy="Analysing…" />
      </button>
    </form>
  );
}

export function AccountForm({ mode }: { mode: "signin" | "signup" }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [signInState, signIn, signingIn] = useActionState(signInAction, {});
  const [signUpState, signUp, signingUp] = useActionState(signUpAction, {});
  const isSignUp = mode === "signup";
  const state = isSignUp ? signUpState : signInState;
  const pending = signingIn || signingUp;

  return (
    <div className="mx-4">
      <nav aria-label="Account" className="mb-5 flex gap-6 border-b border-line">
        {(["signin", "signup"] as const).map((value) => (
          <Link
            key={value} href={value === "signin" ? "/account" : "/account?mode=signup"} replace
            aria-current={mode === value ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2.5 text-[0.84rem] font-bold ${mode === value ? "border-green text-dark" : "border-transparent text-muted"}`}
          >
            {value === "signin" ? "Sign in" : "Create account"}
          </Link>
        ))}
      </nav>
      <form action={isSignUp ? signUp : signIn} className="flex flex-col gap-4" aria-describedby={state.error ? "account-error" : undefined}>
        {isSignUp ? (
          <div>
            <label htmlFor="displayName" className={LABEL}>Your name <span className="font-normal text-muted">(optional)</span></label>
            <input id="displayName" name="displayName" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" className={INPUT} />
          </div>
        ) : null}
        <div>
          <label htmlFor="email" className={LABEL}>Email</label>
          <input id="email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className={INPUT} />
        </div>
        <div>
          <label htmlFor="password" className={LABEL}>Password</label>
          <input
            id="password" name="password" type="password" required minLength={8} maxLength={200}
            autoComplete={isSignUp ? "new-password" : "current-password"} aria-describedby={isSignUp ? "password-hint" : undefined} className={INPUT}
          />
          {isSignUp ? (
            <p id="password-hint" className={HINT}>
              At least 8 characters. Keep it somewhere safe — TOT can&apos;t email a reset link yet.
            </p>
          ) : null}
        </div>
        <ErrorNote state={state} id="account-error" />
        <button type="submit" disabled={pending} className={SUBMIT}>
          <Pending pending={pending} idle={isSignUp ? "Create account" : "Sign in"} busy="One moment…" />
        </button>
        <p className="m-0 text-center text-[0.74rem] leading-relaxed text-muted">
          {isSignUp
            ? "Everything you've scanned on this device moves into your new account."
            : "Anything you scanned as a guest on this device is added to your account."}
        </p>
      </form>
    </div>
  );
}

export function NameForm({ initialName }: { initialName: string }) {
  const [state, action, pending] = useActionState(updateNameAction, {});
  const [name, setName] = useState(initialName);
  return (
    <form action={action} className="mx-4 mb-5 rounded-2xl border border-line bg-white p-4">
      <label htmlFor="displayName" className={LABEL}>Your name</label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="displayName" name="displayName" value={name} onChange={(e) => setName(e.target.value)} maxLength={40}
          placeholder="What should we call you?" autoComplete="given-name"
          className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 py-2.5 text-[0.9rem] placeholder:text-muted/70"
        />
        <button type="submit" disabled={pending} className="rounded-xl bg-dark px-4 text-[0.82rem] font-bold text-white hover:bg-dark2 disabled:opacity-60">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <p role="status" className="mb-0 mt-1.5 min-h-4 text-[0.72rem] font-semibold text-green">{state.message ?? ""}</p>
    </form>
  );
}
