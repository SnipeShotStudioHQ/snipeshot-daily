# Snipe Shot Daily

A daily precision puzzle for Reddit, built by Snipe Shot Studio with the Reddit Developer Platform (Devvit).

## What it is

Every day there is one hidden four-digit code. Each digit is between 1 and 6 and no digit repeats. You get six shots to crack it.

After each shot you learn how close you were, digit by digit:

- Green: right digit, right slot.
- Amber: right digit, wrong slot.
- Grey: that digit is not in the code.

The game ends when you crack the code or run out of shots. Then you can copy a small emoji grid of your run and post it in the comments. A new code drops at midnight UTC.

## Why it is built this way

- The code is generated and stored on the server, and every guess is scored on the server, so the answer never ships to the browser.
- The code for a given day is the same for every player, which is what makes the daily share grid worth comparing.
- No music, no lyrics, no religious content. All art is CSS, so the studio owns every asset.

## How it works

- `src/server/core/daily.ts` builds the day's code from a date seed, keeps it in Redis, scores guesses, and stores each player's run.
- `src/server/routes/api.ts` serves `GET /api/daily` and `POST /api/guess`. The server rejects invalid codes, repeat guesses, guesses after the run is over, and extra shots.
- `src/client/splash.tsx` is the inline card in the feed. `src/client/game.tsx` is the expanded game: keypad, shot grid, share button.
- `devvit.json` wires the entrypoints, the moderator menu action that creates the daily post, and the install trigger.

## Run it locally

```
npm install
npm run build
npx devvit upload
npx devvit install <your-test-subreddit>
```

`npx devvit playtest <subreddit>` gives you a live reload loop.

## Built for

The Reddit "Game of the Day" hackathon (2026). Everything in this repo was written for that submission.
