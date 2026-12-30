import type { Source } from "@/components/Article";

/*
  Outside sources the pages cite. Each one was opened and read on
  December 29 or 30, 2026, and the note says only what the page itself says.
*/
const s = (name: string, href: string, note?: string): Source => ({ name, href, note });

export const SOURCES = {
  bbb: s(
    "Better Business Bureau, Selling your gold pieces",
    "https://bbb.org/article/news-releases/23336-bbb-tip-selling-gold",
    "get several quotes, keep karats separate, ask for a written itemized offer, watch the scale"
  ),
  ftcGold: s(
    "FTC Jewelry Guides, 16 CFR 23.3",
    "https://www.law.cornell.edu/cfr/text/16/23.3",
    "what gold, gold filled, gold plate and rolled gold plate mean"
  ),
  ftcVermeil: s(
    "FTC Jewelry Guides, 16 CFR 23.4",
    "https://www.law.cornell.edu/cfr/text/16/23.4",
    "vermeil is sterling silver with a gold layer"
  ),
  ftcMarks: s(
    "FTC Jewelry Guides, 16 CFR 23.10",
    "https://www.law.cornell.edu/cfr/text/16/23.10",
    "how quality marks may be used when only part of a piece is gold"
  ),
  stampTolerance: s(
    "National Gold and Silver Stamping Act, 15 U.S.C. 295",
    "https://www.law.cornell.edu/uscode/text/15/295",
    "how close to its stamp a gold piece must be"
  ),
  stampMaker: s(
    "National Gold and Silver Stamping Act, 15 U.S.C. 297",
    "https://www.law.cornell.edu/uscode/text/15/297",
    "a quality mark must come with the maker's name or trademark"
  ),
  coinLaw: s(
    "31 U.S.C. 5112",
    "https://www.law.cornell.edu/uscode/text/31/5112",
    "weights and gold content of modern US gold coins"
  ),
  coinage1837: s(
    "Coinage Act of 1837",
    "https://en.wikisource.org/wiki/United_States_Statutes_at_Large/Volume_5/24th_Congress/2nd_Session/Chapter_3",
    "weights and fineness of the gold eagle, half eagle and quarter eagle"
  ),
  lbma: s(
    "LBMA Gold Price",
    "https://www.lbma.org.uk/prices-and-data/lbma-gold-price",
    "the benchmark and who runs it"
  ),
  nist: s(
    "NIST Special Publication 811, Appendix B.9",
    "https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9",
    "grams in a troy ounce and a pennyweight"
  ),
  ada: s(
    "American Dental Association, Materials for Indirect Restorations",
    "https://www.ada.org/resources/ada-library/oral-health-topics/materials-for-indirect-restorations",
    "the gold content behind high noble, noble and base alloys"
  ),
  irsCollectibles: s(
    "IRS Topic 409",
    "https://www.irs.gov/taxtopics/tc409",
    "gains on collectibles"
  ),
  irsBasis: s("IRS Publication 551", "https://www.irs.gov/publications/p551", "basis of inherited property"),
} as const;
