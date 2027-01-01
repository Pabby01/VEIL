/* eslint-disable */
// @ts-nocheck
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client";

import FooterBg from "@/components/originkit/ui/footer-05/footer-bg";
import Wordmark from "@/components/originkit/ui/footer-05/wordmark";
import { veilBrand } from "@veil/ui";
import Link from "next/link";

const cols = [
  {
    label: "Product",
    links: [
      { label: "Web App", href: "/app", external: false },
      { label: "Groups", href: "/groups", external: false },
      { label: "Requests", href: "/requests", external: false },
      { label: "Activity", href: "/activity", external: false },
      { label: "Settings", href: "/settings", external: false },
    ],
  },
  {
    label: "Platform",
    links: [
      { label: "Privacy model", href: "/privacy", external: false },
      { label: "How VEIL works", href: "/how-it-works", external: false },
      { label: "Shared pools", href: "/shared-pools", external: false },
      { label: "AnomaPay docs", href: "https://docs.anoma.net/anoma-pay-introduction", external: true },
    ],
  },
  {
    label: "Ecosystem",
    links: [
      { label: "VEIL repository", href: "https://github.com/Pabby01/VEIL", external: true },
      { label: "Anoma SDK", href: "https://github.com/anoma/anoma-app-sdk", external: true },
      { label: "AnomaPay", href: "https://anomapay.app/", external: true },
    ],
  },
] as const;

export default function VaneFooter() {
  return (
    <footer className="vfoot" aria-label="Site footer">
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Inter:wght@400;600&display=swap"
      />
      <FooterBg />
      <div className="vfoot-wrap">
        <div className="vfoot-top">
          <div>
            <Link className="vfoot-brand" href="/" aria-label="VEIL home">
              <span className="vfoot-brand-mark" aria-hidden="true">V</span>
              <span>{veilBrand.name}</span>
            </Link>
            <p className="vfoot-pitch">
              {veilBrand.tagline} {veilBrand.subTagline}. Split bills, invite via WhatsApp, and send
              shielded payments without exposing personal finances.
            </p>
            <ul className="vfoot-social">
              <li>
                <a href="https://github.com/Pabby01/VEIL" target="_blank" rel="noreferrer" aria-label="VEIL on GitHub">
                  GitHub
                </a>
              </li>
              <li>
                <a href="https://x.com/anoma" target="_blank" rel="noreferrer" aria-label="Anoma on X">
                  X
                </a>
              </li>
              <li>
                <a href="https://docs.anoma.net/anoma-pay-introduction" target="_blank" rel="noreferrer" aria-label="AnomaPay documentation">
                  Docs
                </a>
              </li>
            </ul>
          </div>
          <nav className="vfoot-cols" aria-label="Footer">
            {cols.map((col) => (
              <ul key={col.label} aria-label={col.label}>
                <li className="vfoot-col-title">{col.label}</li>
                {col.links.map((item) => (
                  <li key={item.label}>
                    {item.external ? (
                      <a href={item.href} target="_blank" rel="noreferrer">
                        {item.label}
                      </a>
                    ) : (
                      <Link href={item.href}>{item.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            ))}
          </nav>
        </div>
        <div className="vfoot-stage" aria-hidden="true">
          <Wordmark />
          <div className="vfoot-guides">
            <div className="h" />
            <span className="tick" style={{ left: 0, top: "6%" }} />
            <span className="tick" style={{ left: "100%", top: "6%" }} />
            <span className="lbl" style={{ left: 4, top: "calc(6% - 18px)" }}>SHIELDED · ANOMA</span>
          </div>
        </div>
        <div className="vfoot-bottom">
          <span>© 2026 {veilBrand.name}. Protected by Anoma Privacy.</span>
          <nav aria-label="Footer utility links">
            <Link href="/app">Web App</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/settings">Security</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
