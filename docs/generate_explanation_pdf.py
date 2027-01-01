"""Generate the complete InterviewAI workflow and project explanation PDF.

Formal English, written so the project owner can explain the system clearly
in interviews. The PDF is saved in docs/ and copied to the user's files.
"""
import os
import shutil

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "InterviewAI-Project-Explanation.pdf")
COPY = os.path.expanduser(
    "~/workspace/your_files/interviewai-explanation/InterviewAI-Project-Explanation.pdf"
)

# Fonts: Noto Sans for English, Noto Sans Devanagari for formal Hindi examples.
pdfmetrics.registerFont(TTFont("Noto", "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"))
pdfmetrics.registerFont(TTFont("Noto-Bold", "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Noto-Italic", "/usr/share/fonts/truetype/noto/NotoSans-Italic.ttf"))
pdfmetrics.registerFont(
    TTFont("NotoDev", "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf")
)
pdfmetrics.registerFontFamily(
    "Noto", normal="Noto", bold="Noto-Bold", italic="Noto-Italic", boldItalic="Noto-Bold"
)

NAVY = colors.HexColor("#0f2a52")
TEAL = colors.HexColor("#0f766e")
CYAN = colors.HexColor("#0369a1")
LIGHT = colors.HexColor("#e8f4f8")
LIGHT_TEAL = colors.HexColor("#e0f2f1")
GREY = colors.HexColor("#64748b")
BORDER = colors.HexColor("#cbd5e1")
AMBER_BG = colors.HexColor("#fff7ed")
GREEN_BG = colors.HexColor("#ecfdf5")
RED = colors.HexColor("#be123c")

styles = getSampleStyleSheet()
title = ParagraphStyle(
    "Title2", parent=styles["Title"], fontName="Noto-Bold", textColor=NAVY,
    fontSize=34, leading=40, alignment=TA_CENTER,
)
subtitle = ParagraphStyle(
    "Subtitle2", parent=styles["BodyText"], fontName="Noto", textColor=TEAL,
    fontSize=15, leading=21, alignment=TA_CENTER,
)
centre = ParagraphStyle(
    "Centre", parent=styles["BodyText"], fontName="Noto", fontSize=11.5,
    leading=17, alignment=TA_CENTER, textColor=colors.HexColor("#334155"),
)
h1 = ParagraphStyle(
    "H1", parent=styles["Heading1"], fontName="Noto-Bold", textColor=NAVY,
    fontSize=17, leading=22, spaceBefore=18, spaceAfter=8, keepWithNext=True,
)
h2 = ParagraphStyle(
    "H2", parent=styles["Heading2"], fontName="Noto-Bold", textColor=TEAL,
    fontSize=13.5, leading=18, spaceBefore=13, spaceAfter=5, keepWithNext=True,
)
h3 = ParagraphStyle(
    "H3", parent=styles["Heading3"], fontName="Noto-Bold", textColor=CYAN,
    fontSize=11.5, leading=16, spaceBefore=10, spaceAfter=4, keepWithNext=True,
)
body = ParagraphStyle(
    "Body", parent=styles["BodyText"], fontName="Noto", fontSize=10.8,
    leading=16.5, spaceAfter=7, alignment=TA_LEFT,
)
small = ParagraphStyle(
    "Small", parent=body, fontSize=9.8, leading=14.5, textColor=colors.HexColor("#334155")
)
cell = ParagraphStyle("Cell", parent=body, fontSize=9.7, leading=13.8, spaceAfter=0)
cell_bold = ParagraphStyle("CellBold", parent=cell, fontName="Noto-Bold", textColor=NAVY)
quote = ParagraphStyle(
    "Quote", parent=body, fontName="Noto-Italic", leftIndent=10, rightIndent=10,
    textColor=colors.HexColor("#1e3a5f"), borderPadding=(6, 6, 6),
)
hindi = ParagraphStyle("Hindi", parent=body, fontName="NotoDev", fontSize=11, leading=17)


def P(text, style=body):
    return Paragraph(text, style)


def bullets(items, style=body):
    return ListFlowable(
        [ListItem(P(item, style), leftIndent=14) for item in items],
        bulletType="bullet", start="•", leftIndent=18, bulletFontSize=9,
    )


def numbered(items, style=body):
    return ListFlowable(
        [ListItem(P(item, style), leftIndent=16) for item in items],
        bulletType="1", leftIndent=20, bulletFontSize=10,
    )


def make_table(rows, widths, header=True, zebra=True):
    data = []
    for i, row in enumerate(rows):
        data.append([
            P(f"<b>{value}</b>" if (header and i == 0) else value,
              cell_bold if (header and i == 0) else cell)
            for value in row
        ])
    table = Table(data, colWidths=widths, repeatRows=1 if header else 0, hAlign="CENTER")
    commands = [
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]
    if header:
        commands.append(("BACKGROUND", (0, 0), (-1, 0), LIGHT_TEAL))
    if zebra:
        for r in range(1 if header else 0, len(rows)):
            if r % 2 == 0:
                commands.append(("BACKGROUND", (0, r), (-1, r), colors.HexColor("#f8fafc")))
    table.setStyle(TableStyle(commands))
    return table


def callout(heading, text, background=LIGHT):
    inner = [[P(f"<b>{heading}</b><br/>{text}", small)]]
    table = Table(inner, colWidths=[170 * mm], hAlign="CENTER")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), background),
        ("BOX", (0, 0), (-1, -1), 0.7, BORDER),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("ROUNDEDCORNERS", [4, 4, 4, 4]),
    ]))
    return table


def flow_diagram(steps):
    """Vertical workflow diagram made from styled table cells and arrows."""
    rows = []
    for i, (heading, text) in enumerate(steps):
        rows.append([P(f"<b>{i + 1}. {heading}</b><br/><font size=9>{text}</font>", cell)])
        if i < len(steps) - 1:
            rows.append([P("<font color='#0f766e'><b>↓</b></font>",
                           ParagraphStyle("arrow", parent=cell, alignment=TA_CENTER, fontSize=14))])
    table = Table(rows, colWidths=[150 * mm], hAlign="CENTER")
    commands = [
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]
    for r in range(0, len(rows), 2):
        commands += [
            ("BACKGROUND", (0, r), (-1, r), LIGHT if (r // 2) % 2 == 0 else LIGHT_TEAL),
            ("BOX", (0, r), (-1, r), 0.8, TEAL),
            ("ROUNDEDCORNERS", [5, 5, 5, 5]),
        ]
    table.setStyle(TableStyle(commands))
    return table


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Noto", 8.5)
    canvas.setFillColor(GREY)
    canvas.drawString(20 * mm, 14 * mm, "InterviewAI — Complete Workflow and Project Explanation")
    canvas.drawRightString(190 * mm, 14 * mm, f"Page {doc.page}")
    canvas.setStrokeColor(BORDER)
    canvas.line(20 * mm, 17 * mm, 190 * mm, 17 * mm)
    canvas.restoreState()


story = []

# ---------------------------------------------------------------- title page
story += [
    Spacer(1, 34 * mm),
    P("InterviewAI", title),
    Spacer(1, 4 * mm),
    P("Live AI Interview Practice Platform", subtitle),
    Spacer(1, 10 * mm),
    HRFlowable(width="55%", thickness=1.2, color=TEAL, hAlign="CENTER"),
    Spacer(1, 10 * mm),
    P("Complete Workflow and Project Explanation", centre),
    P("For Interview Preparation", centre),
    Spacer(1, 16 * mm),
    P("<b>Pururaj Chauhan</b>", centre),
    P("B.Tech Computer Science and Engineering (Data Science)", centre),
    P("Noida Institute of Engineering and Technology", centre),
    Spacer(1, 18 * mm),
    callout(
        "Purpose of this document",
        "This document explains the complete workflow, system architecture, internal "
        "working, scoring method, proctoring, review system, limitations, and future "
        "scope of InterviewAI in simple formal English, so that the project can be "
        "explained confidently in an interview.",
        GREEN_BG,
    ),
    PageBreak(),
]

# ---------------------------------------------------------------- contents
story += [
    P("Contents", h1),
    make_table([
        ["Section", "Topic"],
        ["1", "Problem Statement"],
        ["2", "Project Overview"],
        ["3", "Complete User Workflow"],
        ["4", "Workflow Diagram"],
        ["5", "System Architecture"],
        ["6", "How Each Part Works"],
        ["7", "Technology Stack"],
        ["8", "Folder Structure"],
        ["9", "Data Flow"],
        ["10", "Limitations"],
        ["11", "Future Scope"],
        ["12", "Interview Questions and Answers"],
        ["13", "One-Minute Explanation Script"],
        ["14", "Three-Minute Explanation Script"],
        ["15", "Key Points to Remember"],
    ], [28 * mm, 132 * mm]),
    Spacer(1, 5 * mm),
    callout(
        "One-line summary",
        "InterviewAI is a browser-based AI interviewer that reads the candidate's resume, "
        "conducts a formal live interview in Hindi or English, monitors conduct through "
        "the camera, and produces a pass/fail report with a detailed mistake review.",
    ),
]

# ---------------------------------------------------------------- 1-2 overview
story += [
    P("1. Problem Statement", h1),
    P(
        "Candidates preparing for interviews often have no structured way to practise "
        "under realistic conditions. Reading lists of interview questions does not "
        "reproduce the pressure of a live interviewer, unexpected follow-up questions, "
        "time limits, formal conduct expectations, or the need to explain one's own "
        "resume clearly."
    ),
    P("The main problems are:"),
    bullets([
        "<b>No personalised practice:</b> generic question lists do not ask about the candidate's own projects and skills.",
        "<b>No live interaction:</b> a static list cannot react to an answer, ask a follow-up, wait during silence, or manage time.",
        "<b>No measurable feedback:</b> candidates usually do not know whether an answer was too short, lacked an example, contained filler words, or missed key concepts.",
        "<b>No conduct practice:</b> candidates are not trained to remain present, attentive, and honest during an online interview.",
        "<b>Language difficulty:</b> many candidates understand the subject but struggle to answer formally in English under pressure.",
        "<b>Cost and access:</b> professional mock interviews can be expensive or unavailable to students.",
    ]),
    P(
        "InterviewAI addresses these problems through a formal, live, resume-based mock "
        "interview that runs in the browser. It combines resume parsing, an animated AI "
        "interviewer, speech interaction, camera proctoring, transparent scoring, and a "
        "detailed review of mistakes. It requires no paid service, no API key, and no "
        "backend server."
    ),
    P("2. Project Overview", h1),
    P(
        "InterviewAI is a formal interview practice platform. The candidate first enters "
        "formal details and uploads a resume. The candidate then configures the interview: "
        "language, difficulty, duration, number of questions, and interviewer mode. The interview focus is detected automatically from the resume; there is no manual role selection. "
        "An animated AI interviewer appears on screen in the manner of a video call and "
        "conducts the interview by voice."
    ),
    P("The interviewer is designed to behave like a real interviewer. It:"),
    bullets([
        "greets the candidate formally by name;",
        "asks questions generated from the resume and the question bank for the focus area detected from the resume;",
        "listens to spoken answers or accepts typed answers;",
        "reacts according to the quality and length of each answer;",
        "asks adaptive follow-up questions;",
        "waits patiently during silence and gently prompts when required;",
        "distinguishes a mid-answer pause from a finished answer;",
        "manages the time budget for every question;",
        "notices nervousness signals and adopts a supportive tone;",
        "closes the interview professionally; and",
        "produces a formal report and a detailed interview review.",
    ]),
    make_table([
        ["Feature", "What it provides"],
        ["Formal registration", "Candidate details and resume are collected before the interview begins."],
        ["Resume-based questions", "Projects and skills from the resume become interview questions."],
        ["Hindi or English interview", "The candidate selects the interview language before starting."],
        ["AI agent behaviour", "Silence awareness, reactions, follow-ups, time management, and supportive prompts."],
        ["Camera proctoring", "Face presence, multiple faces, approximate gaze, tab switching, and fullscreen monitoring."],
        ["Transparent scoring", "Depth, relevance, structure, and clarity are measured for every answer."],
        ["Pass/fail report", "Overall score, integrity score, strengths, weaknesses, and feedback."],
        ["Interview review", "Every mistake is listed with the reason, strong-answer guidance, and improvement tips."],
        ["History", "Past interviews are stored in the browser and can be reopened for review."],
    ], [48 * mm, 122 * mm]),
]

# ---------------------------------------------------------------- 3 workflow
story += [
    P("3. Complete User Workflow", h1),
    P(
        "The complete workflow is deliberately formal. The interview never opens "
        "directly. Registration, resume submission, and configuration are completed "
        "first, in the same manner as a professional interview process."
    ),
    P("Step 1: Landing Page", h2),
    P(
        "The candidate opens the InterviewAI website and sees a formal introduction to "
        "the platform, its main features, and the process. If previous interviews exist "
        "in the browser, the history is also available. The candidate selects the option "
        "to begin."
    ),
    P("Step 2: Candidate Details", h2),
    P("The candidate enters formal details:"),
    bullets([
        "full name;",
        "email address;",
        "phone number;",
        "college or institution;",
        "degree or course; and",
        "graduation year.",
    ]),
    P(
        "The form validates every field. The full name is required, the email must have "
        "a valid format, the phone number must contain 10 to 13 digits, and the "
        "graduation year must be within a valid range. Clear formal error messages are "
        "shown below incorrect fields. The candidate's name is later used in the "
        "interviewer greeting, camera name plate, report, review, downloaded report, "
        "and history."
    ),
    P("Step 3: Resume Upload", h2),
    P(
        "The candidate uploads a PDF or text resume, or pastes the resume text. A sample "
        "resume option is also available for demonstration. PDF text is extracted inside "
        "the browser with pdf.js. The system identifies the candidate's skills and "
        "projects and displays them as confirmation. The resume is not uploaded to a "
        "server, which protects privacy."
    ),
    P("Step 4: Interview Configuration", h2),
    P("Before the interview begins, the candidate selects:"),
    make_table([
        ["Setting", "Available choices", "Purpose"],
        ["Interview language", "English or Hindi", "Decides the language of questions, reactions, and speech recognition."],
        ["Detected interview focus", "Data Analyst, Data Science, Web Development, or General — detected automatically", "Weighted resume signals (skills, projects, education, experience) select the question bank. Displayed formally; no manual selection."],
        ["Difficulty", "Standard or Advanced", "Advanced adds a difficult problem-solving question."],
        ["Duration", "5, 15, 30, or 60 minutes", "Controls the total interview time and per-question time budget."],
        ["Number of questions", "Candidate-selected count", "Controls the length of the question sequence."],
        ["Interviewer mode", "Friendly, Professional, or Strict", "Controls greeting, reactions, and strictness of feedback."],
    ], [42 * mm, 58 * mm, 70 * mm]),
    P(
        "The candidate also reads formal instructions: answer in the selected language, "
        "remain visible on camera, do not switch tabs, and do not leave fullscreen mode."
    ),
    P("Camera and Microphone Check", h3),
    P(
        "Before the interview begins, the configuration screen provides a formal camera "
        "and microphone check. Permission for both devices is requested together during "
        "setup, with a live camera preview and a clear microphone status, so permission "
        "is settled before the first question. If permission is blocked — including the "
        "Android overlay block, where a floating chat bubble prevents the browser from "
        "asking — formal on-screen guidance explains how to resolve it, and typed "
        "answers remain available throughout."
    ),
    P("Step 5: Interview Room", h2),
    P(
        "The interview room uses a split-screen video-call layout. The animated AI "
        "interviewer appears on one side and the candidate's camera feed appears on the "
        "other side. The screen also shows the interview timer, question progress, "
        "per-question time budget, live integrity score, transcript, answer box, and "
        "microphone controls."
    ),
    P(
        "The interviewer formally greets the candidate by name and asks for an "
        "introduction. Each question is spoken through text-to-speech and displayed in "
        "the transcript. The candidate answers by voice or by typing. The interviewer "
        "listens, reacts, may ask a follow-up question, and then proceeds."
    ),
    P("Step 6: Live Monitoring During the Interview", h2),
    P(
        "While the interview is running, the system monitors time, silence, answer "
        "development, language, camera presence, tab activity, and fullscreen state. "
        "Integrity events are recorded with timestamps and reduce the integrity score."
    ),
    P("Step 7: Formal Report and Pass/Fail Result", h2),
    P(
        "At the conclusion, the interviewer closes formally. The report screen displays "
        "the overall score, PASS or FAIL verdict, integrity score, candidate and "
        "interview details, strengths, areas for improvement, question-wise scores and "
        "feedback, Hindi-response warnings where applicable, and the integrity event "
        "log. The report can be downloaded as a formal text report."
    ),
    P("Step 8: Interview Review and Mistakes", h2),
    P(
        "The candidate then opens Interview Review. This section explains every mistake "
        "made during the interview. It begins with the top mistakes to fix first, ranked "
        "by frequency. For every question, it shows the question, the candidate's answer, "
        "score, word count, filler count, time taken, specific mistakes, missing key "
        "concepts, what a strong answer should include, and a practical improvement tip."
    ),
    P("Session Recovery After Refresh", h3),
    P(
        "The full session — candidate details, resume, configuration, current question, "
        "answers, transcript, integrity events, and remaining time — is saved in the "
        "browser as the interview progresses. Refreshing or reopening the page does not "
        "lose progress: a \u201cResume Your Interview\u201d prompt restores the session where it "
        "left off, and a completed report can be reopened. The saved session is cleared "
        "only when the candidate explicitly starts over."
    ),
    P("Step 9: History and Repeated Practice", h2),
    P(
        "The completed interview is stored in browser localStorage. The candidate can "
        "return later, view previous scores and results, and reopen any past interview "
        "in the detailed review. This supports repeated practice and visible improvement "
        "over time."
    ),
]

# ---------------------------------------------------------------- 4 diagram
story += [
    P("4. Workflow Diagram", h1),
    P("The complete candidate journey is shown below."),
    Spacer(1, 3 * mm),
    flow_diagram([
        ("Landing Page", "Introduction, features, process, and previous interview history."),
        ("Candidate Details", "Full name, email, phone, college, degree, and graduation year with validation."),
        ("Resume Upload", "PDF or text resume is parsed locally for skills and projects."),
        ("Interview Configuration", "Detected focus displayed; language, difficulty, duration, question count, and interviewer mode selected."),
        ("Interview Room", "AI interviewer asks questions by voice; candidate answers by voice or typing."),
        ("Live Agent and Proctoring", "Silence, reactions, follow-ups, language, camera, tab, and fullscreen are monitored."),
        ("Formal Report", "Overall score, PASS/FAIL verdict, integrity score, strengths, and weaknesses."),
        ("Interview Review", "Question-wise mistakes, missing concepts, strong-answer guidance, and tips."),
        ("History", "The session is saved in the browser for future review and practice."),
    ]),
    Spacer(1, 4 * mm),
    callout(
        "How to explain the workflow in one sentence",
        "The candidate registers formally, uploads a resume, configures the interview, "
        "answers a live AI interviewer under camera monitoring, and finally receives a "
        "pass/fail report and a detailed review of every mistake.",
    ),
]

# ---------------------------------------------------------------- 5 architecture
story += [
    P("5. System Architecture", h1),
    P(
        "InterviewAI is a single-page React application built with Vite. The complete "
        "system runs in the candidate's browser. There is no backend server, database, "
        "paid API, or API key. This architecture was selected for three reasons: free "
        "hosting, privacy, and simplicity of deployment."
    ),
    P("Architecture Diagram", h2),
    make_table([
        ["Layer", "Components", "Responsibility"],
        ["Presentation layer", "Landing, candidate details, configuration, interview room, report, review, history screens", "Displays the formal workflow and collects candidate input."],
        ["Interview engine", "Resume parser, question builder, scoring engine, reaction engine, follow-up generator, review analyser", "Contains the core interview intelligence and evaluation logic."],
        ["Conversational agent layer", "State machine, silence timers, live acknowledgements, nervousness detection, time-budget manager", "Makes the interviewer aware of silence, pauses, answer length, and time."],
        ["Speech layer", "SpeechSynthesis and SpeechRecognition", "Speaks questions and converts candidate speech into text."],
        ["Proctoring layer", "Camera feed, FaceDetector where supported, visibility and fullscreen listeners", "Monitors presence and conduct and maintains the integrity score."],
        ["Storage layer", "Browser localStorage", "Stores completed interview sessions and review history."],
        ["Hosting layer", "Static hosting such as Vercel", "Serves the built React application over HTTPS."],
    ], [38 * mm, 58 * mm, 74 * mm]),
    Spacer(1, 3 * mm),
    flow_diagram([
        ("Candidate Input", "Details, resume, configuration, voice or typed answers, camera feed."),
        ("React Interface", "Screens, avatar, transcript, timer, progress, and integrity meter."),
        ("Interview Engine", "Parsing, questions, scoring, reactions, follow-ups, and mistake analysis."),
        ("Browser Services", "Speech synthesis, speech recognition, camera, face detection, and local storage."),
        ("Output", "Live interview, formal report, PASS/FAIL verdict, review, and saved history."),
    ]),
    P("Why a Browser-Only Architecture?", h2),
    bullets([
        "<b>Privacy:</b> the resume and interview answers remain on the candidate's device.",
        "<b>Zero running cost:</b> no server, database, or paid speech API is required.",
        "<b>Simple deployment:</b> the production build can be hosted on any static platform.",
        "<b>Fast interaction:</b> scoring, reactions, and review generation happen immediately without network delay.",
        "<b>Honest limitation:</b> browser speech and face-detection support varies, so typed answers and fallback monitoring are provided.",
    ]),
]

# ---------------------------------------------------------------- 6 how it works
story += [
    P("6. How Each Part Works", h1),
    P("6.1 Resume Parsing", h2),
    P(
        "When a PDF resume is uploaded, pdf.js reads the document page by page and "
        "extracts the text layer. Text resumes and pasted resumes enter the same parsing "
        "pipeline. The parser converts the text to lowercase for matching, then compares "
        "it with a dictionary of recognised skills such as Python, SQL, Excel, Power BI, "
        "Tableau, Pandas, NumPy, scikit-learn, machine learning, BERT, NLP, JavaScript, "
        "React, Docker, Git, and databases."
    ),
    P(
        "Project lines are identified from lines containing project-related wording with "
        "a reasonable length. Duplicate skills and projects are removed. Up to 14 skills "
        "and 5 projects are retained. The candidate's formal name comes from the "
        "registration form, so the interviewer always addresses the correct person even "
        "if resume name detection is uncertain."
    ),
    callout(
        "Interview explanation",
        "The resume is parsed locally with pdf.js. Skills are matched against a curated "
        "dictionary and project lines are extracted. Those projects and skills are then "
        "converted into personalised interview questions.",
    ),
    P("6.2 Question Generation from the Resume", h2),
    P("The question builder creates a structured sequence:"),
    numbered([
        "<b>Introduction:</b> the candidate is asked to introduce themselves and summarise their background.",
        "<b>Resume project questions:</b> up to two projects from the resume are selected. The candidate must explain the project, their role, and the result.",
        "<b>Skill questions:</b> up to three listed skills are selected. The candidate must explain practical application and learning.",
        "<b>Focus questions:</b> questions are drawn from the question bank of the focus area detected from the resume.",
        "<b>Advanced question:</b> at Advanced difficulty, a difficult problem-solving question is added.",
        "<b>Closing question:</b> the candidate is asked whether they have questions about the role or organisation.",
    ]),
    P(
        "Every question carries expected keywords. These keywords are later used for "
        "relevance scoring and for identifying missing key concepts in the review. Focus-area "
        "question banks cover Data Analyst, Data Science, Web Development, and Human "
        "General."
    ),
    P("6.3 Adaptive Follow-Up Questions", h2),
    P(
        "After an answer, the follow-up generator examines what the candidate said. If "
        "the candidate mentions a tool such as Python, SQL, Excel, Power BI, Tableau, "
        "React, BERT, machine learning, Docker, or Git, and that tool was not already "
        "the subject of the question, the interviewer asks for one specific task where "
        "the tool was used and its outcome."
    ),
    P(
        "If the answer is brief, the interviewer asks the candidate to walk through a "
        "concrete example. This reproduces a central behaviour of real interviewers: "
        "they do not merely move to the next prepared question; they probe the answer "
        "that was actually given."
    ),
    P("6.4 AI Agent State Machine", h2),
    P(
        "The interviewer is controlled by a conversational state machine. It is aware of "
        "the current question, elapsed time, silence duration, answer development, "
        "previous answer quality, filler words, nervousness signals, and the remaining "
        "interview time."
    ),
    make_table([
        ["State", "Meaning", "Interviewer behaviour"],
        ["Asking / Speaking", "The interviewer is delivering the greeting, question, reaction, or prompt.", "Avatar mouth moves; speaking ring and expression are active."],
        ["Listening", "The candidate is answering.", "Avatar listens attentively and live acknowledgements update."],
        ["Waiting patiently", "The candidate is silent after a question.", "Avatar becomes patient; gentle prompts are given only after suitable intervals."],
        ["Thinking", "An answer has been submitted and is being evaluated.", "Avatar shows a thinking expression before reacting."],
        ["Reacting", "The score and answer length are known.", "A formal reaction is selected according to score and interviewer mode."],
        ["Closing", "All questions or the total duration are complete.", "The interviewer thanks the candidate and directs them to the report."],
    ], [38 * mm, 58 * mm, 74 * mm]),
    P("Silence and Pause Behaviour", h3),
    make_table([
        ["Situation", "System response"],
        ["Microphone open for answering", "The interviewer stays completely silent. No spoken prompts and no spoken acknowledgements; guidance is visual on-screen text only."],
        ["Candidate actively speaking or typing", "Complete silence from the interviewer. Recent speech activity resets every silence timer."],
        ["Silence for about 10 seconds", "Avatar changes to the waiting-patiently state (visual only)."],
        ["Silence for about 20 seconds, microphone closed", "“Please take your time. There is no hurry.” With the microphone open, the same guidance is shown as text only."],
        ["Silence for about 40 seconds, microphone closed", "“Would you like me to repeat the question?” With the microphone open, shown as text only."],
        ["Silence for about 75 seconds, microphone closed", "A reassuring check-in is given."],
        ["Candidate stops mid-answer", "No interruption for ordinary pauses. Only after about 25 seconds of complete silence does the interviewer check in — by voice only if the microphone is closed, otherwise as on-screen text."],
        ["Answer develops well", "Live acknowledgements such as “Yes, please continue”, “I see”, and “Understood” appear as visual status text only, never spoken over the candidate."],
        ["Answer greatly exceeds the time budget", "An on-screen note asks the candidate to conclude shortly. The interviewer never talks over the candidate to manage time."],
        ["Repeated short answers or heavy fillers", "Nervousness is detected and the interviewer adopts a supportive tone."],
    ], [58 * mm, 112 * mm]),
    P(
        "The per-question time budget is calculated from the selected duration divided "
        "by the number of questions, with a minimum budget. It is shown on screen as a "
        "suggested time. A long answer produces only an on-screen note; there is no "
        "spoken interruption. Each prompt is controlled so that it does not repeat "
        "continuously, and any candidate speech or typing resets the silence timers."
    ),
    callout(
        "Strict microphone rule",
        "When the candidate opens the microphone to answer, the robot stays completely "
        "silent. Text-to-speech is used only when the microphone is closed: question "
        "delivery, the reaction after an answer is submitted, and the closing. Silence "
        "prompts during an open microphone are visual text only, never spoken.",
        GREEN_BG,
    ),
    P("Interviewer Modes", h3),
    make_table([
        ["Mode", "Behaviour"],
        ["Friendly", "Warm greeting, encouragement, and supportive reactions."],
        ["Professional", "Measured, formal, and balanced reactions."],
        ["Strict", "Direct reactions, stronger demand for detail and evidence, and firmer correction."],
    ], [42 * mm, 128 * mm]),
]

story += [
    P("6.5 Speech Recognition and Text-to-Speech", h2),
    P(
        "The interviewer speaks through the Web Speech API's SpeechSynthesis interface. "
        "English uses an Indian English voice setting where available, and Hindi uses "
        "the Hindi voice setting. The avatar's mouth and speaking state are synchronised "
        "with the spoken line."
    ),
    P(
        "The candidate answers through SpeechRecognition. English recognition uses "
        "en-IN and Hindi recognition uses hi-IN. Recognised speech is placed into the "
        "answer area and transcript so that the candidate can see what the system heard. "
        "Typed answers remain available at all times. This fallback is important because "
        "speech recognition support is strongest in Chrome and Edge and may be absent "
        "or restricted in some browsers."
    ),
    P(
        "Camera and microphone access require a secure context, meaning HTTPS or "
        "localhost, and explicit browser permission. If permission is denied, the "
        "interface explains the situation and the interview can continue with typed "
        "answers and the remaining monitoring features."
    ),
    P("Transcript Accuracy: Deduplication and Echo Prevention", h3),
    P(
        "Speech recognition delivers interim (unconfirmed) and final results, and "
        "browsers re-deliver earlier finals with every new event and after automatic "
        "restarts. A dedicated transcript builder therefore tracks each result index, "
        "appends only new final results exactly once, replaces interim text instead of "
        "appending it, ignores finals replayed after a restart, and removes identical "
        "consecutive segments. A repetition guard also collapses exact repeated "
        "sentences before scoring and display, so a recognition loop can never inflate "
        "a score or clutter the report."
    ),
    P(
        "Echo is prevented in three ways. The microphone opens only for answering, "
        "never while the interviewer is speaking. Recognition results are ignored "
        "while the interviewer speaks and for a short buffer of about 600 milliseconds "
        "afterwards. Finally, any recognised segment matching the interviewer's recent "
        "speech is stripped or discarded, so the robot's own voice can never enter the "
        "candidate's answer."
    ),
    P("6.6 Hindi Detection and the Language Rule", h2),
    P(
        "The candidate selects the interview language before the interview begins. The "
        "system understands both Hindi and English, but only the selected language is "
        "permitted during the interview."
    ),
    P("<b>English interview:</b> every answer is checked for Hindi. Detection uses two signals:"),
    bullets([
        "Devanagari script anywhere in the answer; or",
        "a sufficient proportion of common Hindi and Hinglish words, such as <i>mera</i>, <i>mujhe</i>, <i>hai</i>, <i>nahi</i>, <i>kyunki</i>, <i>kaise</i>, and <i>chahiye</i>.",
    ]),
    P(
        "If Hindi is detected, the answer is not accepted immediately. The interviewer "
        "formally states:"
    ),
    P(
        "“Please respond in English. Hindi is not permitted during this interview. "
        "I will repeat the question, and you may answer again.”",
        quote,
    ),
    P(
        "The question is repeated, the candidate receives another opportunity, and the "
        "warning is counted. Repeated Hindi use appears in the report and review."
    ),
    P(
        "<b>Hindi interview:</b> the greeting, questions, reactions, agent prompts, and "
        "closing are delivered in formal Hindi, and speech recognition operates in "
        "Hindi. For example, the introduction question becomes:"
    ),
    P("कृपया अपना परिचय दीजिए और अपनी पृष्ठभूमि का संक्षिप्त विवरण दीजिए।", hindi),
    P(
        "Resume project, skill, and follow-up questions are also localised through "
        "templates. The final report remains in formal English so that it is suitable "
        "for sharing and record keeping. The localisation layer is structured so that "
        "additional languages can be added later."
    ),
    P("6.7 Camera Proctoring and Cheating Detection", h2),
    P(
        "The candidate's camera feed is obtained through getUserMedia and displayed in "
        "the interview room. Proctoring combines camera-based checks with browser "
        "activity checks."
    ),
    make_table([
        ["Check", "How it works", "Purpose"],
        ["Face presence", "The browser FaceDetector API checks the video at intervals where supported.", "Detects whether the candidate has left the camera view."],
        ["Multiple faces", "The detector can return more than one face.", "Warns when another person appears in the frame."],
        ["Approximate gaze direction", "Face centre position approximates looking sideways or down. A single glance is recorded silently; repeated looking down or sideways becomes a violation.", "Detects behaviour patterns that can indicate a phone, second device, or notes."],
        ["Repeated gaze-away pattern", "Frequent looking away within a short window is flagged as a possible-second-device pattern.", "Records the pattern for review without claiming to see the device."],
        ["Long pause after looking away", "Looking away followed by an unusually long silence before continuing is flagged once per episode.", "Can indicate reading from another device or notes."],
        ["Tab switching", "The document visibilitychange event is monitored.", "Detects movement to another browser tab or application."],
        ["Window blur", "The interview window losing focus is monitored.", "Detects switching to another application."],
        ["Fullscreen exit", "The fullscreenchange event is monitored.", "Detects leaving the controlled interview environment."],
        ["Paste into answer box", "Paste and drag-and-drop into the answer box are blocked and logged.", "Answers must be spoken or typed directly."],
        ["Right-click and developer-tools shortcuts", "Context-menu attempts and shortcuts such as F12 or Ctrl+Shift+I are blocked and logged.", "Discourages inspecting or manipulating the interview page."],
        ["Integrity score", "Each recorded event reduces the score from 100.", "Provides a measurable conduct result."],
        ["Event log", "Every event is stored with time and description.", "Makes the report transparent and reviewable."],
    ], [38 * mm, 68 * mm, 64 * mm]),
    P(
        "The live integrity meter changes colour according to the score: green for a "
        "strong score, amber for a warning range, and red for a low score. The final "
        "integrity score contributes directly to the pass/fail decision."
    ),
    P(
        "Warnings escalate formally. The first violation shows an on-screen warning. "
        "Repeated violations deduct increasing integrity points and are flagged in the "
        "report and review with timestamps. Severe repeated violations — such as "
        "multiple faces, repeated tab switching, pasting, developer-tools attempts, or "
        "extended face absence — end the interview with a formal message, and the "
        "report records that it was terminated. Warnings are visual only, so they never "
        "interrupt a candidate who is speaking."
    ),
    callout(
        "Honest technical position",
        "A browser cannot see a second phone or another device in the room. It detects "
        "behaviour patterns that suggest one — repeated looking down or sideways, long "
        "face absence, switching away, pasting — and records them for review. Face and "
        "gaze detection are approximations and depend on browser support. InterviewAI "
        "is a practice and training system, not a high-stakes examination proctoring "
        "product. This limitation is stated in the interface, README, and this document.",
        AMBER_BG,
    ),
    P("6.8 Scoring System", h2),
    P(
        "Every submitted answer is scored immediately out of 100. The method is "
        "transparent and explainable. It contains four components:"
    ),
    make_table([
        ["Component", "Maximum", "How it is measured"],
        ["Depth", "35", "Answer length, reaching full depth at approximately 90 words."],
        ["Relevance", "35", "Coverage of the expected keywords attached to the question."],
        ["Structure", "20", "Use of organised explanation markers such as first, second, finally, because, for example, as a result, and outcome, with additional credit for a developed answer."],
        ["Clarity", "10", "Starts at 10 and is reduced for filler words such as um, uh, like, you know, basically, actually, and I mean."],
    ], [38 * mm, 24 * mm, 108 * mm]),
    P(
        "An answer with fewer than three words receives a score of 5 because it cannot "
        "be evaluated meaningfully. Feedback is generated from the score band. Scores of "
        "75 and above are strong, 55 and above are satisfactory, 35 and above show "
        "partial coverage, and lower scores require greater depth and structure. Four or "
        "more filler words produce an additional clarity warning."
    ),
    P(
        "This is a rule-based heuristic scoring engine. It does not claim to understand "
        "an answer as deeply as a human interviewer or a large language model. Its value "
        "is transparency: the candidate can understand exactly why marks were gained or "
        "lost, and the same logic powers the detailed review."
    ),
    P("6.9 Pass and Fail Criteria", h2),
    P(
        "The overall performance score is the mean of all per-answer scores. The "
        "candidate passes only when both conditions are satisfied:"
    ),
    make_table([
        ["Criterion", "Pass requirement"],
        ["Overall answer score", "At least 55 out of 100"],
        ["Integrity score", "At least 60 out of 100"],
    ], [70 * mm, 100 * mm]),
    P(
        "Therefore, strong answers alone are not sufficient if conduct is poor, and "
        "perfect conduct alone is not sufficient if answer quality is weak. This reflects "
        "real interview evaluation, where both competence and professional conduct matter."
    ),
    P("6.10 Report Generation", h2),
    P("The formal report contains:"),
    bullets([
        "candidate name and interview configuration;",
        "overall score and PASS or FAIL verdict;",
        "integrity score;",
        "strengths and areas for improvement;",
        "question-wise scores and feedback;",
        "Hindi-response warning count where applicable;",
        "timestamped integrity events; and",
        "a downloadable formal report.",
    ]),
    P("6.11 Interview Review and Mistake Detection", h2),
    P(
        "The review analyser examines every completed answer again. It detects specific "
        "mistakes rather than giving only a general score."
    ),
    make_table([
        ["Mistake detected", "Detection logic"],
        ["No answer given", "Answer is empty or shorter than three words."],
        ["Answer too short", "Answer contains fewer than 25 words."],
        ["Answer lacked depth", "Answer contains fewer than 45 words."],
        ["Missing key concepts", "At least half of the expected keywords are absent; the missing terms are named."],
        ["No concrete example", "No example or experience marker is present."],
        ["Weak answer structure", "A developed answer contains no structure marker."],
        ["Excessive filler words", "Three or more filler words are detected."],
        ["Hindi used in an English interview", "The Hindi warning flag was recorded for that answer."],
        ["Long delay before answering", "Submission took more than approximately 90 seconds."],
        ["Conduct mistakes", "Integrity events such as looking away, tab switching, multiple faces, or fullscreen exit are included with timestamps."],
    ], [58 * mm, 112 * mm]),
    P(
        "For every question, the review provides the candidate's transcript, score, "
        "word count, filler count, response time, mistakes, missing concepts, guidance "
        "on what a strong answer should include, and a practical tip for each mistake. "
        "Mistakes across the full interview are counted and ranked to produce the "
        "“Top Mistakes to Fix First” summary."
    ),
]

# ---------------------------------------------------------------- 7-9 tech
story += [
    P("7. Technology Stack", h1),
    make_table([
        ["Component", "Technology", "Purpose"],
        ["Front end", "React 18", "Component-based screens, state management, avatar, report, and review interface."],
        ["Build tool", "Vite 5", "Fast development server and optimised production build."],
        ["Resume parsing", "pdf.js (pdfjs-dist)", "Extracts PDF text directly in the browser."],
        ["Speech output", "Web Speech API — SpeechSynthesis", "Interviewer speaks questions, reactions, and prompts."],
        ["Speech input", "Web Speech API — SpeechRecognition", "Candidate answers by voice in English or Hindi."],
        ["Camera", "getUserMedia", "Candidate video feed in the interview room."],
        ["Face detection", "Browser FaceDetector API", "Face presence, multiple-face, and approximate gaze checks where supported."],
        ["Interview intelligence", "Custom JavaScript engine", "Resume parsing, question generation, scoring, reactions, follow-ups, Hindi detection, agent prompts, and mistake analysis."],
        ["Storage", "Browser localStorage", "Interview history and reopenable review sessions."],
        ["Styling", "Custom CSS", "Premium dark formal interface, glass panels, animations, responsive layout."],
        ["Hosting", "Vercel or any static host", "Free HTTPS deployment of the production build."],
        ["Version control", "Git and GitHub", "Source code, documentation, and deployment integration."],
    ], [38 * mm, 48 * mm, 84 * mm]),
    P(
        "No backend framework, database, paid artificial intelligence API, or secret key "
        "is required. This keeps the project free to run and suitable for a student "
        "portfolio."
    ),
    P("8. Folder Structure", h1),
    make_table([
        ["Path", "Purpose"],
        ["index.html", "Application entry page, title, metadata, favicon, and theme information."],
        ["package.json", "Project metadata, scripts, and dependencies."],
        ["package-lock.json", "Exact dependency versions for reproducible installation."],
        ["vite.config.js", "Vite build and development configuration."],
        ["src/main.jsx", "React application entry point."],
        ["src/App.jsx", "Main application: screens, workflow, interview room, avatar, proctoring, report, review, and history."],
        ["src/engine.js", "Core engine: resume parsing, question banks, question generation, scoring, reactions, follow-ups, Hindi detection, localisation, agent prompts, nervousness detection, and mistake analysis."],
        ["src/speech.js", "Transcript builder with deduplication and echo prevention, repetition collapse, and the interviewer timing rules including the microphone-open silence rule."],
        ["src/proctoring.js", "Violation definitions, escalating warnings and deductions, gaze-pattern tracking, long-pause detection, and termination rules."],
        ["src/session.js", "Session persistence for refresh recovery and microphone-status guidance."],
        ["tests/", "Automated tests for transcript building, timing rules, proctoring, and session recovery."],
        ["src/styles.css", "Complete visual design system, layout, animations, meters, cards, and responsive styling."],
        ["docs/InterviewAI-Project-Explanation.pdf", "This complete workflow and explanation document."],
        ["docs/generate_explanation_pdf.py", "Python script that generates this PDF."],
        ["README.md", "Formal project documentation, features, workflow, technology, setup, deployment, limitations, and viva points."],
        ["LICENSE", "MIT licence in the author's name."],
        [".gitattributes", "GitHub language detection configuration."],
    ], [58 * mm, 112 * mm]),
    P(
        "The separation between App.jsx and engine.js is important. App.jsx manages the "
        "user experience and browser services, while engine.js contains testable "
        "interview logic. This makes the scoring, question generation, Hindi detection, "
        "and review analysis easier to test independently."
    ),
    P("9. Data Flow", h1),
    P("Data moves through the system in the following sequence:"),
    numbered([
        "<b>Candidate details</b> are validated and stored in React state.",
        "<b>Resume file or text</b> is converted into plain text inside the browser.",
        "<b>Resume parser</b> extracts skills and projects from the text.",
        "<b>Configuration</b> displays the focus detected from the resume and supplies language, difficulty, duration, question count, and interviewer mode.",
        "<b>Question builder</b> combines introduction, resume, skill, detected-focus, advanced, and closing questions.",
        "<b>Speech synthesis</b> speaks the selected question in the selected language.",
        "<b>Speech recognition or typing</b> converts the candidate response into an answer transcript.",
        "<b>Language detector</b> checks whether the answer follows the selected language rule.",
        "<b>Scoring engine</b> calculates depth, relevance, structure, clarity, feedback, word count, and filler count.",
        "<b>Agent layer</b> selects the reaction, follow-up, supportive prompt, time prompt, or next question.",
        "<b>Proctoring layer</b> records integrity events and updates the integrity score throughout.",
        "<b>Report generator</b> calculates the overall score and PASS/FAIL result.",
        "<b>Review analyser</b> converts answer and conduct data into mistakes, missing concepts, guidance, and tips.",
        "<b>localStorage</b> saves the completed session for history and future review.",
    ]),
    make_table([
        ["Data item", "Created from", "Used for"],
        ["Candidate profile", "Registration form", "Greeting, name plate, report, review, and history."],
        ["Resume text", "PDF, text file, paste, or sample", "Skill and project extraction."],
        ["Skills and projects", "Resume parser", "Personalised questions."],
        ["Question sequence", "Resume, detected-focus bank, difficulty, and count", "Live interview flow."],
        ["Answer transcript", "Speech recognition or typing", "Scoring, follow-ups, language detection, and review."],
        ["Answer score", "Depth, relevance, structure, and clarity", "Reaction, overall score, and feedback."],
        ["Integrity events", "Camera and browser monitoring", "Integrity score, report, and conduct review."],
        ["Mistake analysis", "Answers, keywords, fillers, timing, warnings, and events", "Interview Review and improvement plan."],
        ["Saved session", "Complete interview result", "History and repeated practice."],
    ], [42 * mm, 58 * mm, 70 * mm]),
    callout(
        "Privacy point for interviews",
        "Candidate details, resume text, answers, and history remain in the browser. "
        "No resume or answer is sent to a project server because the application has no "
        "backend. Browser speech services themselves are provided by the browser vendor, "
        "so their behaviour depends on the browser used.",
        GREEN_BG,
    ),
]

# ---------------------------------------------------------------- 10-11
story += [
    P("10. Limitations", h1),
    P(
        "A strong project explanation must state limitations honestly. InterviewAI has "
        "the following limitations:"
    ),
    bullets([
        "<b>Browser speech support:</b> speech recognition works best in Chrome and Edge. Some browsers do not provide it, so typed answers are always available.",
        "<b>Voice quality:</b> text-to-speech voices depend on the device and browser. Hindi and Indian English voices may vary.",
        "<b>Face detection support:</b> the FaceDetector API is not available in every browser. Where absent, tab and fullscreen monitoring continue and the interface states the limitation.",
        "<b>Gaze approximation:</b> gaze direction is approximated from face information. It is not equivalent to dedicated eye-tracking hardware.",
        "<b>Rule-based scoring:</b> answer scoring uses depth, keyword relevance, structure markers, and filler detection. It cannot judge factual correctness or originality as deeply as a human expert.",
        "<b>Keyword dependence:</b> a correct answer using unusual terminology may receive lower relevance marks if expected concepts are not recognised.",
        "<b>Hindi detection:</b> script and common-word matching catch clear Hindi responses, but heavily mixed language may not always be classified perfectly.",
        "<b>Resume parsing:</b> scanned image-only PDFs without a text layer cannot be parsed reliably without OCR. Unusual resume layouts may affect project detection.",
        "<b>Local history:</b> history is stored in one browser. Clearing browser data removes it, and it does not synchronise across devices.",
        "<b>Practice purpose:</b> the system is designed for preparation and feedback, not for high-stakes recruitment decisions.",
    ]),
    P(
        "These limitations do not weaken the project when they are explained correctly. "
        "They show engineering judgement: the system provides a useful free practice "
        "environment while being transparent about approximation and browser dependence."
    ),
    P("11. Future Scope", h1),
    bullets([
        "<b>Additional languages:</b> extend the localisation layer to more Indian and international languages.",
        "<b>Language-model evaluation:</b> where an API key is available, add deeper semantic answer evaluation while retaining the transparent score breakdown.",
        "<b>Coding round:</b> add an in-browser code editor, test cases, complexity discussion, and code-quality feedback.",
        "<b>Company-specific patterns:</b> provide interview patterns for different companies and role levels.",
        "<b>Advanced proctoring:</b> use a dedicated face-landmark model for more accurate gaze and head-pose estimation.",
        "<b>Resume OCR:</b> support scanned resumes through optical character recognition.",
        "<b>PDF report export:</b> generate a formatted PDF report directly from the browser.",
        "<b>Progress analytics:</b> show score trends, repeated mistakes, filler reduction, and integrity improvement over time.",
        "<b>Question bank expansion:</b> add larger focus-area banks, behavioural frameworks, system-design questions, and data case studies.",
        "<b>Accessibility:</b> improve keyboard navigation, captions, contrast options, and support for candidates who cannot use voice.",
        "<b>Optional account system:</b> synchronise history across devices only with explicit candidate consent and strong privacy controls.",
    ]),
]

# ---------------------------------------------------------------- 12 Q&A
qa = [
    (
        "1. What problem does InterviewAI solve?",
        "Candidates cannot easily practise a realistic interview alone. InterviewAI "
        "provides a formal, resume-based live mock interview with voice interaction, "
        "follow-up questions, camera monitoring, a pass/fail report, and a detailed "
        "review of mistakes, at no cost."
    ),
    (
        "2. Why does the complete system run in the browser?",
        "The browser-only architecture keeps hosting free, removes the need for API "
        "keys, and protects privacy because the resume and answers are not sent to a "
        "project server. The trade-off is dependence on browser speech and face-"
        "detection support, which is handled through typed answers and fallback monitoring."
    ),
    (
        "3. How does the system generate questions from the resume?",
        "pdf.js extracts resume text locally. The parser matches recognised skills and "
        "identifies project lines. The question builder converts up to two projects and "
        "three skills into questions, detects the interview focus from weighted resume signals, then combines them with an introduction, focus-bank "
        "questions, an optional advanced question, and a closing question."
    ),
    (
        "4. How does the AI interviewer behave like a real interviewer?",
        "It uses a conversational state machine. It knows whether it is speaking, "
        "listening, waiting, or thinking. It reacts to answer quality and asks "
        "follow-ups, but it never interrupts: while the candidate's microphone is open "
        "it stays completely silent, acknowledgements are visual text only, and spoken "
        "prompts happen only with the microphone closed after a genuine long silence. "
        "It also notices nervousness and closes formally."
    ),
    (
        "5. How are silence and pauses handled?",
        "Recent speech or typing resets every silence timer, so the interviewer never "
        "speaks while the candidate is active. After about twenty seconds of silence "
        "it gently says to take time, and after about forty seconds it offers to repeat "
        "the question — by voice only when the microphone is closed; with the "
        "microphone open the same guidance is visual text only. A mid-answer pause is "
        "not interrupted unless complete silence lasts about twenty-five seconds."
    ),
    (
        "6. How does Hindi and English support work?",
        "The candidate selects the language before starting. English mode uses English "
        "questions and en-IN recognition. Hindi mode uses formal Hindi questions, "
        "reactions, prompts, and hi-IN recognition. In English mode, Hindi is detected "
        "through Devanagari script or common Hindi and Hinglish words; the candidate is "
        "formally instructed to respond in English and the question is repeated."
    ),
    (
        "7. How does camera proctoring work?",
        "The camera feed is monitored for face presence, multiple faces, and repeated "
        "looking down or sideways where the browser FaceDetector API is available. Tab "
        "switches, window blur, fullscreen exits, pasting into the answer box, "
        "right-click and developer-tools shortcuts, and unusually long pauses after "
        "looking away are also monitored. The first violation warns on screen; repeats "
        "deduct increasing integrity points; severe repeated violations end the "
        "interview. Every event is timestamped for the report and review."
    ),
    (
        "8. What are the limits of proctoring?",
        "A browser cannot see a second phone or another device directly; it detects "
        "behaviour patterns that suggest one. FaceDetector support varies by browser, "
        "and gaze estimation is not dedicated eye tracking. The interface and "
        "documentation state this clearly. It should not be presented as a high-stakes "
        "examination proctoring system."
    ),
    (
        "9. How is each answer scored?",
        "Each answer receives marks for depth out of 35, relevance out of 35, structure "
        "out of 20, and clarity out of 10. Depth depends on development, relevance on "
        "expected keyword coverage, structure on organised explanation markers, and "
        "clarity is reduced by filler words. The method is transparent and explainable."
    ),
    (
        "10. How are PASS and FAIL decided?",
        "The overall score is the mean of all answer scores. The candidate passes only "
        "with an overall score of at least 55 and an integrity score of at least 60. "
        "Both competence and conduct must therefore be satisfactory."
    ),
    (
        "11. How does Interview Review identify mistakes?",
        "The review analyser checks answer length, missing expected concepts, absence of "
        "an example, weak structure, filler words, Hindi use in English mode, long "
        "delay, and conduct events. It names the missing concepts, explains what a "
        "strong answer should include, gives a specific tip, and ranks the top mistakes "
        "to fix first."
    ),
    (
        "12. What would you improve in the next version?",
        "I would add more languages, optional language-model evaluation for deeper "
        "semantic feedback, a coding round, company-specific patterns, OCR for scanned "
        "resumes, stronger face-landmark proctoring, formatted PDF report export, and "
        "long-term progress analytics."
    ),
]

story += [P("12. Interview Questions and Answers", h1)]
for question, answer in qa:
    story += [P(question, h2), P(answer)]

# ---------------------------------------------------------------- scripts
story += [
    P("13. One-Minute Explanation Script", h1),
    P(
        "“InterviewAI is a live mock interview platform that runs entirely in the "
        "browser. The candidate first enters formal details and uploads a resume. The "
        "system extracts skills and projects locally, and the candidate selects the "
        "interview language, duration, number of questions, and interviewer mode, while the system detects the interview focus from the resume itself. "
        "An animated AI interviewer then conducts a formal video-call-style interview, "
        "asking resume-based questions, listening to spoken answers, reacting, and "
        "asking follow-up questions. It also monitors silence, time, language, camera "
        "presence, tab switching, and fullscreen activity. At the end, the candidate "
        "receives a formal report with a score, a pass or fail result, and an Interview "
        "Review that explains every mistake and how to improve. The project is free to "
        "host, requires no API key, and protects privacy because the resume remains in "
        "the browser.”",
        quote,
    ),
    P("14. Three-Minute Explanation Script", h1),
    P(
        "“The problem I addressed is that candidates cannot practise a realistic "
        "interview alone. Reading question lists does not reproduce the pressure of a "
        "live interviewer, follow-up questions, time limits, formal conduct, or the need "
        "to explain one's own resume clearly.",
        quote,
    ),
    P(
        "“InterviewAI begins with a formal workflow. The candidate enters their name, "
        "email, phone number, college, degree, and graduation year, and uploads a "
        "resume. The resume is parsed inside the browser using pdf.js. The engine "
        "identifies skills and projects, and those become personalised interview "
        "questions and detects the interview focus automatically. The candidate then selects Hindi or English, difficulty, "
        "duration, number of questions, and whether the interviewer should be friendly, "
        "professional, or strict.",
        quote,
    ),
    P(
        "“In the interview room, an animated AI interviewer appears in a video-call "
        "layout opposite the candidate's camera feed. It greets the candidate formally "
        "by name and speaks every question using text-to-speech. The candidate answers "
        "by voice through speech recognition or by typing. The interviewer is controlled "
        "by a conversational state machine, so it knows when it is speaking, listening, "
        "waiting, or thinking. If the candidate is silent, it waits patiently and then "
        "gently offers more time or repeats the question. If the candidate pauses in "
        "the middle of an answer, it asks them to continue when ready. It reacts to "
        "answer quality, asks follow-up questions about tools mentioned, manages the "
        "time budget, and becomes supportive when nervousness signals are detected.",
        quote,
    ),
    P(
        "“The system also enforces the selected language. In an English interview, Hindi "
        "is detected through Devanagari script or common Hindi and Hinglish words. The "
        "interviewer formally instructs the candidate to respond in English and repeats "
        "the question. In Hindi mode, the complete interview is conducted in formal "
        "Hindi. During the interview, camera proctoring checks face presence, multiple "
        "faces, and approximate gaze where the browser supports it, while tab switching "
        "and fullscreen exits are always monitored. These events form an integrity score.",
        quote,
    ),
    P(
        "“Every answer is scored transparently for depth, relevance, structure, and "
        "clarity, including filler-word detection. The candidate passes with an overall "
        "score of at least 55 and an integrity score of at least 60. The final report "
        "shows the verdict, strengths, weaknesses, question-wise feedback, and integrity "
        "events. The Interview Review goes further: it shows every mistake, such as a "
        "short answer, missing key concepts, no concrete example, weak structure, filler "
        "words, Hindi use, long delay, or looking away, and gives specific guidance to "
        "improve. The complete system runs in the browser, so it is free to host, needs "
        "no API key, and keeps the resume private.”",
        quote,
    ),
    P("15. Key Points to Remember", h1),
    bullets([
        "<b>Problem:</b> realistic interview practice is difficult to obtain alone.",
        "<b>Workflow:</b> details, resume, configuration, live interview, report, review, history.",
        "<b>Personalisation:</b> questions come from the candidate's own projects and skills.",
        "<b>Agent behaviour:</b> silence awareness, reactions, follow-ups, time management, and supportive prompts.",
        "<b>Language:</b> Hindi or English is selected before the interview; the rule is enforced formally.",
        "<b>Proctoring:</b> face, gaze approximation, tab, and fullscreen events create an integrity score.",
        "<b>Scoring:</b> depth 35, relevance 35, structure 20, clarity 10.",
        "<b>Pass rule:</b> overall score at least 55 and integrity score at least 60.",
        "<b>Review:</b> every mistake is named, explained, and converted into an improvement tip.",
        "<b>Architecture:</b> React and Vite in the browser, with pdf.js, Web Speech API, camera APIs, and localStorage.",
        "<b>Privacy and cost:</b> no backend, no paid API, and no resume upload to a project server.",
        "<b>Honest limitation:</b> scoring and proctoring are transparent approximations for practice, not replacements for human judgement.",
    ]),
    Spacer(1, 6 * mm),
    callout(
        "Final advice",
        "Explain the problem first, then the workflow, then the internal engine, and "
        "finally the limitations and future scope. A clear and honest explanation "
        "creates a stronger impression than exaggerated claims.",
        GREEN_BG,
    ),
]

# ---------------------------------------------------------------- build
doc = SimpleDocTemplate(
    OUT,
    pagesize=A4,
    topMargin=20 * mm,
    bottomMargin=20 * mm,
    leftMargin=20 * mm,
    rightMargin=20 * mm,
    title="InterviewAI — Complete Workflow and Project Explanation",
    author="Pururaj Chauhan",
    subject="InterviewAI workflow, architecture, scoring, proctoring, review, and interview preparation",
    keywords="InterviewAI, AI interviewer, resume parsing, speech recognition, proctoring, Hindi, English",
)
doc.build(story, onFirstPage=footer, onLaterPages=footer)
os.makedirs(os.path.dirname(COPY), exist_ok=True)
shutil.copyfile(OUT, COPY)
print(f"Wrote {OUT}")
print(f"Copied to {COPY}")
