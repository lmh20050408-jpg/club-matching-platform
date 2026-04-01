import type { Metadata } from "next";
import StoreHydrationGuard from "@/components/StoreHydrationGuard";
import "./globals.css";

export const metadata: Metadata = {
  title: "社团招新智能匹配平台",
  description: "帮助新生高效发现、比较并加入适合自己的社团",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <StoreHydrationGuard>{children}</StoreHydrationGuard>
      </body>
    </html>
  );
}
