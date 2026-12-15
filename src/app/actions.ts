"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { savedItems, scans, users } from "@/db/schema";
import { CATEGORIES } from "@/lib/knowledge";
import { canEdit, findProduct, normalizeBarcode, recordScan, saveCommunityProduct } from "@/lib/products";
import { ensureUser, getUser, hashPassword, startSession, verifyPassword } from "@/lib/session";

export interface FormState {
  error?: string;
  message?: string;
}

function field(form: FormData, name: string, max: number): string {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(/\r/g, "").trim().slice(0, max) : "";
}

// ---- Products ---------------------------------------------------------------

export async function addProductAction(_prev: FormState, form: FormData): Promise<FormState> {
  const barcode = normalizeBarcode(field(form, "barcode", 20));
  const name = field(form, "name", 120).replace(/\s+/g, " ");
  const ingredientsText = field(form, "ingredients", 6000);
  const category = field(form, "category", 30);

  if (!barcode) return { error: "Enter the 8 to 14 digit number printed under the barcode." };
  if (name.length < 2) return { error: "Enter the product name as printed on the pack." };
  if (ingredientsText.length < 3) {
    return { error: "Type or paste the ingredient list from the pack - that is what TOT analyses." };
  }
  if (category !== "auto" && !CATEGORIES.some((c) => c.key === category)) {
    return { error: "Choose a product type from the list." };
  }

  const user = await ensureUser();
  const existing = await findProduct(barcode);
  if (existing && !canEdit(existing, user.id)) {
    return { error: "This product already has an ingredient list, so it can't be changed here." };
  }

  const product = await saveCommunityProduct(
    {
      barcode,
      name,
      brand: field(form, "brand", 80) || null,
      quantity: field(form, "quantity", 40) || null,
      category,
      ingredientsText,
      claimsText: field(form, "claims", 1000) || null,
    },
    user.id,
    existing,
  );
  await recordScan(user.id, product.id);
  revalidatePath("/", "layout");
  redirect(`/product/${product.barcode}`);
}

export async function removeScanAction(form: FormData): Promise<void> {
  const productId = Number(form.get("productId"));
  const user = await getUser();
  if (!user || !Number.isInteger(productId)) return;
  await db.delete(scans).where(and(eq(scans.userId, user.id), eq(scans.productId, productId)));
  revalidatePath("/", "layout");
}

export async function toggleSaveAction(form: FormData): Promise<void> {
  const key = field(form, "key", 60);
  if (!/^(swap:[a-z0-9-]{1,40}|product:\d{8,14})$/.test(key)) return;
  const user = await ensureUser();
  const removed = await db
    .delete(savedItems)
    .where(and(eq(savedItems.userId, user.id), eq(savedItems.itemKey, key)))
    .returning({ key: savedItems.itemKey });
  if (removed.length === 0) {
    await db.insert(savedItems).values({ userId: user.id, itemKey: key }).onConflictDoNothing();
  }
  revalidatePath("/", "layout");
}

// ---- Profile & account --------------------------------------------------------

export async function updateNameAction(_prev: FormState, form: FormData): Promise<FormState> {
  const name = field(form, "displayName", 40).replace(/\s+/g, " ");
  const user = await ensureUser();
  await db.update(users).set({ displayName: name || null }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  return { message: name ? "Name saved." : "Name cleared." };
}

function readCredentials(form: FormData): { email: string; password: string } | { error: string } {
  const email = field(form, "email", 200).toLowerCase();
  const password = typeof form.get("password") === "string" ? (form.get("password") as string) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password.length > 200) return { error: "Password is too long." };
  return { email, password };
}

/** Turns the current guest (and their history) into an account. */
export async function signUpAction(_prev: FormState, form: FormData): Promise<FormState> {
  const creds = readCredentials(form);
  if ("error" in creds) return creds;

  const current = await ensureUser();
  if (!current.isGuest) return { error: "You are already signed in." };

  const taken = await db.select({ id: users.id }).from(users).where(eq(users.email, creds.email)).limit(1);
  if (taken.length > 0) return { error: "An account with this email already exists. Sign in instead." };

  const name = field(form, "displayName", 40).replace(/\s+/g, " ");
  try {
    await db
      .update(users)
      .set({
        email: creds.email,
        passwordHash: await hashPassword(creds.password),
        ...(name ? { displayName: name } : {}),
      })
      .where(eq(users.id, current.id));
  } catch {
    return { error: "An account with this email already exists. Sign in instead." };
  }
  await startSession(current.id);
  revalidatePath("/", "layout");
  redirect("/profile");
}

/** Signs in and moves anything scanned as a guest on this device into the account. */
export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  const creds = readCredentials(form);
  if ("error" in creds) return { error: "Wrong email or password." };

  const rows = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, creds.email))
    .limit(1);
  const account = rows[0];
  const ok = await verifyPassword(creds.password, account?.passwordHash ?? null);
  if (!account || !ok) return { error: "Wrong email or password." };

  const guest = await getUser();
  if (guest && guest.isGuest && guest.id !== account.id) {
    await db.transaction(async (tx) => {
      await tx.update(scans).set({ userId: account.id }).where(eq(scans.userId, guest.id));
      await tx.execute(sql`
        insert into saved_items (user_id, item_key, created_at)
        select ${account.id}::uuid, item_key, created_at from saved_items where user_id = ${guest.id}::uuid
        on conflict do nothing`);
      await tx.delete(users).where(eq(users.id, guest.id));
    });
  }
  await startSession(account.id);
  revalidatePath("/", "layout");
  redirect("/profile");
}

export async function signOutAction(): Promise<void> {
  await startSession(null);
  revalidatePath("/", "layout");
  redirect("/profile");
}

/** Permanently deletes the user, their history, saved items and sessions. */
export async function deleteMyDataAction(): Promise<void> {
  const user = await getUser();
  if (user) await db.delete(users).where(eq(users.id, user.id));
  await startSession(null);
  revalidatePath("/", "layout");
  redirect("/profile");
}
