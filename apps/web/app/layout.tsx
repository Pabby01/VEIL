import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WebAppProvider } from "../components/WebAppProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "VEIL — Private money. Shared experiences.",
  description: "Privacy-first social payments powered by AnomaPay on BNB Smart Chain.",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem("veil-color-scheme");
    var scheme = stored === "light" || stored === "dark" ? stored : "dark";
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", scheme);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500;700&family=Outfit:wght@500;600;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <WebAppProvider>{children}</WebAppProvider>
      </body>
    </html>
  );
}
