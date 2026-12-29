/** A whole-string pattern (anchor with ^…$) and the English built from its captured groups. */
export type Pattern = [RegExp, (...groups: string[]) => string];
