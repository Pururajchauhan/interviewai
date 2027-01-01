import React, { useEffect, useRef, useState } from "react";
import { ROLES, MODES, LANGUAGES, parseResume, buildQuestions, scoreAnswer, followUpFor, greetingFor, reactionForLanguage, closingFor, localizeQuestion, detectHindi, HINDI_INSTRUCTION } from "./engine.js";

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
  const label = { speaking: "Speaking", listening: "Listening", thinking: "Considering your answer", idle: "Ready" }[state] || "Ready";
  return (
    <div className="avatarWrap">
      <svg viewBox="0 0 240 240" className={`avatar ${state}`} role="img" aria-label="AI interviewer">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1d4ed8"/><stop offset="1" stopColor="#0f766e"/></linearGradient></defs>
        <circle cx="120" cy="120" r="104" fill="#0b1220" stroke="url(#g)" strokeWidth="4"/>
        <g className="head">
          <rect x="62" y="52" width="116" height="104" rx="42" fill="#16233d" stroke="#3b82f6" strokeWidth="3"/>
          <circle cx="94" cy="98" r="10" fill="#e2e8f0" className="eye"/><circle cx="146" cy="98" r="10" fill="#e2e8f0" className="eye"/>
          <circle cx="94" cy="98" r="4" fill="#0f172a"/><circle cx="146" cy="98" r="4" fill="#0f172a"/>
          {state === "speaking"
            ? <ellipse cx="120" cy="132" rx="16" ry="9" fill="#38bdf8" className="mouth"/>
            : state === "thinking"
            ? <line x1="104" y1="134" x2="136" y2="134" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round"/>
            : <path d="M102 128 Q120 142 138 128" stroke="#38bdf8" strokeWidth="5" fill="none" strokeLinecap="round"/>}
          <rect x="112" y="30" width="16" height="24" rx="8" fill="#334155"/><circle cx="120" cy="28" r="8" fill="#2dd4bf" className="antenna"/>
          <rect x="48" y="92" width="14" height="34" rx="7" fill="#1e3a5f"/><rect x="178" y="92" width="14" height="34" rx="7" fill="#1e3a5f"/>
        </g>
        <path d="M70 196 Q120 168 170 196 L178 224 L62 224 Z" fill="#16233d" stroke="#334155"/>
        <path d="M108 186 L120 202 L132 186 L126 224 L114 224 Z" fill="#e2e8f0"/>
      </svg>
      <div className="avatarName">AI Interviewer</div>
      <div className="avatarState"><span className={`dot ${state}`}/>{label} · {mode} mode</div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("setup");
  const [resumeText, setResumeText] = useState("");
  const [resume, setResume] = useState(null);
  const [role, setRole] = useState("Data Analyst");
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
  const videoRef = useRef(null); const streamRef = useRef(null); const recogRef = useRef(null);
  const stateRef = useRef({}); stateRef.current = { screen, qi, questions, results, integrity, events, hindiWarnings };
  const penaltyRef = useRef({});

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

  function askQuestion(index, qs) {
    const q = qs[index]; if (!q) return;
    const spoken = localizeQuestion(q.text, language);
    setTranscript((t) => [...t, { who: "Interviewer", text: spoken }]);
    speak(spoken, language, null, setAvatarState);
  }

  async function startInterview() {
    const parsed = resume || parseResume(resumeText || SAMPLE_RESUME);
    setResume(parsed);
    const qs = buildQuestions({ resume: parsed, role, difficulty, count });
    setQuestions(qs); setQi(0); setResults([]); setTranscript([]); setEvents([]); setIntegrity(100); setHindiWarnings(0); setAnswer("");
    setSecondsLeft(duration * 60); setScreen("interview");
    setTimeout(async () => {
      await startCamera();
      document.documentElement.requestFullscreen?.().catch(() => {});
      const greet = greetingFor(language, mode, parsed.name.split(" ")[0]);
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
      if (finalText) setAnswer((a) => (a + " " + finalText).trim());
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recogRef.current = r; r.start(); setListening(true); setAvatarState("listening");
  }

  function submitAnswer() {
    const q = questions[qi]; if (!q) return;
    const text = answer.trim();
    if (language === "English" && detectHindi(text)) {
      const n = hindiWarnings + 1; setHindiWarnings(n);
      logEvent("Hindi response detected", `Candidate responded in Hindi during an English interview (occurrence ${n}).`, 2);
      setTranscript((t) => [...t, { who: "Candidate", text: text || "(no answer)" }, { who: "Interviewer", text: HINDI_INSTRUCTION }]);
      setAnswer(""); setAvatarState("speaking");
      speak(HINDI_INSTRUCTION, "English", () => askQuestion(qi, questions), setAvatarState);
      return;
    }
    recogRef.current?.stop(); setListening(false);
    const scored = scoreAnswer(text, q);
    const record = { question: localizeQuestion(q.text, language), topic: q.topic, answer: text, ...scored };
    const nextResults = [...results, record]; setResults(nextResults);
    setTranscript((t) => [...t, { who: "Candidate", text: text || "(no answer)" }]);
    setAnswer(""); setAvatarState("thinking");
    const reaction = reactionForLanguage(language, scored.score, mode, text);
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
    speak(closingFor(language, mode, passed), language, null, setAvatarState);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    document.exitFullscreen?.().catch(() => {});
    const entry = { date: new Date().toLocaleString(), role, language, mode, overall, passed, integrity: stateRef.current.integrity };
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
      `Candidate: ${resume?.name || "Candidate"}`, `Role: ${role}`, `Interview language: ${language}`,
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

  if (screen === "setup") return (
    <main className="page">
      <header className="hero">
        <div className="brand">InterviewAI</div>
        <h1>Live AI Interview Practice</h1>
        <p>A formal interview conducted by an AI interviewer, based on your resume, with voice interaction, camera proctoring, and a detailed performance report.</p>
      </header>
      <section className="card">
        <h2>1. Candidate Resume</h2>
        <input type="file" accept=".pdf,.txt" onChange={(e) => onResumeFile(e.target.files[0])} />
        <textarea rows={7} placeholder="Or paste your resume text here." value={resumeText}
          onChange={(e) => { setResumeText(e.target.value); setResume(parseResume(e.target.value)); }} />
        <button className="ghost" onClick={() => { setResumeText(SAMPLE_RESUME); setResume(parseResume(SAMPLE_RESUME)); }}>Use sample resume</button>
        {resume && <div className="parsed"><strong>Detected candidate:</strong> {resume.name}<br/>
          <strong>Skills:</strong> {resume.skills.join(", ") || "None detected"}<br/>
          <strong>Projects:</strong> {resume.projects.join(" | ") || "None detected"}</div>}
      </section>
      <section className="card grid">
        <h2 className="full">2. Interview Configuration</h2>
        <label>Interview language<select value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></label>
        <label>Role<select value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Difficulty<select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>{["Beginner","Intermediate","Advanced"].map((d) => <option key={d}>{d}</option>)}</select></label>
        <label>Interviewer mode<select value={mode} onChange={(e) => setMode(e.target.value)}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label>Duration (minutes)<select value={duration} onChange={(e) => setDuration(+e.target.value)}>{[5,15,30,60].map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
        <label>Number of questions<select value={count} onChange={(e) => setCount(+e.target.value)}>{[5,8,10,15,20].map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
      </section>
      <section className="card">
        <h2>3. Instructions</h2>
        <ul className="instructions">
          <li>Please remain seated in front of the camera for the duration of the interview.</li>
          <li>Please do not switch tabs or exit fullscreen mode. Such activity is recorded in the integrity report.</li>
          <li>The interview will be conducted in {language}. {language === "English" ? "Responses in Hindi will be corrected and recorded." : "Please respond in Hindi."}</li>
          <li>You may answer by voice or by typing. A formal performance report will be generated at the conclusion.</li>
        </ul>
        {notice && <p className="notice">{notice}</p>}
        <button className="primary" onClick={startInterview}>Begin Interview</button>
      </section>
      {history.length > 0 && <section className="card"><h2>Previous Interviews</h2>
        <table><thead><tr><th>Date</th><th>Role</th><th>Language</th><th>Score</th><th>Result</th></tr></thead>
        <tbody>{history.map((h, i) => <tr key={i}><td>{h.date}</td><td>{h.role}</td><td>{h.language}</td><td>{h.overall}/100</td><td>{h.passed ? "Pass" : "Fail"}</td></tr>)}</tbody></table>
      </section>}
      <footer>InterviewAI — a student portfolio project by Pururaj Chauhan. All processing takes place in your browser.</footer>
    </main>
  );

  if (screen === "interview") return (
    <main className="room">
      <div className="roomBar">
        <strong>InterviewAI</strong><span>{role} · {language} · {mode}</span>
        <span>Question {Math.min(qi + 1, questions.length)} of {questions.length}</span>
        <span className={secondsLeft < 120 ? "timer low" : "timer"}>{String(Math.floor(secondsLeft / 60)).padStart(2,"0")}:{String(secondsLeft % 60).padStart(2,"0")}</span>
        <span>Integrity: {integrity}/100</span>
      </div>
      <div className="split">
        <section className="panel interviewer"><Avatar state={avatarState} mode={mode}/>
          <div className="currentQ">{questions[qi] ? localizeQuestion(questions[qi].text, language) : ""}</div>
        </section>
        <section className="panel candidate">
          <video ref={videoRef} autoPlay muted playsInline className="cam"/>
          {!cameraOn && <div className="camFallback">Camera is not active.</div>}
          <div className="faceStatus">{faceStatus}</div>
        </section>
      </div>
      <section className="answerBox">
        <textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)}
          placeholder={language === "Hindi" ? "अपना उत्तर यहाँ लिखिए, या माइक्रोफ़ोन का उपयोग कीजिए।" : "Type your answer here, or use the microphone to answer by voice."}/>
        <div className="actions">
          <button onClick={toggleListening} className={listening ? "danger" : ""}>{listening ? "Stop Recording" : "Answer by Voice"}</button>
          <button className="primary" onClick={submitAnswer}>Submit Answer</button>
          <button className="ghost" onClick={() => finishInterview()}>End Interview</button>
        </div>
        {notice && <p className="notice">{notice}</p>}
      </section>
      <section className="transcript"><h3>Live Transcript</h3>
        {transcript.map((t, i) => <p key={i}><strong>{t.who}:</strong> {t.text}</p>)}
      </section>
      <section className="events"><h3>Integrity Events</h3>
        {events.length ? events.map((e, i) => <p key={i}>{e.time} — {e.type}: {e.detail}</p>) : <p>No integrity events recorded.</p>}
      </section>
    </main>
  );

  return (
    <main className="page">
      <header className="hero"><div className="brand">InterviewAI</div><h1>Interview Performance Report</h1></header>
      <section className={`card verdict ${passed ? "pass" : "fail"}`}>
        <div className="bigScore">{overall}/100</div>
        <div className="verdictText">{passed ? "PASS" : "FAIL"}</div>
        <p>{passed ? "The candidate has met the required standard for this practice interview." : "The candidate has not yet met the required standard. Please review the feedback below and practise again."}</p>
        <p>Role: {role} · Language: {language} · Mode: {mode} · Integrity score: {integrity}/100 · Hindi-response warnings: {hindiWarnings}</p>
      </section>
      <section className="card"><h2>Strengths and Areas for Improvement</h2>
        <p><strong>Strengths:</strong> {strengths.length ? [...new Set(strengths)].join(", ") : "No area scored in the strong range in this attempt."}</p>
        <p><strong>Areas for improvement:</strong> {weaknesses.length ? [...new Set(weaknesses)].join(", ") : "No major weak area was identified."}</p>
      </section>
      <section className="card"><h2>Question-wise Assessment</h2>
        {results.map((r, i) => <div key={i} className="qa">
          <p><strong>{i + 1}. [{r.topic}]</strong> {r.question}</p>
          <p><strong>Your answer:</strong> {r.answer || "(no answer)"}</p>
          <div className="bar"><span style={{ width: `${r.score}%` }}/></div>
          <p>Score: {r.score}/100 · Words: {r.words} · Filler words: {r.fillers}</p>
          <p><strong>Feedback:</strong> {r.feedback}</p>
        </div>)}
      </section>
      <section className="card"><h2>Integrity Report</h2>
        {events.length ? events.map((e, i) => <p key={i}>{e.time} — {e.type}: {e.detail}</p>) : <p>No integrity events were recorded during this interview.</p>}
      </section>
      <div className="actions">
        <button className="primary" onClick={downloadReport}>Download Report</button>
        <button onClick={() => setScreen("setup")}>New Interview</button>
      </div>
      <footer>Scores are generated by an automated practice system and are indicative only.</footer>
    </main>
  );
}
