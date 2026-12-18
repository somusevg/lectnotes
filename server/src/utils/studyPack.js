const cleanString = (value, fallback = '') => (typeof value === 'string' ? value.trim() : fallback);

export function normalizeStudyPack(input) {
  const data = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const summary = data.summary && typeof data.summary === 'object' ? data.summary : {};
  const terms = Array.isArray(data.importantTerms) ? data.importantTerms : [];
  const flashcards = Array.isArray(data.flashcards) ? data.flashcards : [];
  const quiz = Array.isArray(data.quiz) ? data.quiz : [];
  const visual = data.visual && typeof data.visual === 'object' ? data.visual : {};

  const keyPoints = (Array.isArray(summary.keyPoints) ? summary.keyPoints : [])
    .map((item) => cleanString(item)).filter(Boolean).slice(0, 12);
  const takeaways = (Array.isArray(summary.takeaways) ? summary.takeaways : [])
    .map((item) => cleanString(item)).filter(Boolean).slice(0, 8);

  const importantTerms = terms.slice(0, 15).map((item) => ({
    term: cleanString(item?.term),
    definition: cleanString(item?.definition),
  })).filter((item) => item.term && item.definition);
  const visualNodes = (Array.isArray(visual.nodes) ? visual.nodes : [])
    .slice(0, 4)
    .map((item) => ({
      label: cleanString(item?.label, cleanString(item?.term)).slice(0, 42),
      relation: cleanString(item?.relation).slice(0, 48),
      detail: cleanString(item?.detail, cleanString(item?.definition)).slice(0, 140),
    }))
    .filter((item) => item.label && item.detail);
  const fallbackNodes = importantTerms.slice(0, 4).map((item) => ({
    label: item.term.slice(0, 42),
    relation: 'connects to',
    detail: item.definition.slice(0, 140),
  }));
  const nodes = visualNodes.length >= 2 ? visualNodes : fallbackNodes;

  return {
    summary: {
      overview: cleanString(summary.overview, 'Summary could not be generated.'),
      keyPoints,
      takeaways,
    },
    importantTerms,
    visual: {
      title: cleanString(visual.title, 'How the ideas connect').slice(0, 72),
      core: cleanString(visual.core, keyPoints[0] || 'Main lecture idea').slice(0, 72),
      nodes,
    },
    flashcards: flashcards.slice(0, 20).map((item) => ({
      question: cleanString(item?.question),
      answer: cleanString(item?.answer),
    })).filter((item) => item.question && item.answer),
    quiz: quiz.slice(0, 12).map((item) => {
      const options = Array.isArray(item?.options) ? item.options.map((option) => cleanString(option)).filter(Boolean).slice(0, 4) : [];
      const answerIndex = /^\d+$/.test(String(item?.answerIndex)) ? Number(item.answerIndex) : -1;
      return {
        question: cleanString(item?.question),
        options,
        answerIndex: Number.isInteger(answerIndex) && answerIndex >= 0 && answerIndex < options.length ? answerIndex : -1,
        explanation: cleanString(item?.explanation),
      };
    }).filter((item) => item.question && item.options.length >= 2 && item.answerIndex >= 0),
  };
}

export function parseModelJson(content) {
  if (typeof content !== 'string' || !content.trim()) throw new Error('The AI returned an empty response.');
  const withoutFence = content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const firstBrace = withoutFence.indexOf('{');
  const lastBrace = withoutFence.lastIndexOf('}');
  const candidate = firstBrace >= 0 && lastBrace > firstBrace ? withoutFence.slice(firstBrace, lastBrace + 1) : withoutFence;
  return JSON.parse(candidate);
}

export const __testables = { cleanString };
