"""InterviewAI ki Hinglish explanation PDF generate karo.

Roman Hindi + English, dost ko samjhane wali bhasha me, taaki Pururaj
project ko samajh bhi sake aur interview me explain bhi kar sake.
PDF docs/ me banti hai aur user files me copy hoti hai.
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
    HRFlowable, ListFlowable, ListItem, PageBreak, Paragraph,
    SimpleDocTemplate, Spacer, Table, TableStyle,
)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "InterviewAI-Hinglish-Explanation.pdf")
COPY = os.path.expanduser(
    "~/workspace/your_files/interviewai-explanation/InterviewAI-Hinglish-Explanation.pdf"
)

pdfmetrics.registerFont(TTFont("Noto", "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"))
pdfmetrics.registerFont(TTFont("Noto-Bold", "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Noto-Italic", "/usr/share/fonts/truetype/noto/NotoSans-Italic.ttf"))
pdfmetrics.registerFontFamily("Noto", normal="Noto", bold="Noto-Bold",
                              italic="Noto-Italic", boldItalic="Noto-Bold")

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
title = ParagraphStyle("Title2", parent=styles["Title"], fontName="Noto-Bold",
                       textColor=NAVY, fontSize=34, leading=40, alignment=TA_CENTER)
subtitle = ParagraphStyle("Sub", parent=styles["Normal"], fontName="Noto",
                          textColor=GREY, fontSize=14, leading=19, alignment=TA_CENTER)
h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Noto-Bold",
                    textColor=NAVY, fontSize=19, leading=24, spaceBefore=14, spaceAfter=8)
h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontName="Noto-Bold",
                    textColor=TEAL, fontSize=14.5, leading=19, spaceBefore=12, spaceAfter=6)
body = ParagraphStyle("Body", parent=styles["Normal"], fontName="Noto",
                      fontSize=11, leading=16, alignment=TA_LEFT, spaceAfter=7)
bullet = ParagraphStyle("Bullet", parent=body, spaceAfter=4)
quote = ParagraphStyle("Quote", parent=body, fontName="Noto-Italic",
                       textColor=NAVY, leftIndent=12, spaceAfter=8)
cell = ParagraphStyle("Cell", parent=body, fontSize=10, leading=14, spaceAfter=0)
cellb = ParagraphStyle("CellB", parent=cell, fontName="Noto-Bold", textColor=colors.white)

story = []

def P(text, style=body):
    story.append(Paragraph(text, style))

def H1(text):
    story.append(Paragraph(text, h1))
    story.append(HRFlowable(width="100%", thickness=1.2, color=TEAL, spaceAfter=8))

def H2(text):
    story.append(Paragraph(text, h2))

def bullets(items):
    story.append(ListFlowable(
        [ListItem(Paragraph(t, bullet), leftIndent=14) for t in items],
        bulletType="bullet", start="•", leftIndent=16))
    story.append(Spacer(1, 4))

def numbered(items):
    story.append(ListFlowable(
        [ListItem(Paragraph(t, bullet), leftIndent=16) for t in items],
        bulletType="1", leftIndent=18))
    story.append(Spacer(1, 4))

def table(headers, rows, widths):
    data = [[Paragraph(h, cellb) for h in headers]]
    for row in rows:
        data.append([Paragraph(c, cell) for c in row])
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
        ("GRID", (0, 0), (-1, -1), 0.6, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(t)
    story.append(Spacer(1, 8))

def callout(text, bg=LIGHT_TEAL):
    t = Table([[Paragraph(text, body)]], colWidths=[170 * mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("BOX", (0, 0), (-1, -1), 0.8, TEAL),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
    ]))
    story.append(t)
    story.append(Spacer(1, 8))

# ---------- Title page ----------
story.append(Spacer(1, 45 * mm))
P("InterviewAI", title)
story.append(Spacer(1, 4 * mm))
P("Live AI Interview Practice Platform", subtitle)
story.append(Spacer(1, 8 * mm))
P("Poora Project Hinglish Me Samjhaya Gaya", subtitle)
P("Workflow, AI Agent Behaviour, Scoring, Review — Sab Kuch", subtitle)
story.append(Spacer(1, 18 * mm))
P("<b>Pururaj Chauhan</b>", subtitle)
P("B.Tech CSE (Data Science)", subtitle)
story.append(Spacer(1, 25 * mm))
callout("Bro, ye PDF isliye hai taaki tum project ko pehle khud acche se samajh lo, "
        "phir interview me bina atke explain kar sako. Bhasha Hinglish rakhi hai — "
        "jaise dost ko samjhate hain. Lekin ek baat yaad rakhna: <b>website khud poori "
        "formal English me hai.</b> Hinglish sirf is samjhane wali PDF me hai.")
story.append(PageBreak())

# ---------- 1. Project kya hai ----------
H1("1. Project Kya Hai?")
P("InterviewAI ek website hai jahan screen par ek <b>AI interviewer robot</b> video call ki "
  "tarah saamne baith kar tumhara <b>live interview</b> leta hai — bilkul asal interviewer "
  "ki tarah. Tum apna resume upload karte ho, AI usi resume se sawaal puchta hai, tum awaaz "
  "se jawab dete ho, camera se tumhari harkaton par nazar rehti hai, aur ant me "
  "<b>PASS ya FAIL</b> ka result milta hai, report aur galtiyon ke review ke saath.")
P("Sabse khaas baat: ye sab <b>browser ke andar hi</b> chalta hai. Koi paid API nahi, "
  "koi server nahi, koi paisa nahi. Resume tumhare phone/laptop se bahar hi nahi jata — "
  "privacy bhi safe hai.")
bullets([
    "<b>Resume se sawaal</b> — tumhare projects aur skills par sawaal bante hain, ratte-rataye sawaal nahi.",
    "<b>AI agent interviewer</b> — sirf sawaal nahi puchta, react karta hai, wait karta hai, follow-up puchta hai.",
    "<b>Hindi ya English</b> — interview ki bhasha tum pehle choose karte ho.",
    "<b>Camera nigrani</b> — chehra, baar-baar neeche/side dekhna, tab badalna, paste karna — sab capture hota hai, warning ke saath.",
    "<b>Mic khula to robot bilkul chup</b> — jawab dete samay interviewer kabhi beech me nahi bolta. Guidance sirf screen par text me dikhti hai.",
    "<b>PASS/FAIL report + Interview Review</b> — result ke saath saari galtiyan bhi dikhti hain.",
])

H1("2. Problem Kya Hai, Ye Project Kyun Banaya?")
P("Har student ko interview ki practice chahiye, lekin asal jaisi practice milti hi nahi. "
  "Dost se practice karo to wo has deta hai, aaine ke saamne bolo to feedback nahi milta, "
  "aur paid mock interview mehenga padta hai. Upar se, asal interview me jo cheezein "
  "matter karti hain — samay par jawab dena, idhar-udhar na dekhna, resume ke har point "
  "par sawaal jhelna — inki practice kahin hoti hi nahi.")
P("InterviewAI yahi kami poori karta hai: <b>free me, kabhi bhi, asal mahaul jaisi "
  "practice</b>, jisme sawaal tumhare resume se aate hain, interviewer asal ki tarah "
  "behave karta hai, aur ant me number ke saath pata chalta hai ki tum kahan khade ho "
  "aur kya sudharna hai.")

# ---------- 3. Workflow ----------
H1("3. Poora Workflow — Step by Step")
P("Website khulte hi interview shuru nahi hota. Bilkul asal company jaisa flow hai:")
numbered([
    "<b>Landing page</b> — project ka parichay, features, aur shuru karne ka button. Purane interviews ki history bhi yahi dikhti hai.",
    "<b>Candidate Details (formal form)</b> — poora naam, email, phone number, college, course/degree, graduation year, aur resume upload. Sab validate hota hai — galat email ya aadha naam chalega nahi. <b>Yahan koi Target Role nahi puchna padta</b> — wo field hata diya gaya hai.",
    "<b>Resume padhna</b> — system browser ke andar hi resume se naam, skills aur projects nikaal leta hai.",
    "<b>Interview Configuration (setting)</b> — yahan tum choose karte ho: interview ki bhasha (Hindi ya English), difficulty, samay (5/15/30/60 minute), sawaalon ki sankhya, aur interviewer ka mode (Friendly, Professional, ya Strict). <b>Role yahan bhi choose nahi karna</b> — system resume dekh kar khud detect kar leta hai ki interview ka focus kya hoga, aur screen par formal tareeke se dikha bhi deta hai.",
    "<b>Camera aur Microphone Check</b> — interview se pehle setting wali screen par camera preview aur mic test hota hai. Permission pehle hi mil jati hai, taaki beech interview me popup na aaye. Android par chat bubble permission rok de to screen par formal guidance milti hai ki bubble band karke ya Site settings se Allow karo.",
    "<b>Interview Room</b> — split screen: ek taraf AI interviewer robot, dusri taraf tumhara camera. Interviewer awaaz me sawaal puchta hai, tum awaaz se ya type karke jawab dete ho. Upar timer, sawaal progress aur integrity score chalta rehta hai.",
    "<b>Refresh ho jaye to data nahi udta</b> — poora session browser me save hota rehta hai. Page refresh ya band ho jaye to wapas kholne par <b>Resume Your Interview</b> aata hai aur interview wahi se aage badhta hai jahan chhoda tha.",
    "<b>Report</b> — overall score, PASS/FAIL ka faisla, taakat aur kamzori, har sawaal ka feedback, integrity report. Report download bhi hoti hai.",
    "<b>Interview Review</b> — apni saari galtiyan ek-ek karke dekho, sudhar ki salah ke saath.",
    "<b>History</b> — purane interviews browser me save rehte hain, kabhi bhi khol kar review dekh sakte ho.",
])
callout("<b>Workflow ek line me:</b> Landing → Candidate Details → Resume Upload → "
        "Interview Setting → Interview Room → Report (PASS/FAIL) → Interview Review → History")

H2("Resume se focus khud detect kaise hota hai?")
P("System resume ki skills, projects, padhai aur experience ke signals ko tolta hai "
  "(weighted scoring). Jaise Python, SQL aur Power BI zyada dikhe to focus "
  "<b>Data Analyst</b>; machine learning aur BERT dikhe to <b>Data Science</b>; "
  "React aur Node dikhe to <b>Web Development</b>; kuch saaf na mile to <b>General</b>. "
  "Setting wali screen par likha aata hai ki focus kya detect hua aur kin signals ki "
  "wajah se — taaki banda hairaan na ho ki sawaal kahan se aa rahe hain.")

H2("Sawaal kaise bante hain?")
bullets([
    "Pehla sawaal hamesha introduction ka — jaise asal interview me hota hai.",
    "Phir tumhare <b>projects</b> par sawaal — resume me jo project likha hai, usi par.",
    "Phir tumhari <b>skills</b> par sawaal — jo tool likha hai, usi par.",
    "Phir detect hue focus ke question bank se sawaal.",
    "Difficulty zyada rakhi to ek advanced problem-solving sawaal bhi aata hai.",
    "Ant me closing sawaal, phir formal vidaai.",
])

# ---------- 4. AI agent behaviour ----------
H1("4. AI Agent Interviewer Ka Behaviour")
P("Ye project ki sabse khaas baat hai. Robot sirf sawaal puchne wali machine nahi hai — "
  "use <b>pata hota hai ki kya chal raha hai</b>, aur wo asal interviewer ki tarah react "
  "karta hai. Andar ek <b>state machine</b> chalti hai: sawaal puchna → jawab sunna → "
  "sochna → agla sawaal ya follow-up.")
table(["Haalat", "Interviewer kya karta hai"], [
    ["Mic khula hai, tum jawab de rahe ho", "<b>Robot bilkul chup rehta hai.</b> Koi prompt nahi, koi awaaz nahi. Guidance sirf screen par text me dikhti hai. Robot sirf tab bolta hai jab mic band ho — sawaal puchne, jawab submit hone ke baad react karne, aur ant me vidaai ke samay."],
    ["Tum bol rahe ho ya type kar rahe ho", "Robot kuch nahi bolta. Tumhari awaaz/typing se chuppi ka timer reset ho jata hai."],
    ["Tum chup ho (10 second)", "Avatar 'sabr se wait' wali haalat me chala jata hai — sirf screen par dikhta hai, bolta kuch nahi."],
    ["Chuppi lambi ho (20 second)", "Mic band ho to naram tareeke se bolta hai: <i>\"Please take your time. There is no hurry.\"</i> Mic khula ho to yahi baat sirf text me dikhti hai."],
    ["Aur der ho (40 second)", "Mic band ho to puchta hai: <i>\"Would you like me to repeat the question?\"</i> Mic khula ho to sirf text."],
    ["Jawab ke beech me ruke", "Aam pause par bilkul nahi tokta. Sirf 25 second ki poori chuppi ke baad check karta hai — mic band ho to awaaz se, mic khula ho to sirf text me."],
    ["Jawab chal raha hai", "Reaction sirf screen par text me dikhta hai — <i>\"I see\"</i>, <i>\"Understood\"</i> — awaaz se kabhi beech me nahi bolta."],
    ["Jawab bahut lamba ho jaye", "Sirf screen par note aata hai ki jawab samapt karo. Upar se bol kar kabhi nahi rokta."],
    ["Tum ghabraye lage", "Baar-baar bahut chhote jawab ya zyada filler words (um, uh, like) dekh kar tone naram kar leta hai aur hausla deta hai."],
    ["Jawab chhota diya", "Follow-up puchta hai — concrete example maangta hai."],
    ["Koi tool/project bola", "Usi par gehra sawaal puchta hai — jaise asal interviewer karta hai."],
], [52 * mm, 118 * mm])
P("<b>Samay ka hisaab:</b> kul samay ko sawaalon ki sankhya se baant kar har sawaal ka "
  "suggested time screen par dikhta hai. Jawab bahut lamba jaye to sirf screen par note "
  "aata hai — robot upar se bol kar kabhi nahi rokta. Avatar ke expression har haalat se "
  "milte hain — bolna, dhyaan se sunna, sabr se wait karna, sochna.")
P("<b>Jawab repeat kyun nahi hota, aur robot ki awaaz jawab me kyun nahi aati:</b> "
  "browser speech recognition ke purane final results baar-baar bhejta hai, isiliye ek "
  "khaas transcript builder har result ko sirf ek baar jodta hai, interim text ko "
  "badalta hai (jodta nahi), restart par replay hue results ko ignore karta hai, aur "
  "ek jaise lagatar hisse hata deta hai. Scoring se pehle repeat hue jumle bhi saaf ho "
  "jate hain. Echo rokne ke liye mic sirf jawab ke samay khulta hai, robot ke bolte "
  "samay aur uske lagbhag 600 millisecond baad tak recognition ignore hota hai, aur "
  "robot ki boli hui baat se milta-julta hissa jawab se hata diya jata hai.")
callout("Interview me ye line bolna: <i>\"The interviewer is not a question-asking machine; "
        "it runs a conversational state machine that is aware of silence, pauses, answer "
        "quality, nervousness and the time budget, and reacts like a real interviewer.\"</i>")

# ---------- 5. Language ----------
H1("5. Hindi / English Choice Aur Language Rule")
bullets([
    "Interview shuru hone se pehle tum khud choose karte ho — <b>interview Hindi me hoga ya English me</b>.",
    "<b>English choose kiya</b> to poora interview formal English me hoga. Agar beech me Hindi bol di, to system pakad lega aur interviewer formal tareeke se tokega: <i>\"Please respond in English. Hindi is not permitted during this interview.\"</i> Phir wahi sawaal dobara puchega taaki tum English me jawab do. Baar-baar Hindi use ki to report me note ho jayega.",
    "<b>Hindi choose kiya</b> to interviewer formal Hindi me sawaal puchega, reactions bhi Hindi me hongi, aur tum Hindi me jawab doge.",
    "AI dono bhashayein samajhta hai — Hindi pakadne ke liye Devanagari script aur aam Hindi/Hinglish shabdon ki pehchan hoti hai.",
    "Awaaz sunne ke liye English me en-IN aur Hindi me hi-IN recognition chalta hai, taaki Indian lehja sahi pakda jaye.",
])

# ---------- 6. Proctoring ----------
H1("6. Camera Nigrani — Cheating Detection")
P("Interview ke dauraan camera aur browser par nazar rehti hai, jaise online exam me hota hai:")
bullets([
    "<b>Chehra hai ya nahi</b> — camera ke saamne se hat gaye to warning aur event log me note.",
    "<b>Ek se zyada chehre</b> — peeche koi aur aa gaya to pakda jayega.",
    "<b>Baar-baar neeche ya side dekhna</b> — ek baar dekhna maaf hai, lekin baar-baar neeche (jaise phone dekhna) ya side dekhna pattern ban jaye to formal warning, integrity kam, aur samay ke saath event log. Kam samay me baar-baar idhar-udhar dekhna <b>possible second device</b> pattern ke roop me flag hota hai.",
    "<b>Idhar-udhar dekhne ke baad lambi chuppi</b> — dekh kar bahut der tak chup rehna bhi note hota hai, jaise kahin se padh rahe ho.",
    "<b>Tab badalna aur window focus khona</b> — dusri tab ya dusra app khola to note.",
    "<b>Fullscreen se bahar aana</b> — ye bhi note hota hai.",
    "<b>Answer box me paste karna</b> — paste aur drag-drop band hai; koshish ki to warning aur event log. Jawab bol kar ya type karke hi dena hoga.",
    "<b>Right-click aur developer-tools shortcut</b> — F12, Ctrl+Shift+I jaise shortcut band aur log hote hain.",
    "<b>Warning badhti hai</b> — pehli galti par screen par formal warning, baar-baar galti par integrity zyada kat-ti hai, aur gambhir galtiyan baar-baar hui (dusra banda, baar-baar tab badalna, paste, devtools) to <b>interview beech me band</b> ho jata hai, formal message ke saath. Report me ye saaf likha aata hai.",
    "<b>Live integrity score</b> — 100 se shuru hota hai, har galat harkat par ghatta hai. Screen par rang badalta dikhta hai — hara sahi, peela savdhani, laal khatra.",
    "Har event <b>samay ke saath</b> log hota hai, taaki review me dikhe ki kis minute par kya hua tha.",
])
P("Sach baat: <b>browser dusra phone ya dusra device seedha dekh hi nahi sakta.</b> Wo sirf "
  "harkaton ka pattern pakadta hai — baar-baar neeche dekhna, chehra gayab hona, tab "
  "badalna, paste karna — aur review ke liye note kar deta hai. Chehra pehchanne wala "
  "FaceDetector API har browser me nahi hota; jahan nahi hota, wahan baaki nigrani phir "
  "bhi chalti hai aur website ye baat saaf bata deti hai. Jhootha daava kahin nahi hai.")

# ---------- 7. Scoring ----------
H1("7. Scoring Aur PASS / FAIL Ka Faisla")
P("Har jawab ko turant number milta hai. Number in cheezon par banta hai:")
table(["Cheez", "Matlab"], [
    ["Depth (gehrai)", "Jawab kitna vistar se diya — do line ka jawab kam number, samjhaya hua jawab zyada."],
    ["Relevance (sahi disha)", "Sawaal se jude important shabd/concepts jawab me aaye ya nahi."],
    ["Structure (dhang)", "Jawab saaf suthra hai ya idhar-udhar bhatka hua. Example diya ya nahi."],
    ["Clarity (saaf bolna)", "Filler words — um, uh, like, actually — zyada hue to number kat-te hain."],
], [45 * mm, 125 * mm])
bullets([
    "<b>Overall score</b> = sab jawabon ke number ka average.",
    "<b>PASS</b> tab hota hai jab overall score <b>55 ya zyada</b> ho <b>aur</b> integrity score <b>60 ya zyada</b> ho.",
    "Matlab sirf accha bolna kaafi nahi — imaandari se baithna bhi zaroori hai. Cheating ki to acche jawab ke baad bhi FAIL ho sakte ho.",
    "Report me score ka dial, PASS/FAIL rang ke saath, taakat, kamzori, har sawaal ka feedback aur integrity report milti hai. Report download bhi hoti hai.",
])
callout("Sach baat jo interview me bhi bolni hai: scoring ek <b>transparent heuristic</b> hai — "
        "gehrai, keywords, structure aur clarity par based. Ye practice ke liye hai, "
        "insaan ke faisle ki jagah nahi leta. Ye imandari interviewer ko pasand aati hai.",
        bg=AMBER_BG)

# ---------- 8. Review ----------
H1("8. Interview Review — Apni Galtiyan Dekho")
P("Result ke baad <b>Interview Review</b> khulta hai — yahi asal seekhne ki jagah hai:")
bullets([
    "<b>Sabse pehle sudharne wali galtiyan</b> — jo galti baar-baar hui, wo sabse upar.",
    "Har sawaal ke saath: sawaal, tumhara diya jawab, score, kitne shabd bole, kitne filler aaye, kitna samay liya.",
    "<b>Galti kya thi</b> — jawab bahut chhota, important concept chhoot gaya (kaun sa, naam ke saath), example nahi diya, structure kamzor, zyada filler, English interview me Hindi bol di, ya jawab dene me bahut der lagayi.",
    "<b>Accha jawab kaisa hona chahiye tha</b> — har sawaal par rehnumai.",
    "Har galti par <b>sudhar ki salah</b> — agli baar kya alag karna hai.",
    "Camera wali galtiyan bhi samay ke saath — kab idhar-udhar dekha, kab tab badla.",
    "Purane interviews ki history se bhi review dobara khol sakte ho, taaki progress dikhe.",
])

# ---------- 9. Tech stack ----------
H1("9. Tech Stack — Kya-Kya Use Hua")
table(["Hissa", "Technology", "Kaam"], [
    ["Website", "React + Vite", "Poora interface — form, interview room, report, review."],
    ["Resume padhna", "pdf.js", "Browser ke andar PDF se text nikaalna. Resume bahar nahi jata."],
    ["Interviewer ki awaaz", "Web Speech API (SpeechSynthesis)", "Sawaal bol kar sunana — English aur Hindi dono me."],
    ["Tumhari awaaz sunna", "Web Speech API (SpeechRecognition)", "Jawab sun kar text banana — en-IN / hi-IN."],
    ["Camera", "getUserMedia", "Tumhara video feed interview room me."],
    ["Chehra pehchanna", "FaceDetector API", "Chehra hai ya nahi, kitne chehre hain — jahan browser support kare."],
    ["Dimaag (engine)", "JavaScript (engine.js)", "Sawaal banana, focus detect karna, scoring, Hindi pakadna, review banana."],
    ["History save", "localStorage", "Purane interviews browser me save."],
    ["Hosting", "Vercel (free)", "Live link share karne ke liye. Koi server nahi chahiye."],
], [38 * mm, 52 * mm, 80 * mm])
P("Koi paid API nahi, koi API key nahi, koi backend nahi — isliye ye project free me "
  "chalta hai aur koi bhi link khol kar istemal kar sakta hai.")

H1("10. Folder Structure — Har File Ka Kaam")
table(["File / Folder", "Kaam"], [
    ["src/App.jsx", "Poori website ka interface — landing, details form, setting, interview room, report, review, avatar."],
    ["src/engine.js", "Project ka dimaag — resume parsing, focus detection, sawaal banana, scoring, Hindi detection, agent ke prompts, review generation."],
    ["src/speech.js", "Jawab ka transcript sahi rakhna — repeat hatana, robot ki awaaz (echo) rokna, aur mic khula ho to robot chup rahe wala timing rule."],
    ["src/proctoring.js", "Cheating detection ke niyam — warning, integrity katna, gaze pattern, interview band karne ki shartein."],
    ["src/session.js", "Refresh par session bachana aur mic permission ki guidance."],
    ["tests/", "Automated tests — transcript, timing, proctoring aur session recovery ke."],
    ["src/styles.css", "Colours aur design — gehara navy theme, teal accent, glass panel, animations."],
    ["src/main.jsx", "Website ko shuru karne wali file."],
    ["index.html", "Page ka khaaka — title, meta jaankari."],
    ["docs/", "Explanation PDFs (English aur Hinglish) aur unhe banane wale scripts."],
    ["README.md", "GitHub par project ki poori jaankari — features, chalane aur deploy ke steps."],
    ["package.json", "Project ki dependencies aur commands (npm run dev, npm run build)."],
], [45 * mm, 125 * mm])

# ---------- 11. Limitations ----------
H1("11. Limitations — Sach-Sach")
bullets([
    "<b>Awaaz pehchanna Chrome/Edge me sabse sahi</b> chalta hai. Dusre browser me dikkat ho to type karke jawab dene ka option hamesha hai.",
    "<b>Browser dusra phone seedha dekh nahi sakta</b> — sirf harkaton ka pattern pakadta hai. Chehra aur gaze detection andaza hai, pakki pehchan nahi. FaceDetector har browser me nahi hota — jahan nahi, wahan baaki nigrani chalti hai aur website ye bata deti hai.",
    "<b>Scoring heuristic hai</b> — gehrai, keywords, structure, clarity par based. Ye practice ka saadhan hai, asal interviewer ke faisle ki jagah nahi.",
    "<b>Hindi detection</b> script aur aam shabdon par based hai — saaf Hindi pakad leta hai, lekin har mile-jule jumle ko perfect classify karne ka daava nahi hai.",
    "<b>Sawaal question bank + resume se bante hain</b> — koi bada LLM andar nahi hai, isliye kabhi-kabhi sawaal aam lag sakta hai. Yahi wajah hai ki ye free chalta hai.",
    "Camera/mic ke liye <b>HTTPS ya localhost</b> aur browser ki permission chahiye — Vercel wala link isiliye sahi hai.",
])

H1("12. Aage Kya Add Ho Sakta Hai (Future Scope)")
bullets([
    "Asli LLM jod kar aur gehrayi wale follow-up sawaal.",
    "MediaPipe se aur sahi eye-tracking.",
    "Company-wise interview pattern — jaise kisi khaas company ke sawaal.",
    "Coding round — screen par code likho, system test kare.",
    "Teacher ke liye dashboard — poori class ki progress ek jagah.",
    "Aur bhashayein — architecture aisi hai ki nayi bhasha jodna asaan hai.",
])

# ---------- 13. Q&A ----------
H1("13. Interview Ke Sawaal-Jawab")
qa = [
    ("Ye project kya problem solve karta hai?",
     "Students ko asal jaisi interview practice nahi milti — dost has deta hai, paid mock mehenga hai. InterviewAI free me resume-based live mock interview deta hai, camera nigrani aur number wali report ke saath."),
    ("Sab kuch browser me hi kyun chalaya, server kyun nahi?",
     "Teen fayde: hosting free hai, resume device se bahar nahi jata isliye privacy safe hai, aur koi API key ya backend sambhalna nahi padta."),
    ("Resume se sawaal kaise bante hain?",
     "pdf.js se resume ka text nikalta hai, phir skills dictionary aur project lines se match hota hai. Unhi skills/projects par sawaal bante hain, focus ke question bank ke saath mila kar."),
    ("Role choose kyun nahi karna padta? Focus khud kaise detect hota hai?",
     "System resume ke signals ko tolta hai — Python/SQL/Power BI matlab Data Analyst, ML/BERT matlab Data Science, React/Node matlab Web Development. Setting screen par detect hua focus aur uski wajah dono dikhte hain."),
    ("Interviewer asal jaisa react kaise karta hai?",
     "Har jawab turant score hota hai. Reaction score, jawab ki lambai aur mode par nirbhar hai. Chhota jawab diya to example maangta hai, tool bola to usi par follow-up puchta hai."),
    ("Chuppi aur pause ko kaise samajhta hai? Mic khula ho to robot bolta hai kya?",
     "Bilkul nahi — mic khula ho to robot poori tarah chup rehta hai, guidance sirf screen par text me dikhti hai. Robot sirf mic band hone par bolta hai: sawaal, submit ke baad reaction, aur vidaai. Chuppi 20 second ki ho aur mic band ho to 'take your time', 40 second par sawaal dohrane ki peshkash. Tum bolte ya type karte raho to timer reset ho jata hai, robot kabhi beech me nahi bolta."),
    ("Jawab repeat kyun nahi hota? Robot ki awaaz jawab me aa sakti hai kya?",
     "Transcript builder har final result sirf ek baar jodta hai, interim ko badalta hai, restart par replay ignore karta hai. Echo rokne ke liye robot ke bolte samay aur 600 millisecond baad tak recognition ignore hota hai, aur robot ki baat se milta hissa hata diya jata hai."),
    ("Hindi pakadna kaise kaam karta hai?",
     "Devanagari script aur aam Hindi/Hinglish shabdon ki list se. English interview me Hindi mili to formal tok, sawaal dobara, aur report me note."),
    ("Cheating kaise pakadta hai? Dusra phone use kare to?",
     "Browser dusra phone seedha dekh nahi sakta, lekin pattern pakadta hai: baar-baar neeche/side dekhna, dekhne ke baad lambi chuppi, chehra gayab, ek se zyada chehre, tab/window badalna, fullscreen chhodna, answer me paste, right-click aur devtools shortcut. Pehli galti par warning, baar-baar par integrity zyada kat-ti hai, gambhir galtiyan dohrane par interview band ho jata hai. Sab samay ke saath report/review me dikhta hai."),
    ("Scoring kaise hoti hai? PASS kaise decide hota hai?",
     "Har jawab gehrai, relevance, structure aur clarity par score hota hai. Overall average 55+ aur integrity 60+ ho to PASS. Dono shartein zaroori hain."),
    ("Kya ye asal interviewer ki jagah le sakta hai?",
     "Nahi, aur ye daava main karta bhi nahi. Scoring ek transparent heuristic hai — ye practice aur sudhar ke liye hai, faisle ke liye nahi."),
    ("Sabse badi technical chunauti kya thi?",
     "Interviewer ko machine jaisa nahi, insaan jaisa banana — kab wait kare, kab bole, kab roke. Iske liye poori state machine aur samay ka budget banana pada."),
    ("Ise aur advance kaise karoge?",
     "LLM se gehrayi wale follow-up, MediaPipe se sahi eye-tracking, coding round, aur company-wise pattern — ye sab future scope me hai."),
]
for q, a in qa:
    P(f"<b>Sawaal: {q}</b>")
    P(f"Jawab: {a}")

# ---------- 14. Scripts ----------
H1("14. Bolne Ki Script — 1 Minute")
P("\"InterviewAI ek live AI interview practice platform hai jo maine banaya hai. Isme "
  "screen par ek AI interviewer robot video call ki tarah interview leta hai. Candidate "
  "apna resume upload karta hai, system resume padh kar khud detect kar leta hai ki "
  "interview ka focus kya hoga — Data Analyst, Data Science ya Web Development — aur "
  "usi hisaab se sawaal puchta hai. Interview Hindi ya English, dono me ho sakta hai. "
  "Interviewer sirf sawaal nahi puchta — wo asal interviewer ki tarah react karta hai, "
  "mic khula ho to bilkul chup rehta hai, beech me kabhi nahi bolta, follow-up puchta hai. Camera se cheating ke pattern par nazar "
  "rehti hai. Ant me PASS ya FAIL ka result, report, aur galtiyon ka review milta hai. "
  "Sab kuch browser me chalta hai, bilkul free.\"", quote)

H1("15. Bolne Ki Script — 3 Minute")
P("\"Problem ye thi ki students ko asal jaisi interview practice milti hi nahi. Isiliye "
  "maine InterviewAI banaya. Flow bilkul asal company jaisa hai — pehle candidate apni "
  "formal details bharta hai aur resume upload karta hai. System pdf.js se browser ke "
  "andar hi resume padhta hai, skills aur projects nikaalta hai, aur weighted signals se "
  "khud detect kar leta hai ki interview ka focus kya hoga. Candidate ko role choose hi "
  "nahi karna padta. Phir setting hoti hai — bhasha Hindi ya English, samay, sawaalon ki "
  "sankhya, aur interviewer ka mode: Friendly, Professional ya Strict.\"", quote)
P("\"Interview room me split screen hoti hai — ek taraf AI interviewer, dusri taraf "
  "candidate ka camera. Interviewer Web Speech API se bolta hai, candidate awaaz se jawab "
  "deta hai. Sabse khaas baat iska behaviour hai: ye ek conversational state machine par "
  "chalta hai. Sabse khaas niyam: candidate ka mic khula ho to robot bilkul chup rehta "
  "hai — guidance sirf screen par text me dikhti hai. Robot sirf mic band hone par bolta "
  "hai. Candidate chup ho aur mic band ho to 20 second baad 'please take your time' "
  "bolta hai, 40 second par sawaal dohrane ki peshkash karta hai. Jawab repeat na ho aur "
  "robot ki awaaz jawab me na aaye, iske liye transcript deduplication aur echo "
  "prevention hai. Chhota jawab mile to example maangta hai. English interview me Hindi bol di to formal "
  "tareeke se tokta hai ki English me jawab do.\"", quote)
P("\"Saath-saath camera nigrani chalti hai — chehra gayab, dusra banda, baar-baar neeche "
  "ya side dekhna, tab badalna, paste karna — sab warning ke saath integrity score me "
  "note hota hai, aur gambhir galtiyan dohrane par interview band ho jata hai. Sach ye "
  "hai ki browser dusra phone seedha dekh nahi sakta, sirf harkaton ka pattern pakadta "
  "hai. Interview se pehle camera-mic check hota hai aur refresh ho jaye to session "
  "resume ho jata hai, data nahi udta. Har jawab gehrai, "
  "relevance, structure aur clarity par score hota hai. Ant me overall score 55 se upar "
  "aur integrity 60 se upar ho to PASS, warna FAIL — report ke saath. Uske baad Interview "
  "Review me candidate apni har galti dekh sakta hai aur sudhar sakta hai. Poora system "
  "React aur Vite par bana hai, browser me chalta hai, koi paid API nahi hai, aur Vercel "
  "par live hai.\"", quote)

H1("16. Yaad Rakhne Wali Baatein")
bullets([
    "Website poori <b>formal English</b> me hai — Hinglish sirf is PDF me hai, samjhane ke liye.",
    "<b>Target Role field nahi hai, Role selection bhi nahi</b> — focus resume se khud detect hota hai. Ye point interview me khaas bolna, ye advance lagta hai.",
    "PASS ki do shartein: <b>score 55+, integrity 60+</b>.",
    "Scoring heuristic hai — <b>sach bolna</b>, jhootha daava kabhi nahi. Interviewer imandari pasand karta hai.",
    "Demo dena ho to Chrome me Vercel wala link kholo, apna resume daalo, ek sawaal par jaan-bujh kar chup reh kar interviewer ka sabr wala behaviour dikhao — wahi sabse zyada asar karega.",
    "GitHub repo: <b>github.com/Pururajchauhan/interviewai</b>",
])

def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Noto", 9)
    canvas.setFillColor(GREY)
    canvas.drawString(15 * mm, 12 * mm, "InterviewAI — Hinglish Explanation | Pururaj Chauhan")
    canvas.drawRightString(195 * mm, 12 * mm, f"Page {doc.page}")
    canvas.restoreState()

doc = SimpleDocTemplate(OUT, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm,
                        topMargin=16 * mm, bottomMargin=16 * mm,
                        title="InterviewAI Hinglish Explanation",
                        author="Pururaj Chauhan")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
os.makedirs(os.path.dirname(COPY), exist_ok=True)
shutil.copyfile(OUT, COPY)
print("PDF ban gayi:", OUT)
print("Copy:", COPY)
