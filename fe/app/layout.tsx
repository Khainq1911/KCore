import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/provider/AuthProvider";
import QueryProvider from "@/components/provider/QueryProvider";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { ConfigProvider, App } from "antd";
import { antdTheme } from "@/lib/antd-theme";
import { CursorFollower } from "@/components/common/CursorFollower";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KhaiOS — Trợ lý cuộc sống cá nhân",
  description: "Quản lý tài chính, thời gian, công việc và lịch cá nhân trong một nơi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AntdRegistry>
          <ConfigProvider theme={antdTheme}>
            <App>
              <CursorFollower />
              <QueryProvider>
                <AuthProvider>{children}</AuthProvider>
              </QueryProvider>
            </App>
          </ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
