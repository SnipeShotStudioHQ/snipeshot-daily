import { redis } from '@devvit/web/server';
import type { Mark } from '../../shared/api';

export const DIGITS = 4;
export const MAX_ATTEMPTS = 6;
export const MIN_DIGIT = 1;
export const MAX_DIGIT = 6;

export type PlayState = {
  guesses: string[];
  solved: boolean;
};

export const todayKey = (now = new Date()): string =>
  now.toISOString().slice(0, 10);

const hash = (value: string): number => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** Deterministic code for a given day: same for every player, unique digits. */
const buildTarget = (date: string): number[] => {
  let seed = hash(`snipeshot:${date}`);
  const digits: number[] = [];
  while (digits.length < DIGITS) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const candidate = MIN_DIGIT + (seed % (MAX_DIGIT - MIN_DIGIT + 1));
    if (!digits.includes(candidate)) digits.push(candidate);
  }
  return digits;
};

export const getTarget = async (date: string): Promise<number[]> => {
  const key = `daily:${date}:target`;
  const cached = await redis.get(key);
  if (cached && cached.length === DIGITS) {
    return cached.split('').map((d) => Number(d));
  }
  const target = buildTarget(date);
  await redis.set(key, target.join(''));
  return target;
};

export const scoreGuess = (target: number[], guess: string): Mark[] =>
  guess.split('').map((raw, index) => {
    const digit = Number(raw);
    if (digit === target[index]) return 'hit';
    if (target.includes(digit)) return 'near';
    return 'miss';
  });

export const isValidGuess = (guess: string): boolean => {
  if (!new RegExp(`^[${MIN_DIGIT}-${MAX_DIGIT}]{${DIGITS}}$`).test(guess)) {
    return false;
  }
  return new Set(guess.split('')).size === DIGITS;
};

export const stateKey = (date: string, username: string): string =>
  `play:${date}:${username}`;

export const readState = async (
  date: string,
  username: string
): Promise<PlayState> => {
  const raw = await redis.get(stateKey(date, username));
  if (!raw) return { guesses: [], solved: false };
  try {
    const parsed = JSON.parse(raw) as PlayState;
    if (Array.isArray(parsed.guesses)) {
      return { guesses: parsed.guesses, solved: Boolean(parsed.solved) };
    }
  } catch {
    // fall through to a clean state
  }
  return { guesses: [], solved: false };
};

export const writeState = async (
  date: string,
  username: string,
  state: PlayState
): Promise<void> => {
  await redis.set(stateKey(date, username), JSON.stringify(state));
};

export const solvedToday = async (date: string): Promise<number> => {
  const value = await redis.get(`daily:${date}:solved`);
  return value ? Number(value) : 0;
};

export const markSolved = async (date: string): Promise<void> => {
  await redis.incrBy(`daily:${date}:solved`, 1);
};
