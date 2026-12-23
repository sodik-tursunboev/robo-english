export const LEVEL_GUIDE = {
  A1: 'Absolute beginner. Only the most common everyday words, Present Simple and "to be", very short simple sentences. Always include a Russian translation under every English sentence.',
  A2: 'Elementary. Common everyday vocabulary, Past Simple, Present Continuous, "going to", can/must/should allowed. Include a Russian translation under every English sentence.',
  B1: 'Intermediate. Wider vocabulary, varied tenses (Present Perfect, Past Continuous, first/second conditional), linking words (because, although, while). Give Russian translations only for genuinely difficult words or phrases, in brackets.',
  B2: 'Upper-intermediate. Natural, near-native English with phrasal verbs, idioms, passive voice, reported speech, third conditional and complex sentence structure. Minimal Russian glossing — only true idioms.',
};

export function guideFor(level) {
  return LEVEL_GUIDE[level] || LEVEL_GUIDE.A1;
}

export function safeLevel(level) {
  return ['A1', 'A2', 'B1', 'B2'].includes(level) ? level : 'A1';
}
