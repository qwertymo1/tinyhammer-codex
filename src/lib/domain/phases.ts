export type PhaseId =
  | 'priority'
  | 'leader'
  | 'movement'
  | 'charge'
  | 'command'
  | 'shooting'
  | 'combat'
  | 'reinforcement'
  | 'resolution';

export interface Phase {
  id: PhaseId;
  name: string;
  /** Stat added to the Priority die for activation order, or null. */
  stat: 'ld' | 'cmd' | 'int' | null;
  order: 'asc' | 'desc' | null;
  /** Key actions, from the v2 Game Turn table. */
  summary: string;
}

export const PHASES: Phase[] = [
  { id: 'priority', name: 'Priority', stat: null, order: null, summary: 'Determine Priority Die for the turn; Broken units may declare Regroup.' },
  { id: 'leader', name: 'Leader', stat: 'ld', order: 'asc', summary: '+1 Stratagem Point per player; +1 Warp Charge per Mastery Level; Leader abilities.' },
  { id: 'movement', name: 'Movement', stat: 'ld', order: 'asc', summary: 'Move, Advance, Pile In, Fall Back, or Remain Stationary; embark/disembark.' },
  { id: 'charge', name: 'Charge', stat: 'int', order: 'asc', summary: 'Lowest declares; highest rolls. Declare charges, resolve 2D6 (drop lowest, min 2) distance, immediate Combat Action.' },
  { id: 'command', name: 'Command', stat: 'cmd', order: 'asc', summary: 'Placeholder for army-specific abilities meant to be used after movement.' },
  { id: 'shooting', name: 'Shooting', stat: 'cmd', order: 'desc', summary: 'Ranged weapon attacks; choose Primary (and optional Secondary) targets.' },
  { id: 'combat', name: 'Combat', stat: 'int', order: 'desc', summary: 'Engaged units that did not charge make melee attacks.' },
  { id: 'reinforcement', name: 'Reinforcement', stat: null, order: null, summary: 'Units arrive from Strategic Reserves on 1D10 6+ (auto-arrive next turn if failed).' },
  { id: 'resolution', name: 'Resolution', stat: null, order: null, summary: 'Remove 1 Suppressed (all if Regrouped), test remaining Suppression/Rattled tokens.' },
];

export const phaseById = (id: PhaseId): Phase => PHASES.find((p) => p.id === id)!;
