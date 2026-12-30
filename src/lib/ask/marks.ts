/**
 * Marks that mean a gold layer over another metal: 14K GP, 18KGP, 1/20 12K GF,
 * HGE, RGP, "gold plated", "gold filled", vermeil. The karat in such a mark
 * describes the layer, so it must never be priced as solid gold.
 */
export const PLATED_MARK =
  /\d\s*kt?\.?\s*(gp|gf|gep|ge|hge|rgp)\b|\b(gp|gf|gep|hge|rgp|kgp)\b|plate|filled|vermeil|bonded|overlay|1\s*\/\s*(5|10|20|40)\b/i;
