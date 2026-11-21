import "./globals.css";
import type { ReactNode } from "react";
import { Tajawal } from "next/font/google";
import { FormEnter } from "../lib/form-enter";
import { LanguageProvider } from "../lib/i18n";

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata = {
  title: "Cafe Flow",
  description: "Menus and table orders for cafes and restaurants",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={tajawal.variable} suppressHydrationWarning>
      <body>
        <LanguageProvider>
          <FormEnter />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
