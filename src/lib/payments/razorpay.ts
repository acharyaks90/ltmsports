import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Dummy/demo gateway: no network calls to Razorpay. Mirrors the real order/payment/
// signature shape so swapping in the actual Razorpay Node SDK later only touches this file.
const KEY_ID = process.env.RAZORPAY_KEY_ID || "rzp_test_dummy";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || "dummy_test_secret_do_not_use_in_prod";

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: "INR";
  keyId: string;
}

export interface PaymentDetails {
  provider: "razorpay";
  orderId: string;
  paymentId: string;
  signature: string;
}

export function createRazorpayOrder({ amount, receipt }: { amount: number; receipt: string }): RazorpayOrder {
  void receipt;
  return {
    id: `order_${randomBytes(12).toString("hex")}`,
    amount,
    currency: "INR",
    keyId: KEY_ID,
  };
}

function computeSignature(orderId: string, paymentId: string) {
  return createHmac("sha256", KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
}

// Simulates the checkout widget's success callback: no card details are collected,
// a payment id is minted locally and signed the same way Razorpay signs a real payment.
export function completeDummyPayment(orderId: string): PaymentDetails {
  const paymentId = `pay_${randomBytes(12).toString("hex")}`;
  return { provider: "razorpay", orderId, paymentId, signature: computeSignature(orderId, paymentId) };
}

export function verifyRazorpayPayment({ orderId, paymentId, signature }: { orderId: string; paymentId: string; signature: string }) {
  const expected = Buffer.from(computeSignature(orderId, paymentId));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
