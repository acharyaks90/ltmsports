"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createAddress, deleteAddress, setDefaultAddress, updateAddress } from "@/lib/store/addresses";

const addressSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().max(40).default(""),
  fullName: z.string().trim().min(2, "Enter the recipient's full name.").max(100),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{7,19}$/, "Enter a valid phone number."),
  addressLine1: z.string().trim().min(5, "Enter the street address.").max(200),
  addressLine2: z.string().trim().max(200).default(""),
  city: z.string().trim().min(2, "Enter the city.").max(100),
  state: z.string().trim().min(2, "Enter the state.").max(100),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
  isDefault: z.boolean().default(false),
});

export type AddressState = { message: string; errors?: Record<string, string[]> };

export async function saveAddressAction(_state: AddressState, formData: FormData): Promise<AddressState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Please sign in again." };

  const values = Object.fromEntries(formData);
  const result = addressSchema.safeParse({ ...values, isDefault: formData.get("isDefault") === "on" });
  if (!result.success) {
    return { message: "Check the highlighted fields.", errors: result.error.flatten().fieldErrors };
  }

  const { id, ...input } = result.data;
  try {
    if (id) {
      await updateAddress(id, user.id, input);
    } else {
      await createAddress(user.id, input);
    }
    revalidatePath("/account/addresses");
  } catch (error) {
    return { message: error instanceof Error ? error.message : "Could not save the address." };
  }
  redirect("/account/addresses");
}

export async function deleteAddressAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const id = formData.get("id");
  if (typeof id === "string") await deleteAddress(id, user.id);
  revalidatePath("/account/addresses");
}

export async function setDefaultAddressAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const id = formData.get("id");
  if (typeof id === "string") await setDefaultAddress(id, user.id);
  revalidatePath("/account/addresses");
}
