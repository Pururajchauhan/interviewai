import React, { useEffect, useRef, useState } from "react";
import { MODES, LANGUAGES, parseResume, detectInterviewFocus, buildQuestions, scoreAnswer, followUpFor, greetingFor, reactionForLanguage, localizeQuestion, detectHindi, HINDI_INSTRUCTION, analyzeAnswer, topMistakes, agentPrompt, liveAcknowledgement, nervousnessLevel } from "./engine.js";
import { SESSION_KEY, serializeSession, readSavedSession, shouldPersistSession, restorePlan, reconstructReviewSession, writeSession, restoreResume, micErrorGuidance, micUnsupportedGuidance, micStatusLabel } from "./session.js";
import { createTranscriptBuilder, beginRecognitionSession, setEchoPhrases, applyRecognitionEvent, finalizeTranscript, collapseRepeatedSentences, canInterviewerSpeak, decideAgentAction, TTS_ECHO_BUFFER_MS } from "./speech.js";
import { createProctorState, registerViolation, recordGazeSample, classifyGaze, shouldFlagLongPauseAfterGaze, isDevtoolsShortcut } from "./proctoring.js";
import { buildFinalResults, summarizeResults } from "./finish.js";

const SAMPLE_RESUME = `Pururaj Chauhan
B.Tech Computer Science and Engineering (Data Science), graduating 2028
Skills: Python, SQL, Machine Learning, Pandas, NumPy, scikit-learn, Power BI, Tableau, Excel, Git, GitHub, Docker
Project: Fake News Detection using BERT - multimodal Streamlit application with text, image, video and voice inputs
Project: CodeWithFlow - virtual internship platform built with Next.js and Supabase
Experience: Data analysis practice projects using SQL and Python; 200+ LeetCode problems solved`;

function Avatar({ state, mode }) {
  const label = { speaking: "Speaking", listening: "Listening", thinking: "Considering your answer", waiting: "Waiting patiently", idle: "Ready" }[state] || "Ready";
  return (
    <div className="avatarWrap">
      <div className={`avatarRing ${state}`}>
      <svg viewBox="0 0 240 240" className={`avatar ${state}`} role="img" aria-label="AI interviewer">
        <defs>
          <radialGradient id="bgGrad" cx="0.5" cy="0.32" r="0.95">
            <stop offset="0" stopColor="#16305c"/><stop offset="0.62" stopColor="#0b1a36"/><stop offset="1" stopColor="#060f22"/>
          </radialGradient>
          <linearGradient id="faceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e3358"/><stop offset="1" stopColor="#101f3c"/>
          </linearGradient>
          <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#38bdf8"/><stop offset="1" stopColor="#2dd4bf"/>
          </linearGradient>
          <linearGradient id="suitGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b2c4f"/><stop offset="1" stopColor="#0c1832"/>
          </linearGradient>
        </defs>
        <circle cx="120" cy="120" r="118" fill="url(#bgGrad)"/>
        <circle cx="120" cy="112" r="86" fill="none" stroke="rgba(56,189,248,0.16)" strokeWidth="1.5"/>
        <circle cx="120" cy="112" r="98" fill="none" stroke="rgba(45,212,191,0.10)" strokeWidth="1.5"/>
        <g className="head">
          <rect x="116" y="26" width="8" height="22" rx="4" fill="#3d5578"/>
          <circle cx="120" cy="22" r="7.5" fill="url(#accentGrad)" className="antenna"/>
          <rect x="44" y="94" width="16" height="40" rx="8" fill="#16294c" stroke="rgba(56,189,248,0.4)"/>
          <rect x="180" y="94" width="16" height="40" rx="8" fill="#16294c" stroke="rgba(56,189,248,0.4)"/>
          <rect x="48" y="104" width="8" height="20" rx="4" fill="url(#accentGrad)" opacity="0.75"/>
          <rect x="184" y="104" width="8" height="20" rx="4" fill="url(#accentGrad)" opacity="0.75"/>
          <rect x="58" y="46" width="124" height="112" rx="46" fill="url(#faceGrad)" stroke="rgba(125,211,252,0.45)" strokeWidth="2"/>
          <rect x="70" y="58" width="100" height="88" rx="38" fill="rgba(4,12,28,0.55)"/>
          <g className="eyes">
            <ellipse cx="95" cy="97" rx="11" ry="12" fill="#e8f6ff" className="eye"/>
            <ellipse cx="145" cy="97" rx="11" ry="12" fill="#e8f6ff" className="eye"/>
            <circle cx="95" cy="98" r="5" fill="#0b2547"/>
            <circle cx="145" cy="98" r="5" fill="#0b2547"/>
            <circle cx="97" cy="95" r="1.8" fill="#ffffff"/>
            <circle cx="147" cy="95" r="1.8" fill="#ffffff"/>
            <path d="M82 80 Q95 74 108 80" stroke="url(#accentGrad)" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <path d="M132 80 Q145 74 158 80" stroke="url(#accentGrad)" strokeWidth="4" fill="none" strokeLinecap="round"/>
          </g>
          <ellipse cx="80" cy="118" rx="9" ry="5" fill="rgba(56,189,248,0.20)"/>
          <ellipse cx="160" cy="118" rx="9" ry="5" fill="rgba(56,189,248,0.20)"/>
          {state === "speaking"
            ? <ellipse cx="120" cy="130" rx="15" ry="10" fill="url(#accentGrad)" className="mouth"/>
            : state === "thinking"
            ? <line x1="105" y1="132" x2="135" y2="132" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round"/>
            : <path d="M103 126 Q120 141 137 126" stroke="url(#accentGrad)" strokeWidth="5" fill="none" strokeLinecap="round"/>}
          <g className="wave" stroke="url(#accentGrad)" strokeWidth="3.5" fill="none" strokeLinecap="round">
            <path d="M30 104 Q22 114 30 124"/><path d="M210 104 Q218 114 210 124"/>
          </g>
        </g>
        <path d="M58 240 Q66 196 120 190 Q174 196 182 240 Z" fill="url(#suitGrad)" stroke="rgba(125,211,252,0.25)"/>
        <path d="M104 192 L120 214 L136 192 L128 240 L112 240 Z" fill="#e8eef9"/>
        <path d="M116 206 L124 206 L122 232 L120 238 L118 232 Z" fill="url(#accentGrad)"/>
      </svg>
      </div>
      <div className="avatarName">AI Interviewer</div>
      <div className="avatarState"><span className={`dot ${state}`}/>{label} · {mode} mode</div>
    </div>
  );
}

const FEATURES = [
  { title: "Resume-Based Questions", text: "Questions are generated from your own resume — your projects, skills and experience.",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></svg> },
  { title: "Live Voice Interview", text: "A formal spoken interview in English or Hindi, with follow-up questions based on your answers.",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg> },
  { title: "Camera Proctoring", text: "Face presence, gaze direction, tab switching and fullscreen activity are monitored throughout.",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg> },
  { title: "Formal Performance Report", text: "A clear pass or fail verdict with per-question scores, feedback and an integrity report.",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/></svg> },
];

export default function App() {
  const [screen, setScreen] = useState("details");
  const [candidate, setCandidate] = useState({ fullName: "", email: "", phone: "", college: "", degree: "", graduationYear: "" });
  const [formErrors, setFormErrors] = useState({});
  const [reviewSession, setReviewSession] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [resume, setResume] = useState(null);
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [duration, setDuration] = useState(15);
  const [count, setCount] = useState(8);
  const [mode, setMode] = useState("Professional");
  const [language, setLanguage] = useState("English");
  const [questions, setQuestions] = useState([]);
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState("");
  const [transcript, setTranscript] = useState([]);
  const [results, setResults] = useState([]);
  const [avatarState, setAvatarState] = useState("idle");
  const [listening, setListening] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [events, setEvents] = useState([]);
  const [integrity, setIntegrity] = useState(100);
  const [cameraOn, setCameraOn] = useState(false);
  const [faceStatus, setFaceStatus] = useState("Camera not started");
  const [hindiWarnings, setHindiWarnings] = useState(0);
  const [history, setHistory] = useState(() => { try { return JSON.parse(localStorage.getItem("interviewai-history") || "[]"); } catch { return []; } });
  const [notice, setNotice] = useState("");
  const [micStatus, setMicStatus] = useState("unknown");
  const [micGuidance, setMicGuidance] = useState("");
  const [deviceTesting, setDeviceTesting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [proctorWarning, setProctorWarning] = useState("");
  const [terminatedReason, setTerminatedReason] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  // A saved session from before a refresh. While this prompt is pending we do
  // not overwrite the saved data with the fresh initial state.
  const [pendingSaved, setPendingSaved] = useState(() => readSavedSession(localStorage));
  const [saveState, setSaveState] = useState(() => pendingSaved
    ? { status: "found", at: pendingSaved.savedAt || "" }
    : { status: "idle", at: "" });
  const detected = detectInterviewFocus(resume || parseResume(resumeText || ""));
  const [agentStatus, setAgentStatus] = useState("");
  const videoRef = useRef(null); const previewRef = useRef(null); const streamRef = useRef(null); const recogRef = useRef(null);
  const answerRef = useRef(null);
  const stateRef = useRef({}); stateRef.current = { screen, qi, questions, results, integrity, events, hindiWarnings, answer, avatarState, language, duration, count };
  const saveRef = useRef(null);
  saveRef.current = { screen, completed: finished, candidate, resumeText, resume, difficulty, duration, count, mode, language, questions, qi, answer, transcript, results, secondsLeft, events, integrity, hindiWarnings, reviewSession, terminatedReason };
  const penaltyRef = useRef({});
  const questionStartRef = useRef(Date.now());
  const hindiThisQuestionRef = useRef(false);
  const lastActivityRef = useRef(Date.now());
  const promptStageRef = useRef(0);
  const interruptRef = useRef(false);
  const supportiveRef = useRef(false);
  const phaseRef = useRef("idle"); // asking | answering | thinking | closing
  const listeningRef = useRef(false);
  const micIntentRef = useRef(false); // candidate wants the mic open
  const ttsSpeakingRef = useRef(false);
  const ttsMutedUntilRef = useRef(0); // recognition ignored until this time
  const speakTokenRef = useRef(0);
  const recentPhrasesRef = useRef([]); // recent interviewer speech, for echo filtering
  const builderRef = useRef(null); // transcript builder for the current answer
  const restartTimesRef = useRef([]);
  const proctorRef = useRef(createProctorState());
  const integrityRef = useRef(100);
  const longAnswerNotedRef = useRef(false);
  const lastBlurRef = useRef(0);
  const endedRef = useRef(false); // interview finished; blocks late timers/callbacks
  const lastSavedPayloadRef = useRef("");

  const logEvent = (type, detail) => {
    setEvents((e) => [...e, { time: new Date().toLocaleTimeString(), type, detail }]);
  };

  // Register a proctoring violation: escalating integrity deduction, a
  // formal on-screen warning (visual only, never spoken over the candidate),
  // a timestamped event for the report/review, and termination when severe
  // violations repeat. A browser cannot see a second phone directly; these
  // are behaviour patterns recorded for review.
  function logViolation(key) {
    if (phaseRef.current === "closing") return null;
    const cooldownMs = { faceAbsent: 15000, gazeSideways: 20000, gazeDown: 20000, gazePattern: 20000, contextMenu: 15000, windowBlur: 15000 }[key] || 8000;
    const event = registerViolation(proctorRef.current, key, { integrity: integrityRef.current, cooldownMs });
    if (!event) return null;
    integrityRef.current = event.integrityAfter;
    setIntegrity(event.integrityAfter);
    setEvents((e) => [...e, { time: new Date().toLocaleTimeString(), type: event.type, detail: event.detail }]);
    setProctorWarning(event.warning);
    if (event.shouldTerminate) {
      setTerminatedReason(event.warning);
      setTimeout(() => finishInterview(null, { terminated: true, reason: event.warning }), 600);
    }
    return event;
  }

  useEffect(() => {
    if (!proctorWarning) return;
    const t = setTimeout(() => setProctorWarning(""), 12000);
    return () => clearTimeout(t);
  }, [proctorWarning]);

  // Interviewer speech. Strict rule: the robot never speaks while the
  // candidate's microphone is open. Legitimate transitions (question,
  // reaction after submission, closing) close the microphone first.
  // Recognition results are ignored while speaking and for a short buffer
  // afterwards, so the robot's own voice can never enter the answer.
  function speak(text, language, onDone, setState) {
    if (listeningRef.current || micIntentRef.current) stopListening();
    recentPhrasesRef.current = [...recentPhrasesRef.current, { text, at: Date.now() }].slice(-6);
    if (builderRef.current) setEchoPhrases(builderRef.current, recentPhrasesRef.current.map((x) => x.text));
    const token = ++speakTokenRef.current;
    let finishedUtterance = false;
    const finish = () => {
      if (finishedUtterance || speakTokenRef.current !== token) return;
      finishedUtterance = true;
      ttsSpeakingRef.current = false;
      ttsMutedUntilRef.current = Date.now() + TTS_ECHO_BUFFER_MS;
      setState && setState("listening");
      onDone && onDone();
    };
    try {
      if (!window.speechSynthesis) { finish(); return; }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = language === "Hindi" ? "hi-IN" : "en-IN";
      u.rate = 0.98;
      const voices = window.speechSynthesis.getVoices();
      const v = voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(language === "Hindi" ? "hi" : "en"));
      if (v) u.voice = v;
      ttsSpeakingRef.current = true;
      setState && setState("speaking");
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
      // Safety net: some mobile browsers never fire onend.
      const words = text.split(/\s+/).filter(Boolean).length;
      setTimeout(finish, Math.min(30000, 3000 + words * 550));
    } catch { finish(); }
  }

  // ---------- Session persistence (survives refresh) ----------
  // Every change is written to localStorage under one key. While a saved
  // session from before a refresh is waiting for the candidate to choose
  // Resume or Start Over, nothing is written over it. Save success/failure
  // is shown on screen, never silent.
  const persistSession = () => {
    if (!shouldPersistSession(pendingSaved)) return;
    const payload = serializeSession(saveRef.current);
    const comparable = JSON.stringify({ ...payload, savedAt: "" });
    if (comparable === lastSavedPayloadRef.current) return; // nothing changed
    const result = writeSession(localStorage, payload);
    if (result.ok) {
      lastSavedPayloadRef.current = comparable;
      setSaveState({ status: "saved", at: result.savedAt });
    } else {
      setSaveState({ status: "error", at: "" });
    }
  };
  useEffect(() => {
    if (!shouldPersistSession(pendingSaved)) return;
    const t = setTimeout(persistSession, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, finished, candidate, resumeText, resume, difficulty, duration, count, mode, language,
      questions, qi, answer, transcript, results, events, integrity, hindiWarnings, reviewSession, terminatedReason, pendingSaved]);
  useEffect(() => {
    // Timer changes every second; save on an interval so the remaining time
    // is never more than a few seconds stale after a refresh. pagehide and
    // visibilitychange are the reliable mobile signals (beforeunload often
    // does not fire when a mobile browser discards or refreshes a tab).
    const iv = setInterval(persistSession, 3000);
    const onHide = () => { if (document.visibilityState === "hidden") persistSession(); };
    window.addEventListener("beforeunload", persistSession);
    window.addEventListener("pagehide", persistSession);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(iv);
      window.removeEventListener("beforeunload", persistSession);
      window.removeEventListener("pagehide", persistSession);
      document.removeEventListener("visibilitychange", onHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSaved]);

  const savedIndicator = (
    <p className={`savedIndicator ${saveState.status}`} role="status">
      {saveState.status === "saved" && `Saved on this device${saveState.at ? ` · ${new Date(saveState.at).toLocaleTimeString()}` : ""} — refreshing will not lose your progress.`}
      {saveState.status === "found" && "A saved session was found on this device. Please choose Resume or Start Over above — nothing has been overwritten."}
      {saveState.status === "error" && "Your progress could not be saved on this device (browser storage is unavailable or full). Please keep this tab open and do not refresh."}
      {saveState.status === "idle" && "Your progress is saved automatically on this device as you go."}
    </p>
  );

  function applySaved(s) {
    setCandidate(s.candidate); setResumeText(s.resumeText); setResume(restoreResume(s));
    setDifficulty(s.difficulty); setDuration(s.duration); setCount(s.count);
    setMode(s.mode); setLanguage(s.language);
    setQuestions(s.questions); setQi(s.qi); setAnswer(collapseRepeatedSentences(s.answer));
    setTranscript(s.transcript);
    setResults((s.results || []).map((r) => ({ ...r, answer: collapseRepeatedSentences(r.answer || "") })));
    setSecondsLeft(s.secondsLeft);
    setEvents(s.events); setIntegrity(s.integrity); integrityRef.current = s.integrity;
    setHindiWarnings(s.hindiWarnings);
    setReviewSession(reconstructReviewSession(s)); setFinished(Boolean(s.completed));
    setTerminatedReason(s.terminatedReason || ""); setProctorWarning(""); setConfirmEnd(false); endedRef.current = Boolean(s.completed);
    proctorRef.current = createProctorState();
    setFormErrors({}); setNotice("");
  }

  async function resumeSavedInterview() {
    const s = pendingSaved; if (!s) return;
    const plan = restorePlan(s);
    applySaved(s); setPendingSaved(null); lastSavedPayloadRef.current = "";
    if (plan.action === "report") { setScreen(plan.screen); return; }
    if (plan.screen === "interview") {
      setScreen("interview");
      setNotice("Your previous session has been restored. The interview will continue from where you left off.");
      setTimeout(async () => {
        await ensureDevices();
        document.documentElement.requestFullscreen?.().catch(() => {});
        const q = s.questions[s.qi];
        if (q) {
          questionStartRef.current = Date.now(); lastActivityRef.current = Date.now();
          promptStageRef.current = 0; interruptRef.current = false; longAnswerNotedRef.current = false;
          builderRef.current = createTranscriptBuilder({ baseText: collapseRepeatedSentences(s.answer) });
          phaseRef.current = "asking";
          const spoken = localizeQuestion(q.text, s.language);
          setTranscript((t) => [...t, { who: "Interviewer", text: spoken }]);
          speak(spoken, s.language, () => { phaseRef.current = "answering"; lastActivityRef.current = Date.now(); }, setAvatarState);
        }
      }, 350);
    } else {
      setScreen(plan.screen);
    }
  }

  function startOver() {
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    setPendingSaved(null); lastSavedPayloadRef.current = ""; setSaveState({ status: "idle", at: "" });
    streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null;
    micIntentRef.current = false; listeningRef.current = false;
    recogRef.current?.stop(); setListening(false);
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    ttsSpeakingRef.current = false; builderRef.current = null;
    proctorRef.current = createProctorState(); integrityRef.current = 100;
    setProctorWarning(""); setTerminatedReason(""); setConfirmEnd(false); endedRef.current = false;
    setScreen("details"); setFinished(false);
    setCandidate({ fullName: "", email: "", phone: "", college: "", degree: "", graduationYear: "" });
    setResumeText(""); setResume(null); setQuestions([]); setQi(0); setAnswer("");
    setTranscript([]); setResults([]); setEvents([]); setIntegrity(100); setHindiWarnings(0);
    setSecondsLeft(0); setReviewSession(null); setFormErrors({}); setNotice(""); setMicGuidance("");
    setCameraOn(false); setFaceStatus("Camera not started");
    setAvatarState("idle"); setAgentStatus(""); phaseRef.current = "idle";
    supportiveRef.current = false;
  }

  async function onResumeFile(file) {
    if (!file) return;
    try {
      if (file.name.toLowerCase().endsWith(".pdf")) {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const data = await file.arrayBuffer();
        const pdf = await pdfjs.getDocument({ data }).promise;
        let text = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          text += content.items.map((it) => it.str).join(" ") + "\n";
        }
        setResumeText(text); setResume(parseResume(text));
      } else {
        const text = await file.text(); setResumeText(text); setResume(parseResume(text));
      }
      setNotice("Resume received and parsed successfully.");
    } catch { setNotice("The resume could not be read. Please paste the resume text instead."); }
  }

  // ---------- Camera and microphone (requested together, before the interview) ----------
  const speechSupported = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  function attachStream() {
    const stream = streamRef.current; if (!stream) return;
    [previewRef.current, videoRef.current].forEach((v) => {
      if (v && v.srcObject !== stream) { v.srcObject = stream; v.play?.().catch(() => {}); }
    });
  }
  useEffect(() => { attachStream(); });

  // Ask for camera and microphone together, during setup, so permission is
  // settled before the interview begins. A live stream is reused and a
  // blocked permission is never re-requested automatically.
  async function ensureDevices() {
    const existing = streamRef.current;
    if (existing && existing.getTracks().some((t) => t.readyState === "live")) {
      attachStream(); setCameraOn(existing.getVideoTracks().length > 0);
      return existing;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraOn(false);
      setFaceStatus("Camera is not available in this browser. The interview will continue without video proctoring.");
      const g = micUnsupportedGuidance(); setMicStatus(g.status); setMicGuidance(g.message);
      return null;
    }
    setMicStatus((s) => (s === "granted" ? s : "checking"));
    const attempts = [{ video: true, audio: true }, { video: true, audio: false }, { video: false, audio: true }];
    let lastError = null;
    for (const constraints of attempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream; attachStream();
        const hasVideo = stream.getVideoTracks().length > 0;
        const hasAudio = stream.getAudioTracks().length > 0;
        setCameraOn(hasVideo);
        setFaceStatus(hasVideo
          ? "Camera active. Face monitoring in progress."
          : "Camera access was not granted. The interview will continue without video proctoring.");
        if (hasAudio) {
          // Permission is now granted for this site; release the microphone
          // track so the recording indicator stays off until voice answers.
          stream.getAudioTracks().forEach((t) => t.stop());
          if (speechSupported) { setMicStatus("granted"); setMicGuidance(""); }
          else { const g = micUnsupportedGuidance(); setMicStatus(g.status); setMicGuidance(g.message); }
        } else if (speechSupported) {
          const g = micErrorGuidance(lastError || "NotFoundError");
          setMicStatus(g.status); setMicGuidance(g.message);
        }
        return stream;
      } catch (err) {
        lastError = err;
        // A permission block (including the Android overlay block) will not
        // change by asking again with different constraints; stop here.
        if (err?.name === "NotAllowedError" || err?.name === "SecurityError") break;
      }
    }
    setCameraOn(false);
    setFaceStatus("Camera access was not granted. The interview will continue without video proctoring.");
    if (speechSupported) {
      const g = micErrorGuidance(lastError);
      setMicStatus(g.status); setMicGuidance(g.message);
    } else {
      const g = micUnsupportedGuidance(); setMicStatus(g.status); setMicGuidance(g.message);
    }
    return null;
  }

  async function testDevices() {
    if (deviceTesting) return;
    setDeviceTesting(true); setMicGuidance("");
    // Explicit candidate action: release any old stream so permission is
    // genuinely re-checked after the candidate fixes browser settings.
    streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null;
    setMicStatus("checking");
    await ensureDevices();
    setDeviceTesting(false);
  }

  // Show the current permission state on the setup screen without prompting.
  useEffect(() => {
    if (screen !== "config" || !navigator.permissions?.query) return;
    let cancelled = false;
    navigator.permissions.query({ name: "microphone" }).then((p) => {
      if (cancelled) return;
      if (!speechSupported) { const g = micUnsupportedGuidance(); setMicStatus(g.status); setMicGuidance(g.message); }
      else if (p.state === "granted") setMicStatus("granted");
      else if (p.state === "denied") { const g = micErrorGuidance("not-allowed"); setMicStatus(g.status); setMicGuidance(g.message); }
      p.onchange = () => {
        if (p.state === "granted") { setMicStatus("granted"); setMicGuidance(""); }
        if (p.state === "denied") { const g = micErrorGuidance("not-allowed"); setMicStatus(g.status); setMicGuidance(g.message); }
      };
    }).catch(() => { /* permissions API unavailable for microphone */ });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useEffect(() => {
    if (screen !== "interview") return;
    const onVis = () => { if (document.hidden) logViolation("tabSwitch"); };
    const onBlur = () => {
      if (document.hidden) return; // tab switch already recorded
      const now = Date.now();
      if (now - lastBlurRef.current < 3000) return;
      lastBlurRef.current = now;
      logViolation("windowBlur");
    };
    const onFs = () => { if (!document.fullscreenElement) logViolation("fullscreenExit"); };
    const onKey = (e) => {
      if (isDevtoolsShortcut(e)) { e.preventDefault(); logViolation("devtoolsShortcut"); }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("keydown", onKey);
    const timer = setInterval(() => setSecondsLeft((s) => { if (s <= 1) { clearInterval(timer); finishInterview(); return 0; } return s - 1; }), 1000);
    let faceTimer = null;
    if ("FaceDetector" in window) {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
      faceTimer = setInterval(async () => {
        const v = videoRef.current; if (!v || v.readyState < 2) return;
        try {
          const faces = await detector.detect(v);
          const b = faces[0]?.boundingBox;
          const sample = {
            faceCount: faces.length,
            cx: b && v.videoWidth ? (b.x + b.width / 2) / v.videoWidth : 0.5,
            cy: b && v.videoHeight ? (b.y + b.height / 2) / v.videoHeight : 0.5,
          };
          const direction = classifyGaze(sample);
          setFaceStatus({
            absent: "No face detected. Please remain in front of the camera.",
            multiple: "Multiple faces detected. Only the candidate may be present.",
            sideways: "Candidate appears to be looking sideways, away from the screen.",
            down: "Candidate appears to be looking down, away from the screen.",
            present: "Face detected. Candidate is present.",
          }[direction]);
          // A single glance is recorded silently; repeated looking down or
          // sideways becomes a formal violation (possible second device).
          recordGazeSample(proctorRef.current, sample).forEach((key) => logViolation(key));
        } catch { /* detector unavailable */ }
      }, 2500);
    } else if (cameraOn) setFaceStatus("Camera active. Automated face and gaze detection is not supported in this browser, so looking away cannot be detected here; tab, window-focus, fullscreen, paste and shortcut monitoring remain active.");
    return () => { document.removeEventListener("visibilitychange", onVis); window.removeEventListener("blur", onBlur); document.removeEventListener("fullscreenchange", onFs); document.removeEventListener("keydown", onKey); clearInterval(timer); if (faceTimer) clearInterval(faceTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);


  // Conversational agent awareness with the strict microphone rule:
  // while the candidate's microphone is open the interviewer stays
  // completely silent — every prompt and acknowledgement is visual text
  // only. Spoken prompts happen only with the microphone closed, after a
  // genuine long silence, and never while the candidate is speaking.
  useEffect(() => {
    if (screen !== "interview") return;
    const tick = setInterval(() => {
      const st = stateRef.current;
      if (phaseRef.current !== "answering" || ttsSpeakingRef.current || endedRef.current) return;
      const now = Date.now();
      const words = (st.answer || "").split(/\s+/).filter(Boolean).length;
      const budget = Math.max(45, (st.duration * 60) / Math.max(1, st.count));

      if (shouldFlagLongPauseAfterGaze(proctorRef.current, { now, lastActivityAt: lastActivityRef.current })) {
        logViolation("longPauseAfterGaze");
      }

      const action = decideAgentAction({
        phase: phaseRef.current,
        micOpen: listeningRef.current || micIntentRef.current,
        ttsSpeaking: ttsSpeakingRef.current,
        now,
        lastActivityAt: lastActivityRef.current,
        questionStartedAt: questionStartRef.current,
        answerWords: words,
        promptStage: promptStageRef.current,
        budgetSeconds: budget,
        longAnswerNoted: longAnswerNotedRef.current,
      });

      const stageFor = { takeTime: 1, repeatOffer: 2, stillThere: 3, continuePrompt: 5 };
      if (action.type === "visual") {
        if (stageFor[action.key]) promptStageRef.current = stageFor[action.key];
        if (action.key === "longAnswerNote") longAnswerNotedRef.current = true;
        setAvatarState(action.key === "waiting" || action.key === "takeTime" ? "waiting" : "listening");
        setAgentStatus(agentPrompt(st.language, action.key) || liveAcknowledgement(st.answer, st.language));
        return;
      }
      if (action.type === "speak") {
        // Microphone is closed and the silence is genuine; only now may
        // the interviewer speak.
        if (!canInterviewerSpeak({ micOpen: listeningRef.current || micIntentRef.current, ttsSpeaking: ttsSpeakingRef.current })) return;
        if (stageFor[action.key]) promptStageRef.current = stageFor[action.key];
        const text = agentPrompt(st.language, action.key);
        setTranscript((t) => [...t, { who: "Interviewer", text }]);
        phaseRef.current = "asking";
        setAvatarState("speaking");
        speak(text, st.language, () => { phaseRef.current = "answering"; lastActivityRef.current = Date.now(); }, setAvatarState);
        return;
      }
      // No prompt due: visual acknowledgement only, never spoken.
      setAvatarState("listening");
      setAgentStatus(liveAcknowledgement(st.answer, st.language));
    }, 1000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  function askQuestion(index, qs) {
    if (endedRef.current || phaseRef.current === "closing") return;
    const q = qs[index]; if (!q) return;
    stopListening();
    builderRef.current = null; setAnswer("");
    questionStartRef.current = Date.now(); hindiThisQuestionRef.current = false;
    lastActivityRef.current = Date.now(); promptStageRef.current = 0; interruptRef.current = false;
    longAnswerNotedRef.current = false;
    phaseRef.current = "asking"; setAgentStatus(language === "Hindi" ? "प्रश्न पूछा जा रहा है" : "Asking the question");
    const spoken = localizeQuestion(q.text, language);
    setTranscript((t) => [...t, { who: "Interviewer", text: spoken }]);
    speak(spoken, language, () => { phaseRef.current = "answering"; lastActivityRef.current = Date.now(); }, setAvatarState);
  }

  async function startInterview() {
    const parsed = resume || parseResume(resumeText || SAMPLE_RESUME);
    setResume(parsed);
    const qs = buildQuestions({ resume: parsed, difficulty, count });
    setQuestions(qs); setQi(0); setResults([]); setTranscript([]); setEvents([]);
    setIntegrity(100); integrityRef.current = 100; proctorRef.current = createProctorState();
    setProctorWarning(""); setTerminatedReason(""); setConfirmEnd(false); endedRef.current = false; builderRef.current = null;
    setHindiWarnings(0); setAnswer("");
    setSecondsLeft(duration * 60); setFinished(false); setScreen("interview");
    setTimeout(async () => {
      await ensureDevices();
      document.documentElement.requestFullscreen?.().catch(() => {});
      const greet = greetingFor(language, mode, (candidate.fullName || parsed.name).split(" ")[0]);
      setTranscript([{ who: "Interviewer", text: greet }]);
      speak(greet, language, () => askQuestion(0, qs), setAvatarState);
    }, 350);
  }

  // Close the microphone. Returns the clean final answer text.
  function stopListening() {
    micIntentRef.current = false;
    listeningRef.current = false;
    setListening(false);
    try { recogRef.current?.stop(); } catch { /* already stopped */ }
    if (builderRef.current) {
      const text = finalizeTranscript(builderRef.current);
      setAnswer(text);
      return text;
    }
    return collapseRepeatedSentences(stateRef.current.answer || "");
  }

  function startRecognition(isRestart = false) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    if (!builderRef.current) {
      builderRef.current = createTranscriptBuilder({
        baseText: collapseRepeatedSentences(stateRef.current.answer || ""),
        echoPhrases: recentPhrasesRef.current.map((x) => x.text),
      });
    } else {
      setEchoPhrases(builderRef.current, recentPhrasesRef.current.map((x) => x.text));
    }
    beginRecognitionSession(builderRef.current);
    const r = new SR();
    r.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    r.interimResults = true; r.continuous = true;
    r.onresult = (e) => {
      // Ignore everything while the interviewer is speaking and for a
      // short buffer afterwards, so its voice is never transcribed.
      const muted = ttsSpeakingRef.current || Date.now() < ttsMutedUntilRef.current;
      const { text, acceptedSpeech } = applyRecognitionEvent(builderRef.current, e, { muted });
      if (acceptedSpeech) {
        lastActivityRef.current = Date.now();
        setAnswer(text);
      }
    };
    const markActivity = () => {
      if (!ttsSpeakingRef.current && Date.now() >= ttsMutedUntilRef.current) {
        lastActivityRef.current = Date.now();
      }
    };
    r.onspeechstart = markActivity;
    r.onsoundstart = markActivity;
    r.onstart = () => { setMicStatus("granted"); setMicGuidance(""); };
    r.onend = () => {
      listeningRef.current = false;
      if (builderRef.current?.interim) setAnswer(finalizeTranscript(builderRef.current));
      // The browser often ends recognition during a pause. If the candidate
      // still wants the microphone open, restart it; the transcript builder
      // ignores any finals the new session replays.
      if (micIntentRef.current && phaseRef.current === "answering" && !ttsSpeakingRef.current) {
        const now = Date.now();
        restartTimesRef.current = restartTimesRef.current.filter((t) => now - t < 10000);
        if (restartTimesRef.current.length >= 6) {
          micIntentRef.current = false; setListening(false);
          setMicGuidance("Voice input stopped repeatedly. Please tap Answer by Voice to try again, or type your answer below.");
          return;
        }
        restartTimesRef.current.push(now);
        setTimeout(() => {
          if (micIntentRef.current && phaseRef.current === "answering" && !ttsSpeakingRef.current) {
            startRecognition(true);
          } else {
            setListening(false);
          }
        }, 300);
      } else {
        setListening(false);
      }
    };
    r.onerror = (e) => {
      const code = e?.error || "";
      if (code === "no-speech" || code === "aborted") return; // onend restarts if still wanted
      micIntentRef.current = false;
      listeningRef.current = false;
      setListening(false);
      const g = micErrorGuidance(code);
      setMicStatus(g.status);
      if (g.message) setMicGuidance(g.message);
      if (g.status === "denied" || g.status === "unavailable") answerRef.current?.focus();
    };
    recogRef.current = r;
    try {
      r.start();
      listeningRef.current = true;
      setListening(true);
      setAvatarState("listening");
      setAgentStatus(language === "Hindi" ? "सुन रहा है — साक्षात्कारकर्ता मौन रहेगा" : "Listening — the interviewer will remain silent while your microphone is open");
      return true;
    } catch {
      listeningRef.current = false;
      if (!isRestart) {
        const g = micErrorGuidance(""); setMicStatus(g.status); setMicGuidance(g.message);
        answerRef.current?.focus();
      }
      return false;
    }
  }

  function toggleListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const g = micUnsupportedGuidance(); setMicStatus(g.status); setMicGuidance(g.message);
      answerRef.current?.focus(); return;
    }
    if (listening || micIntentRef.current) { stopListening(); return; }
    // The microphone opens only for answering, never while the interviewer
    // is speaking (echo protection) or still asking the question.
    if (ttsSpeakingRef.current || Date.now() < ttsMutedUntilRef.current || phaseRef.current !== "answering") {
      setMicGuidance("Please wait for the interviewer to finish the question, then tap Answer by Voice.");
      return;
    }
    if (micStatus === "denied" || micStatus === "unavailable" || micStatus === "unsupported") {
      if (!micGuidance) setMicGuidance(micErrorGuidance("not-allowed").message);
      answerRef.current?.focus(); return;
    }
    micIntentRef.current = true;
    lastActivityRef.current = Date.now();
    if (!startRecognition()) micIntentRef.current = false;
  }

  function submitAnswer() {
    if (endedRef.current || confirmEnd) return;
    const q = questions[qi]; if (!q) return;
    // Closing the microphone first is what allows the interviewer to speak.
    const text = collapseRepeatedSentences(stopListening() || answer.trim());
    builderRef.current = null;
    if (language === "English" && detectHindi(text)) {
      const n = hindiWarnings + 1; setHindiWarnings(n); hindiThisQuestionRef.current = true;
      logEvent("Hindi response detected", `Candidate responded in Hindi during an English interview (occurrence ${n}).`);
      setTranscript((t) => [...t, { who: "Candidate", text: text || "(no answer)" }, { who: "Interviewer", text: HINDI_INSTRUCTION }]);
      setAnswer(""); setAvatarState("speaking");
      speak(HINDI_INSTRUCTION, "English", () => askQuestion(qi, questions), setAvatarState);
      return;
    }
    const scored = scoreAnswer(text, q);
    const record = { question: localizeQuestion(q.text, language), topic: q.topic, answer: text, keywords: q.keywords || [],
      responseSeconds: Math.round((Date.now() - questionStartRef.current) / 1000),
      hindiUsed: hindiThisQuestionRef.current, ...scored };
    const nextResults = [...results, record]; setResults(nextResults);
    setTranscript((t) => [...t, { who: "Candidate", text: text || "(no answer)" }]);
    setAnswer(""); setAvatarState("thinking"); phaseRef.current = "thinking"; setAgentStatus(language === "Hindi" ? "उत्तर पर विचार किया जा रहा है" : "Considering your answer");
    let reaction = reactionForLanguage(language, scored.score, mode, text);
    if (nervousnessLevel(nextResults) >= 4 && !supportiveRef.current) {
      supportiveRef.current = true;
      reaction = `${agentPrompt(language, "supportive")} ${reaction}`;
    }
    const follow = followUpFor(text, q);
    setTimeout(() => {
      if (endedRef.current || phaseRef.current === "closing") return;
      setTranscript((t) => [...t, { who: "Interviewer", text: reaction }]);
      speak(reaction, language, () => {
        if (follow && qi + 1 < questions.length && !q.topic.startsWith("Follow")) {
          const qs = [...questions.slice(0, qi + 1), follow, ...questions.slice(qi + 1)];
          setQuestions(qs); setQi(qi + 1); askQuestion(qi + 1, qs);
        } else if (qi + 1 < questions.length) { setQi(qi + 1); askQuestion(qi + 1, questions); }
        else finishInterview(nextResults);
      }, setAvatarState);
    }, 900);
  }

  // Ask before ending. The microphone is closed first so the candidate's
  // words so far are captured and the interviewer cannot talk over the
  // dialog; cancelling simply returns to the interview.
  function requestEndInterview() {
    if (endedRef.current || phaseRef.current === "closing") return;
    stopListening();
    setConfirmEnd(true);
  }

  // End at any stage — including before any answer is submitted. Stops the
  // microphone, recognition, interviewer speech and camera, scores the
  // answers given so far (including the in-progress one), marks every
  // remaining question as unanswered, and goes straight to the report.
  function finishInterview(finalResults, opts = {}) {
    if (endedRef.current || phaseRef.current === "closing") return;
    endedRef.current = true;
    phaseRef.current = "closing";
    setConfirmEnd(false);

    const currentAnswer = stopListening();
    builderRef.current = null;
    speakTokenRef.current += 1; // invalidate any pending speech callback
    ttsSpeakingRef.current = false;
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    document.exitFullscreen?.().catch(() => {});

    const res = buildFinalResults({
      questions: stateRef.current.questions,
      results: finalResults || stateRef.current.results,
      currentIndex: stateRef.current.qi,
      currentAnswer: finalResults ? "" : currentAnswer,
      language,
      responseSeconds: (Date.now() - questionStartRef.current) / 1000,
      hindiUsed: hindiThisQuestionRef.current,
    });
    const { overall, passed } = summarizeResults(res, integrityRef.current, Boolean(opts.terminated));
    const reason = opts.terminated ? (opts.reason || terminatedReason) : "";
    if (reason) setTerminatedReason(reason);
    setResults(res);
    setAnswer("");
    setFinished(true);
    setAvatarState("idle");
    setAgentStatus(language === "Hindi" ? "साक्षात्कार समाप्त हो गया है" : "The interview has ended");

    const entry = { date: new Date().toLocaleString(), focus: detected.focus, language, mode, overall, passed,
      integrity: integrityRef.current, candidate, endedEarly: Boolean(opts.endedEarly),
      results: res, events: stateRef.current.events, hindiWarnings: stateRef.current.hindiWarnings,
      terminatedReason: reason };
    const hist = [entry, ...history].slice(0, 20); setHistory(hist);
    try { localStorage.setItem("interviewai-history", JSON.stringify(hist)); } catch { /* ignore */ }
    // Persist the completed session immediately, so a refresh shows the
    // saved report instead of trapping the candidate back in the interview.
    const payload = serializeSession({
      ...saveRef.current, screen: "report", completed: true, results: res,
      answer: "", reviewSession: null, terminatedReason: reason,
    });
    const written = writeSession(localStorage, payload);
    if (written.ok) {
      lastSavedPayloadRef.current = JSON.stringify({ ...payload, savedAt: "" });
      setSaveState({ status: "saved", at: written.savedAt });
    } else {
      setSaveState({ status: "error", at: "" });
    }
    setScreen("report");
  }

  const { overall, passed } = summarizeResults(results, integrity, Boolean(terminatedReason));
  const strengths = results.filter((r) => r.score >= 70).map((r) => r.topic);
  const weaknesses = results.filter((r) => r.score < 50).map((r) => r.topic);

  function downloadReport() {
    const lines = [
      "InterviewAI — Formal Interview Performance Report", "",
      `Candidate: ${candidate.fullName || resume?.name || "Candidate"}`, `Detected interview focus: ${detected.focus}`, `Interview language: ${language}`,
      `Interviewer mode: ${mode}`, `Date: ${new Date().toLocaleString()}`, "",
      `Overall score: ${overall}/100`, `Result: ${passed ? "PASS" : "FAIL"}`,
      `Integrity score: ${integrity}/100`, `Hindi-response warnings: ${hindiWarnings}`,
      ...(terminatedReason ? [`Interview terminated: ${terminatedReason}`] : []), "",
      "Question-wise assessment:",
      ...results.flatMap((r, i) => [`${i + 1}. [${r.topic}] ${r.question}`, `   Score: ${r.score}/100`, `   Answer: ${collapseRepeatedSentences(r.answer || "") || "(no answer)"}`, `   Feedback: ${r.feedback}`, ""]),
      "Integrity events:",
      ...(events.length ? events.map((e) => `- ${e.time} — ${e.type}: ${e.detail}`) : ["- No integrity events were recorded."]),
      "", "Note: Scores are generated by an automated practice system and are indicative only.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "InterviewAI-Report.txt"; a.click();
  }

  function validateDetails() {
    const e = {};
    if (!candidate.fullName.trim() || candidate.fullName.trim().split(/\s+/).length < 2) e.fullName = "Please enter your full name (first and last name).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(candidate.email.trim())) e.email = "Please enter a valid email address.";
    const digits = candidate.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) e.phone = "Please enter a valid phone number with at least 10 digits.";
    if (!candidate.college.trim()) e.college = "Please enter your college or institution.";
    if (!candidate.degree.trim()) e.degree = "Please enter your degree or course.";
    const yr = parseInt(candidate.graduationYear, 10);
    if (!yr || yr < 1990 || yr > 2040) e.graduationYear = "Please enter a valid graduation year.";
    if (!resumeText.trim()) e.resume = "Please upload your resume or paste the resume text.";
    setFormErrors(e);
    return Object.keys(e).length === 0;
  }
  function proceedToConfig() {
    if (!validateDetails()) { setNotice("Please complete the candidate details correctly before proceeding."); return; }
    setNotice(""); setScreen("config");
  }
  function openReview(session) { setReviewSession(session); setFinished(true); setScreen("review"); }
  const currentSession = { date: new Date().toLocaleString(), focus: detected.focus, language, mode, overall, passed: passed && !terminatedReason, integrity, candidate, results, events, hindiWarnings, terminatedReason };

  if (screen === "details") return (
    <main className="page">
      {pendingSaved && (
        <section className="card resumeBanner" role="alert">
          <h2>{pendingSaved.completed ? "Previous Interview Report Available" : "Resume Your Interview"}</h2>
          <p>
            {pendingSaved.completed
              ? "A completed interview report from your previous visit is saved on this device. You may view the report and review, or start over."
              : `An unfinished interview session${pendingSaved.candidate?.fullName ? ` for ${pendingSaved.candidate.fullName}` : ""} was saved on this device${pendingSaved.screen === "interview" && pendingSaved.questions.length ? ` at question ${Math.min(pendingSaved.qi + 1, pendingSaved.questions.length)} of ${pendingSaved.questions.length}` : ""}. Your details, answers and progress have been preserved.`}
          </p>
          <div className="actions">
            <button className="primary" onClick={resumeSavedInterview}>
              {pendingSaved.completed ? "View Saved Report" : "Resume Your Interview"}
            </button>
            <button className="ghost" onClick={startOver}>Start Over</button>
          </div>
        </section>
      )}
      {savedIndicator}
      <header className="hero">
        <div className="brand">InterviewAI</div>
        <h1>Live <span className="gradText">AI Interview</span> Practice</h1>
        <p>A formal interview conducted by an AI interviewer, based on your resume, with voice interaction, camera proctoring, and a detailed performance report.</p>
        <div className="features">
          {FEATURES.map((f) => (
            <div className="feature" key={f.title}>
              <div className="icon">{f.icon}</div><h3>{f.title}</h3><p>{f.text}</p>
            </div>
          ))}
        </div>
      </header>
      <fieldset className="plainFieldset" disabled={Boolean(pendingSaved)}>
      <section className="card">
        <h2><span className="step">1</span>Candidate Details</h2>
        <p className="formIntro">Please provide your formal details before the interview. Your name will be used by the interviewer and shown on your report.</p>
        <div className="formGrid">
          <label>Full name *
            <input type="text" placeholder="e.g. Pururaj Chauhan" value={candidate.fullName}
              onChange={(e) => setCandidate({ ...candidate, fullName: e.target.value })} />
            {formErrors.fullName && <span className="fieldError">{formErrors.fullName}</span>}</label>
          <label>Email address *
            <input type="email" placeholder="e.g. name@example.com" value={candidate.email}
              onChange={(e) => setCandidate({ ...candidate, email: e.target.value })} />
            {formErrors.email && <span className="fieldError">{formErrors.email}</span>}</label>
          <label>Phone number *
            <input type="tel" placeholder="e.g. 9876543210" value={candidate.phone}
              onChange={(e) => setCandidate({ ...candidate, phone: e.target.value })} />
            {formErrors.phone && <span className="fieldError">{formErrors.phone}</span>}</label>
          <label>College / Institution *
            <input type="text" placeholder="e.g. Noida Institute of Engineering and Technology" value={candidate.college}
              onChange={(e) => setCandidate({ ...candidate, college: e.target.value })} />
            {formErrors.college && <span className="fieldError">{formErrors.college}</span>}</label>
          <label>Degree / Course *
            <input type="text" placeholder="e.g. B.Tech CSE (Data Science)" value={candidate.degree}
              onChange={(e) => setCandidate({ ...candidate, degree: e.target.value })} />
            {formErrors.degree && <span className="fieldError">{formErrors.degree}</span>}</label>
          <label>Graduation year *
            <input type="number" placeholder="e.g. 2028" value={candidate.graduationYear}
              onChange={(e) => setCandidate({ ...candidate, graduationYear: e.target.value })} />
            {formErrors.graduationYear && <span className="fieldError">{formErrors.graduationYear}</span>}</label>
        </div>
      </section>
      <section className="card">
        <h2><span className="step">2</span>Candidate Resume</h2>
        <input type="file" accept=".pdf,.txt" onChange={(e) => onResumeFile(e.target.files[0])} />
        <textarea rows={7} placeholder="Or paste your resume text here." value={resumeText}
          onChange={(e) => { setResumeText(e.target.value); setResume(parseResume(e.target.value)); }} />
        {formErrors.resume && <p className="fieldError">{formErrors.resume}</p>}
        <button className="ghost" onClick={() => { setResumeText(SAMPLE_RESUME); setResume(parseResume(SAMPLE_RESUME)); }}>Use sample resume</button>
        {resume && resumeText && <div className="parsed"><strong>Skills detected:</strong>
          {resume.skills.length ? <span className="chips">{resume.skills.map((sk) => <span className="chip" key={sk}>{sk}</span>)}</span> : " None detected"}
          <strong>Projects:</strong> {resume.projects.join(" | ") || "None detected"}</div>}
        {notice && <p className="notice">{notice}</p>}
        <button className="primary beginBtn" onClick={proceedToConfig}>Continue to Interview Configuration</button>
      </section>
      </fieldset>
      {history.length > 0 && <section className="card"><h2>Previous Interviews</h2>
        <div className="tableWrap"><table><thead><tr><th>Date</th><th>Candidate</th><th>Focus</th><th>Language</th><th>Score</th><th>Result</th><th>Review</th></tr></thead>
        <tbody>{history.map((h, i) => <tr key={i}><td>{h.date}</td><td>{h.candidate?.fullName || "-"}</td><td>{h.focus || h.role || "-"}</td><td>{h.language}</td><td>{h.overall}/100</td>
          <td><span className={`pill ${h.passed ? "pass" : "fail"}`}>{h.passed ? "PASS" : "FAIL"}</span></td>
          <td>{h.results?.length ? <button className="smallBtn" onClick={() => openReview(h)}>Review</button> : <span className="scoreMeta">Not available</span>}</td></tr>)}</tbody></table></div>
      </section>}
      <footer>InterviewAI — a student portfolio project by Pururaj Chauhan. All processing takes place in your browser.</footer>
    </main>
  );

  if (screen === "config") return (
    <main className="page">
      <header className="hero">
        <div className="brand">InterviewAI</div>
        <h1>Interview <span className="gradText">Configuration</span></h1>
        <p>Welcome, {candidate.fullName}. Please configure your interview below. The interviewer will address you by name and ask questions based on your resume.</p>
      </header>
      <section className="card grid">
        <h2 className="full"><span className="step">3</span>Interview Settings</h2>
        <label>Interview language<select value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></label>
        <div className="detectedFocus full">
          <span className="detectedLabel">Detected interview focus</span>
          <strong>{detected.focus}</strong>
          <span className="detectedNote">Based on your resume{detected.evidence.length ? ` — signals detected: ${detected.evidence.join(", ")}` : ""}. Questions will be drawn from your projects, skills and this focus area. No manual selection is required.</span>
        </div>
        <label>Difficulty<select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>{["Beginner","Intermediate","Advanced"].map((d) => <option key={d}>{d}</option>)}</select></label>
        <label>Interviewer mode<select value={mode} onChange={(e) => setMode(e.target.value)}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Duration (minutes)<select value={duration} onChange={(e) => setDuration(+e.target.value)}>{[5,15,30,60].map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
        <label>Number of questions<select value={count} onChange={(e) => setCount(+e.target.value)}>{[5,8,10,15,20].map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      </section>
      <section className="card">
        <h2><span className="step">4</span>Camera and Microphone Check</h2>
        <p className="formIntro">
          Please test your camera and microphone before the interview begins, so that permission is
          granted in advance. When the browser asks, please allow both the camera and the microphone.
          If voice input is unavailable, you may still answer every question by typing.
        </p>
        <div className="deviceCheck">
          <div className="devicePreview">
            <video ref={previewRef} autoPlay muted playsInline className="cam previewCam" />
            {!cameraOn && <div className="camFallback">Camera preview will appear here after the test.</div>}
          </div>
          <div className="deviceStatus">
            <p><span className={`statusDot ${cameraOn ? "ok" : "idle"}`} />
              {cameraOn ? "Camera ready" : "Camera not tested yet"}</p>
            <p><span className={`statusDot ${micStatus === "granted" ? "ok" : micStatus === "checking" ? "checking" : micStatus === "unknown" ? "idle" : "bad"}`} />
              {micStatusLabel(micStatus)}</p>
            <button onClick={testDevices} disabled={deviceTesting}>
              {deviceTesting ? "Testing…" : "Test Camera and Microphone"}
            </button>
          </div>
        </div>
        {micGuidance && <p className="notice micNotice">{micGuidance}</p>}
      </section>
      <section className="card">
        <h2><span className="step">5</span>Instructions</h2>
        <ul className="instructions">
          <li>Please remain seated in front of the camera for the duration of the interview.</li>
          <li>While your microphone is open for answering, the interviewer will remain completely silent and will not interrupt you. Guidance during that time appears as on-screen text only.</li>
          <li>Conduct is monitored throughout: face presence, repeated looking down or sideways, tab switching, window focus, fullscreen exit, pasting into the answer box, right-click and developer-tools shortcuts. Violations receive a formal warning, reduce the integrity score, and are recorded with timestamps. Severe repeated violations will end the interview.</li>
          <li>Please note the honest limit of browser proctoring: it cannot see a second phone or another device in the room. It detects behaviour patterns that suggest one, such as repeatedly looking down or away, and records them for review.</li>
          <li>The interview will be conducted in {language}. {language === "English" ? "Responses in Hindi will be corrected and recorded." : "Please respond in Hindi."}</li>
          <li>You may answer by voice or by typing. A formal performance report and a detailed interview review will be generated at the conclusion.</li>
          <li>You may end the interview at any time using the End Interview button, which remains visible at the top of the interview room. Answers given so far will be scored, and unanswered questions will be marked as no answer.</li>
        </ul>
        {notice && <p className="notice">{notice}</p>}
        <div className="actions">
          <button className="ghost" onClick={() => setScreen("details")}>Back to Candidate Details</button>
        </div>
        <button className="primary beginBtn" onClick={startInterview}>Begin Interview</button>
        {savedIndicator}
      </section>
      <footer>InterviewAI — a student portfolio project by Pururaj Chauhan. All processing takes place in your browser.</footer>
    </main>
  );

  if (screen === "interview") return (
    <main className="room" onContextMenu={(e) => { e.preventDefault(); logViolation("contextMenu"); }}>
      <div className="roomBar">
        <span className="brandMini">InterviewAI</span><span className="roomMeta">{detected.focus} · {language} · {mode} mode</span>
        <span className="roomQuestion">Question {Math.min(qi + 1, questions.length)} of {questions.length}</span>
        <span className={secondsLeft < 120 ? "timer low" : "timer"}>{String(Math.floor(secondsLeft / 60)).padStart(2,"0")}:{String(secondsLeft % 60).padStart(2,"0")}</span>
        <button type="button" className="endInterviewBtn" onClick={requestEndInterview}>End Interview</button>
      </div>
      <div className="progressWrap"><div className="progressBar" style={{ width: `${questions.length ? (Math.min(qi + 1, questions.length) / questions.length) * 100 : 0}%` }}/></div>
      <div className="progressLabel"><span>Interview progress</span><span>{questions.length ? Math.round((Math.min(qi + 1, questions.length) / questions.length) * 100) : 0}%</span></div>
      {savedIndicator}
      {proctorWarning && <div className="proctorWarning" role="alert">{proctorWarning}</div>}
      <div className="split">
        <section className="panel interviewer"><Avatar state={avatarState} mode={mode}/>
          {agentStatus && <div className="agentStatus"><span className="agentPulse"/>{agentStatus}</div>}
          <div className="currentQ"><span className="qLabel">Current Question · Suggested time {Math.max(1, Math.round(duration / Math.max(1, count)))} min</span>{questions[qi] ? localizeQuestion(questions[qi].text, language) : ""}</div>
          <div className="namePlate"><span className="recDot"/>AI Interviewer</div>
        </section>
        <section className="panel candidate">
          <video ref={videoRef} autoPlay muted playsInline className="cam"/>
          {!cameraOn && <div className="camFallback">Camera is not active.<br/>The interview will continue without video proctoring.</div>}
          <div className="namePlate"><span className="recDot"/>{candidate.fullName || resume?.name || "Candidate"}</div>
          <div className="faceStatus">{faceStatus}</div>
          <div className="integrity">
            <div className="integrityHead"><span>Integrity Score</span><span>{integrity}/100</span></div>
            <div className="meter"><span className={integrity >= 80 ? "ok" : integrity >= 60 ? "mid" : "low"} style={{ width: `${integrity}%` }}/></div>
          </div>
        </section>
      </div>
      <section className="answerBox">
        <div className="micBar">
          <span><span className={`statusDot ${micStatus === "granted" ? "ok" : micStatus === "checking" ? "checking" : micStatus === "unknown" ? "idle" : "bad"}`} />
            {micStatusLabel(micStatus)}</span>
          <span className="micHint">You may answer by voice, or type your answer below. While your microphone is open, the interviewer remains completely silent.</span>
        </div>
        {micGuidance && <p className="notice micNotice">{micGuidance}</p>}
        <textarea ref={answerRef} rows={4} value={answer}
          onPaste={(e) => { e.preventDefault(); logViolation("pasteAttempt"); }}
          onDrop={(e) => { e.preventDefault(); logViolation("pasteAttempt"); }}
          onChange={(e) => {
            lastActivityRef.current = Date.now();
            setAnswer(e.target.value);
            if (builderRef.current) {
              builderRef.current.baseText = e.target.value.trim();
              builderRef.current.finalSegments = [];
              builderRef.current.interim = "";
            }
          }}
          placeholder={language === "Hindi" ? "अपना उत्तर यहाँ लिखिए, या माइक्रोफ़ोन का उपयोग कीजिए।" : "Type your answer here, or use the microphone to answer by voice."}/>
        <div className="actions">
          <button onClick={toggleListening} className={listening ? "danger" : ""}>{listening ? "Stop Recording" : "Answer by Voice"}</button>
          <button className="primary" onClick={submitAnswer}>Submit Answer</button>
          <button type="button" className="endInterviewBtn" onClick={requestEndInterview}>End Interview</button>
        </div>
        {notice && <p className="notice">{notice}</p>}
      </section>
      <section className="transcript"><h3>Live Transcript</h3>
        {transcript.map((t, i) => <div key={i} className={`bubble ${t.who === "Interviewer" ? "interviewer" : "candidate"}`}><span className="who">{t.who}</span>{t.text}</div>)}
      </section>
      <section className="events"><h3>Integrity Events</h3>
        {events.length ? events.map((e, i) => <p key={i}>{e.time} — {e.type}: {e.detail}</p>) : <p className="none">No integrity events recorded.</p>}
      </section>
      {confirmEnd && (
        <div className="dialogOverlay" role="presentation" onClick={() => setConfirmEnd(false)}>
          <div className="dialogCard" role="dialog" aria-modal="true" aria-labelledby="endInterviewTitle"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === "Escape") setConfirmEnd(false); }}>
            <h2 id="endInterviewTitle">End Interview</h2>
            <p>Are you sure you want to end the interview? Your answers so far will be scored.</p>
            <p className="dialogNote">Questions you have not answered will be marked as no answer. Your report and interview review will be shown next.</p>
            <div className="actions dialogActions">
              <button type="button" className="ghost" autoFocus onClick={() => setConfirmEnd(false)}>Cancel</button>
              <button type="button" className="danger" onClick={() => finishInterview(null, { endedEarly: true })}>End Interview</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );

  if (screen === "review" && reviewSession) {
    const sess = reviewSession;
    const tops = topMistakes(sess.results || [], sess.events || [], sess.language);
    return (
    <main className="page">
      <header className="hero">
        <div className="brand">InterviewAI</div>
        <h1>Interview <span className="gradText">Review</span></h1>
        <p>A detailed review of every mistake made during the interview, with guidance on what a strong answer should include.</p>
        {sess.terminatedReason && <p className="proctorWarning" role="alert">This interview was ended due to repeated integrity violations. {sess.terminatedReason}</p>}
        <div className="metaRow">
          <span className="meta">Candidate: {sess.candidate?.fullName || "-"}</span>
          <span className="meta">Focus: {sess.focus || sess.role || "-"}</span>
          <span className="meta">Language: {sess.language}</span>
          <span className="meta">Score: {sess.overall}/100</span>
          <span className="meta">Result: {sess.passed ? "PASS" : "FAIL"}</span>
          <span className="meta">Integrity: {sess.integrity}/100</span>
          <span className="meta">{sess.date}</span>
        </div>
      </header>

      <section className="card">
        <h2>Top Mistakes to Fix First</h2>
        {tops.length ? (
          <ol className="topMistakes">
            {tops.map((t, i) => (
              <li key={i}><span className="rank">{i + 1}</span>
                <span className="topText"><strong>{t.type}</strong>
                <span className="scoreMeta"> — occurred {t.count} time{t.count > 1 ? "s" : ""}</span></span>
              </li>
            ))}
          </ol>
        ) : <p className="none">No significant mistakes were detected. Maintain this standard.</p>}
      </section>

      <section className="card">
        <h2>Question-by-Question Review</h2>
        {(sess.results || []).map((r, i) => {
          const a = analyzeAnswer(r, sess.language);
          return (
          <div key={i} className="qa reviewQa">
            <p className="qText"><span className="topicTag">{r.topic}</span><strong>{i + 1}.</strong> {r.question}</p>
            <div className="scoreRow">
              <div className="bar"><span className={r.score >= 70 ? "good" : r.score >= 50 ? "mid" : "weak"} style={{ width: `${r.score}%` }}/></div>
              <span className="scoreNum">{r.score}/100</span>
            </div>
            <p className="scoreMeta">Words: {collapseRepeatedSentences(r.answer || "").split(/\s+/).filter(Boolean).length} · Filler words: {r.fillers}{r.responseSeconds ? ` · Time taken: ${r.responseSeconds} seconds` : ""}</p>
            <div className="answerTranscript"><span className="who">Your Answer</span>{collapseRepeatedSentences(r.answer || "") || "(no answer was given)"}</div>
            {a.mistakes.length ? (
              <div className="mistakeBox">
                <h4>Mistakes Detected</h4>
                <ul>{a.mistakes.map((m, j) => <li key={j}><strong>{m.type}.</strong> {m.detail}</li>)}</ul>
              </div>
            ) : <p className="noMistake">No significant mistakes detected in this answer.</p>}
            <div className="strongBox">
              <h4>What a Strong Answer Should Include</h4>
              <ul>{a.strongAnswer.map((x, j) => <li key={j}>{x}</li>)}</ul>
            </div>
            <div className="tipBox">
              <h4>Improvement Tips</h4>
              <ul>{a.tips.map((x, j) => <li key={j}>{x}</li>)}</ul>
            </div>
          </div>
          );
        })}
      </section>

      <section className="card">
        <h2>Conduct and Integrity Review</h2>
        {sess.hindiWarnings > 0 && <p>Hindi was used during an English interview on {sess.hindiWarnings} occasion{sess.hindiWarnings > 1 ? "s" : ""}. The candidate was formally instructed to respond in English.</p>}
        {sess.events?.length ? sess.events.map((e, i) => (
          <p key={i} className="eventLine"><span className="eventTime">{e.time}</span> — <strong>{e.type}:</strong> {e.detail}</p>
        )) : <p className="none">No integrity events were recorded. The candidate remained present and attentive throughout.</p>}
        <p className="scoreMeta">Note: browser proctoring cannot see a second phone or another device directly. It records behaviour patterns — repeated looking down or sideways, face absence, tab and window switching, pasting and shortcut attempts — for review.</p>
      </section>

      <div className="actions reportActions">
        <button className="primary" onClick={startOver}>Practise Again</button>
        <button onClick={() => setScreen(results.length ? "report" : "details")}>Back</button>
      </div>
      {savedIndicator}
      <footer>Review generated by an automated practice system. Mistake detection is indicative and based on answer structure, keywords and recorded conduct events.</footer>
    </main>
    );
  }


  return (
    <main className="page">
      <header className="hero"><div className="brand">InterviewAI</div><h1>Interview Performance Report</h1></header>
      <section className={`card verdict ${passed ? "pass" : "fail"}`}>
        <div className="gaugeWrap">
          <svg className="gauge" width="216" height="216" viewBox="0 0 216 216">
            <defs><linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={passed ? "#0d9488" : "#be123c"}/>
              <stop offset="1" stopColor={passed ? "#34d399" : "#fb7185"}/>
            </linearGradient></defs>
            <circle className="track" cx="108" cy="108" r="94"/>
            <circle className="value" cx="108" cy="108" r="94" stroke="url(#gaugeGrad)"
              strokeDasharray={2 * Math.PI * 94}
              strokeDashoffset={2 * Math.PI * 94 * (1 - overall / 100)}/>
          </svg>
          <div className="gaugeCenter">
            <div className="bigScore">{overall}<small>/100</small></div>
            <div className="gaugeLabel">Overall Score</div>
          </div>
        </div>
        <div className="verdictText">{passed && !terminatedReason ? "PASS" : "FAIL"}</div>
        {terminatedReason
          ? <p className="proctorWarning" role="alert">This interview was ended due to repeated integrity violations. {terminatedReason}</p>
          : <p>{passed ? "The candidate has met the required standard for this practice interview." : "The candidate has not yet met the required standard. Please review the feedback below and practise again."}</p>}
        <div className="metaRow">
          <span className="meta">Candidate: {candidate.fullName || resume?.name || "-"}</span>
          <span className="meta">Detected focus: {detected.focus}</span>
          <span className="meta">Language: {language}</span>
          <span className="meta">Mode: {mode}</span>
          <span className="meta">Integrity: {integrity}/100</span>
          <span className="meta">Hindi-response warnings: {hindiWarnings}</span>
        </div>
      </section>
      <div className="twoCol">
        <section className="card swCard strength"><h2>Strengths</h2>
          <p>{strengths.length ? [...new Set(strengths)].join(", ") : "No area scored in the strong range in this attempt."}</p>
        </section>
        <section className="card swCard improve"><h2>Areas for Improvement</h2>
          <p>{weaknesses.length ? [...new Set(weaknesses)].join(", ") : "No major weak area was identified."}</p>
        </section>
      </div>
      <section className="card"><h2>Question-wise Assessment</h2>
        {results.map((r, i) => <div key={i} className="qa">
          <p className="qText"><span className="topicTag">{r.topic}</span><strong>{i + 1}.</strong> {r.question}</p>
          <p><strong>Your answer:</strong> {collapseRepeatedSentences(r.answer || "") || "(no answer)"}</p>
          <div className="scoreRow">
            <div className="bar"><span className={r.score >= 70 ? "good" : r.score >= 50 ? "mid" : "weak"} style={{ width: `${r.score}%` }}/></div>
            <span className="scoreNum">{r.score}/100</span>
          </div>
          <p className="scoreMeta">Words: {collapseRepeatedSentences(r.answer || "").split(/\s+/).filter(Boolean).length} · Filler words: {r.fillers}</p>
          <p><strong>Feedback:</strong> {r.feedback}</p>
        </div>)}
      </section>
      <section className="card"><h2>Integrity Report</h2>
        {events.length ? events.map((e, i) => <p key={i}>{e.time} — {e.type}: {e.detail}</p>) : <p>No integrity events were recorded during this interview.</p>}
      </section>
      <div className="actions reportActions">
        <button className="primary" onClick={() => openReview(currentSession)}>Interview Review — See Your Mistakes</button>
        <button onClick={downloadReport}>Download Report</button>
        <button onClick={startOver}>New Interview</button>
      </div>
      {savedIndicator}
      <footer>Scores are generated by an automated practice system and are indicative only.</footer>
    </main>
  );
}
