export type Lang = "en" | "he";
export type Bi = { en: string; he: string };
export type Platform = "play" | "appstore";
export type Engine = "ai" | "rules";
export type Sentiment = "positive" | "neutral" | "negative";

export const PAY = ["forced_ads", "pay_to_win", "paywall_level", "aggressive_offers", "prices", "energy_timers", "lost_purchase"] as const;
export const PLAY = ["difficulty_spike", "boring_repetitive", "bugs_crashes", "matchmaking", "content_drought", "other"] as const;
export const COMPLAINTS = [...PAY, ...PLAY] as const;
export type Complaint = (typeof COMPLAINTS)[number];
export type Side = "pay" | "play";
export const sideOf = (c: Complaint): Side => ((PAY as readonly string[]).includes(c) ? "pay" : "play");

/** The four topics people see. Each has one color everywhere on the site. */
export const TOPICS = ["ads", "pay", "bugs", "play"] as const;
export type Topic = (typeof TOPICS)[number];
export const topicOf = (c: Complaint): Topic => (c === "forced_ads" ? "ads" : c === "bugs_crashes" ? "bugs" : sideOf(c));

export type Game = {
  id: string;
  name: string;
  publisher: string;
  icon: string;
  playId: string | null;
  appStoreId: string | null;
  rating: number | null;
  ratingsCount: number | null;
  group: "zynga" | "competitor";
  tags: string[];
};

export type Review = {
  id: string;
  gameId: string;
  platform: Platform;
  date: string;
  score: number;
  text: string;
  version: string | null;
};

export type Classification = {
  reviewId: string;
  sentiment: Sentiment;
  complaints: Complaint[];
  quit_signal: boolean;
  /** Set once a stronger model has checked the leaving mark. */
  quit_checked?: true;
  intensity: 1 | 2 | 3;
  evidence: string;
  engine: Engine;
};

export type Quote = { id: string; text: string; evidence: string; score: number; date: string; version: string | null; platform: Platform; quit: boolean };

export type PainPoint = { complaint: Complaint; side: Side; count: number; share: number; quitCount: number; quitRate: number };

export type TimelinePoint = {
  key: string;
  label: string;
  versions: string[];
  firstSeen: string;
  negatives: number;
  lowConfidence: boolean;
  counts: Partial<Record<Complaint, number>>;
  shares: Partial<Record<Complaint, number>>;
};
export type Timeline = { kind: "version" | "month"; points: TimelinePoint[] };

export type Status = "open" | "partly" | "resolved" | "insufficient";
export type Badge = {
  complaint: Complaint;
  status: Status;
  peak: { label: string; share: number } | null;
  latest: { label: string; share: number } | null;
  baseline: number | null;
};

/** One thing to test: the change, how to know it worked, and what must not get worse. */
export type Idea = { complaint: Complaint; change: Bi; primary: Bi; guardrail: Bi };
export const ACTION_KINDS = ["fix", "test", "check"] as const;
/** One thing the team should do, with the reviews that describe the problem. */
export type Action = { complaint: Complaint; kind: (typeof ACTION_KINDS)[number]; title: Bi; why: Bi; steps: Bi[]; metric: Bi; guardrail: Bi; proof: Quote[] };
export type Plan = { at: string; read: number; actions: Action[] };
export type Judge = { agreement: number; sentiment: number; quit: number; complaints: number; n: number; model: string };

export type Report = {
  gameId: string;
  engine: Engine;
  builtAt: string;
  lastScanAt: string | null;
  counts: { reviews: number; negative: number; quit: number; play: number; appstore: number };
  dateRange: { from: string; to: string };
  top: { complaint: Complaint; count: number; share: number; quotes: Quote[] } | null;
  split: { payOnly: number; playOnly: number; both: number; none: number; payShare: number; playShare: number };
  pain: PainPoint[];
  timelines: { play: Timeline | null; appstore: Timeline | null };
  badges: Badge[];
  idea: Idea | null;
  /** Written by the model for one complaint. Shown only while that complaint is the top reason. */
  aiIdea: Idea | null;
  /** What to do, written by the model from the reviews. Reports without one show `idea`. */
  plan?: Plan | null;
};

export type ScanDelta = { complaint: Complaint; before: number; after: number; afterCount: number; notable: boolean };
export type Scan = {
  id: string;
  gameId: string;
  at: string;
  fetched: number;
  fresh: number;
  negatives: number;
  quitBefore: number;
  quitAfter: number;
  deltas: ScanDelta[];
};

export type LibraryCard = { game: Game; top: Complaint | null; topShare: number; payShare: number; playShare: number; reviews: number; quit: number; engine: Engine };
