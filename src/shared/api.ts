export type Mark = 'hit' | 'near' | 'miss';

export type GuessRow = {
  guess: string;
  marks: Mark[];
};

export type DailyResponse = {
  type: 'daily';
  date: string;
  digits: number;
  maxAttempts: number;
  minDigit: number;
  maxDigit: number;
  guesses: GuessRow[];
  solved: boolean;
  attemptsLeft: number;
  solvedToday: number;
  username: string;
  reveal?: string;
};

export type GuessRequest = {
  guess: string;
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};
