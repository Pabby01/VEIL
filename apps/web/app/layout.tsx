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
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <WebAppProvider>{children}</WebAppProvider>
      </body>
    </html>
  );
}
