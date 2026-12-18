import { resolve } from 'node:path';

/** Root of the frozen data copy the unit tests read (test/fixture/data). Test-only. */
export const FIXTURE_ROOT = resolve(import.meta.dirname, '../../../test/fixture');
