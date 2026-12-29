/** Wind × tide ratings, best first. The key order is the ranking order. */
export const RATINGS = {
  prime: 'Prime',
  workable: 'Workable',
  caution: 'Caution',
  poor: 'Poor conditions',
  toRate: 'To rate',
} as const

export type Rating = keyof typeof RATINGS
export type Matrix = Record<string, { intro: string; rows: Array<{ name: string; cells: Array<{ rating: string; note: string }> }> }>
export type Sea = Record<string, Record<string, string>>
