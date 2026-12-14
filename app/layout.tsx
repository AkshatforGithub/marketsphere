import type { Metadata } from "next";
import Link from "next/link";
import UserSwitcher from "@/components/UserSwitcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketSphere",
  description: "Multi-vendor marketplace demo",
};

const links = [
  ["/", "Shop"],
  ["/cart", "Cart"],
  ["/orders", "Orders"],
  ["/seller", "Seller"],
  ["/admin", "Admin"],
  ["/race", "Race demo"],
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <header className="bg-white border-b">
          <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-4 justify-between">
            <Link href="/" className="font-bold text-lg">MarketSphere</Link>
            <nav className="flex gap-4 text-sm">
              {links.map(([href, label]) => (
                <Link key={href} href={href} className="hover:underline">{label}</Link>
              ))}
            </nav>
            <UserSwitcher />
          </div>
        </header>
        <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
