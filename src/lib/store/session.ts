import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/lib/db";
import { anonymousSessions } from "@/lib/db/schema";

const SESSION_COOKIE = "ltm_session";
const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function getCurrentAnonymousSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const [session] = await db
    .select()
    .from(anonymousSessions)
    .where(
      and(
        eq(anonymousSessions.tokenHash, hashToken(token)),
        gt(anonymousSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  return session ?? null;
}

export async function getOrCreateAnonymousSession() {
  const current = await getCurrentAnonymousSession();
  if (current) return current;

  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const session = {
    id: randomUUID(),
    tokenHash: hashToken(token),
    createdAt: now,
    lastSeenAt: now,
    expiresAt,
  };

  await db.insert(anonymousSessions).values(session).run();
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return session;
}
