import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "OkulÖncesi AI | Öğretmen çalışma alanı",
  description:
    "Okul öncesi öğretmenleri için günlük plan ve etkinlik taslakları.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
