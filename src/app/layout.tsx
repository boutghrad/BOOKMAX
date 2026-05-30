import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

export const metadata: Metadata = {
  title: "BOOKMAX - مكتبة الكتب الإلكترونية",
  description: "مكتبة إلكترونية شاملة للكتب المدفوعة والمجانية - BOOKMAX",
  keywords: ["كتب", "كتب إلكترونية", "BOOKMAX", "مكتبة", "كتب مجانية"],
  icons: {
    icon: "/bookmax-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
