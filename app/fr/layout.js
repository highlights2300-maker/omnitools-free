import LangEffect from "../components/LangEffect";

export const metadata = {
  openGraph: { locale: "fr_FR", alternateLocale: ["en_US"] },
};

export default function FrenchLayout({ children }) {
  return (
    <div lang="fr">
      <LangEffect lang="fr" />
      {children}
    </div>
  );
}
