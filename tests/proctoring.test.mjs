import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createProctorState, registerViolation, classifyGaze, recordGazeSample,
  shouldFlagLongPauseAfterGaze, isDevtoolsShortcut,
} from "../src/proctoring.js";

test("gaze classification covers present, sideways, down, absent, multiple", () => {
  assert.equal(classifyGaze({ faceCount: 1, cx: 0.5, cy: 0.45 }), "present");
  assert.equal(classifyGaze({ faceCount: 1, cx: 0.15, cy: 0.45 }), "sideways");
  assert.equal(classifyGaze({ faceCount: 1, cx: 0.85, cy: 0.45 }), "sideways");
  assert.equal(classifyGaze({ faceCount: 1, cx: 0.5, cy: 0.8 }), "down");
  assert.equal(classifyGaze({ faceCount: 0 }), "absent");
  assert.equal(classifyGaze({ faceCount: 2, cx: 0.5, cy: 0.5 }), "multiple");
});

test("a single glance away is not punished; repeated pattern is flagged", () => {
  const s = createProctorState();
  const t = 1_000_000;
  assert.deepEqual(recordGazeSample(s, { faceCount: 1, cx: 0.15, cy: 0.45 }, { now: t }), []);
  assert.deepEqual(recordGazeSample(s, { faceCount: 1, cx: 0.5, cy: 0.45 }, { now: t + 2500 }), []);
  // Repeated looking down (possible phone use) raises a violation.
  assert.deepEqual(recordGazeSample(s, { faceCount: 1, cx: 0.5, cy: 0.82 }, { now: t + 5000 }), []);
  assert.deepEqual(recordGazeSample(s, { faceCount: 1, cx: 0.5, cy: 0.82 }, { now: t + 7500 }), []);
  const v = recordGazeSample(s, { faceCount: 1, cx: 0.5, cy: 0.82 }, { now: t + 10000 });
  assert.ok(v.includes("gazeDown") || v.includes("gazePattern"));
});

test("frequent gaze-away in a short window raises possible-second-device pattern", () => {
  const s = createProctorState();
  const t = 2_000_000;
  let raised = [];
  const samples = [
    { faceCount: 1, cx: 0.12, cy: 0.45 },
    { faceCount: 1, cx: 0.5, cy: 0.85 },
    { faceCount: 1, cx: 0.88, cy: 0.45 },
    { faceCount: 1, cx: 0.5, cy: 0.85 },
  ];
  samples.forEach((sample, i) => {
    raised = raised.concat(recordGazeSample(s, sample, { now: t + i * 2500 }));
  });
  assert.ok(raised.includes("gazePattern"));
});

test("face absence escalates when it lasts", () => {
  const s = createProctorState();
  const t = 3_000_000;
  assert.deepEqual(recordGazeSample(s, { faceCount: 0 }, { now: t }), ["faceAbsent"]);
  assert.deepEqual(recordGazeSample(s, { faceCount: 0 }, { now: t + 13000 }), ["faceAbsentLong"]);
  assert.deepEqual(recordGazeSample(s, { faceCount: 2, cx: 0.5, cy: 0.5 }, { now: t + 20000 }), ["multipleFaces"]);
});

test("violations escalate: warning, larger deductions, cooldown, termination", () => {
  const s = createProctorState();
  const t = 4_000_000;
  const first = registerViolation(s, "tabSwitch", { now: t, integrity: 100 });
  assert.equal(first.warningLevel, "first");
  assert.match(first.warning, /^Warning:/);
  assert.equal(first.penalty, 8);
  // Same violation inside cooldown is not double-counted.
  assert.equal(registerViolation(s, "tabSwitch", { now: t + 1000, integrity: 92 }), null);
  // Repeat after cooldown costs more and warns more strongly.
  const second = registerViolation(s, "tabSwitch", { now: t + 9000, integrity: 92 });
  assert.equal(second.warningLevel, "repeated");
  assert.ok(second.penalty > first.penalty);
  // Severe repeated violations end the interview.
  let last = second;
  let integrity = second.integrityAfter;
  for (let i = 0; i < 6 && !last.shouldTerminate; i++) {
    last = registerViolation(s, i % 2 ? "pasteAttempt" : "multipleFaces", {
      now: t + 20000 + i * 9000, integrity,
    });
    integrity = last.integrityAfter;
  }
  assert.equal(last.shouldTerminate, true);
  assert.equal(last.warningLevel, "final");
});

test("integrity floor also ends the interview", () => {
  const s = createProctorState();
  const v = registerViolation(s, "multipleFaces", { now: 5_000_000, integrity: 30 });
  assert.equal(v.integrityAfter, 20);
  assert.equal(v.shouldTerminate, true);
});

test("long pause after looking away is flagged once per episode", () => {
  const s = createProctorState();
  const t = 6_000_000;
  recordGazeSample(s, { faceCount: 1, cx: 0.12, cy: 0.45 }, { now: t });
  assert.equal(shouldFlagLongPauseAfterGaze(s, { now: t + 20000, lastActivityAt: t - 5000 }), false);
  assert.equal(shouldFlagLongPauseAfterGaze(s, { now: t + 31000, lastActivityAt: t - 5000 }), true);
  assert.equal(shouldFlagLongPauseAfterGaze(s, { now: t + 60000, lastActivityAt: t - 5000 }), false);
  // If the candidate kept answering, no flag.
  const s2 = createProctorState();
  recordGazeSample(s2, { faceCount: 1, cx: 0.12, cy: 0.45 }, { now: t });
  assert.equal(shouldFlagLongPauseAfterGaze(s2, { now: t + 60000, lastActivityAt: t + 30000 }), false);
});

test("developer-tools shortcuts are recognised", () => {
  assert.equal(isDevtoolsShortcut({ key: "F12" }), true);
  assert.equal(isDevtoolsShortcut({ key: "I", ctrlKey: true, shiftKey: true }), true);
  assert.equal(isDevtoolsShortcut({ key: "j", metaKey: true, shiftKey: true }), true);
  assert.equal(isDevtoolsShortcut({ key: "u", ctrlKey: true }), true);
  assert.equal(isDevtoolsShortcut({ key: "a", ctrlKey: true }), false);
  assert.equal(isDevtoolsShortcut({ key: "Enter" }), false);
});
