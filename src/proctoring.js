// Browser proctoring logic for InterviewAI.
// Pure functions only, so they can be unit-tested outside the browser.
//
// Honest scope: a browser cannot see a second phone or another device in
// the room. What it can do is detect behaviour patterns that suggest one —
// repeated looking down or sideways, long face absence, tab switching,
// window blur, fullscreen exit, pasting into the answer box, and attempts
// to open developer tools — then warn formally, deduct integrity points,
// and record timestamped events for the report and review. Severe repeated
// violations end the interview.

export const VIOLATIONS = {
  gazeSideways: {
    label: "Looking sideways repeatedly",
    detail: "The candidate repeatedly looked away from the screen to the side. This pattern can indicate use of a second device or notes.",
    basePenalty: 3, severe: false,
  },
  gazeDown: {
    label: "Looking down repeatedly",
    detail: "The candidate repeatedly looked down, away from the screen. This pattern can indicate use of a phone or notes below the camera.",
    basePenalty: 3, severe: false,
  },
  gazePattern: {
    label: "Repeated gaze-away pattern (possible second device)",
    detail: "Frequent looking away from the screen was detected in a short period. A browser cannot see a second device directly; this behaviour pattern is recorded for review.",
    basePenalty: 6, severe: false,
  },
  faceAbsent: {
    label: "No face detected",
    detail: "The candidate was not visible to the camera.",
    basePenalty: 6, severe: false,
  },
  faceAbsentLong: {
    label: "Face absent for an extended period",
    detail: "The candidate remained out of camera view for an extended period during the interview.",
    basePenalty: 10, severe: true,
  },
  multipleFaces: {
    label: "Multiple faces detected",
    detail: "More than one face was visible to the camera, which can indicate another person assisting the candidate.",
    basePenalty: 10, severe: true,
  },
  tabSwitch: {
    label: "Tab switch detected",
    detail: "The candidate left the interview tab.",
    basePenalty: 8, severe: true,
  },
  windowBlur: {
    label: "Interview window lost focus",
    detail: "The interview window lost focus, which can indicate switching to another application or device.",
    basePenalty: 5, severe: false,
  },
  fullscreenExit: {
    label: "Fullscreen exited",
    detail: "The candidate exited fullscreen mode.",
    basePenalty: 4, severe: false,
  },
  pasteAttempt: {
    label: "Paste into answer box blocked",
    detail: "The candidate attempted to paste text into the answer box. Pasting is not permitted; answers must be given by voice or typed directly.",
    basePenalty: 8, severe: true,
  },
  contextMenu: {
    label: "Right-click menu attempt",
    detail: "The candidate attempted to open the right-click menu during the interview.",
    basePenalty: 2, severe: false,
  },
  devtoolsShortcut: {
    label: "Developer-tools shortcut attempt",
    detail: "The candidate attempted a developer-tools or view-source keyboard shortcut during the interview.",
    basePenalty: 8, severe: true,
  },
  longPauseAfterGaze: {
    label: "Unusually long pause after looking away",
    detail: "After looking away from the screen, the candidate paused for an unusually long time before continuing. This can indicate reading from another device or notes.",
    basePenalty: 5, severe: false,
  },
};

export const TERMINATE_SEVERE_COUNT = 6;
export const TERMINATE_INTEGRITY_FLOOR = 25;

export function createProctorState() {
  return {
    counts: {},        // violation key -> count
    total: 0,
    severeCount: 0,
    lastAt: {},        // violation key -> timestamp (cooldown)
    gazeSamples: [],   // { at, direction } recent gaze-away samples
    absentSince: null,
    lastGazeAwayAt: null,
    longPauseFlaggedFor: null,
  };
}

// Register one violation. Returns null when the same violation is inside
// its cooldown window; otherwise an event describing the escalating
// penalty, the formal warning to show, and whether the interview must end.
export function registerViolation(state, key, { now = Date.now(), integrity = 100, cooldownMs = 8000 } = {}) {
  const spec = VIOLATIONS[key];
  if (!spec) return null;
  if (state.lastAt[key] && now - state.lastAt[key] < cooldownMs) return null;
  state.lastAt[key] = now;
  state.counts[key] = (state.counts[key] || 0) + 1;
  state.total += 1;
  if (spec.severe) state.severeCount += 1;

  // Escalating deduction: repeats of the same violation cost more.
  const penalty = spec.basePenalty + Math.min(8, (state.counts[key] - 1) * 2);
  const integrityAfter = Math.max(0, integrity - penalty);
  const shouldTerminate =
    state.severeCount >= TERMINATE_SEVERE_COUNT || integrityAfter <= TERMINATE_INTEGRITY_FLOOR;

  const warningLevel = shouldTerminate ? "final" : state.total === 1 ? "first" : "repeated";
  const warning =
    warningLevel === "first"
      ? `Warning: ${spec.label}. Please remain focused on the interview. Further violations will reduce your integrity score and are recorded in your report.`
      : warningLevel === "repeated"
        ? `Repeated violation: ${spec.label}. Your integrity score has been reduced and this has been recorded. Continued violations may end the interview.`
        : `The interview is being ended due to repeated integrity violations. The final violation recorded was: ${spec.label}.`;

  return {
    key,
    type: spec.label,
    detail: spec.detail,
    penalty,
    count: state.counts[key],
    total: state.total,
    severeCount: state.severeCount,
    severe: spec.severe,
    warningLevel,
    warning,
    shouldTerminate,
    integrityAfter,
  };
}

// Classify one camera sample. cx/cy are the face centre as a fraction of
// the frame (0..1). Returns a direction string.
export function classifyGaze({ faceCount = 1, cx = 0.5, cy = 0.5 } = {}) {
  if (faceCount === 0) return "absent";
  if (faceCount > 1) return "multiple";
  if (cx < 0.28 || cx > 0.72) return "sideways";
  if (cy > 0.68) return "down";
  return "present";
}

const GAZE_PATTERN_WINDOW_MS = 45000;
const GAZE_PATTERN_THRESHOLD = 4;
const FACE_ABSENT_LONG_MS = 12000;

// Feed one camera sample into the pattern tracker. Returns a list of
// violation keys to register (possibly empty). Individual gaze-away
// samples are recorded silently; a violation is raised when looking away
// becomes a repeated pattern, so a single glance is never punished.
export function recordGazeSample(state, sample, { now = Date.now() } = {}) {
  const direction = classifyGaze(sample);
  const violations = [];

  if (direction === "multiple") {
    state.absentSince = null;
    violations.push("multipleFaces");
    return violations;
  }
  if (direction === "absent") {
    if (!state.absentSince) state.absentSince = now;
    if (now - state.absentSince >= FACE_ABSENT_LONG_MS) {
      violations.push("faceAbsentLong");
      state.absentSince = now; // re-arm; cooldown also applies
    } else {
      violations.push("faceAbsent");
    }
    return violations;
  }
  state.absentSince = null;

  if (direction === "sideways" || direction === "down") {
    state.lastGazeAwayAt = now;
    state.gazeSamples = state.gazeSamples.filter((s) => now - s.at < GAZE_PATTERN_WINDOW_MS);
    state.gazeSamples.push({ at: now, direction });
    const sideways = state.gazeSamples.filter((s) => s.direction === "sideways").length;
    const down = state.gazeSamples.filter((s) => s.direction === "down").length;
    if (state.gazeSamples.length >= GAZE_PATTERN_THRESHOLD) {
      violations.push("gazePattern");
      state.gazeSamples = [];
    } else if (sideways >= 3) {
      violations.push("gazeSideways");
      state.gazeSamples = state.gazeSamples.filter((s) => s.direction !== "sideways");
    } else if (down >= 3) {
      violations.push("gazeDown");
      state.gazeSamples = state.gazeSamples.filter((s) => s.direction !== "down");
    }
  }
  return violations;
}

// True when the candidate looked away and then produced no speech or
// typing for an unusually long time. Flagged once per gaze-away episode.
export function shouldFlagLongPauseAfterGaze(state, { now = Date.now(), lastActivityAt = now, thresholdMs = 30000 } = {}) {
  if (!state.lastGazeAwayAt) return false;
  if (state.longPauseFlaggedFor === state.lastGazeAwayAt) return false;
  const noActivitySinceGaze = lastActivityAt <= state.lastGazeAwayAt;
  if (noActivitySinceGaze && now - state.lastGazeAwayAt >= thresholdMs) {
    state.longPauseFlaggedFor = state.lastGazeAwayAt;
    return true;
  }
  return false;
}

// Keyboard shortcuts associated with developer tools / view source.
export function isDevtoolsShortcut(event) {
  if (!event) return false;
  const key = String(event.key || "").toLowerCase();
  if (key === "f12") return true;
  const mod = event.ctrlKey || event.metaKey;
  if (mod && event.shiftKey && ["i", "j", "c"].includes(key)) return true;
  if (mod && ["u"].includes(key)) return true;
  return false;
}
