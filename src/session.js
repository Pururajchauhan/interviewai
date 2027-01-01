// Session persistence and microphone-status helpers for InterviewAI.
// Pure functions only, so they can be unit-tested outside the browser.

export const SESSION_KEY = "interviewai-session";
export const SESSION_VERSION = 1;

const SCREENS = ["details", "config", "interview", "report", "review"];
const LANGUAGES = ["English", "Hindi"];
const MODES = ["Friendly", "Professional", "Strict"];
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const str = (v, fallback = "") => (typeof v === "string" ? v : fallback);
const num = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
const arr = (v) => (Array.isArray(v) ? v : []);

function cleanCandidate(c) {
  if (!isObj(c)) return { fullName: "", email: "", phone: "", college: "", degree: "", graduationYear: "" };
  return {
    fullName: str(c.fullName), email: str(c.email), phone: str(c.phone),
    college: str(c.college), degree: str(c.degree),
    graduationYear: typeof c.graduationYear === "number" ? String(c.graduationYear) : str(c.graduationYear),
  };
}

function cleanResume(r, resumeText) {
  if (!isObj(r)) return null;
  return {
    name: str(r.name, "Candidate"),
    skills: arr(r.skills).filter((s) => typeof s === "string").slice(0, 20),
    projects: arr(r.projects).filter((s) => typeof s === "string").slice(0, 8),
    raw: resumeText || str(r.raw),
  };
}

function cleanQuestions(qs) {
  return arr(qs).filter((q) => isObj(q) && typeof q.text === "string").map((q) => ({
    text: q.text,
    topic: str(q.topic, "General"),
    keywords: arr(q.keywords).filter((k) => typeof k === "string"),
  }));
}

// Build the object that is written to localStorage. The parsed resume's raw
// text is not duplicated: resumeText already carries it.
export function serializeSession(state) {
  const resume = state.resume
    ? { name: state.resume.name, skills: state.resume.skills, projects: state.resume.projects }
    : null;
  return {
    version: SESSION_VERSION,
    savedAt: new Date().toISOString(),
    screen: SCREENS.includes(state.screen) ? state.screen : "details",
    completed: Boolean(state.completed),
    candidate: cleanCandidate(state.candidate),
    resumeText: str(state.resumeText),
    resume,
    difficulty: DIFFICULTIES.includes(state.difficulty) ? state.difficulty : "Intermediate",
    duration: num(state.duration, 15),
    count: num(state.count, 8),
    mode: MODES.includes(state.mode) ? state.mode : "Professional",
    language: LANGUAGES.includes(state.language) ? state.language : "English",
    questions: cleanQuestions(state.questions),
    qi: Math.max(0, Math.floor(num(state.qi, 0))),
    answer: str(state.answer),
    transcript: arr(state.transcript).filter((t) => isObj(t) && typeof t.text === "string")
      .map((t) => ({ who: t.who === "Candidate" ? "Candidate" : "Interviewer", text: t.text }))
      .slice(-120),
    results: arr(state.results).filter(isObj),
    secondsLeft: Math.max(0, Math.floor(num(state.secondsLeft, 0))),
    events: arr(state.events).filter(isObj).slice(-200),
    integrity: Math.min(100, Math.max(0, num(state.integrity, 100))),
    hindiWarnings: Math.max(0, Math.floor(num(state.hindiWarnings, 0))),
    // Stored slim: results/events/candidate already live at the top level,
    // so duplicating them only risks exceeding the localStorage quota and
    // silently losing the whole save. reconstructReviewSession() rebuilds it.
    reviewSession: isObj(state.reviewSession) ? slimReviewSession(state.reviewSession) : null,
    terminatedReason: str(state.terminatedReason),
  };
}

// Parse and validate a saved session. Returns null for anything corrupted,
// from an older incompatible version, or with no meaningful progress, so the
// caller can safely discard it and start fresh.
export function parseSavedSession(raw) {
  if (!raw || typeof raw !== "string") return null;
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!isObj(data) || data.version !== SESSION_VERSION) return null;
  const s = serializeSession(data);
  s.savedAt = str(data.savedAt);
  s.qi = s.questions.length ? Math.min(s.qi, s.questions.length - 1) : 0;
  if (!hasMeaningfulProgress(s)) return null;
  return s;
}

export function hasMeaningfulProgress(s) {
  if (!s) return false;
  if (s.screen !== "details") return true;
  const c = s.candidate || {};
  return Boolean(
    (c.fullName || "").trim() || (c.email || "").trim() || (c.phone || "").trim() ||
    (c.college || "").trim() || (s.resumeText || "").trim()
  );
}

// An unfinished session is one the candidate can resume; a completed session
// only offers the saved report/review.
export function isResumable(s) {
  return Boolean(s) && !s.completed && s.screen !== "report";
}

export function restoreResume(s) {
  return cleanResume(s?.resume, s?.resumeText || "");
}

function slimReviewSession(r) {
  return {
    date: str(r.date), focus: str(r.focus || r.role), language: str(r.language, "English"),
    mode: str(r.mode, "Professional"), overall: num(r.overall, 0), passed: Boolean(r.passed),
    integrity: Math.min(100, Math.max(0, num(r.integrity, 100))),
    hindiWarnings: Math.max(0, Math.floor(num(r.hindiWarnings, 0))),
    terminatedReason: str(r.terminatedReason),
  };
}

export function reconstructReviewSession(s) {
  if (!s?.reviewSession) return null;
  return {
    ...s.reviewSession,
    candidate: s.candidate, results: s.results || [], events: s.events || [],
    integrity: s.integrity, hindiWarnings: s.hindiWarnings,
    terminatedReason: s.reviewSession.terminatedReason || s.terminatedReason || "",
  };
}

// While a saved session is waiting for the candidate to choose Resume or
// Start Over, nothing may be written over it.
export function shouldPersistSession(pendingSaved) {
  return !pendingSaved;
}

// What a reload should offer for a saved session, per stage. The candidate
// always lands on the details screen with the Resume banner first; choosing
// Resume goes to `screen`.
export function restorePlan(saved) {
  if (!saved) return { action: "none", screen: "details" };
  if (saved.completed) {
    return { action: "report", screen: saved.screen === "review" && saved.reviewSession ? "review" : "report" };
  }
  if (saved.screen === "interview" && saved.questions?.length) return { action: "resume", screen: "interview" };
  if (saved.screen === "config") return { action: "resume", screen: "config" };
  return { action: "resume", screen: "details" };
}

// Write a session payload, reporting success honestly. localStorage can
// throw (quota exceeded, private browsing); callers must surface that
// instead of letting the candidate believe the data is safe.
export function writeSession(storage, payload) {
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(payload));
    return { ok: true, savedAt: payload.savedAt || new Date().toISOString() };
  } catch (error) {
    return { ok: false, error: error?.name || "StorageError" };
  }
}

export function readSavedSession(storage) {
  try {
    return parseSavedSession(storage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

// ---------- Microphone status and guidance ----------
// Statuses: unknown | checking | granted | denied | unavailable | unsupported
export const MIC_STATUSES = ["unknown", "checking", "granted", "denied", "unavailable", "unsupported"];

export function micStatusLabel(status) {
  return {
    unknown: "Microphone not tested yet",
    checking: "Checking microphone…",
    granted: "Microphone ready",
    denied: "Microphone permission blocked",
    unavailable: "Microphone not available",
    unsupported: "Voice input not supported in this browser",
  }[status] || "Microphone not tested yet";
}

const OVERLAY_GUIDANCE =
  "If you saw a message saying this site cannot ask for your permission, please close any floating chat bubbles or overlays from other apps (such as chat heads), then try again. " +
  "You may also allow the microphone manually: tap the lock or tune icon in the browser address bar, open Site settings, and set Microphone to Allow. " +
  "For the most reliable voice input, please use Google Chrome.";

// Map a getUserMedia / SpeechRecognition error to a status plus formal,
// actionable guidance. The Android overlay block surfaces as NotAllowedError
// (getUserMedia) or "not-allowed" (SpeechRecognition), so both routes give
// the overlay guidance.
export function micErrorGuidance(error) {
  const name = typeof error === "string" ? error : error?.name || error?.error || "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
    case "not-allowed":
    case "service-not-allowed":
      return {
        status: "denied",
        message:
          "Microphone permission was blocked, so voice answers are unavailable. " + OVERLAY_GUIDANCE +
          " You may continue the interview by typing your answers below.",
      };
    case "NotFoundError":
    case "OverconstrainedError":
    case "audio-capture":
      return {
        status: "unavailable",
        message:
          "No working microphone was found on this device. Please check that a microphone is connected and not in use by another application. " +
          "You may continue the interview by typing your answers below.",
      };
    case "NotReadableError":
    case "AbortError":
      return {
        status: "unavailable",
        message:
          "The microphone could not be started. It may be in use by another application; please close other applications using the microphone and test again. " +
          "You may continue the interview by typing your answers below.",
      };
    case "network":
      return {
        status: "unavailable",
        message:
          "Voice recognition could not reach its service. Please check your internet connection and try again, or type your answer below.",
      };
    case "no-speech":
      return {
        status: "granted",
        message: "No speech was detected. Please tap Answer by Voice and speak clearly, or type your answer below.",
      };
    case "aborted":
      return { status: "granted", message: "" };
    default:
      return {
        status: "unavailable",
        message:
          "Voice input could not be started. " + OVERLAY_GUIDANCE +
          " You may continue the interview by typing your answers below.",
      };
  }
}

export function micUnsupportedGuidance() {
  return {
    status: "unsupported",
    message:
      "Voice input is not supported in this browser. Please use Google Chrome for voice answers, " +
      "or continue the interview by typing your answers below.",
  };
}
