import { Hono } from 'hono';
import { reddit } from '@devvit/web/server';
import type {
  DailyResponse,
  ErrorResponse,
  GuessRequest,
} from '../../shared/api';
import {
  DIGITS,
  MAX_ATTEMPTS,
  MAX_DIGIT,
  MIN_DIGIT,
  getTarget,
  isValidGuess,
  markSolved,
  readState,
  scoreGuess,
  solvedToday,
  todayKey,
  writeState,
} from '../core/daily';

export const api = new Hono();

const currentUser = async (): Promise<string> => {
  const username = await reddit.getCurrentUsername();
  return username ?? 'anonymous';
};

const buildResponse = async (username: string): Promise<DailyResponse> => {
  const date = todayKey();
  const state = await readState(date, username);
  const target = await getTarget(date);
  const guesses = state.guesses.map((guess) => ({
    guess,
    marks: scoreGuess(target, guess),
  }));
  return {
    type: 'daily',
    date,
    digits: DIGITS,
    maxAttempts: MAX_ATTEMPTS,
    minDigit: MIN_DIGIT,
    maxDigit: MAX_DIGIT,
    guesses,
    solved: state.solved,
    attemptsLeft: Math.max(MAX_ATTEMPTS - state.guesses.length, 0),
    solvedToday: await solvedToday(date),
    username,
    ...(state.guesses.length >= MAX_ATTEMPTS && !state.solved
      ? { reveal: target.join('') }
      : {}),
  };
};

api.get('/daily', async (c) => {
  try {
    return c.json<DailyResponse>(await buildResponse(await currentUser()));
  } catch (error) {
    console.error('Daily load failed:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Could not load today\'s code' },
      500
    );
  }
});

api.post('/guess', async (c) => {
  const username = await currentUser();
  const date = todayKey();
  const body = await c.req.json<GuessRequest>().catch(() => ({ guess: '' }));
  const guess = String(body.guess ?? '').trim();

  if (!isValidGuess(guess)) {
    return c.json<ErrorResponse>(
      { status: 'error', message: `Enter ${DIGITS} different digits, 1 to 6` },
      400
    );
  }

  const state = await readState(date, username);
  if (state.solved) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'You already cracked today\'s code' },
      400
    );
  }
  if (state.guesses.length >= MAX_ATTEMPTS) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'No shots left today' },
      400
    );
  }
  if (state.guesses.includes(guess)) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'You already fired that code' },
      400
    );
  }

  const target = await getTarget(date);
  const marks = scoreGuess(target, guess);
  const solved = marks.every((mark) => mark === 'hit');

  const nextState = {
    guesses: [...state.guesses, guess],
    solved,
  };
  await writeState(date, username, nextState);
  if (solved) {
    await markSolved(date);
  }

  return c.json<DailyResponse>(await buildResponse(username));
});
