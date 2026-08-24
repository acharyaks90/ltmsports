"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createUserSession, destroyUserSession } from "@/lib/auth/session";
import { createUserWithPassword, findUserByEmail } from "@/lib/auth/users";
import { verifyPassword } from "@/lib/auth/password";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";
import { linkCartToUser } from "@/lib/store/cart";
import { getOrCreateAnonymousSession } from "@/lib/store/session";

export type AuthFormState = { message: string; errors?: Record<string, string[]> };

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export async function loginAction(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const result = loginSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { message: "Enter a valid email and password.", errors: result.error.flatten().fieldErrors };
  }

  const user = await findUserByEmail(result.data.email);
  if (!user || !user.passwordHash || !(await verifyPassword(result.data.password, user.passwordHash))) {
    return { message: "Invalid email or password." };
  }

  await createUserSession(user.id);
  const session = await getOrCreateAnonymousSession();
  await linkCartToUser(session.id, user.id);
  redirect(sanitizeRedirectPath(formData.get("redirectTo")?.toString()));
}

const signupSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.email(),
    password: z.string().min(8).max(200),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function signupAction(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const result = signupSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { message: "Check the highlighted fields.", errors: result.error.flatten().fieldErrors };
  }

  if (await findUserByEmail(result.data.email)) {
    return { message: "An account with this email already exists.", errors: { email: ["Already registered."] } };
  }

  const user = await createUserWithPassword(result.data);
  await createUserSession(user.id);
  const session = await getOrCreateAnonymousSession();
  await linkCartToUser(session.id, user.id);
  redirect(sanitizeRedirectPath(formData.get("redirectTo")?.toString()));
}

export async function logoutAction() {
  await destroyUserSession();
  redirect("/login");
}
