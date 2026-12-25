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
