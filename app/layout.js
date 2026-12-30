import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import ServiceWorkerRegister from "./components/ServiceWorkerRegister";
import NetworkTrustWidget from "./components/NetworkTrustWidget";
import LabelLinker from "./components/LabelLinker";
import ConsentBanner from "./components/ConsentBanner";
import AdBoundaryGuard from "./components/AdBoundaryGuard";
import { HOME_IMAGE, socialMeta } from "./lib/site-meta";

export const metadata = {
  metadataBase: new URL("https://quickzeta.com"),
  // Self-referencing canonical for any page that doesn't declare its own
  // (the homepage is a client component and can't export metadata itself).
  // Pages that set their own alternates.canonical override this.
  alternates: { canonical: "./" },
  title: "QuickZeta — Free Online Tools, No Uploads, No Logins",
  description:
    "45 free document, image and business tools that run in your browser. No accounts, no file uploads, no daily limits, no watermarks.",
  keywords: [
    "free online tools",
    "pdf merger",
    "image compressor",
    "invoice generator",
    "background remover",
    "no login tools",
    "client-side tools",
  ],
  ...socialMeta({
    title: "QuickZeta — Free Online Tools, No Uploads, No Logins",
    description:
      "45 free document, image and business tools that run in your browser. Your files are never uploaded.",
    path: "",
    image: HOME_IMAGE.image,
    imageAlt: HOME_IMAGE.imageAlt,
  }),
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fbbf24",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NEXT_PUBLIC_ANALYTICS === "vercel" && <Analytics />}
        <ServiceWorkerRegister />
        <LabelLinker />
        <ConsentBanner />
        <AdBoundaryGuard />
        <NetworkTrustWidget />
      </body>
    </html>
  );
}
