// Tryout eligibility — players outside the OWC rank range (or flagged 4fun)
// are grayed out on the site and excluded from the ranking calculation.

export const RANK_CAP = 10000;

// A player is "out of range" when they have no global rank (unranked) or their
// rank is worse than the OWC cap (#10,000).
export const isOutOfRange = (rank) =>
  rank == null || rank === "" || Number(rank) > RANK_CAP;

// Excluded from display + calc: flagged 4fun by an admin OR outside the range.
export const isExcluded = (p) =>
  !!(p && (p.fourfun || isOutOfRange(p.global_rank)));