import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AIRE-Bee | AI Research & Education Lab",
  description: "Meet AIRE-Bee, your nerdy AI companion exploring Dr. Fatima T. Zahra's research in child psychology, AI in education, and socially just interventions for children.",
  keywords: ["AIRELab", "AI in Education", "Child Psychology", "Dr. Fatima Zahra", "Research", "AIRE-Bee"],
  authors: [{ name: "AIRELab" }],
  icons: {
    icon: "/images/bee-icon.png",
  },
  openGraph: {
    title: "AIRE-Bee | AI Research & Education Lab",
    description: "An interactive AI companion showcasing research in child psychology and education",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground transition-colors duration-300`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
