import type { Metadata } from "next";
import { Barlow_Condensed, Inter, JetBrains_Mono } from "next/font/google";

import { CompareProvider } from "@/lib/store/compare-context";
import { CompareTray } from "@/app/components/CompareTray";
import { CompareModal } from "@/app/components/CompareModal";
import { ShoppingAssistant } from "@/app/components/chat/ShoppingAssistant";
import "@/styles/index.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const barlow = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-barlow",
  weight: ["500", "600", "700", "800"],
});
const jetBrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "LTM Sports",
    template: "%s | LTM Sports",
  },
  description: "Sports gear for training, recovery, and the road ahead.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${barlow.variable} ${jetBrains.variable}`}>
        <CompareProvider>
          {children}
          <CompareTray />
          <CompareModal />
          <ShoppingAssistant />
        </CompareProvider>
      </body>
    </html>
  );
}