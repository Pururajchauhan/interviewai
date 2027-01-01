import React, { useEffect, useRef, useState } from "react";
import { MODES, LANGUAGES, parseResume, detectInterviewFocus, buildQuestions, scoreAnswer, followUpFor, greetingFor, reactionForLanguage, closingFor, localizeQuestion, detectHindi, HINDI_INSTRUCTION, analyzeAnswer, topMistakes, agentPrompt, liveAcknowledgement, nervousnessLevel } from "./engine.js";

const SAMPLE_RESUME = `Pururaj Chauhan
B.Tech Computer Science and Engineering (Data Science), graduating 2028
Skills: Python, SQL, Machine Learning, Pandas, NumPy, scikit-learn, Power BI, Tableau, Excel, Git, GitHub, Docker
Project: Fake News Detection using BERT - multimodal Streamlit application with text, image, video and voice inputs
Project: CodeWithFlow - virtual internship platform built with Next.js and Supabase
Experience: Data analysis practice projects using SQL and Python; 200+ LeetCode problems solved`;

function speak(text, language, onDone, setState) {
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    u.rate = 0.98;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(language === "Hindi" ? "hi" : "en"));
    if (v) u.voice = v;
    u.onstart = () => setState && setState("speaking");
    u.onend = () => { setState && setState("listening"); onDone && onDone(); };
    u.onerror = () => { setState && setState("listening"); onDone && onDone(); };
    window.speechSynthesis.speak(u);
  } catch { onDone && onDone(); }
}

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
  const detected = detectInterviewFocus(resume || parseResume(resumeText || ""));
  const [agentStatus, setAgentStatus] = useState("");
  const videoRef = useRef(null); const streamRef = useRef(null); const recogRef = useRef(null);
  const stateRef = useRef({}); stateRef.current = { screen, qi, questions, results, integrity, events, hindiWarnings, answer, avatarState, language, duration, count };
  const penaltyRef = useRef({});
  const questionStartRef = useRef(Date.now());
  const hindiThisQuestionRef = useRef(false);
  const lastActivityRef = useRef(Date.now());
  const promptStageRef = useRef(0);
  const interruptRef = useRef(false);
  const supportiveRef = useRef(false);
  const phaseRef = useRef("idle"); // asking | answering | thinking | closing

  const logEvent = (type, detail, penalty = 0) => {
    const now = Date.now();
    if (penalty && penaltyRef.current[type] && now - penaltyRef.current[type] < 8000) return;
    penaltyRef.current[type] = now;
    setEvents((e) => [...e, { time: new Date().toLocaleTimeString(), type, detail }]);
    if (penalty) setIntegrity((v) => Math.max(0, v - penalty));
  };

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

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => {}); }
      setCameraOn(true); setFaceStatus("Camera active. Face monitoring in progress.");
    } catch { setCameraOn(false); setFaceStatus("Camera access was not granted. The interview will continue without video proctoring."); logEvent("Camera unavailable", "Candidate did not grant camera access.", 5); }
  }

  useEffect(() => {
    if (screen !== "interview") return;
    const onVis = () => { if (document.hidden) logEvent("Tab switch detected", "Candidate left the interview tab.", 8); };
    const onFs = () => { if (!document.fullscreenElement) logEvent("Fullscreen exited", "Candidate exited fullscreen mode.", 4); };
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    const timer = setInterval(() => setSecondsLeft((s) => { if (s <= 1) { clearInterval(timer); finishInterview(); return 0; } return s - 1; }), 1000);
    let faceTimer = null;
    if ("FaceDetector" in window) {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
      faceTimer = setInterval(async () => {
        const v = videoRef.current; if (!v || v.readyState < 2) return;
        try {
          const faces = await detector.detect(v);
          if (faces.length === 0) { setFaceStatus("No face detected. Please remain in front of the camera."); logEvent("No face detected", "Candidate was not visible to the camera.", 6); }
          else if (faces.length > 1) { setFaceStatus("Multiple faces detected."); logEvent("Multiple faces detected", `${faces.length} faces were visible.`, 10); }
          else {
            const b = faces[0].boundingBox; const cx = (b.x + b.width / 2) / v.videoWidth;
            if (cx < 0.28 || cx > 0.72) { setFaceStatus("Candidate appears to be looking away from the screen."); logEvent("Gaze away (approximate)", "Face position suggests the candidate looked away.", 3); }
            else setFaceStatus("Face detected. Candidate is present.");
          }
        } catch { /* detector unavailable */ }
      }, 2500);
    } else if (cameraOn) setFaceStatus("Camera active. Automated face detection is not supported in this browser; tab and fullscreen monitoring remain active.");
    return () => { document.removeEventListener("visibilitychange", onVis); document.removeEventListener("fullscreenchange", onFs); clearInterval(timer); if (faceTimer) clearInterval(faceTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);


  // Conversational agent awareness: silence, pauses, answer length and time budget.
  useEffect(() => {
    if (screen !== "interview") return;
    const tick = setInterval(() => {
      const st = stateRef.current;
      if (phaseRef.current !== "answering" || st.avatarState === "speaking") return;
      const now = Date.now();
      const silentFor = (now - lastActivityRef.current) / 1000;
      const onQuestionFor = (now - questionStartRef.current) / 1000;
      const words = (st.answer || "").split(/\s+/).filter(Boolean).length;
      const budget = Math.max(45, (st.duration * 60) / Math.max(1, st.count));
      const say = (key) => {
        const text = agentPrompt(st.language, key);
        setTranscript((t) => [...t, { who: "Interviewer", text }]);
        phaseRef.current = "asking";
        speak(text, st.language, () => { phaseRef.current = "answering"; lastActivityRef.current = Date.now(); }, setAvatarState);
      };
      // Answer far too long: polite interruption, once per question.
      if (!interruptRef.current && (words > 230 || onQuestionFor > budget * 2.2)) {
        interruptRef.current = true;
        setAgentStatus(st.language === "Hindi" ? "समय प्रबंधन" : "Managing time politely");
        say("tooLong");
        return;
      }
      // Approaching the per-question budget with a substantial answer: time check.
      if (!interruptRef.current && words > 60 && onQuestionFor > budget * 1.5 && promptStageRef.current < 4) {
        promptStageRef.current = 4; say("timeCheck"); return;
      }
      if (words === 0) {
        // Candidate has not begun: patient waiting, then gentle prompts.
        if (silentFor > 55 && promptStageRef.current < 3) { promptStageRef.current = 3; say("stillThere"); }
        else if (silentFor > 30 && promptStageRef.current < 2) { promptStageRef.current = 2; say("repeatOffer"); }
        else if (silentFor > 14 && promptStageRef.current < 1) { promptStageRef.current = 1; setAvatarState("waiting"); say("takeTime"); }
        else if (silentFor > 7) { setAvatarState("waiting"); setAgentStatus(st.language === "Hindi" ? "धैर्यपूर्वक प्रतीक्षा" : "Waiting patiently"); }
      } else if (silentFor > 12 && promptStageRef.current < 5) {
        // Mid-answer pause: candidate may have finished or be thinking.
        promptStageRef.current = 5; say("continuePrompt");
      } else {
        setAvatarState("listening");
        setAgentStatus(liveAcknowledgement(st.answer, st.language));
      }
    }, 1000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  function askQuestion(index, qs) {
    const q = qs[index]; if (!q) return;
    questionStartRef.current = Date.now(); hindiThisQuestionRef.current = false;
    lastActivityRef.current = Date.now(); promptStageRef.current = 0; interruptRef.current = false;
    phaseRef.current = "asking"; setAgentStatus(language === "Hindi" ? "प्रश्न पूछा जा रहा है" : "Asking the question");
    const spoken = localizeQuestion(q.text, language);
    setTranscript((t) => [...t, { who: "Interviewer", text: spoken }]);
    speak(spoken, language, () => { phaseRef.current = "answering"; lastActivityRef.current = Date.now(); }, setAvatarState);
  }

  async function startInterview() {
    const parsed = resume || parseResume(resumeText || SAMPLE_RESUME);
    setResume(parsed);
    const qs = buildQuestions({ resume: parsed, difficulty, count });
    setQuestions(qs); setQi(0); setResults([]); setTranscript([]); setEvents([]); setIntegrity(100); setHindiWarnings(0); setAnswer("");
    setSecondsLeft(duration * 60); setScreen("interview");
    setTimeout(async () => {
      await startCamera();
      document.documentElement.requestFullscreen?.().catch(() => {});
      const greet = greetingFor(language, mode, (candidate.fullName || parsed.name).split(" ")[0]);
      setTranscript([{ who: "Interviewer", text: greet }]);
      speak(greet, language, () => askQuestion(0, qs), setAvatarState);
    }, 350);
  }

  function toggleListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setNotice("Speech recognition is not supported in this browser. Please type your answer."); return; }
    if (listening) { recogRef.current?.stop(); setListening(false); return; }
    const r = new SR();
    r.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    r.interimResults = true; r.continuous = true;
    r.onresult = (e) => {
      let finalText = "";
      for (const res of e.results) if (res.isFinal) finalText += res[0].transcript + " ";
      if (finalText) { lastActivityRef.current = Date.now(); setAnswer((a) => (a + " " + finalText).trim()); }
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recogRef.current = r; r.start(); setListening(true); setAvatarState("listening");
  }

  function submitAnswer() {
    const q = questions[qi]; if (!q) return;
    const text = answer.trim();
    if (language === "English" && detectHindi(text)) {
      const n = hindiWarnings + 1; setHindiWarnings(n); hindiThisQuestionRef.current = true;
      logEvent("Hindi response detected", `Candidate responded in Hindi during an English interview (occurrence ${n}).`, 2);
      setTranscript((t) => [...t, { who: "Candidate", text: text || "(no answer)" }, { who: "Interviewer", text: HINDI_INSTRUCTION }]);
      setAnswer(""); setAvatarState("speaking");
      speak(HINDI_INSTRUCTION, "English", () => askQuestion(qi, questions), setAvatarState);
      return;
    }
    recogRef.current?.stop(); setListening(false);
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

  function finishInterview(finalResults) {
    const res = finalResults || stateRef.current.results;
    if (!res.length) return;
    const overall = Math.round(res.reduce((a, r) => a + r.score, 0) / res.length);
    const passed = overall >= 55 && stateRef.current.integrity >= 60;
    phaseRef.current = "closing"; setAgentStatus(language === "Hindi" ? "साक्षात्कार समाप्त किया जा रहा है" : "Concluding the interview"); speak(closingFor(language, mode, passed), language, null, setAvatarState);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    document.exitFullscreen?.().catch(() => {});
    const entry = { date: new Date().toLocaleString(), focus: detected.focus, language, mode, overall, passed,
      integrity: stateRef.current.integrity, candidate, results: res,
      events: stateRef.current.events, hindiWarnings: stateRef.current.hindiWarnings };
    const hist = [entry, ...history].slice(0, 20); setHistory(hist);
    localStorage.setItem("interviewai-history", JSON.stringify(hist));
    setScreen("report");
  }

  const overall = results.length ? Math.round(results.reduce((a, r) => a + r.score, 0) / results.length) : 0;
  const passed = overall >= 55 && integrity >= 60;
  const strengths = results.filter((r) => r.score >= 70).map((r) => r.topic);
  const weaknesses = results.filter((r) => r.score < 50).map((r) => r.topic);

  function downloadReport() {
    const lines = [
      "InterviewAI — Formal Interview Performance Report", "",
      `Candidate: ${candidate.fullName || resume?.name || "Candidate"}`, `Detected interview focus: ${detected.focus}`, `Interview language: ${language}`,
      `Interviewer mode: ${mode}`, `Date: ${new Date().toLocaleString()}`, "",
      `Overall score: ${overall}/100`, `Result: ${passed ? "PASS" : "FAIL"}`,
      `Integrity score: ${integrity}/100`, `Hindi-response warnings: ${hindiWarnings}`, "",
      "Question-wise assessment:",
      ...results.flatMap((r, i) => [`${i + 1}. [${r.topic}] ${r.question}`, `   Score: ${r.score}/100`, `   Answer: ${r.answer || "(no answer)"}`, `   Feedback: ${r.feedback}`, ""]),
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
  function openReview(session) { setReviewSession(session); setScreen("review"); }
  const currentSession = { date: new Date().toLocaleString(), focus: detected.focus, language, mode, overall, passed, integrity, candidate, results, events, hindiWarnings };

  if (screen === "details") return (
    <main className="page">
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
        <h2><span className="step">4</span>Instructions</h2>
        <ul className="instructions">
          <li>Please remain seated in front of the camera for the duration of the interview.</li>
          <li>Please do not switch tabs or exit fullscreen mode. Such activity is recorded in the integrity report.</li>
          <li>The interview will be conducted in {language}. {language === "English" ? "Responses in Hindi will be corrected and recorded." : "Please respond in Hindi."}</li>
          <li>You may answer by voice or by typing. A formal performance report and a detailed interview review will be generated at the conclusion.</li>
        </ul>
        {notice && <p className="notice">{notice}</p>}
        <div className="actions">
          <button className="ghost" onClick={() => setScreen("details")}>Back to Candidate Details</button>
        </div>
        <button className="primary beginBtn" onClick={startInterview}>Begin Interview</button>
      </section>
      <footer>InterviewAI — a student portfolio project by Pururaj Chauhan. All processing takes place in your browser.</footer>
    </main>
  );

  if (screen === "interview") return (
    <main className="room">
      <div className="roomBar">
        <span className="brandMini">InterviewAI</span><span>{detected.focus} · {language} · {mode} mode</span>
        <span>Question {Math.min(qi + 1, questions.length)} of {questions.length}</span>
        <span className={secondsLeft < 120 ? "timer low" : "timer"}>{String(Math.floor(secondsLeft / 60)).padStart(2,"0")}:{String(secondsLeft % 60).padStart(2,"0")}</span>
      </div>
      <div className="progressWrap"><div className="progressBar" style={{ width: `${questions.length ? (Math.min(qi + 1, questions.length) / questions.length) * 100 : 0}%` }}/></div>
      <div className="progressLabel"><span>Interview progress</span><span>{questions.length ? Math.round((Math.min(qi + 1, questions.length) / questions.length) * 100) : 0}%</span></div>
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
        <textarea rows={4} value={answer} onChange={(e) => { lastActivityRef.current = Date.now(); setAnswer(e.target.value); }}
          placeholder={language === "Hindi" ? "अपना उत्तर यहाँ लिखिए, या माइक्रोफ़ोन का उपयोग कीजिए।" : "Type your answer here, or use the microphone to answer by voice."}/>
        <div className="actions">
          <button onClick={toggleListening} className={listening ? "danger" : ""}>{listening ? "Stop Recording" : "Answer by Voice"}</button>
          <button className="primary" onClick={submitAnswer}>Submit Answer</button>
          <button className="ghost" onClick={() => finishInterview()}>End Interview</button>
        </div>
        {notice && <p className="notice">{notice}</p>}
      </section>
      <section className="transcript"><h3>Live Transcript</h3>
        {transcript.map((t, i) => <div key={i} className={`bubble ${t.who === "Interviewer" ? "interviewer" : "candidate"}`}><span className="who">{t.who}</span>{t.text}</div>)}
      </section>
      <section className="events"><h3>Integrity Events</h3>
        {events.length ? events.map((e, i) => <p key={i}>{e.time} — {e.type}: {e.detail}</p>) : <p className="none">No integrity events recorded.</p>}
      </section>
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
            <p className="scoreMeta">Words: {r.words} · Filler words: {r.fillers}{r.responseSeconds ? ` · Time taken: ${r.responseSeconds} seconds` : ""}</p>
            <div className="answerTranscript"><span className="who">Your Answer</span>{r.answer || "(no answer was given)"}</div>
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
      </section>

      <div className="actions reportActions">
        <button className="primary" onClick={() => setScreen("details")}>Practise Again</button>
        <button onClick={() => setScreen(results.length ? "report" : "details")}>Back</button>
      </div>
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
        <div className="verdictText">{passed ? "PASS" : "FAIL"}</div>
        <p>{passed ? "The candidate has met the required standard for this practice interview." : "The candidate has not yet met the required standard. Please review the feedback below and practise again."}</p>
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
          <p><strong>Your answer:</strong> {r.answer || "(no answer)"}</p>
          <div className="scoreRow">
            <div className="bar"><span className={r.score >= 70 ? "good" : r.score >= 50 ? "mid" : "weak"} style={{ width: `${r.score}%` }}/></div>
            <span className="scoreNum">{r.score}/100</span>
          </div>
          <p className="scoreMeta">Words: {r.words} · Filler words: {r.fillers}</p>
          <p><strong>Feedback:</strong> {r.feedback}</p>
        </div>)}
      </section>
      <section className="card"><h2>Integrity Report</h2>
        {events.length ? events.map((e, i) => <p key={i}>{e.time} — {e.type}: {e.detail}</p>) : <p>No integrity events were recorded during this interview.</p>}
      </section>
      <div className="actions reportActions">
        <button className="primary" onClick={() => openReview(currentSession)}>Interview Review — See Your Mistakes</button>
        <button onClick={downloadReport}>Download Report</button>
        <button onClick={() => setScreen("details")}>New Interview</button>
      </div>
      <footer>Scores are generated by an automated practice system and are indicative only.</footer>
    </main>
  );
}
