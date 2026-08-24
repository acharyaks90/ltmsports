import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { oauthAccounts, users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import type { OAuthProvider } from "@/lib/auth/oauth";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function findUserByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, normalizeEmail(email))).limit(1).all();
  return user ?? null;
}

export async function findUserById(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1).all();
  return user ?? null;
}

export async function createUserWithPassword(input: { email: string; password: string; name: string }) {
  const now = new Date();
  const user = {
    id: randomUUID(),
    email: normalizeEmail(input.email),
    passwordHash: await hashPassword(input.password),
    name: input.name,
    avatarUrl: null,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(users).values(user).run();
  return user;
}

export async function findOAuthAccount(provider: OAuthProvider, providerAccountId: string) {
  const [row] = await db
    .select()
    .from(oauthAccounts)
    .where(and(eq(oauthAccounts.provider, provider), eq(oauthAccounts.providerAccountId, providerAccountId)))
    .limit(1)
    .all();
  return row ?? null;
}

export async function linkOAuthAccount(input: { userId: string; provider: OAuthProvider; providerAccountId: string }) {
  await db.insert(oauthAccounts)
    .values({
      id: randomUUID(),
      userId: input.userId,
      provider: input.provider,
      providerAccountId: input.providerAccountId,
      createdAt: new Date(),
    })
    .run();
}

export async function createUserFromOAuth(input: { email: string; name: string; avatarUrl?: string | null }) {
  const now = new Date();
  const user = {
    id: randomUUID(),
    email: normalizeEmail(input.email),
    passwordHash: null,
    name: input.name,
    avatarUrl: input.avatarUrl ?? null,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(users).values(user).run();
  return user;
}
