import type { SeedScheme } from './seedData.ts';
import { EXTRA_CENTRAL_SCHEMES } from './extraCentralSchemesData.ts';
import { EXTRA_STATE_SCHEMES_PART1 } from './extraStateSchemesPart1.ts';
import { EXTRA_STATE_SCHEMES_PART2 } from './extraStateSchemesPart2.ts';

export const EXTRA_SCHEMES: SeedScheme[] = [
  ...EXTRA_CENTRAL_SCHEMES,
  ...EXTRA_STATE_SCHEMES_PART1,
  ...EXTRA_STATE_SCHEMES_PART2,
];
