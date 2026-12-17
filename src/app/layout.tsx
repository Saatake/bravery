import type { Metadata } from "next";
import { Cinzel, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Bravery · Arena Roulette",
  description:
    "Bravery — sorteador ao vivo de campeões para o modo Arena de League of Legends com salas por código, rerolls, desafios e banlist.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${cinzel.variable} ${jakarta.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#060911] text-[#F0E6D2] font-sans selection:bg-[#C8AA6E]/30 selection:text-[#F0E6D2]">
        {children}
      </body>
    </html>
  );
}
