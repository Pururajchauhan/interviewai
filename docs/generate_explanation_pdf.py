"""Generate the InterviewAI project explanation PDF for interview preparation."""
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
import os, shutil

OUT = os.path.join(os.path.dirname(__file__), "InterviewAI-Project-Explanation.pdf")
COPY = os.path.expanduser("~/workspace/your_files/interviewai-explanation/InterviewAI-Project-Explanation.pdf")

styles = getSampleStyleSheet()
NAVY = HexColor("#0f2a52"); TEAL = HexColor("#0f766e")
title = ParagraphStyle("t", parent=styles["Title"], textColor=NAVY, fontSize=26, leading=32)
h1 = ParagraphStyle("h1", parent=styles["Heading1"], textColor=NAVY, fontSize=16, spaceBefore=16)
h2 = ParagraphStyle("h2", parent=styles["Heading2"], textColor=TEAL, fontSize=13, spaceBefore=12)
body = ParagraphStyle("b", parent=styles["BodyText"], fontSize=11, leading=16, spaceAfter=8)

def P(text, style=body): return Paragraph(text, style)
def footer(canvas, doc):
    canvas.saveState(); canvas.setFont("Helvetica", 9); canvas.setFillColor(HexColor("#64748b"))
    canvas.drawString(20*mm, 14*mm, "InterviewAI — Project Explanation")
    canvas.drawRightString(190*mm, 14*mm, f"Page {doc.page}"); canvas.restoreState()

story = [
    Spacer(1, 38*mm), P("InterviewAI", title),
    P("Live AI Interview Practice Platform", ParagraphStyle("s", parent=body, alignment=1, fontSize=14, textColor=TEAL)),
    Spacer(1, 12*mm),
    P("Project Explanation for Interview Preparation", ParagraphStyle("s2", parent=body, alignment=1, fontSize=12)),
    P("Pururaj Chauhan<br/>B.Tech Computer Science and Engineering (Data Science)", ParagraphStyle("s3", parent=body, alignment=1)),
    PageBreak(),
    P("1. Problem Statement", h1),
    P("Candidates preparing for interviews often have no structured way to practise under realistic conditions. Reading question lists does not reproduce the pressure of a live interviewer, follow-up questions, time limits, or conduct expectations. InterviewAI addresses this by conducting a formal, live, resume-based mock interview in the browser, with voice interaction, camera proctoring, and a measurable performance report."),
    P("2. What the System Does", h1),
    P("The candidate uploads a resume and configures the interview: language (English or Hindi), role, difficulty, duration, number of questions, and interviewer mode (Friendly, Professional, or Strict). An animated AI interviewer then conducts the interview on screen, in the manner of a video call. It greets the candidate formally, asks questions drawn from the resume and a role-based question bank, reacts to each answer as a real interviewer would, and asks adaptive follow-up questions. At the conclusion, the system produces a formal report with an overall score, a pass or fail result, strengths, areas for improvement, question-wise feedback, and an integrity report."),
    P("3. Architecture", h1),
    P("The application is a React single-page application built with Vite. It runs entirely in the browser, which keeps hosting free, avoids API keys, and protects privacy because the resume never leaves the candidate's device. The main modules are the setup screen, the interview room, the question and scoring engine, the proctoring monitor, and the report generator."),
]
rows = [["Component", "Technology", "Purpose"],
["Front end", "React + Vite", "Setup, interview room, and report screens"],
["Resume parsing", "pdf.js", "Extracts resume text in the browser"],
["Speech output", "Web Speech API (Synthesis)", "The interviewer speaks each question"],
["Speech input", "Web Speech API (Recognition)", "Candidate answers by voice (en-IN / hi-IN)"],
["Camera", "getUserMedia", "Candidate video feed"],
["Face detection", "Browser FaceDetector API", "Presence, multiple-face, approximate gaze checks"],
["Storage", "localStorage", "Interview history and score trend"]]
t = Table([[P(f"<b>{c}</b>" if i == 0 else c) for c in row] for i, row in enumerate(rows)], colWidths=[38*mm, 52*mm, 72*mm])
t.setStyle(TableStyle([("BACKGROUND", (0,0), (-1,0), HexColor("#e0f2f1")), ("GRID", (0,0), (-1,-1), 0.5, HexColor("#cbd5e1")), ("VALIGN", (0,0), (-1,-1), "TOP"), ("TOPPADDING", (0,0), (-1,-1), 6), ("BOTTOMPADDING", (0,0), (-1,-1), 6)]))
story += [t,
    P("4. How Each Part Works", h1),
    P("Resume understanding", h2),
    P("PDF resumes are read with pdf.js, which extracts the text layer page by page. The engine then matches the text against a skills dictionary and identifies project lines and the candidate's name. Those skills and projects become interview questions, so the interview is personal rather than generic."),
    P("Question generation and follow-ups", h2),
    P("The question sequence combines an introduction, resume project questions, skill questions, role-specific questions, an advanced question at higher difficulty, and a closing question. After each answer, the engine checks whether the candidate mentioned a tool or gave a brief answer; if so, it inserts a follow-up question, exactly as a human interviewer probes an answer."),
    P("Interviewer behaviour", h2),
    P("The interviewer avatar has speaking, listening, and thinking expressions, with blinking and nodding animation. Reactions depend on the answer score, its length, and the selected mode: a strict interviewer presses for detail, a friendly interviewer encourages, and a professional interviewer remains measured. The interview opens with a formal greeting and closes with a formal thank-you."),
    P("Language rule", h2),
    P("The candidate selects Hindi or English before the interview begins. In an English interview, a Hindi response is detected through Devanagari script or common Hindi and Hinglish words; the interviewer formally instructs the candidate to respond in English, repeats the question, and records repeated occurrences in the report. In a Hindi interview, questions, reactions, and speech recognition operate in formal Hindi. The localisation layer is designed so that further languages can be added."),
    P("Proctoring", h2),
    P("During the interview, the system monitors the candidate through the camera. Where the browser supports the FaceDetector API, it checks face presence, multiple faces, and approximate gaze direction at intervals. Tab switches and fullscreen exits are always detected. Each event is logged with a timestamp and reduces the integrity score. These checks are approximations suitable for practice; the interface states their limits honestly."),
    P("Scoring and the pass or fail decision", h2),
    P("Each answer is scored out of 100 across four transparent components: depth, based on answer length; relevance, based on keyword coverage for the question; structure, based on organised explanation; and clarity, reduced by filler words. The overall score is the mean of the answer scores. The candidate passes with an overall score of at least 55 and an integrity score of at least 60."),
    P("5. Limitations", h1),
    P("Speech recognition is best supported in Chrome and Edge; typed answers remain available everywhere. Face and gaze detection depend on browser support and are approximations. Scoring is a transparent heuristic for practice feedback, not a substitute for human judgement. Hindi detection is designed to catch clear Hindi responses during an English interview."),
    P("6. Interview Questions and Answers", h1),
]
qa = [
("What problem does this project solve?", "It gives candidates a realistic, formal mock interview based on their own resume, with voice interaction, conduct monitoring, and measurable feedback, at no cost."),
("Why does everything run in the browser?", "Free hosting, no API keys, and privacy: the resume never leaves the candidate's device."),
("How are questions generated from the resume?", "pdf.js extracts the text; a skills dictionary and project detection identify what to ask about; those are combined with a role-based question bank."),
("How does the interviewer react like a real interviewer?", "Every answer is scored immediately. The reaction depends on score, length, and mode, and follow-up questions probe tools mentioned or brief answers."),
("How does proctoring work, and what are its limits?", "Face presence, multiple faces, and approximate gaze are checked where the browser supports face detection; tab and fullscreen events are always caught. It is an approximation for practice, not a high-stakes examination system."),
("How is pass or fail decided?", "Mean answer score of at least 55 and integrity score of at least 60."),
("How does the language rule work?", "The candidate chooses Hindi or English in advance. Hindi answers in an English interview are detected, formally corrected, and logged; Hindi mode runs the full interview in formal Hindi."),
("What would you improve next?", "Additional languages, richer answer evaluation with a language model where a key is available, company-specific patterns, and a coding round."),
]
for q, a in qa:
    story += [P(f"<b>{q}</b>", h2), P(a)]
story += [
    P("7. One-Minute Explanation", h1),
    P("InterviewAI is a live mock interview platform that runs entirely in the browser. The candidate uploads a resume, chooses the role, language, duration, and interviewer mode, and an animated AI interviewer conducts a formal interview on screen, asking questions from the resume and reacting to each answer with follow-ups. The camera monitors presence and conduct, and at the end the candidate receives a formal report with a score, a pass or fail result, and question-wise feedback."),
    P("8. Three-Minute Explanation", h1),
    P("The problem I addressed is that candidates cannot practise a realistic interview alone. Question lists do not create the pressure of a live interviewer, follow-up questions, or conduct expectations. InterviewAI conducts a formal interview in the browser. First, the candidate uploads a resume; pdf.js extracts the text locally, and the engine identifies skills and projects, which become interview questions alongside a role-based bank. The candidate selects English or Hindi, the duration, the number of questions, and whether the interviewer is friendly, professional, or strict. During the interview, the animated interviewer speaks each question using text-to-speech, the candidate answers by voice or typing, and the engine scores every answer for depth, relevance, structure, and clarity. Based on that score, the interviewer reacts and may ask a follow-up, for example about a tool the candidate mentioned. The camera monitors face presence, tab switches, and fullscreen exits, maintaining an integrity score. If the candidate answers in Hindi during an English interview, the system detects it, formally instructs them to respond in English, and repeats the question. At the conclusion, the candidate receives a formal report with an overall score, pass or fail, strengths, weaknesses, and question-wise feedback. Everything runs in the browser, so it is free to host and the resume never leaves the device."),
]
doc = SimpleDocTemplate(OUT, pagesize=A4, topMargin=20*mm, bottomMargin=20*mm, leftMargin=20*mm, rightMargin=20*mm,
                        title="InterviewAI — Project Explanation", author="Pururaj Chauhan")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
os.makedirs(os.path.dirname(COPY), exist_ok=True)
shutil.copyfile(OUT, COPY)
print("Wrote", OUT, "and", COPY)
