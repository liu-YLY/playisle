export type Metric =
  "moves" | "points" | "time" | "levels" | "chapters" | "wins" | "pairs";
export type GameManifest = {
  id: string;
  order: number;
  category: string;
  title: string;
  art: string;
  color: string;
  metric: Metric;
  metrics?: Record<string, Metric>;
  modes?: Record<string, string>;
  modeLabel?: string;
  featuredNote?: string;
  daily?: number | "bonus";
  dailyModes?: readonly string[];
  bonusLabel?: string;
};
