export type ScreenState = 'title' | 'playing' | 'gameover';

export type LightningPhase = 'none' | 'intro' | 'active' | 'won' | 'lost';

export interface LightningQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export type QuestionCategory =
  | '10s TECH & APPS'
  | '10s MEMES & VIRAL'
  | '10s MUSIC'
  | '10s MOVIES'
  | '10s ACTORS'
  | '10s TV & STREAMING'
  | '10s GAMES'
  | '10s SPORTS'
  | '10s SCIENCE & WORLD'
  | 'AUDIO CHALLENGE';

export type AudioClipId =
  | 'stomp_clap_indie'
  | 'marimba_smartphone_tone'
  | 'app_notification_chime'
  | 'trap_hi_hat_loop'
  | 'battle_royale_lobby'
  | 'bedroom_pop_chorus'
  | 'sandbox_block_chime'
  | 'edm_festival_drop'
  | 'tropical_house_pluck'
  | 'dubstep_wobble_bass';

export interface TriviaQuestion {
  id: string;
  category: QuestionCategory;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  fact: string;
  audioClip?: AudioClipId;
  timeLimitSec: number;
}

export type HostMood = 'cool' | 'happy' | 'shocked';

export type HostAnimState = 'idle' | 'celebrate' | 'wince';

export interface RunStats {
  score: number;
  highScore: number;
  streak: number;
  bestStreak: number;
  multiplier: number;
  streakBank: number;
  correctCount: number;
  wrongCount: number;
  questionIndex: number;
  totalQuestions: number;
  timeLeft: number;
  timeLimit: number;
  isAudioRound: boolean;
}

export interface ArcadeScoreEntry {
  initials: string;
  score: number;
  doubled?: boolean;
}

export interface PersistedRecords {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  gamesPlayed: number;
  leaderboard: ArcadeScoreEntry[];
}

export interface GamePublicState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  bestStreak: number;
  multiplier: number;
  streakBank: number;
  questionIndex: number;
  totalQuestions: number;
  timeLeft: number;
  isAudioRound: boolean;
  isLightningRound: boolean;
  lightningPhase: LightningPhase;
  lightningCorrect: number;
  lightningTarget: number;
  lightningTimeLeft: number;
  lightningDoubled: boolean;
  muted: boolean;
  player: {
    mood: HostMood;
    hostAnimState: HostAnimState;
    hostFrame: number;
    correctCount: number;
    wrongCount: number;
  };
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  answer(optionIndex: number): void;
  replayAudio(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
