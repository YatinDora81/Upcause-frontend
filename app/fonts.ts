import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { cx } from "@/lib/cx";

/**
 * Spec 00 §2.3 — the two reference `<link>`s, self-hosted.
 *
 * A asks for `Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600`, B for the same
 * without italics. A is the superset, so both surfaces load it and the console simply never
 * uses the italic face.
 *
 * `weight` is omitted on all three on purpose: the design asks for full variable ranges
 * (`100..900`, `100..900`, `300..600`) and the generated types accept only discrete weights or
 * the literal `"variable"` — a range string is a type error. Omitting it loads the whole axis.
 */
const geistSans = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  // `axes` defaults to weight only; optical size has to be asked for by name.
  axes: ["opsz"],
  variable: "--font-newsreader",
});

/**
 * Goes on `<html className>` in both root layouts. The three variable names are the ones
 * `styles/tokens.css` reads in its `@theme inline` block (§4.3).
 */
export const fontVariables: string = cx(
  geistSans.variable,
  geistMono.variable,
  newsreader.variable,
);
