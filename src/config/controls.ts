export const CONTROL_ACTIONS = [
  'moveLeft',
  'moveRight',
  'lightAttack',
  'heavyAttack',
  'dodge',
  'guardMiddle',
  'guardUpper',
  'pause',
] as const;

export type ControlAction = (typeof CONTROL_ACTIONS)[number];
export type ControlBindings = Record<ControlAction, string>;

export const DEFAULT_CONTROLS: ControlBindings = {
  moveLeft: 'A',
  moveRight: 'D',
  lightAttack: 'J',
  heavyAttack: 'K',
  dodge: 'SPACE',
  guardMiddle: 'L',
  guardUpper: 'I',
  pause: 'ESC',
};

export const VERSUS_CONTROL_ACTIONS = [
  'p1Left',
  'p1Right',
  'p1Jump',
  'p1Hit',
  'p1Skill',
  'p1Ult',
  'p2Left',
  'p2Right',
  'p2Jump',
  'p2Hit',
  'p2Skill',
  'p2Ult',
] as const;

export type VersusControlAction = (typeof VERSUS_CONTROL_ACTIONS)[number];
export type VersusControlBindings = Record<VersusControlAction, string>;

export const DEFAULT_VERSUS_CONTROLS: VersusControlBindings = {
  p1Left: 'A',
  p1Right: 'D',
  p1Jump: 'W',
  p1Hit: 'F',
  p1Skill: 'G',
  p1Ult: 'H',
  p2Left: 'LEFT',
  p2Right: 'RIGHT',
  p2Jump: 'UP',
  p2Hit: 'J',
  p2Skill: 'K',
  p2Ult: 'L',
};

const NAMED_KEYS = new Set([
  'SPACE',
  'ESC',
  'LEFT',
  'RIGHT',
  'UP',
  'DOWN',
  'TAB',
  'ENTER',
]);

export function normalizeBinding(value: string): string | undefined {
  const key = value.trim().toUpperCase();
  if (/^[A-Z0-9]$/.test(key) || NAMED_KEYS.has(key)) return key;
  return undefined;
}

export function isValidBindings(value: unknown): value is ControlBindings {
  if (!value || typeof value !== 'object') return false;
  const bindings = value as Partial<Record<ControlAction, unknown>>;
  const normalized: string[] = [];

  for (const action of CONTROL_ACTIONS) {
    if (typeof bindings[action] !== 'string') return false;
    const key = normalizeBinding(bindings[action]);
    if (!key || normalized.includes(key)) return false;
    normalized.push(key);
  }

  return true;
}

export function isValidVersusBindings(value: unknown): value is VersusControlBindings {
  if (!value || typeof value !== 'object') return false;
  const bindings = value as Partial<Record<VersusControlAction, unknown>>;
  const normalized: string[] = [];

  for (const action of VERSUS_CONTROL_ACTIONS) {
    if (typeof bindings[action] !== 'string') return false;
    const key = normalizeBinding(bindings[action]);
    if (!key || normalized.includes(key)) return false;
    normalized.push(key);
  }

  return true;
}
