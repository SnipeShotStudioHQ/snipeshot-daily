import './index.css';

import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { DailyResponse, ErrorResponse, Mark } from '../shared/api';

const markClass: Record<Mark, string> = {
  hit: 'bg-emerald-500 text-white border-emerald-600',
  near: 'bg-amber-400 text-gray-900 border-amber-500',
  miss: 'bg-gray-300 text-gray-600 border-gray-400 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600',
};

const markDot: Record<Mark, string> = {
  hit: 'bg-emerald-500',
  near: 'bg-amber-400',
  miss: 'bg-gray-300 dark:bg-gray-600',
};

const keypad = [1, 2, 3, 4, 5, 6];

export const App = () => {
  const [state, setState] = useState<DailyResponse | null>(null);
  const [entry, setEntry] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/daily');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setState((await res.json()) as DailyResponse);
    } catch (err) {
      console.error('Failed to load daily', err);
      setMessage('Could not load today\'s code. Try again in a moment.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const press = (digit: number) => {
    setMessage('');
    if (!state || entry.length >= state.digits) return;
    if (entry.includes(String(digit))) return;
    setEntry(entry + String(digit));
  };

  const backspace = () => {
    setMessage('');
    setEntry(entry.slice(0, -1));
  };

  const fire = async () => {
    if (!state || busy) return;
    if (entry.length !== state.digits) {
      setMessage(`Pick ${state.digits} digits first`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guess: entry }),
      });
      if (!res.ok) {
        const err = (await res.json()) as ErrorResponse;
        setMessage(err.message ?? 'That shot did not register');
      } else {
        const data = (await res.json()) as DailyResponse;
        setState(data);
        setEntry('');
      }
    } catch (err) {
      console.error('Guess failed', err);
      setMessage('Network hiccup. Try that shot again.');
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!state) return;
    const header = `Snipe Shot Daily ${state.date}`;
    const body = state.guesses
      .map((row) => row.marks.map((mark) => (mark === 'hit' ? '\u{1F7E9}' : mark === 'near' ? '\u{1F7E8}' : '\u2B1C')).join(''))
      .join('\n');
    const score = state.solved
      ? `${state.guesses.length}/${state.maxAttempts} shots`
      : `missed in ${state.maxAttempts}`;
    const text = `${header}\n${body}\n${score}\nr/SnipeShotDaily`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage('Copy failed. Select the grid and copy it by hand.');
    }
  };

  const attemptsLeft = state?.attemptsLeft ?? 0;
  const over = Boolean(state && (state.solved || attemptsLeft === 0));

  return (
    <div className="flex min-h-screen flex-col items-center gap-5 bg-white px-4 py-6 dark:bg-gray-900">
      <header className="text-center">
        <h1 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">
          SNIPE SHOT DAILY
        </h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
          {state ? `${state.date} \u00b7 ${attemptsLeft} of ${state.maxAttempts} shots left` : 'Loading today\u2019s code\u2026'}
        </p>
      </header>

      <div className="flex flex-col gap-2">
        {state?.guesses.map((row, rowIndex) => (
          <div key={`${row.guess}-${rowIndex}`} className="flex gap-2">
            {row.guess.split('').map((digit, index) => (
              <span
                key={`${rowIndex}-${index}`}
                className={`flex h-12 w-12 items-center justify-center rounded-lg border-2 text-xl font-bold ${markClass[row.marks[index] ?? 'miss']}`}
              >
                {digit}
              </span>
            ))}
          </div>
        ))}
        {!over && state ? (
          <div className="flex gap-2">
            {Array.from({ length: state.digits }).map((_, index) => (
              <span
                key={index}
                className="flex h-12 w-12 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-xl font-bold text-gray-900 dark:border-gray-600 dark:text-white"
              >
                {entry[index] ?? ''}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {!over ? (
        <div className="flex flex-col items-center gap-3">
          <div className="grid grid-cols-3 gap-2">
            {keypad.map((digit) => (
              <button
                key={digit}
                onClick={() => press(digit)}
                className="h-12 w-14 cursor-pointer rounded-lg bg-gray-100 text-lg font-bold text-gray-900 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
              >
                {digit}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={backspace}
              className="h-11 cursor-pointer rounded-lg px-4 text-sm font-semibold text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
            >
              Undo
            </button>
            <button
              onClick={() => void fire()}
              disabled={busy}
              className="h-11 cursor-pointer rounded-lg bg-[#d93900] px-6 text-sm font-bold text-white transition-colors hover:bg-[#c23300] disabled:opacity-60"
            >
              {busy ? 'Firing\u2026' : 'Fire'}
            </button>
          </div>
        </div>
      ) : null}

      {state?.solved ? (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-emerald-50 px-5 py-4 text-center dark:bg-emerald-900/30">
          <p className="text-base font-bold text-emerald-800 dark:text-emerald-200">
            Code cracked in {state.guesses.length} {state.guesses.length === 1 ? 'shot' : 'shots'}
          </p>
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            {state.solvedToday} snipers cracked it today
          </p>
          <button
            onClick={() => void share()}
            className="mt-1 h-10 cursor-pointer rounded-lg bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            {copied ? 'Copied' : 'Share result'}
          </button>
        </div>
      ) : null}

      {state && !state.solved && attemptsLeft === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl bg-gray-100 px-5 py-4 text-center dark:bg-gray-800">
          <p className="text-base font-bold text-gray-900 dark:text-white">
            Out of shots. Today&rsquo;s code was {state.reveal ?? 'hidden'}
          </p>
          <button
            onClick={() => void share()}
            className="mt-1 h-10 cursor-pointer rounded-lg bg-gray-700 px-5 text-sm font-bold text-white hover:bg-gray-800"
          >
            {copied ? 'Copied' : 'Share result'}
          </button>
        </div>
      ) : null}

      {message ? (
        <p className="text-sm font-semibold text-[#d93900]">{message}</p>
      ) : null}

      <p className="mt-auto max-w-sm text-center text-xs leading-relaxed text-gray-500 dark:text-gray-400">
        Four digits, each 1 to 6, no repeats. Green: right digit, right slot.
        Amber: right digit, wrong slot. A new code every day at midnight UTC.
        {state ? ` ${state.guesses.length ? '' : ''}` : ''}
      </p>
      <div className="flex gap-3 text-[0.75em] text-gray-500 dark:text-gray-400">
        {state?.guesses.length ? (
          <span className="flex items-center gap-1">
            {(['hit', 'near', 'miss'] as Mark[]).map((mark) => (
              <span key={mark} className={`h-2.5 w-2.5 rounded-full ${markDot[mark]}`} />
            ))}
          </span>
        ) : null}
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
