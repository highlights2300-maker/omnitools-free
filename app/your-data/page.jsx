import StaticPageShell from "../components/StaticPageShell";
import YourDataClient from "./YourDataClient";

export const dynamic = "force-static";
export const metadata = {
  title: "Your data on this device — QuickZeta",
  description: "See, export, import or delete the few things QuickZeta remembers in your browser.",
  alternates: { canonical: "https://quickzeta.com/your-data" },
  robots: { index: false, follow: true },
};

export default function YourDataPage() {
  return (
    <StaticPageShell eyebrow="Privacy" title="Your data on this device">
      <YourDataClient />
    </StaticPageShell>
  );
}
