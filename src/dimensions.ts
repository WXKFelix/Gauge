export const dimensions = {
  body: ["身体健康", "今天的体力够用吗？", "给自己留一段不被打扰的休息时间。"],
  mood: ["心理状态", "今天内心有多安稳？", "写下最占心思的一件事，看看能否先放下片刻。"],
  money: ["财务安全", "对近期的必要开支有多少把握？", "列出下一周的必要支出，找出最不确定的一项。"],
  career: ["职业发展", "今天的工作离期待有多近？", "写下一个希望在工作中获得的机会。"],
  connection: ["人际关系", "今天感受到多少支持和陪伴？", "给一个想念的人发条消息。"],
  growth: ["个人成长", "今天的学习和进步让你满意吗？", "拿出十分钟，试着用上最近学到的一件事。"],
  time: ["时间自由", "今天有多少时间由自己安排？", "在明天的日程中给自己留出十五分钟。"],
  joy: ["生活体验", "今天做了多少让自己开心的事？", "为明天安排一件小小的、让你期待的事。"],
} as const;

export type Dimension = keyof typeof dimensions;
export const keys = Object.keys(dimensions) as Dimension[];
export type Ratings = Partial<Record<Dimension, { score: number; weight: number }>>;

export function validRatings(value: unknown): value is Ratings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const pairs = Object.entries(value);
  return pairs.length > 0 && pairs.every(([key, item]) =>
    keys.includes(key as Dimension) && item && Number.isInteger(item.score) &&
    item.score >= 0 && item.score <= 10 && [1, 2, 3].includes(item.weight));
}

export function summarize(ratings: Ratings = {}) {
  let sum = 0, total = 0, gap = 0;
  let priority: Dimension | undefined;
  const rated = keys.filter(key => ratings[key] !== undefined);
  for (const key of rated) {
    const { score, weight } = ratings[key]!;
    sum += score * weight;
    total += weight;
    const weightedGap = (10 - score) * weight;
    if (score < 6 && weightedGap > gap) {
      priority = key;
      gap = weightedGap;
    }
  }
  return { rated, average: total ? Math.round(sum * 10 / total) / 10 : null, priority };
}
