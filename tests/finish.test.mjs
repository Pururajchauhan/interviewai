import test from "node:test";
import assert from "node:assert/strict";
import { buildFinalResults, summarizeResults, NO_ANSWER_FEEDBACK } from "../src/finish.js";
import { serializeSession, parseSavedSession, isResumable } from "../src/session.js";

const questions = [
  { text: "Please introduce yourself.", topic: "Introduction", keywords: ["experience", "skills", "project"] },
  { text: "How have you applied Python in practice?", topic: "Skill: Python", keywords: ["python", "project", "result"] },
  { text: "Explain a SQL join.", topic: "Skill: SQL", keywords: ["sql", "join", "table"] },
];

test("ending before any answer still produces a full report set", () => {
  const final = buildFinalResults({ questions, results: [], currentIndex: 0, currentAnswer: "" });
  assert.equal(final.length, 3);
  assert.ok(final.every((r) => r.unanswered && r.answer === "" && r.score === 0));
  assert.equal(final[0].feedback, NO_ANSWER_FEEDBACK);
  const summary = summarizeResults(final, 100);
  assert.deepEqual(summary, { overall: 0, passed: false, answered: 0, unanswered: 3 });
});

test("in-progress answer is scored and remaining questions are unanswered", () => {
  const submitted = [{
    question: questions[0].text, topic: "Introduction", keywords: questions[0].keywords,
    answer: "I have experience with Python projects and data skills from my degree, and I built a project that produced a clear result for users.",
    score: 70, feedback: "Good.", words: 24, fillers: 0,
  }];
  const final = buildFinalResults({
    questions, results: submitted, currentIndex: 1, responseSeconds: 42,
    currentAnswer: "I applied Python in a data project. First I cleaned the dataset, then I built the analysis, and the result was a dashboard that saved time every week.",
  });
  assert.equal(final.length, 3);
  assert.equal(final[0].score, 70);
  assert.equal(final[1].unanswered, false);
  assert.ok(final[1].score > 0);
  assert.equal(final[1].responseSeconds, 42);
  assert.equal(final[2].unanswered, true);
  assert.equal(final[2].score, 0);
});

test("ending during the reaction does not double-count the submitted answer", () => {
  const submitted = [0, 1].map((i) => ({
    question: questions[i].text, topic: questions[i].topic, keywords: questions[i].keywords,
    answer: "A complete structured answer with an example and a result.", score: 60, feedback: "Fine.", words: 10, fillers: 0,
  }));
  const final = buildFinalResults({ questions, results: submitted, currentIndex: 1, currentAnswer: "leftover text" });
  assert.equal(final.length, 3);
  assert.equal(final[1].answer, submitted[1].answer);
  assert.equal(final[2].unanswered, true);
});

test("completed early-end session restores as report, never back into interview", () => {
  const final = buildFinalResults({ questions, results: [], currentIndex: 0 });
  const saved = parseSavedSession(JSON.stringify(serializeSession({
    screen: "report", completed: true,
    candidate: { fullName: "Pururaj Chauhan", email: "a@b.com", phone: "9876543210", college: "NIET", degree: "B.Tech", graduationYear: "2028" },
    resumeText: "Python SQL", questions, qi: 0, answer: "", results: final, integrity: 100,
  })));
  assert.ok(saved);
  assert.equal(saved.completed, true);
  assert.equal(saved.screen, "report");
  assert.equal(saved.results.length, 3);
  assert.equal(isResumable(saved), false);
});

test("summary pass/fail uses all questions including unanswered", () => {
  const strong = { answer: "A strong answer.", score: 90, unanswered: false };
  const blank = { answer: "", score: 0, unanswered: true };
  assert.equal(summarizeResults([strong, strong], 100).passed, true);
  assert.equal(summarizeResults([strong, blank], 100).passed, false);
  assert.equal(summarizeResults([strong, strong], 50).passed, false);
  assert.equal(summarizeResults([strong, strong], 100, true).passed, false);
});
