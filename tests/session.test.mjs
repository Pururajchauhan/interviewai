import { test } from "node:test";
import assert from "node:assert/strict";
import {
  serializeSession, parseSavedSession, isResumable, restoreResume,
  micErrorGuidance, micUnsupportedGuidance, micStatusLabel,
} from "../src/session.js";

const midInterview = {
  screen: "interview",
  completed: false,
  candidate: { fullName: "Pururaj Chauhan", email: "p@example.com", phone: "9876543210", college: "NIET", degree: "B.Tech", graduationYear: "2028" },
  resumeText: "Pururaj Chauhan\nSkills: Python, SQL",
  resume: { name: "Pururaj Chauhan", skills: ["Python", "SQL"], projects: ["Fake News Detection"], raw: "Pururaj Chauhan\nSkills: Python, SQL" },
  difficulty: "Intermediate", duration: 15, count: 8, mode: "Professional", language: "English",
  questions: [
    { text: "Please introduce yourself.", topic: "Introduction", keywords: ["experience"] },
    { text: "Explain overfitting.", topic: "Data Science", keywords: ["overfitting"] },
    { text: "Any questions for us?", topic: "Closing", keywords: ["role"] },
  ],
  qi: 1,
  answer: "Overfitting is when the model memorises training data",
  transcript: [{ who: "Interviewer", text: "Hello." }, { who: "Candidate", text: "I am Pururaj." }],
  results: [{ question: "Please introduce yourself.", topic: "Introduction", answer: "I am Pururaj.", score: 62, words: 20, fillers: 0, feedback: "ok", keywords: [] }],
  secondsLeft: 640,
  events: [{ time: "1:00 PM", type: "Tab switch detected", detail: "left tab" }],
  integrity: 92,
  hindiWarnings: 1,
  reviewSession: null,
};

test("session save/restore round-trips a mid-interview state", () => {
  const saved = serializeSession(midInterview);
  const restored = parseSavedSession(JSON.stringify(saved));
  assert.ok(restored);
  assert.equal(restored.screen, "interview");
  assert.equal(restored.candidate.fullName, "Pururaj Chauhan");
  assert.equal(restored.resumeText, midInterview.resumeText);
  assert.equal(restored.qi, 1);
  assert.equal(restored.answer, midInterview.answer);
  assert.equal(restored.secondsLeft, 640);
  assert.equal(restored.integrity, 92);
  assert.equal(restored.hindiWarnings, 1);
  assert.equal(restored.results.length, 1);
  assert.equal(restored.events.length, 1);
  assert.equal(restored.transcript.length, 2);
  assert.equal(isResumable(restored), true);
  // Parsed resume is restored with raw text reattached from resumeText.
  const resume = restoreResume(restored);
  assert.deepEqual(resume.skills, ["Python", "SQL"]);
  assert.equal(resume.raw, midInterview.resumeText);
});

test("completed session is restorable for report but not resumable", () => {
  const saved = serializeSession({ ...midInterview, screen: "report", completed: true, qi: 2 });
  const restored = parseSavedSession(JSON.stringify(saved));
  assert.ok(restored);
  assert.equal(restored.completed, true);
  assert.equal(isResumable(restored), false);
});

test("details-stage progress is saved; empty state is not", () => {
  const withName = serializeSession({ screen: "details", candidate: { fullName: "Pururaj Chauhan" } });
  assert.ok(parseSavedSession(JSON.stringify(withName)));
  const empty = serializeSession({ screen: "details", candidate: {}, resumeText: "" });
  assert.equal(parseSavedSession(JSON.stringify(empty)), null);
});

test("corrupted or incompatible saved state is discarded safely", () => {
  assert.equal(parseSavedSession(null), null);
  assert.equal(parseSavedSession(""), null);
  assert.equal(parseSavedSession("not json {"), null);
  assert.equal(parseSavedSession(JSON.stringify({ version: 99, screen: "interview" })), null);
  assert.equal(parseSavedSession(JSON.stringify([1, 2, 3])), null);
  assert.equal(parseSavedSession(JSON.stringify("interview")), null);
});

test("invalid fields are sanitised and question index is clamped", () => {
  const raw = JSON.stringify({
    version: 1, screen: "hacked", language: "Klingon", mode: "Rude", difficulty: "Impossible",
    qi: 50, secondsLeft: -5, integrity: 500, hindiWarnings: -2,
    candidate: { fullName: 42, email: "p@example.com" },
    questions: [{ text: "Q1", topic: "T", keywords: ["a", 7] }, { nope: true }, "junk"],
    transcript: [{ who: "Hacker", text: "hi" }, { who: "Candidate", text: 9 }],
    resumeText: "resume",
  });
  const s = parseSavedSession(raw);
  assert.ok(s);
  assert.equal(s.screen, "details");
  assert.equal(s.language, "English");
  assert.equal(s.mode, "Professional");
  assert.equal(s.difficulty, "Intermediate");
  assert.equal(s.qi, 0); // clamped to last valid question
  assert.equal(s.secondsLeft, 0);
  assert.equal(s.integrity, 100);
  assert.equal(s.hindiWarnings, 0);
  assert.equal(s.candidate.fullName, "");
  assert.equal(s.questions.length, 1);
  assert.deepEqual(s.questions[0].keywords, ["a"]);
  assert.deepEqual(s.transcript, [{ who: "Interviewer", text: "hi" }]);
});

test("microphone permission errors give overlay and site-settings guidance", () => {
  for (const err of [{ name: "NotAllowedError" }, { name: "SecurityError" }, "not-allowed", "service-not-allowed"]) {
    const g = micErrorGuidance(err);
    assert.equal(g.status, "denied");
    assert.match(g.message, /floating chat bubbles or overlays/);
    assert.match(g.message, /Site settings/);
    assert.match(g.message, /Google Chrome/);
    assert.match(g.message, /typing your answers/);
  }
});

test("microphone hardware and recognition errors map to correct statuses", () => {
  assert.equal(micErrorGuidance({ name: "NotFoundError" }).status, "unavailable");
  assert.equal(micErrorGuidance("audio-capture").status, "unavailable");
  assert.equal(micErrorGuidance({ name: "NotReadableError" }).status, "unavailable");
  assert.equal(micErrorGuidance("network").status, "unavailable");
  assert.equal(micErrorGuidance("no-speech").status, "granted");
  assert.equal(micErrorGuidance("aborted").status, "granted");
  assert.equal(micErrorGuidance("aborted").message, "");
  assert.equal(micErrorGuidance(undefined).status, "unavailable");
  assert.equal(micUnsupportedGuidance().status, "unsupported");
  assert.match(micUnsupportedGuidance().message, /Google Chrome/);
});

test("microphone status labels are formal and complete", () => {
  for (const s of ["unknown", "checking", "granted", "denied", "unavailable", "unsupported"]) {
    assert.ok(micStatusLabel(s).length > 5, s);
  }
  assert.equal(micStatusLabel("granted"), "Microphone ready");
});
