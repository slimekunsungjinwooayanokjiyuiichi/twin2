import type { Metadata } from "next";
import { Archivo, Pinyon_Script, Caveat, Courier_Prime } from "next/font/google";
import "./globals.css";
import AmbientWarmth from "@/components/AmbientWarmth";
import { MoodProvider, MoodToggle } from "@/components/Mood";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-archivo",
  display: "swap",
});

const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pinyon",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-caveat",
  display: "swap",
});

const courier = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-courier",
  display: "swap",
});

export const metadata: Metadata = {
  title: "a little love for you",
  description:
    "Send a warm little box to someone you care about this New Year. Packed slowly, sealed with care.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-mood="candlelit"
      suppressHydrationWarning
      className={`${archivo.variable} ${pinyon.variable} ${caveat.variable} ${courier.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("allfy-theme")||localStorage.getItem("allfy-mood");if(t==="candlelit"||t==="daylight"||t==="midnight"||t==="rose"){document.documentElement.dataset.mood=t;}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <MoodProvider>
          <AmbientWarmth />
          <MoodToggle />
          {children}
        </MoodProvider>
      </body>
    </html>
  );
}
