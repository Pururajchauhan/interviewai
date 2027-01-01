// Speech transcript building, echo protection, repetition collapse and
// interviewer timing rules for InterviewAI.
// Pure functions only, so they can be unit-tested outside the browser.
//
// Strict owner rule: while the candidate's microphone is open for answering,
// the interviewer must stay completely silent. Text-to-speech is used only
// when the microphone is closed (question delivery, the reaction after an
// answer is submitted, and the closing). Silence prompts and
// acknowledgements during an open microphone are visual text only.

export const TTS_ECHO_BUFFER_MS = 600;
export const ACTIVE_SPEECH_WINDOW_MS = 4000;
export const FIRST_SILENCE_PROMPT_SECONDS = 20;
export const REPEAT_OFFER_SECONDS = 40;
export const STILL_THERE_SECONDS = 75;
export const MID_ANSWER_SILENCE_SECONDS = 25;

const normalize = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const wordsOf = (text) => String(text || "").trim().split(/\s+/).filter(Boolean);

// ---------- Repetition collapse (scoring / display guard) ----------

// Remove a repeated consecutive block of 4+ words, e.g. a speech-recognition
// loop such as "my name is Raj Chauhan ... my name is Raj Chauhan ...".
// Repeats until no consecutive duplicated block remains.
function collapseRepeatedBlocks(text) {
  let words = wordsOf(text);
  let changed = true;
  while (changed) {
    changed = false;
    const norm = words.map((w) => normalize(w));
    outer: for (let len = Math.floor(words.length / 2); len >= 4; len--) {
      for (let i = 0; i + 2 * len <= words.length; i++) {
        let same = true;
        for (let j = 0; j < len; j++) {
          if (norm[i + j] !== norm[i + len + j]) { same = false; break; }
        }
        if (same) {
          words = [...words.slice(0, i + len), ...words.slice(i + 2 * len)];
          changed = true;
          break outer;
        }
      }
    }
  }
  return words.join(" ");
}

// Collapse exact repeated sentences (keeping the first occurrence) and
// repeated consecutive word blocks. Used before scoring and when displaying
// stored answers, so recognition loops never inflate or clutter a report.
export function collapseRepeatedSentences(text) {
  const raw = String(text || "").replace(/\s+/g, " ").trim();
  if (!raw) return "";
  const sentences = raw.match(/[^.!?]+[.!?]?/g)?.map((s) => s.trim()).filter(Boolean) || [raw];
  const seen = new Set();
  const kept = [];
  for (const sentence of sentences) {
    const key = normalize(sentence);
    if (key.split(" ").filter(Boolean).length >= 3 && seen.has(key)) continue;
    seen.add(key);
    kept.push(sentence);
  }
  return collapseRepeatedBlocks(kept.join(" ")).trim();
}

// ---------- Echo protection ----------

// If a recognised segment begins with (a substantial part of) something the
// interviewer just said, strip that echo prefix and keep only the remainder.
export function stripEchoPrefix(segment, interviewerPhrases = []) {
  const segWords = wordsOf(segment);
  if (!segWords.length) return "";
  const segNorm = segWords.map((w) => normalize(w));
  for (const phrase of interviewerPhrases) {
    const phraseNorm = wordsOf(phrase).map((w) => normalize(w)).filter(Boolean);
    if (phraseNorm.length < 3) continue;
    // Longest prefix of the segment that matches the start of the phrase.
    let match = 0;
    while (
      match < segNorm.length &&
      match < phraseNorm.length &&
      segNorm[match] === phraseNorm[match]
    ) match++;
    const isWholePhrase = match === phraseNorm.length;
    const isSubstantialPrefix = match >= 6 && match >= Math.ceil(phraseNorm.length * 0.6);
    if (isWholePhrase || isSubstantialPrefix) {
      return segWords.slice(match).join(" ").trim();
    }
    // The whole segment is contained in the interviewer's phrase: pure echo.
    const segKey = segNorm.join(" ");
    if (segNorm.length >= 3 && phraseNorm.join(" ").includes(segKey)) return "";
  }
  return String(segment || "").trim();
}

export function isEchoSegment(segment, interviewerPhrases = []) {
  return stripEchoPrefix(segment, interviewerPhrases) === "";
}

// ---------- Transcript builder ----------
// One builder per answer. It owns the typed/base text, the confirmed final
// segments and the current interim text. Interim results REPLACE the interim
// text; only NEW final results are appended, exactly once.

export function createTranscriptBuilder({ baseText = "", echoPhrases = [] } = {}) {
  return {
    baseText: String(baseText || "").trim(),
    finalSegments: [],
    interim: "",
    echoPhrases: [...echoPhrases],
    // Per-recognition-session bookkeeping.
    processedFinalIndices: new Set(),
    lastSessionFinals: [],
    pendingReplay: [],
  };
}

// Call when a (new) recognition session starts, including automatic restarts
// after the browser ends recognition during a pause. Finals replayed by the
// new session that match the previous session's finals are ignored.
export function beginRecognitionSession(builder) {
  builder.processedFinalIndices = new Set();
  builder.pendingReplay = [...builder.lastSessionFinals];
  builder.lastSessionFinals = [];
  builder.interim = "";
  return builder;
}

export function setEchoPhrases(builder, phrases) {
  builder.echoPhrases = [...(phrases || [])];
  return builder;
}

function resultTranscript(result) {
  if (!result) return "";
  if (typeof result.transcript === "string") return result.transcript;
  const alt = result[0];
  return typeof alt?.transcript === "string" ? alt.transcript : "";
}

// Apply one SpeechRecognition result event. Options:
//   muted: true while the interviewer is speaking (and for a short buffer
//          afterwards) — every result is ignored so the robot's own voice
//          can never enter the candidate's answer.
// Returns { text, acceptedSpeech } where acceptedSpeech is true only when
// genuine candidate speech (not echo, not a duplicate) was received.
export function applyRecognitionEvent(builder, event, { muted = false } = {}) {
  if (muted || !event || !event.results) {
    return { text: transcriptText(builder), acceptedSpeech: false };
  }
  const startIndex = Number.isInteger(event.resultIndex) ? event.resultIndex : 0;
  let acceptedSpeech = false;
  const interimParts = [];

  for (let i = startIndex; i < event.results.length; i++) {
    const result = event.results[i];
    const raw = resultTranscript(result).trim();
    if (!raw) continue;
    if (!result.isFinal) {
      const cleaned = stripEchoPrefix(raw, builder.echoPhrases);
      if (cleaned) {
        interimParts.push(cleaned);
        acceptedSpeech = true;
      }
      continue;
    }
    // Final result: each index is processed once per session. This is the
    // core fix — earlier code re-appended every final on every event.
    if (builder.processedFinalIndices.has(i)) continue;
    builder.processedFinalIndices.add(i);

    const cleaned = stripEchoPrefix(raw, builder.echoPhrases);
    if (!cleaned) continue; // pure echo of the interviewer

    // Restart replay: the new session re-delivers finals we already stored.
    if (builder.pendingReplay.length) {
      if (normalize(cleaned) === normalize(builder.pendingReplay[0])) {
        builder.pendingReplay.shift();
        continue;
      }
      builder.pendingReplay = [];
    }
    // Identical consecutive segment: a duplicate, not new speech.
    const last = builder.finalSegments[builder.finalSegments.length - 1];
    if (last && normalize(last) === normalize(cleaned)) continue;
    const baseTail = builder.baseText && !builder.finalSegments.length ? builder.baseText : "";
    if (baseTail && normalize(baseTail).endsWith(normalize(cleaned)) && normalize(cleaned).length >= 12) continue;

    builder.finalSegments.push(cleaned);
    builder.lastSessionFinals.push(cleaned);
    acceptedSpeech = true;
  }

  // Interim text is replaced, never appended.
  builder.interim = interimParts.join(" ").trim();
  return { text: transcriptText(builder), acceptedSpeech };
}

export function transcriptText(builder) {
  return [builder.baseText, ...builder.finalSegments, builder.interim]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// Confirmed text only (no interim), with repetition loops collapsed.
export function finalTranscriptText(builder) {
  const text = [builder.baseText, ...builder.finalSegments]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return collapseRepeatedSentences(text);
}

// When recording stops, keep any unconfirmed interim words as a final
// segment (unless they duplicate or echo), then return the clean text.
export function finalizeTranscript(builder) {
  if (builder.interim) {
    const cleaned = stripEchoPrefix(builder.interim, builder.echoPhrases);
    const last = builder.finalSegments[builder.finalSegments.length - 1];
    if (cleaned && !(last && normalize(last) === normalize(cleaned))) {
      builder.finalSegments.push(cleaned);
    }
    builder.interim = "";
  }
  return finalTranscriptText(builder);
}

// ---------- Interviewer timing / silence rules ----------

// The interviewer may use text-to-speech only when the microphone is closed
// and it is not already speaking.
export function canInterviewerSpeak({ micOpen = false, ttsSpeaking = false } = {}) {
  return !micOpen && !ttsSpeaking;
}

// Decide what the interviewer should do on this tick.
// Returns one of:
//   { type: "none" }
//   { type: "visual", key }  — on-screen text only, never spoken
//   { type: "speak", key }   — spoken prompt (microphone closed only)
// Keys: takeTime | repeatOffer | stillThere | continuePrompt | longAnswerNote
export function decideAgentAction({
  phase = "answering",
  micOpen = false,
  ttsSpeaking = false,
  now = Date.now(),
  lastActivityAt = now,
  questionStartedAt = now,
  answerWords = 0,
  promptStage = 0,
  budgetSeconds = 120,
  longAnswerNoted = false,
} = {}) {
  if (phase !== "answering" || ttsSpeaking) return { type: "none" };

  const silentFor = Math.max(0, (now - lastActivityAt) / 1000);
  const onQuestionFor = Math.max(0, (now - questionStartedAt) / 1000);
  const candidateActive = now - lastActivityAt < ACTIVE_SPEECH_WINDOW_MS;

  // Long answers are handled with an on-screen note only. The interviewer
  // never talks over the candidate to manage time.
  const longAnswer = answerWords > 230 || (answerWords > 60 && onQuestionFor > budgetSeconds * 1.5);
  if (longAnswer && !longAnswerNoted && !candidateActive) {
    return { type: "visual", key: "longAnswerNote" };
  }

  // Never speak while the candidate is actively speaking or typing. Any
  // recent speech activity resets the silence timers.
  if (candidateActive) return { type: "none" };

  if (answerWords === 0) {
    if (silentFor >= STILL_THERE_SECONDS && promptStage < 3)
      return micOpen ? { type: "visual", key: "stillThere" } : { type: "speak", key: "stillThere" };
    if (silentFor >= REPEAT_OFFER_SECONDS && promptStage < 2)
      return micOpen ? { type: "visual", key: "repeatOffer" } : { type: "speak", key: "repeatOffer" };
    if (silentFor >= FIRST_SILENCE_PROMPT_SECONDS && promptStage < 1)
      return micOpen ? { type: "visual", key: "takeTime" } : { type: "speak", key: "takeTime" };
    if (silentFor >= 10) return { type: "visual", key: "waiting" };
    return { type: "none" };
  }

  // Mid-answer: only after a long, complete silence may the interviewer
  // check in — and only by voice when the microphone is closed.
  if (silentFor >= MID_ANSWER_SILENCE_SECONDS && promptStage < 5) {
    return micOpen ? { type: "visual", key: "continuePrompt" } : { type: "speak", key: "continuePrompt" };
  }
  return { type: "none" };
}
