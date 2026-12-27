// The two legal stops for a visible seam are the end of the preceding
// chapter and the beginning of the next. Both account for the fixed header.
export function chapterLanding(start: number, position: number, direction: number, upper: number, lower: number) {
  // A short wheel tick or arrow press from a resting slide should make
  // progress. A reversal before release should return to the original slide.
  if (start >= upper - 1 && start <= lower + 1 && Math.abs(position - start) >= 24) {
    return direction > 0 ? lower : upper;
  }
  // Momentum that has already crossed a slide should not skip another one.
  const middle = (upper + lower) / 2;
  return position > middle || (position === middle && direction > 0) ? lower : upper;
}
