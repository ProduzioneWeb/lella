import type { Metadata } from "next";
import "./globals.css";
import "./design-tokens.css";
import "./master-reference.css";
import "./marketing-interactions.css";
import "./comfortable-sections.css";
import "./passport.css";
import "./design-refinement.css";
import "./card-fan.css";
import "./community-components.css";
import "./phone-scroll.css";
import "./sunset-hero.css";

export const metadata: Metadata = {
  title: "Lella — Meno cose da fare. Più vita.",
  description:
    "Un pensiero in meno. Lella è l’assistente AI personale e professionale in sviluppo, pensata per cercare, confrontare e agire online con te.",
  openGraph: {
    title: "Lella — Meno cose da fare. Più vita.",
    description:
      "La tua vita. Il tuo lavoro. Più leggeri. Scopri il progetto Lella.",
    locale: "it_IT",
    type: "website",
  },
  robots: {
    index: process.env.SITE_LAUNCH_APPROVED === "true",
    follow: process.env.SITE_LAUNCH_APPROVED === "true",
  },
};
const themeScript = `(function(){try{var t=localStorage.getItem('lella-theme-v2');document.documentElement.dataset.theme=t==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}})()`;
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="it" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
