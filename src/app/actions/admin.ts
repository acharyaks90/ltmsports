"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createAdminSession, getAdminSession, revokeAdminSession, verifyAdminPassword } from "@/lib/admin/auth";
import { saveAdminProduct } from "@/lib/admin/products";

export type AdminLoginState = { message: string };

export async function adminLoginAction(_state: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const password = formData.get("password");
  if (typeof password !== "string" || !verifyAdminPassword(password)) {
    return { message: "Invalid password or admin configuration." };
  }
  await createAdminSession();
  redirect("/admin");
}

export async function adminLogoutAction() {
  await revokeAdminSession();
  redirect("/admin/login");
}

const productSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(3).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase URL slug."),
  categoryId: z.string().min(1),
  name: z.string().trim().min(3).max(160),
  brand: z.string().trim().min(2).max(100),
  description: z.string().trim().min(20).max(1000),
  price: z.coerce.number().positive().max(10_000_000),
  originalPrice: z.union([z.literal(""), z.coerce.number().positive().max(10_000_000)]),
  rating: z.coerce.number().min(0).max(5),
  reviewCount: z.coerce.number().int().min(0),
  imageUrl: z.url().startsWith("https://"),
  active: z.boolean(),
  sku: z.string().trim().min(3).max(80),
  stock: z.coerce.number().int().min(0).max(1_000_000),
});

export type AdminProductState = { message: string; errors?: Record<string, string[]> };

export async function saveProductAction(_state: AdminProductState, formData: FormData): Promise<AdminProductState> {
  if (!(await getAdminSession())) return { message: "Your admin session has expired." };
  const values = Object.fromEntries(formData);
  const result = productSchema.safeParse({ ...values, active: formData.get("active") === "on" });
  if (!result.success) return { message: "Check the highlighted fields.", errors: result.error.flatten().fieldErrors };

  let productId: string;
  try {
    productId = await saveAdminProduct({
      ...result.data,
      price: Math.round(result.data.price * 100),
      originalPrice: result.data.originalPrice === "" ? null : Math.round(result.data.originalPrice * 100),
      rating: Math.round(result.data.rating * 10),
    });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin/products");
  } catch (error) {
    return { message: error instanceof Error ? error.message : "Could not save the product." };
  }
  redirect(`/admin/products/${productId}`);
}
