# InterviewAI — Live AI Interview Practice

InterviewAI is a formal, browser-based interview practice platform. An animated AI interviewer conducts a live interview on screen, in the manner of a video call. Questions are generated from the candidate's uploaded resume together with a curated question bank for the interview focus automatically detected from the resume. The candidate answers by voice or by typing, the camera monitors presence and conduct, and at the conclusion the system produces a formal performance report with a pass or fail result.

The application runs entirely in the browser. It requires no paid services, no API keys, and no backend server.

## Features

- **Formal candidate registration.** The interview does not open directly. The candidate first provides formal details — full name, email, phone number, college or institution, degree or course, and graduation year — with validation, together with the resume. There is no manual role selection anywhere: the system detects the interview focus from the resume automatically. The candidate's name is used by the interviewer and shown on the report and review.
- **Resume-based questions.** Upload a PDF or text resume, or paste the resume text. The system extracts the candidate's name, skills, and projects in the browser using pdf.js, and asks questions about them.
- **Automatic interview focus.** The system analyses the resume's skills, projects, education and experience signals and detects the interview focus itself — Data Analyst, Data Science, Web Development, or General — displaying it formally on the configuration screen with the signals it found. No manual role selection is required.
- **Configurable interview.** Select the interview language (English or Hindi), difficulty, duration (5, 15, 30, or 60 minutes), number of questions, and interviewer mode (Friendly, Professional, or Strict).
- **Animated AI interviewer.** A formally presented interviewer avatar with speaking, listening, and thinking expressions, blinking, and nodding. The interviewer greets the candidate, reacts to each answer, asks follow-up questions based on what the candidate said, and closes the interview professionally.
- **Conversational agent behaviour with a strict microphone rule.** When the candidate opens the microphone to answer, the interviewer stays completely silent — no spoken prompts, no spoken acknowledgements, nothing. Text-to-speech is used only when the microphone is closed: question delivery, the reaction after an answer is submitted, and the closing. Silence guidance during an open microphone is visual on-screen text only. Recent candidate speech or typing resets every silence timer, so the interviewer never speaks while the candidate is active; spoken prompts happen only after a genuine long silence (about 20 seconds for "Please take your time", about 40 seconds for the repeat-question offer) with the microphone closed. A mid-answer pause is not interrupted unless complete silence lasts about 25 seconds, and a long answer produces only an on-screen note. Nervousness signals (repeated very short answers, heavy filler use) adopt a supportive tone. Avatar expressions match each state: speaking, listening attentively, waiting patiently, and thinking.
- **Voice interaction without repetition or echo.** Questions are spoken using the Web Speech API (text-to-speech). Answers may be given by voice using speech recognition (en-IN for English, hi-IN for Hindi), with a typed-answer option always available. A dedicated transcript builder appends each final recognition result exactly once, replaces interim text instead of appending it, ignores finals replayed after recognition restarts, and removes identical consecutive segments; repeated sentences are collapsed before scoring and display. Echo is prevented by opening the microphone only for answering, ignoring recognition while the interviewer speaks and for about 600 ms afterwards, and stripping any recognised text that matches the interviewer's recent speech — so the robot's own voice never enters the candidate's answer.
- **Language rule.** The candidate selects Hindi or English before the interview. In an English interview, a Hindi response is detected (Devanagari script or common Hindi/Hinglish words), the interviewer formally instructs the candidate to respond in English, the question is repeated, and repeated occurrences are recorded in the report. In a Hindi interview, the interviewer speaks formal Hindi throughout.
- **Strengthened proctoring with escalating warnings.** The system monitors face presence and multiple faces where the browser supports face detection, repeated looking down or sideways (a pattern that can indicate a phone, second device, or notes), frequent gaze-away patterns, unusually long pauses after looking away, tab switching, window blur, fullscreen exit, paste or drag-and-drop into the answer box (blocked), and right-click or developer-tools shortcut attempts (blocked). The first violation shows a formal on-screen warning; repeated violations deduct increasing integrity points and are flagged with timestamps in the report and review; severe repeated violations end the interview with a formal message. A live integrity score is maintained throughout. Honest limit: a browser cannot see a second phone or another device in the room — it detects behaviour patterns that suggest one and records them for review.
- **End the interview at any time.** A prominent End Interview button remains visible in the sticky header of the interview room (including on mobile) and beside the answer controls. After a formal confirmation, the microphone, speech recognition, interviewer speech and camera are stopped, answers given so far — including the in-progress answer — are scored, unanswered questions are marked as no answer, and the candidate is taken directly to the report and review. This works at every stage, including before the first answer is submitted, and a refresh afterwards shows the saved report rather than returning to the interview.
- **Scoring and report.** Each answer is scored for depth, relevance, structure, and clarity (including filler-word detection). The final report gives an overall score, a pass or fail result, strengths, areas for improvement, question-wise feedback, and the integrity report. The report can be downloaded.
- **Interview review.** After the interview, a detailed review shows every mistake made: answers that were too short, missing key concepts, filler words, absence of a concrete example, weak structure, Hindi used in an English interview, long delays, and conduct events with timestamps. Each question includes what a strong answer should contain and specific improvement tips, with a summary of the top mistakes to fix first.
- **Camera and microphone check.** Before the interview begins, the configuration screen offers a formal device check. Camera and microphone permission are requested together during setup, with a live camera preview and a clear microphone status, so permission is settled before the first question. If permission is blocked, formal on-screen guidance explains how to resolve it, and typed answers remain available throughout.
- **Session recovery with a visible Saved indicator.** The full session — candidate details, resume, configuration, current question, answers, transcript, integrity events, and remaining time — is saved in the browser (localStorage, one key) as the candidate progresses, at every stage: details, configuration, mid-interview, report and review. A "Saved on this device" indicator with the save time is shown on screen; if browser storage is unavailable or full, the indicator says so plainly instead of failing silently. Refreshing or reopening the page does not lose progress: the "Resume Your Interview" banner appears first, at the top of the page, the saved session is never overwritten before the candidate chooses Resume or Start Over, and a completed report can be reopened. Note that saved data belongs to the exact site address and browser used, so the same production URL should be used each time.
- **Interview history.** Past interviews are stored in the browser; each can be reopened in the detailed review.

## How It Works

1. **Candidate details.** The candidate enters formal details and uploads a resume. Details are validated before proceeding. Resume parsing happens locally; no data leaves the browser.
2. **Configuration and device check.** The system displays the interview focus detected from the resume. The candidate selects the interview language, difficulty, duration, number of questions, and interviewer mode, tests the camera and microphone (permission for both is requested together at this stage), and reads the formal instructions.
3. **Question generation.** The engine combines an introduction question, questions about the candidate's projects and skills, focus-specific questions from the detected focus area's question bank, and a closing question. Difficulty adds an advanced problem-solving question.
4. **Live interview.** The interviewer speaks each question while the microphone is closed. The candidate then answers by voice or typing; while the microphone is open the interviewer remains completely silent. After each answer is submitted, the engine scores it, selects a reaction appropriate to the interviewer mode and answer quality, and may insert an adaptive follow-up question — for example, probing a tool the candidate mentioned, or requesting a concrete example after a brief answer.
5. **Proctoring.** During the interview, the system monitors face presence and repeated gaze-away patterns (using the browser's FaceDetector API where available), tab visibility, window focus, fullscreen state, paste attempts, and right-click or developer-tools shortcuts. The first violation warns formally on screen; repeats deduct increasing integrity points and are logged with timestamps; severe repeated violations end the interview.
6. **Result and review.** The overall score is the mean of the per-answer scores. The candidate passes with an overall score of at least 55 and an integrity score of at least 60. The interview review then analyses every answer for specific mistakes and improvement guidance.

## Technology

| Component | Technology |
|---|---|
| Front end | React with Vite |
| Resume parsing | pdf.js (in-browser PDF text extraction) |
| Speech output | Web Speech API — SpeechSynthesis |
| Speech input | Web Speech API — SpeechRecognition |
| Camera | getUserMedia |
| Face detection | Browser FaceDetector API, where supported |
| Storage | Browser localStorage (session recovery and interview history) |
| Hosting | Any static host, for example Vercel |

## Running Locally

```bash
npm install
npm run dev
```

Then open the local address shown in the terminal. Camera and microphone features require a secure context (localhost or HTTPS) and browser permission.

## Deployment on Vercel

1. Push this repository to GitHub.
2. Sign in to Vercel and select **Add New → Project**.
3. Import this repository. Vercel detects Vite automatically.
4. Select **Deploy**. No environment variables are required.
5. Share the generated link. Camera and microphone work on the HTTPS deployment.

## Microphone Permission on Android

If Android Chrome shows "This site can't ask for your permission — close any bubbles or overlays from other apps", the permission prompt is being blocked by a floating window from another application. Please close any chat bubbles or overlays (such as chat heads), then use the **Test Camera and Microphone** button again. Permission may also be granted manually: tap the lock or tune icon in the browser address bar, open **Site settings**, and set **Microphone** to **Allow**. Google Chrome gives the most reliable voice input. If voice input remains unavailable, every question can be answered by typing.

## Limitations

- Speech recognition is best supported in Chrome and Edge. Where it is unavailable, the typed-answer option remains fully functional.
- A browser cannot see a second phone or another device in the room. Proctoring detects behaviour patterns that suggest one — repeated looking down or sideways, long face absence, switching away, pasting — and records them for review. Face and gaze detection are approximations, and the FaceDetector API is not available in every browser; where it is absent, tab, window-focus, fullscreen, paste, and shortcut monitoring still operate, and the interface states this clearly.
- Scoring is a transparent heuristic based on answer depth, keyword relevance, structure, and clarity. It is a practice aid, not a substitute for human evaluation.
- Hindi detection uses script and common-word matching; it is designed to catch clear Hindi responses during an English interview, not to classify every mixed sentence perfectly.

## Understanding the Project — Viva Points

**What problem does this project solve?**
Candidates often have no structured way to practise a realistic interview. InterviewAI provides a formal, resume-based mock interview with voice interaction, conduct monitoring, and measurable feedback, at no cost.

**Why does everything run in the browser?**
It keeps the project free to host, protects candidate privacy because the resume never leaves the device, and removes the need for API keys or a backend.

**How are questions generated from the resume?**
The resume text is extracted with pdf.js, then matched against a skills dictionary and project lines. Those skills and projects become interview questions, combined with the question bank for the focus area detected from the resume (weighted signals from skills, projects, education and experience; for example Python, SQL and Power BI indicate Data Analyst, machine learning and BERT indicate Data Science, and React and Node indicate Web Development).

**How does the interviewer react like a real interviewer?**
Each answer is scored immediately. The reaction depends on the score, the answer length, and the selected mode. Follow-up questions are inserted when the candidate mentions a tool or gives a brief answer.

**How does proctoring work, and what are its limits?**
Face presence, multiple faces, and repeated looking down or sideways are checked periodically where the browser supports face detection. Tab switches, window blur, fullscreen exits, paste attempts, right-click and developer-tools shortcuts, and long pauses after looking away are also monitored. The first violation warns on screen, repeats deduct increasing integrity points, and severe repeated violations end the interview. A browser cannot see a second phone directly; it records behaviour patterns for review. It is an approximation suitable for practice, not a high-stakes examination system.

**Why does the interviewer never interrupt?**
While the candidate's microphone is open, text-to-speech is fully disabled; guidance is visual text only. The interviewer speaks only when the microphone is closed — question, post-submission reaction, closing — and spoken silence prompts require a genuine long silence with the microphone closed.

**How is pass or fail decided?**
The mean answer score must be at least 55, and the integrity score must remain at least 60.

**How does the language rule work?**
The candidate chooses Hindi or English in advance. In English mode, Hindi responses are detected and formally corrected, and the question is repeated. In Hindi mode, questions, reactions, and speech recognition operate in formal Hindi.

## Future Scope

- Additional languages through the same localisation layer.
- Richer answer evaluation using a language model where an API key is available.
- Company-specific interview patterns and coding rounds.
- Exportable reports in PDF format directly from the browser.

## Author

Pururaj Chauhan — B.Tech Computer Science and Engineering (Data Science).
