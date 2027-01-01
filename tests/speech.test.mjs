import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createTranscriptBuilder, beginRecognitionSession, applyRecognitionEvent,
  transcriptText, finalTranscriptText, finalizeTranscript,
  collapseRepeatedSentences, stripEchoPrefix, isEchoSegment,
  canInterviewerSpeak, decideAgentAction,
} from "../src/speech.js";

const interim = (transcript) => ({ isFinal: false, 0: { transcript } });
const final = (transcript) => ({ isFinal: true, 0: { transcript } });
const event = (resultIndex, results) => ({ resultIndex, results });

test("interim results replace instead of appending", () => {
  const b = createTranscriptBuilder();
  beginRecognitionSession(b);
  let r = applyRecognitionEvent(b, event(0, [interim("my name")]));
  assert.equal(r.text, "my name");
  r = applyRecognitionEvent(b, event(0, [interim("my name is Raj")]));
  assert.equal(r.text, "my name is Raj");
  r = applyRecognitionEvent(b, event(0, [interim("my name is Raj Chauhan")]));
  assert.equal(r.text, "my name is Raj Chauhan");
  assert.equal(r.acceptedSpeech, true);
});

test("final results are appended exactly once across repeated events", () => {
  const b = createTranscriptBuilder();
  beginRecognitionSession(b);
  const sentence = "my name is Raj Chauhan I am from Greater Noida";
  // Chrome re-delivers earlier finals on every subsequent event; the old
  // code appended all of them each time, looping the sentence dozens of times.
  for (let i = 0; i < 10; i++) {
    applyRecognitionEvent(b, event(0, [final(sentence)]));
  }
  assert.equal(transcriptText(b), sentence);
  // A second final arrives with the first still present in the list.
  applyRecognitionEvent(b, event(1, [final(sentence), final("I am pursuing my BTech")]));
  applyRecognitionEvent(b, event(1, [final(sentence), final("I am pursuing my BTech")]));
  assert.equal(transcriptText(b), `${sentence} I am pursuing my BTech`);
});

test("recognition restart does not re-add replayed finals", () => {
  const b = createTranscriptBuilder();
  beginRecognitionSession(b);
  applyRecognitionEvent(b, event(0, [final("I applied Python in practice")]));
  applyRecognitionEvent(b, event(1, [final("I applied Python in practice"), final("I make projects")]));
  // Browser ends recognition during a pause; a new session replays finals.
  beginRecognitionSession(b);
  applyRecognitionEvent(b, event(0, [final("I applied Python in practice")]));
  applyRecognitionEvent(b, event(1, [final("I applied Python in practice"), final("I make projects")]));
  applyRecognitionEvent(b, event(2, [
    final("I applied Python in practice"), final("I make projects"), final("and I learned a lot"),
  ]));
  assert.equal(
    finalTranscriptText(b),
    "I applied Python in practice I make projects and I learned a lot",
  );
});

test("identical consecutive final segments are deduplicated", () => {
  const b = createTranscriptBuilder();
  beginRecognitionSession(b);
  applyRecognitionEvent(b, event(0, [final("yes I applied Python in practice")]));
  applyRecognitionEvent(b, event(1, [final("yes I applied Python in practice"), final("Yes I applied Python in practice")]));
  assert.equal(finalTranscriptText(b), "yes I applied Python in practice");
});

test("echo of the interviewer prompt never enters the answer", () => {
  const prompt = "I see. Please continue whenever you are ready, or submit your answer if you have finished.";
  const b = createTranscriptBuilder({ echoPhrases: [prompt] });
  beginRecognitionSession(b);
  // Pure echo is ignored entirely.
  let r = applyRecognitionEvent(b, event(0, [final("I see please continue whenever you are ready or submit your answer if you have finished")]));
  assert.equal(r.text, "");
  assert.equal(r.acceptedSpeech, false);
  // Echo prefix followed by genuine candidate speech keeps only the speech.
  r = applyRecognitionEvent(b, event(1, [
    final("I see please continue whenever you are ready or submit your answer if you have finished"),
    final("I see please continue whenever you are ready or submit your answer if you have finished yes I applied Python in practice"),
  ]));
  assert.equal(r.text, "yes I applied Python in practice");
  assert.equal(isEchoSegment("please take your time there is no hurry", ["Please take your time. There is no hurry."]), true);
  assert.equal(stripEchoPrefix("I use Python daily", [prompt]), "I use Python daily");
});

test("muted recognition (interviewer speaking) ignores every result", () => {
  const b = createTranscriptBuilder();
  beginRecognitionSession(b);
  const r = applyRecognitionEvent(b, event(0, [final("Would you like me to repeat the question")]), { muted: true });
  assert.equal(r.text, "");
  assert.equal(r.acceptedSpeech, false);
});

test("typed base text is preserved and voice appends after it", () => {
  const b = createTranscriptBuilder({ baseText: "My introduction." });
  beginRecognitionSession(b);
  applyRecognitionEvent(b, event(0, [final("I study data science")]));
  assert.equal(finalizeTranscript(b), "My introduction. I study data science");
});

test("finalize keeps unconfirmed interim words once", () => {
  const b = createTranscriptBuilder();
  beginRecognitionSession(b);
  applyRecognitionEvent(b, event(0, [interim("I built a model")]));
  assert.equal(finalizeTranscript(b), "I built a model");
});

test("collapseRepeatedSentences removes recognition loops", () => {
  const loop = Array(12).fill("my name is Raj Chauhan I am from Greater I am currently pursuing my BTech from NIT").join(" ");
  assert.equal(
    collapseRepeatedSentences(loop),
    "my name is Raj Chauhan I am from Greater I am currently pursuing my BTech from NIT",
  );
  const punctuated = "I use Python. I use Python. I use Python. I also use SQL.";
  assert.equal(collapseRepeatedSentences(punctuated), "I use Python. I also use SQL.");
  assert.equal(collapseRepeatedSentences(""), "");
  assert.equal(collapseRepeatedSentences("A normal answer about my project and its result."), "A normal answer about my project and its result.");
});

test("strict rule: interviewer never speaks while the microphone is open", () => {
  assert.equal(canInterviewerSpeak({ micOpen: true }), false);
  assert.equal(canInterviewerSpeak({ micOpen: false }), true);
  assert.equal(canInterviewerSpeak({ micOpen: false, ttsSpeaking: true }), false);

  const now = 1_000_000;
  // Long silence, no answer yet, mic open: visual prompt only.
  let a = decideAgentAction({ micOpen: true, now, lastActivityAt: now - 25_000, answerWords: 0, promptStage: 0 });
  assert.deepEqual(a, { type: "visual", key: "takeTime" });
  a = decideAgentAction({ micOpen: true, now, lastActivityAt: now - 45_000, answerWords: 0, promptStage: 1 });
  assert.deepEqual(a, { type: "visual", key: "repeatOffer" });
  // Mid-answer long silence, mic open: visual only.
  a = decideAgentAction({ micOpen: true, now, lastActivityAt: now - 30_000, answerWords: 40, promptStage: 0 });
  assert.deepEqual(a, { type: "visual", key: "continuePrompt" });
  // Very long answer, mic open: on-screen note only, never spoken over.
  a = decideAgentAction({
    micOpen: true, now, lastActivityAt: now - 6_000, questionStartedAt: now - 300_000,
    answerWords: 300, promptStage: 0, budgetSeconds: 120,
  });
  assert.deepEqual(a, { type: "visual", key: "longAnswerNote" });
});

test("interviewer speaks only after genuine long silence with mic closed", () => {
  const now = 1_000_000;
  // Candidate spoke 2 seconds ago: complete silence from the robot.
  assert.deepEqual(
    decideAgentAction({ micOpen: false, now, lastActivityAt: now - 2_000, answerWords: 30 }),
    { type: "none" },
  );
  // 15 seconds of silence before starting: still no spoken prompt.
  assert.deepEqual(
    decideAgentAction({ micOpen: false, now, lastActivityAt: now - 15_000, answerWords: 0, promptStage: 0 }),
    { type: "visual", key: "waiting" },
  );
  // 20 seconds: first gentle spoken prompt (mic closed).
  assert.deepEqual(
    decideAgentAction({ micOpen: false, now, lastActivityAt: now - 21_000, answerWords: 0, promptStage: 0 }),
    { type: "speak", key: "takeTime" },
  );
  // 40 seconds: repeat-question offer.
  assert.deepEqual(
    decideAgentAction({ micOpen: false, now, lastActivityAt: now - 41_000, answerWords: 0, promptStage: 1 }),
    { type: "speak", key: "repeatOffer" },
  );
  // Mid-answer pause of 12 seconds: no interruption (old behaviour removed).
  assert.deepEqual(
    decideAgentAction({ micOpen: false, now, lastActivityAt: now - 12_000, answerWords: 40, promptStage: 0 }),
    { type: "none" },
  );
  // Mid-answer complete silence of 25+ seconds: one gentle check-in.
  assert.deepEqual(
    decideAgentAction({ micOpen: false, now, lastActivityAt: now - 26_000, answerWords: 40, promptStage: 0 }),
    { type: "speak", key: "continuePrompt" },
  );
  // While TTS is speaking, nothing else is decided.
  assert.deepEqual(
    decideAgentAction({ micOpen: false, ttsSpeaking: true, now, lastActivityAt: now - 60_000, answerWords: 0 }),
    { type: "none" },
  );
});
