import "server-only";

import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { addresses } from "@/lib/db/schema";

export interface AddressInput {
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export async function getAddressesByUserId(userId: string) {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt))
    .all();
}

export async function getAddressForUser(id: string, userId: string) {
  const [address] = await db
    .select()
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .limit(1)
    .all();
  return address ?? null;
}

export async function createAddress(userId: string, input: AddressInput) {
  return db.transaction(async (tx) => {
    const now = new Date();
    if (input.isDefault) {
      await tx.update(addresses).set({ isDefault: false, updatedAt: now }).where(eq(addresses.userId, userId)).run();
    }
    const id = randomUUID();
    await tx.insert(addresses)
      .values({ id, userId, ...input, createdAt: now, updatedAt: now })
      .run();
    return id;
  });
}

// Persists the delivery address entered at checkout so it's reused on the next order,
// without creating duplicate entries for the same address.
export async function ensureAddressSaved(userId: string, input: Omit<AddressInput, "label" | "isDefault">) {
  const existing = await getAddressesByUserId(userId);
  const duplicate = existing.find(
    (address) =>
      address.addressLine1.trim().toLowerCase() === input.addressLine1.trim().toLowerCase() &&
      address.postalCode === input.postalCode,
  );
  if (duplicate) return duplicate.id;
  return createAddress(userId, { label: "", ...input, isDefault: existing.length === 0 });
}

export async function updateAddress(id: string, userId: string, input: AddressInput) {
  return db.transaction(async (tx) => {
    const now = new Date();
    if (input.isDefault) {
      await tx.update(addresses).set({ isDefault: false, updatedAt: now }).where(eq(addresses.userId, userId)).run();
    }
    const result = await tx
      .update(addresses)
      .set({ ...input, updatedAt: now })
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
      .run();
    if (result.rowsAffected === 0) throw new Error("Address not found.");
  });
}

export async function deleteAddress(id: string, userId: string) {
  const result = await db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, userId))).run();
  if (result.rowsAffected === 0) throw new Error("Address not found.");
}

export async function setDefaultAddress(id: string, userId: string) {
  await db.transaction(async (tx) => {
    const now = new Date();
    await tx.update(addresses).set({ isDefault: false, updatedAt: now }).where(eq(addresses.userId, userId)).run();
    const result = await tx
      .update(addresses)
      .set({ isDefault: true, updatedAt: now })
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
      .run();
    if (result.rowsAffected === 0) throw new Error("Address not found.");
  });
}
