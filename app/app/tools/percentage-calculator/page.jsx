import Link from "next/link";
import { alternatesFor } from "../../lib/i18n/index.mjs";
import ToolPageShell, { FaqBlock } from "../../components/ToolPageShell";
import RelatedTools from "../../components/RelatedTools";
import PercentageCalculatorClient from "./PercentageCalculatorClient";
import { toolSocialMeta } from "../../lib/site-meta";

export const metadata = {
  title: "Free Percentage & Markup Calculator | QuickZeta",
  description:
    "Work out X% of a number, percentage change, discounts, markup and profit margin. Free, no sign up, runs in your browser.",
  keywords: [
    "free percentage calculator online",
    "markup calculator no sign up",
    "percentage change calculator free",
    "discount calculator online",
    "percent of number calculator",
  ],
  alternates: alternatesFor("/tools/percentage-calculator"),
  ...toolSocialMeta({
    slug: "percentage-calculator",
    title: "Free Percentage & Markup Calculator Online — No Sign Up",
    description: "Calculate percentages and markups instantly, in your browser.",
  }),
};

const FAQS = [
  {
    q: "Is this calculator really free, with no sign up?",
    a: "Yes. There's no account and no limit on how many calculations you can run.",
  },
  {
    q: "What's the difference between a percentage and a percentage point?",
    a: "This trips a lot of people up. If an interest rate moves from 5% to 7%, that's a 2 percentage point increase, but a 40% relative increase (2 is 40% of 5). Both statements are true but describe different things — mixing them up is a common source of confusion, especially in financial and statistical reporting.",
  },
  {
    q: "How is markup different from margin?",
    a: "Markup is added on top of cost (a $10 item marked up 50% sells for $15). Margin is the percentage of the selling price that's profit (that same $15 sale with a $10 cost has a 33% margin, not 50%). They're calculated from different bases, which is why the two numbers are never the same for a given price.",
  },
];

export default function PercentageCalculatorPage() {
  return (
    <ToolPageShell
      slug="percentage-calculator"
      description={metadata.description}
      title="Free Percentage & Markup Calculator"
      subtitle="Work out percentages, changes, and markups instantly — no sign up."
      article={
        <>
          <section>
            <h2 className="text-lg font-semibold text-slate-100">
              Percentage math, computed instantly
            </h2>
            <p className="mt-2">
              Working out a discount, a price increase, or a markup by hand is easy to get subtly wrong.
              This tool computes it instantly and accurately, directly in your browser.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-100">Using it</h2>
            <p className="mt-2">
              Five calculators sit on the page, each with its own boxes: X% of a number, X as a percent
              of Y, percentage change between an old and a new value, a price with a percentage taken off
              or added, and markup on a cost (which also shows the profit margin). Type in the one you
              need and read the result as you type.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-100">Common uses</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Working out a discount at checkout, and how much it saves you.</li>
              <li>Calculating a price increase or decrease year over year.</li>
              <li>Setting a markup on a product's cost and checking the margin it leaves.</li>
              <li>Finding what percent one number is of another, such as a score or a share of a budget.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-100">Percentage point versus percentage — a common mix-up</h2>
            <p className="mt-2">
              This distinction trips up a lot of people, including in professional reporting. If a rate
              moves from 5% to 7%, that's genuinely a 2 percentage point increase — but it's also a 40%
              relative increase, since 2 is 40% of the original 5. Both descriptions are accurate; they
              just measure different things, and mixing them up in a sentence can make a change sound far
              bigger or smaller than it actually is.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-100">Markup versus margin</h2>
            <p className="mt-2">
              Markup is calculated on top of cost — a $10 item with a 50% markup sells for $15. Margin is
              calculated as a percentage of the selling price — that same $15 sale, with a $10 cost, has
              roughly a 33% margin, not 50%. The two numbers describe the same sale but from different
              starting points, which is exactly why they're never equal for the same transaction.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-100">Pairs well with</h2>
            <p className="mt-2">
              For splitting a bill instead, the site's{" "}
              <Link href="/tools/tip-calculator" className="text-amber-400 underline underline-offset-2">
                Tip Calculator
              </Link>{" "}
              handles that directly.
            </p>
          </section>

          <FaqBlock items={FAQS} />
          <RelatedTools currentTool="percentage-calculator" />
        </>
      }
    >
      <PercentageCalculatorClient />
    </ToolPageShell>
  );
}
