// Which articles each glossary term and partner-programs hub points to.
export const WHAT_IS = "what-is-a-b2b-partner-program";
export const MDF = "your-guide-to-marketing-development-funds-mdf";
export const DIRECT = "direct-vs.-indirect-sales-best-model-for-b2b-growth";
export const STRATEGY = "building-a-partnership-strategy-in-7-steps";
export const FIND = "the-best-places-to-find-b2b-partners-and-what-most-platforms-get-wrong";
export const DEAL = "deal-registration-how-it-works-for-partner-programs";
export const PORTAL = "how-to-understand-and-boost-your-partner-pipeline-for-business-growth";

const GLOSS: Record<string, string[]> = {
  "market-development-funds-mdf": [MDF, WHAT_IS],
  "mdf-program-management": [MDF, WHAT_IS],
  "co-op-mdf": [MDF, WHAT_IS],
  "co-marketing": [MDF, STRATEGY],
  "deal-registration": [DEAL, WHAT_IS],
  "direct-sales": [DIRECT, WHAT_IS],
  "indirect-sales": [DIRECT, WHAT_IS],
  "channel-sales": [DIRECT, WHAT_IS],
  "channel-partner": [WHAT_IS, DIRECT],
  "partner-recruitment": [FIND, WHAT_IS],
  "partner-discovery": [FIND, WHAT_IS],
  "partner-pipeline": [PORTAL, WHAT_IS],
  "partner-led-growth": [STRATEGY, WHAT_IS],
  "go-to-market-(gtm)-strategy": [STRATEGY, WHAT_IS],
  "strategic-alliance": [STRATEGY, WHAT_IS],
};
export const glossGuides = (slug: string): string[] => GLOSS[slug] ?? [WHAT_IS, STRATEGY];

const HUB: Record<string, string[]> = {
  "deal-registration-programs": [DEAL, WHAT_IS],
  "partner-portal-programs": [WHAT_IS, PORTAL],
  "referral-programs": [WHAT_IS, DIRECT],
  "reseller-programs": [WHAT_IS, DIRECT],
};
export const hubGuides = (slug: string): string[] => HUB[slug] ?? [WHAT_IS, MDF];
