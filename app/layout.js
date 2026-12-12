import Link from "next/link";
import { Fraunces, Space_Grotesk } from "next/font/google";
import { GAME_NAME, GAME_DESCRIPTION, FOOTER_TEXT } from "@/lib/config";
import Image from "next/image";
import "./globals.css";

const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const body = Space_Grotesk({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  title: GAME_NAME,
  description: GAME_DESCRIPTION,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <header className="site-header">
          <Link href="/" className="logo">
            {GAME_NAME}
          </Link>
          <Link href="/daily" className="header-link">
            Daily challenge
          </Link>
        </header>
        <main className="site-main">{children}</main>
        <footer className="site-footer">
          <span>{FOOTER_TEXT}</span>
          <a href="https://www.deezer.com" className="deezer-credit" target="_blank" rel="noopener noreferrer">
            <span>Music data from Deezer</span>
            <Image src="/deezer-heart.png" alt="Deezer" width={20} height={20} />
          </a>
        </footer>
      </body>
    </html>
  );
}
