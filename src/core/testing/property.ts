import * as fc from 'fast-check';

/** Enough to find the edge cases these generators reach, fast enough for every `pnpm test`. */
const NUM_RUNS = 200;

/** Runs a fast-check property; a failure reports the shrunk counterexample, seed and path for replay. */
export function assertProperty<T>(property: fc.Property<T>, numRuns = NUM_RUNS): Promise<void> {
  return fc.assert(property, { numRuns });
}
