import type { Metadata } from "next";
import { Archivo, Cairo } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import "./pharmez-styles.css";
import { AppProviders } from "@/providers/AppProviders";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Pharmez | Verified Pharmacy Care & Delivery",
  description:
    "Order prescription and OTC medicines from licensed pharmacies with pharmacist chat, batch tracking, and fast delivery.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const locale = cookieStore.get("pharmez_locale")?.value === "ar" ? "ar" : "en";
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${archivo.variable} ${cairo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full bg-white text-slate-900 flex flex-col"
        suppressHydrationWarning
      >
        <AppProviders initialLocale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
