import type { Datasheet } from '../../lib/data/types';

/** Points for the unit at its minimum size with its default wargear (the sheet's header price). */
export const basePoints = (u: Datasheet) => u.models.filter((m) => !m.variantOf).reduce((sum, m) => sum + m.min * m.pts, 0);
