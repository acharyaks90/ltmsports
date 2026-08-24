"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { completeDummyPayment, createRazorpayOrder, verifyRazorpayPayment, type RazorpayOrder } from "@/lib/payments/razorpay";
import { getCart } from "@/lib/store/cart";
import { createGuestOrder } from "@/lib/store/orders";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import { ensureAddressSaved } from "@/lib/store/addresses";

const checkoutSchema = z.object({
  guestName: z.string().trim().min(2, "Enter your full name.").max(100),
  guestEmail: z.email("Enter a valid email address.").max(200),
  guestPhone: z.string().trim().regex(/^[+\d][\d\s-]{7,19}$/, "Enter a valid phone number."),
  addressLine1: z.string().trim().min(5, "Enter your street address.").max(200),
  addressLine2: z.string().trim().max(200),
  city: z.string().trim().min(2, "Enter your city.").max(100),
  state: z.string().trim().min(2, "Enter your state.").max(100),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
});

export type CheckoutDetails = z.infer<typeof checkoutSchema>;

export type CheckoutState = {
  message: string;
  errors?: Record<string, string[]>;
  stage?: "payment";
  checkout?: CheckoutDetails;
  razorpay?: RazorpayOrder;
};

export async function checkoutAction(_state: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const result = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!result.success) {
    return { message: "Check the highlighted fields.", errors: result.error.flatten().fieldErrors };
  }

  const session = await getCurrentAnonymousSession();
  if (!session) return { message: "Your cart session has expired." };

  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/checkout");

  if (formData.get("phase") === "payment") {
    const razorpayOrderId = formData.get("razorpayOrderId")?.toString();
    if (!razorpayOrderId) return { message: "Your payment session expired. Please try again." };

    const payment = completeDummyPayment(razorpayOrderId);
    if (!verifyRazorpayPayment(payment)) return { message: "Payment verification failed. Please try again." };

    let publicToken: string;
    try {
      publicToken = (await createGuestOrder(session.id, result.data, user.id, payment)).publicToken;
    } catch (error) {
      return { message: error instanceof Error ? error.message : "Could not place the order." };
    }
    await ensureAddressSaved(user.id, {
      fullName: result.data.guestName,
      phone: result.data.guestPhone,
      addressLine1: result.data.addressLine1,
      addressLine2: result.data.addressLine2,
      city: result.data.city,
      state: result.data.state,
      postalCode: result.data.postalCode,
    });
    redirect(`/orders/${publicToken}`);
  }

  const cart = await getCart(session.id);
  if (!cart?.items.length) return { message: "Your cart is empty." };

  const razorpay = createRazorpayOrder({ amount: cart.total, receipt: session.id });
  return { message: "", stage: "payment", checkout: result.data, razorpay };
}
