// Ending an interview early (or on time / termination): build the final,
// complete result set so the report and review always cover every question.
// Pure functions only, so they can be unit-tested outside the browser.
import { scoreAnswer, localizeQuestion } from "./engine.js";
import { collapseRepeatedSentences } from "./speech.js";

export const NO_ANSWER_FEEDBACK =
  "No answer was given for this question. Even a partial, structured attempt scores better than silence.";

// Combine answers already submitted with the in-progress answer on the
// current question (scored as-is) and mark every remaining question as
// unanswered. Works with zero submitted answers, so the candidate can end
// the interview at any point, including before answering anything.
export function buildFinalResults({
  questions = [],
  results = [],
  currentIndex = 0,
  currentAnswer = "",
  language = "English",
  responseSeconds = 0,
  hindiUsed = false,
} = {}) {
  const submitted = (Array.isArray(results) ? results : []).map((r) => ({
    ...r,
    answer: collapseRepeatedSentences(r?.answer || ""),
    unanswered: !collapseRepeatedSentences(r?.answer || ""),
  }));
  const qs = Array.isArray(questions) ? questions : [];
  if (!qs.length) return submitted;

  const final = [...submitted];
  // Submitted results are in question order. If the current question was
  // already submitted (ending during the reaction), final.length is past
  // currentIndex and the in-progress text must not be counted twice.
  for (let i = final.length; i < qs.length; i += 1) {
    const q = qs[i] || {};
    const isCurrent = i === currentIndex;
    const answer = isCurrent ? collapseRepeatedSentences(currentAnswer || "") : "";
    const scored = answer
      ? scoreAnswer(answer, { keywords: q.keywords || [] })
      : { score: 0, feedback: NO_ANSWER_FEEDBACK, words: 0, fillers: 0 };
    final.push({
      question: localizeQuestion(q.text || "", language),
      topic: q.topic || "General",
      answer,
      keywords: q.keywords || [],
      responseSeconds: isCurrent ? Math.max(0, Math.round(responseSeconds || 0)) : 0,
      hindiUsed: isCurrent ? Boolean(hindiUsed) : false,
      unanswered: !answer,
      ...scored,
    });
  }
  return final.slice(0, qs.length);
}

export function summarizeResults(results = [], integrity = 100, terminated = false) {
  const list = Array.isArray(results) ? results : [];
  const overall = list.length
    ? Math.round(list.reduce((sum, r) => sum + (Number(r?.score) || 0), 0) / list.length)
    : 0;
  return {
    overall,
    passed: !terminated && list.length > 0 && overall >= 55 && integrity >= 60,
    answered: list.filter((r) => !r?.unanswered && collapseRepeatedSentences(r?.answer || "")).length,
    unanswered: list.filter((r) => r?.unanswered || !collapseRepeatedSentences(r?.answer || "")).length,
  };
}
