import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 py-8 dark:bg-gray-900">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#d93900] text-2xl font-black text-white">
        4
      </div>
      <h1 className="text-2xl font-black tracking-tight text-center text-gray-900 dark:text-white">
        SNIPE SHOT DAILY
      </h1>
      <p className="max-w-sm text-center text-sm leading-relaxed text-gray-600 dark:text-gray-300">
        One code a day. Four digits, each 1 to 6, no repeats. Green means the
        right digit in the right slot, amber means the right digit in the wrong
        slot. Six shots to crack it.
      </p>
      <button
        className="mt-2 flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#d93900] px-6 text-sm font-bold text-white transition-colors hover:bg-[#c23300]"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Take today&rsquo;s shot
      </button>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {context.username ? `Playing as u/${context.username}` : 'Free to play'}
      </p>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
