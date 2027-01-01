// InterviewAI question engine, resume parsing and scoring.
// Everything runs in the browser. No API keys and no paid services are used.
import { collapseRepeatedSentences } from "./speech.js";

export { collapseRepeatedSentences };

export const FOCUS_AREAS = ["Data Analyst", "Data Science", "Web Development", "General"];
export const MODES = ["Friendly", "Professional", "Strict"];

const SKILL_WORDS = ["python","sql","excel","power bi","tableau","pandas","numpy","scikit-learn","machine learning","deep learning","bert","nlp","javascript","react","node","html","css","java","c++","git","github","docker","aws","google cloud","mysql","postgresql","mongodb","statistics","data analysis","data visualization","streamlit","flask","django","tensorflow","pytorch","spark","hadoop","communication","leadership","recruitment","payroll","training"];

export function parseResume(text) {
  const lower = text.toLowerCase();
  const DISPLAY = { sql: "SQL", bert: "BERT", nlp: "NLP", html: "HTML", css: "CSS", "c++": "C++", aws: "AWS", mysql: "MySQL", postgresql: "PostgreSQL", mongodb: "MongoDB", "power bi": "Power BI", "scikit-learn": "scikit-learn", github: "GitHub", javascript: "JavaScript" };
  const skills = SKILL_WORDS.filter((s) => lower.includes(s)).map((s) =>
    DISPLAY[s] || s.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "));
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const name = (lines.find((l) => /^[A-Z][a-z]+ [A-Z][a-z]+/.test(l)) || "").split(/[,|]/)[0].trim();
  const projects = [];
  lines.forEach((l) => {
    if (/project/i.test(l) && l.length > 12 && l.length < 110) projects.push(l.replace(/^[-•\d.\s]+/, ""));
  });
  return { name: name || "Candidate", skills: [...new Set(skills)].slice(0, 14), projects: [...new Set(projects)].slice(0, 5), raw: text };
}


// Automatic interview-focus detection from the resume.
// Weighted signals from skills, projects, education and experience decide which
// question bank the interview draws from. No manual role selection is required.
const FOCUS_SIGNALS = {
  "Data Science": [
    ["data science", 4], ["machine learning", 3], ["deep learning", 3], ["bert", 3],
    ["nlp", 3], ["natural language", 3], ["tensorflow", 3], ["pytorch", 3],
    ["neural network", 3], ["scikit-learn", 2], ["classification model", 2],
    ["regression model", 2], ["model deployment", 2], ["computer vision", 2],
    ["statistics", 1], ["python", 1],
  ],
  "Data Analyst": [
    ["data analyst", 4], ["data analysis", 3], ["power bi", 3], ["tableau", 3],
    ["data visualization", 3], ["data visualisation", 3], ["dashboard", 2],
    ["excel", 2], ["sql", 2], ["business intelligence", 3], ["reporting", 1],
    ["pandas", 1], ["numpy", 1], ["mysql", 1], ["postgresql", 1],
  ],
  "Web Development": [
    ["web development", 4], ["full stack", 3], ["full-stack", 3], ["front-end", 3],
    ["frontend", 3], ["back-end", 3], ["backend", 3], ["react", 3], ["next.js", 3],
    ["node", 3], ["javascript", 3], ["typescript", 3], ["html", 2], ["css", 2],
    ["rest api", 2], ["django", 2], ["flask", 2], ["mongodb", 1],
  ],
};
const SIGNAL_LABELS = { sql: "SQL", bert: "BERT", nlp: "NLP", html: "HTML", css: "CSS",
  "power bi": "Power BI", "next.js": "Next.js", javascript: "JavaScript",
  typescript: "TypeScript", react: "React", node: "Node.js", mongodb: "MongoDB",
  mysql: "MySQL", postgresql: "PostgreSQL" };

export function detectInterviewFocus(resume) {
  const text = [resume?.raw || "", ...(resume?.skills || []), ...(resume?.projects || [])]
    .join(" ").toLowerCase();
  const scores = {}; const evidence = {};
  for (const [focus, signals] of Object.entries(FOCUS_SIGNALS)) {
    scores[focus] = 0; evidence[focus] = [];
    for (const [term, weight] of signals) {
      if (text.includes(term)) {
        scores[focus] += weight;
        evidence[focus].push(SIGNAL_LABELS[term] ||
          term.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" "));
      }
    }
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] === 0)
    return { focus: "General", evidence: [], scores };
  const focus = ranked[0][0];
  return { focus, evidence: [...new Set(evidence[focus])].slice(0, 6), scores };
}

const BANK = {
  "Data Analyst": [
    "How do you approach cleaning a messy dataset before analysis?",
    "Explain the difference between INNER JOIN and LEFT JOIN in SQL, with an example.",
    "How would you explain a dashboard insight to a non-technical manager?",
    "What is the difference between mean, median and mode, and when would you use each?",
    "How do you identify and handle outliers in a dataset?",
    "Describe how you would measure whether a business change actually worked.",
    "What steps do you follow when the numbers in a report do not match the source data?",
    "How do you decide which chart type to use for a given dataset?",
  ],
  "Data Science": [
    "Explain overfitting and how you would prevent it in a model.",
    "How do you choose between accuracy, precision and recall for a classification problem?",
    "Walk me through the steps of building a machine learning model from raw data to deployment.",
    "What is cross-validation and why is it important?",
    "How would you handle an imbalanced dataset?",
    "Explain the bias-variance trade-off in simple terms.",
    "How do you decide whether a model is ready for production use?",
    "Describe a situation where a simple model is better than a complex one.",
  ],
  "Web Development": [
    "Explain the difference between client-side and server-side rendering.",
    "How does the browser render a web page, step by step?",
    "How do you optimise a slow-loading web application?",
    "Explain REST APIs and how you would design one for a to-do application.",
    "How do you handle state management in a large front-end application?",
    "What steps do you take to secure a web application?",
    "Explain the difference between SQL and NoSQL databases and when you would choose each.",
    "How do you debug a production issue reported by a user?",
  ],
  "General": [
    "Tell me about yourself and your career goals.",
    "Describe a challenging situation at work and how you handled it.",
    "How do you prioritise tasks when everything seems urgent?",
    "Tell me about a time you worked in a team to achieve a goal.",
    "What are your greatest strengths and one area you are improving?",
    "Why should we hire you for this role?",
    "How do you handle feedback or criticism?",
    "Where do you see yourself in five years?",
  ],
};

export function buildQuestions({ resume, difficulty, count }) {
  const focus = detectInterviewFocus(resume).focus;
  const questions = [];
  questions.push({ text: "Please introduce yourself and summarise your background.", topic: "Introduction", keywords: ["experience","skills","education","project","background"] });
  resume.projects.slice(0, 2).forEach((p) => {
    questions.push({ text: `Your resume mentions: "${p}". Please explain this project, your role in it, and the result.`, topic: "Resume Project", keywords: ["built","developed","used","result","problem","solution","data","model"] });
  });
  resume.skills.slice(0, 3).forEach((s) => {
    questions.push({ text: `You have listed ${s} as a skill. How have you applied ${s} in practice, and what did you learn from it?`, topic: `Skill: ${s}`, keywords: [s.toLowerCase(), "project","used","built","learned","applied"] });
  });
  const bank = [...(BANK[focus] || BANK["General"])];
  while (questions.length < count && bank.length) {
    const idx = Math.floor(Math.random() * bank.length);
    const text = bank.splice(idx, 1)[0];
    questions.push({ text, topic: focus, keywords: text.toLowerCase().replace(/[^a-z ]/g,"").split(" ").filter((w) => w.length > 5) });
  }
  if (difficulty === "Advanced") {
    questions.push({ text: "Describe the most difficult technical problem you have solved. What made it difficult, and how did you verify your solution?", topic: "Advanced Problem Solving", keywords: ["problem","approach","tested","verified","result","learned"] });
  }
  questions.push({ text: "Do you have any questions for us about the role or the organisation?", topic: "Closing", keywords: ["role","team","growth","responsibilities","learning"] });
  return questions.slice(0, Math.max(3, count));
}

const FILLERS = ["um","uh","like","you know","basically","actually","so yeah","i mean"];
const STRUCTURE = ["first","second","finally","because","for example","as a result","in my experience","i learned","the outcome","my role"];

export function scoreAnswer(answer, question) {
  // Collapse any speech-recognition repetition loop before scoring, so a
  // duplicated transcript can never inflate the score.
  const text = collapseRepeatedSentences(answer || "");
  const words = text.split(/\s+/).filter(Boolean);
  const lower = text.toLowerCase();
  if (words.length < 3) {
    return { score: 5, feedback: "The answer was too brief to evaluate. A complete answer should explain the approach, give an example, and state the result.", words: words.length, fillers: 0 };
  }
  const depth = Math.min(35, (words.length / 90) * 35);
  const hits = question.keywords.filter((k) => lower.includes(k.toLowerCase())).length;
  const relevance = Math.min(35, (hits / Math.max(3, question.keywords.length)) * 45);
  const structureHits = STRUCTURE.filter((s) => lower.includes(s)).length;
  const structure = Math.min(20, structureHits * 6 + (words.length > 45 ? 6 : 0));
  const fillers = FILLERS.reduce((n, f) => n + (lower.split(f).length - 1), 0);
  const clarity = Math.max(0, 10 - fillers * 2);
  const score = Math.round(Math.min(100, depth + relevance + structure + clarity));
  let feedback;
  if (score >= 75) feedback = "A strong, well-structured answer with relevant detail and a clear explanation.";
  else if (score >= 55) feedback = "A satisfactory answer. Adding a concrete example and a measurable result would strengthen it.";
  else if (score >= 35) feedback = "The answer covered part of the question but lacked depth. Explain the approach step by step and support it with an example.";
  else feedback = "The answer was brief and did not address the question in sufficient detail. Structure the answer: situation, action, and result.";
  if (fillers >= 4) feedback += " Reduce filler words to sound more confident.";
  return { score, feedback, words: words.length, fillers };
}

export function reactionFor(score, mode, answer) {
  const words = (answer || "").split(/\s+/).filter(Boolean).length;
  if (words < 12) {
    return mode === "Strict"
      ? "That answer is too brief. In a professional interview, please elaborate with a specific example."
      : "Thank you. Could you please elaborate on that with a specific example?";
  }
  if (score >= 75) return mode === "Friendly" ? "That was a very clear and well-structured answer. Thank you." : "Thank you. That was a clear and complete answer.";
  if (score >= 55) return "Thank you. That covers the main points.";
  if (score >= 35) return mode === "Strict" ? "I see. The answer needs more depth and evidence. Let us proceed." : "Thank you. A little more detail would strengthen that answer. Let us continue.";
  return mode === "Strict" ? "That does not sufficiently address the question. Please be more specific in the next answer." : "Thank you. Let us move to the next question.";
}

export function followUpFor(answer, question) {
  const lower = (answer || "").toLowerCase();
  const tools = ["python","sql","excel","power bi","tableau","react","bert","machine learning","docker","git"];
  const tool = tools.find((t) => lower.includes(t) && !question.text.toLowerCase().includes(t));
  if (tool) return { text: `You mentioned ${tool}. Could you describe one specific task where you used ${tool} and what the outcome was?`, topic: "Follow-up", keywords: [tool, "used","result","outcome","task"] };
  const words = (answer || "").split(/\s+/).filter(Boolean).length;
  if (words > 0 && words < 25) return { text: "Could you walk me through a concrete example that demonstrates that?", topic: "Follow-up", keywords: ["example","situation","action","result"] };
  return null;
}

export function greeting(mode, name) {
  if (mode === "Strict") return `Hello ${name}. Welcome to this interview. Please answer each question clearly and concisely. Let us begin. Please introduce yourself.`;
  if (mode === "Friendly") return `Hello ${name}, welcome. It is a pleasure to meet you. Please relax and answer naturally. To begin, please introduce yourself.`;
  return `Hello ${name}. Welcome, and thank you for your time today. Please introduce yourself.`;
}

export function closingLine(mode, passed) {
  const base = "That concludes our interview. Thank you for your time and for your answers today.";
  if (mode === "Friendly") return `${base} Your detailed report is ready on the next screen. I wish you every success.`;
  return `${base} Your detailed performance report is ready on the next screen.`;
}

// Language rule: the interview is conducted in English only.
// The system understands Hindi (Devanagari and common Hinglish words) in order
// to detect it, formally instruct the candidate, and log repeated use.
// The architecture is language-extensible: add a detector entry to support more languages.
const HINDI_WORDS = ["mera","meri","mujhe","hai","hain","nahi","kya","kaise","kyunki","aur","bhi","tha","thi","karke","karna","chahiye","bahut","accha","theek","samajh","bol","batao","matlab","jaise","waisa","abhi","phir","lekin","toh","yeh","woh","aap","tum","hum","main","ne","ko","se","par","mein","ka","ki","ke","ho","gaya","raha","sakta","diya","liya","kuch","sab","log","kaam","padhai","seekha"];
export function detectHindi(text) {
  if (!text) return false;
  if (/[\u0900-\u097F]/.test(text)) return true; // Devanagari script
  const words = text.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length < 3) return false;
  const hits = words.filter((w) => HINDI_WORDS.includes(w)).length;
  return hits >= 3 && hits / words.length >= 0.25;
}
export const HINDI_INSTRUCTION = "Please respond in English. Hindi is not permitted during this interview. I will repeat the question, and you may answer again.";

// Bilingual interview support: candidate selects Hindi or English before starting.
// Hindi mode uses formal Hindi for the interviewer; the report remains in formal English.
export const LANGUAGES = ["English", "Hindi"];
const HINDI_Q = {
  "Please introduce yourself and summarise your background.": "कृपया अपना परिचय दीजिए और अपनी पृष्ठभूमि का संक्षिप्त विवरण दीजिए।",
  "How do you approach cleaning a messy dataset before analysis?": "विश्लेषण से पहले आप अव्यवस्थित डेटा को साफ़ करने के लिए क्या प्रक्रिया अपनाते हैं?",
  "Explain the difference between INNER JOIN and LEFT JOIN in SQL, with an example.": "SQL में INNER JOIN और LEFT JOIN के बीच का अंतर उदाहरण सहित समझाइए।",
  "How would you explain a dashboard insight to a non-technical manager?": "आप किसी गैर-तकनीकी प्रबंधक को डैशबोर्ड से प्राप्त जानकारी कैसे समझाएँगे?",
  "What is the difference between mean, median and mode, and when would you use each?": "माध्य, माध्यिका और बहुलक में क्या अंतर है, और आप प्रत्येक का उपयोग कब करेंगे?",
  "How do you identify and handle outliers in a dataset?": "आप डेटा में आउटलायर्स की पहचान कैसे करते हैं और उन्हें कैसे संभालते हैं?",
  "Describe how you would measure whether a business change actually worked.": "आप यह कैसे मापेंगे कि कोई व्यावसायिक परिवर्तन वास्तव में सफल रहा?",
  "What steps do you follow when the numbers in a report do not match the source data?": "यदि रिपोर्ट के आँकड़े मूल डेटा से मेल न खाएँ, तो आप क्या कदम उठाएँगे?",
  "How do you decide which chart type to use for a given dataset?": "आप किसी डेटा के लिए उपयुक्त चार्ट का प्रकार कैसे चुनते हैं?",
  "Explain overfitting and how you would prevent it in a model.": "ओवरफ़िटिंग क्या है और आप किसी मॉडल में इसे कैसे रोकेंगे?",
  "How do you choose between accuracy, precision and recall for a classification problem?": "वर्गीकरण समस्या में आप accuracy, precision और recall के बीच चुनाव कैसे करते हैं?",
  "Walk me through the steps of building a machine learning model from raw data to deployment.": "कच्चे डेटा से लेकर तैनाती तक मशीन लर्निंग मॉडल बनाने के चरण समझाइए।",
  "What is cross-validation and why is it important?": "क्रॉस-वैलिडेशन क्या है और यह क्यों महत्वपूर्ण है?",
  "How would you handle an imbalanced dataset?": "आप असंतुलित डेटा को कैसे संभालेंगे?",
  "Explain the bias-variance trade-off in simple terms.": "बायस-वेरिएंस ट्रेड-ऑफ़ को सरल शब्दों में समझाइए।",
  "How do you decide whether a model is ready for production use?": "आप कैसे तय करते हैं कि कोई मॉडल उत्पादन उपयोग के लिए तैयार है?",
  "Describe a situation where a simple model is better than a complex one.": "ऐसी स्थिति बताइए जहाँ सरल मॉडल जटिल मॉडल से बेहतर होता है।",
  "Explain the difference between client-side and server-side rendering.": "क्लाइंट-साइड और सर्वर-साइड रेंडरिंग के बीच का अंतर समझाइए।",
  "How does the browser render a web page, step by step?": "ब्राउज़र किसी वेब पेज को चरणबद्ध तरीके से कैसे रेंडर करता है?",
  "How do you optimise a slow-loading web application?": "आप धीमी गति से लोड होने वाले वेब एप्लिकेशन को कैसे अनुकूलित करेंगे?",
  "Explain REST APIs and how you would design one for a to-do application.": "REST API क्या है और आप टू-डू एप्लिकेशन के लिए इसे कैसे डिज़ाइन करेंगे?",
  "How do you handle state management in a large front-end application?": "बड़े फ्रंट-एंड एप्लिकेशन में आप स्टेट प्रबंधन कैसे करते हैं?",
  "What steps do you take to secure a web application?": "वेब एप्लिकेशन को सुरक्षित रखने के लिए आप क्या कदम उठाते हैं?",
  "Explain the difference between SQL and NoSQL databases and when you would choose each.": "SQL और NoSQL डेटाबेस के बीच का अंतर समझाइए और बताइए कि आप प्रत्येक को कब चुनेंगे।",
  "How do you debug a production issue reported by a user?": "उपयोगकर्ता द्वारा बताई गई उत्पादन समस्या को आप कैसे ठीक करते हैं?",
  "Tell me about yourself and your career goals.": "अपने बारे में और अपने करियर लक्ष्यों के बारे में बताइए।",
  "Describe a challenging situation at work and how you handled it.": "कार्यस्थल पर आई किसी चुनौतीपूर्ण स्थिति और उसे संभालने के तरीके का वर्णन कीजिए।",
  "How do you prioritise tasks when everything seems urgent?": "जब सभी कार्य अत्यावश्यक लगें, तो आप प्राथमिकता कैसे तय करते हैं?",
  "Tell me about a time you worked in a team to achieve a goal.": "ऐसा समय बताइए जब आपने टीम के साथ मिलकर कोई लक्ष्य प्राप्त किया हो।",
  "What are your greatest strengths and one area you are improving?": "आपकी सबसे बड़ी शक्तियाँ क्या हैं और आप किस क्षेत्र में सुधार कर रहे हैं?",
  "Why should we hire you for this role?": "इस भूमिका के लिए हमें आपको क्यों नियुक्त करना चाहिए?",
  "How do you handle feedback or criticism?": "आप प्रतिक्रिया या आलोचना को कैसे संभालते हैं?",
  "Where do you see yourself in five years?": "पाँच वर्षों में आप स्वयं को कहाँ देखते हैं?",
  "Describe the most difficult technical problem you have solved. What made it difficult, and how did you verify your solution?": "आपके द्वारा हल की गई सबसे कठिन तकनीकी समस्या का वर्णन कीजिए। वह कठिन क्यों थी और आपने अपने समाधान की पुष्टि कैसे की?",
  "Do you have any questions for us about the role or the organisation?": "क्या भूमिका या संगठन के बारे में आपके कोई प्रश्न हैं?",
};
export function localizeQuestion(text, language) {
  if (language !== "Hindi") return text;
  if (HINDI_Q[text]) return HINDI_Q[text];
  let m = text.match(/^Your resume mentions: "(.*)"\. Please explain this project, your role in it, and the result\.$/);
  if (m) return `आपके रिज़्यूमे में उल्लेख है: "${m[1]}"। कृपया इस परियोजना, उसमें आपकी भूमिका और उसके परिणाम को समझाइए।`;
  m = text.match(/^You have listed (.+) as a skill\. How have you applied (.+) in practice, and what did you learn from it\?$/);
  if (m) return `आपने ${m[1]} को एक कौशल के रूप में सूचीबद्ध किया है। आपने व्यवहार में ${m[1]} का उपयोग कैसे किया है और उससे क्या सीखा है?`;
  m = text.match(/^You mentioned (.+)\. Could you describe one specific task where you used (.+) and what the outcome was\?$/);
  if (m) return `आपने ${m[1]} का उल्लेख किया। क्या आप कोई विशिष्ट कार्य बता सकते हैं जिसमें आपने ${m[1]} का उपयोग किया हो और उसका परिणाम क्या रहा?`;
  if (text.startsWith("Could you walk me through a concrete example")) return "क्या आप कोई ठोस उदाहरण चरणबद्ध तरीके से समझा सकते हैं?";
  return text;
}
export function greetingFor(language, mode, name) {
  if (language === "Hindi") {
    if (mode === "Strict") return `नमस्ते ${name}। इस साक्षात्कार में आपका स्वागत है। कृपया प्रत्येक प्रश्न का उत्तर स्पष्ट और संक्षिप्त रूप से दीजिए। आइए प्रारंभ करें। कृपया अपना परिचय दीजिए।`;
    if (mode === "Friendly") return `नमस्ते ${name}, आपका स्वागत है। आपसे मिलकर प्रसन्नता हुई। कृपया सहज रहें और स्वाभाविक रूप से उत्तर दें। प्रारंभ करने के लिए, कृपया अपना परिचय दीजिए।`;
    return `नमस्ते ${name}। आपका स्वागत है, और आज आपके समय के लिए धन्यवाद। कृपया अपना परिचय दीजिए।`;
  }
  return greeting(mode, name);
}
export function reactionForLanguage(language, score, mode, answer) {
  if (language !== "Hindi") return reactionFor(score, mode, answer);
  const words = (answer || "").split(/\s+/).filter(Boolean).length;
  if (words < 12) return mode === "Strict" ? "यह उत्तर बहुत संक्षिप्त है। कृपया किसी विशिष्ट उदाहरण सहित विस्तार से उत्तर दीजिए।" : "धन्यवाद। क्या आप किसी विशिष्ट उदाहरण सहित इसका विस्तार कर सकते हैं?";
  if (score >= 75) return "धन्यवाद। यह एक स्पष्ट और संपूर्ण उत्तर था।";
  if (score >= 55) return "धन्यवाद। इसमें मुख्य बिंदु सम्मिलित हैं।";
  if (score >= 35) return "धन्यवाद। थोड़ा और विवरण इस उत्तर को सशक्त करेगा। आइए आगे बढ़ें।";
  return "धन्यवाद। आइए अगले प्रश्न की ओर बढ़ें।";
}
export function closingFor(language, mode, passed) {
  if (language === "Hindi") return "यहीं हमारा साक्षात्कार समाप्त होता है। आपके समय और उत्तरों के लिए धन्यवाद। आपकी विस्तृत प्रदर्शन रिपोर्ट अगली स्क्रीन पर तैयार है।";
  return closingLine(mode, passed);
}

// ---------- Interview Review: mistake analysis ----------
const EXAMPLE_MARKERS = ["for example", "for instance", "in my project", "in my experience", "when i", "we built", "i built", "i used", "the result", "as a result", "outcome"];
const STRUCTURE_MARKERS = ["first", "second", "finally", "because", "therefore", "as a result", "in summary"];

export function analyzeAnswer(result, language) {
  const mistakes = [];
  // Stored answers from older sessions may contain recognition loops;
  // collapse them and recompute counts so the review stays truthful.
  const answer = collapseRepeatedSentences(result.answer || "");
  const lower = answer.toLowerCase();
  const words = answer.split(/\s+/).filter(Boolean).length;
  const fillers = ["um","uh","like","you know","basically","actually","so yeah","i mean"]
    .reduce((n, f) => n + (lower.split(f).length - 1), 0);
  const keywords = result.keywords || [];
  const missing = keywords.filter((k) => !lower.includes(String(k).toLowerCase()));
  if (!answer || words < 3) mistakes.push({ type: "No answer given", detail: "The question was left unanswered. Even a partial structured attempt scores better than silence." });
  else if (words < 25) mistakes.push({ type: "Answer too short", detail: `Only ${words} words. A complete answer usually needs 60-120 words: approach, example and result.` });
  else if (words < 45) mistakes.push({ type: "Answer lacked depth", detail: `${words} words covered the surface. Add steps, reasoning and a measurable result.` });
  if (answer && keywords.length && missing.length >= Math.ceil(keywords.length / 2))
    mistakes.push({ type: "Missing key concepts", detail: `The answer did not mention: ${missing.slice(0, 5).join(", ")}.` });
  if (answer && !EXAMPLE_MARKERS.some((m) => lower.includes(m)))
    mistakes.push({ type: "No concrete example", detail: "No specific project, situation or example was given. Interviewers look for evidence, not only definitions." });
  if (answer && words >= 25 && !STRUCTURE_MARKERS.some((m) => lower.includes(m)))
    mistakes.push({ type: "Weak answer structure", detail: "The answer was not organised. Use a clear order: situation, action, result." });
  if (fillers >= 3)
    mistakes.push({ type: "Excessive filler words", detail: `${fillers} filler words (such as "um", "like", "basically") were detected. Pause briefly instead of filling silence.` });
  if (result.hindiUsed)
    mistakes.push({ type: "Hindi used in an English interview", detail: "The candidate first responded in Hindi and was formally instructed to respond in English." });
  if (result.responseSeconds && result.responseSeconds > 90)
    mistakes.push({ type: "Long delay before answering", detail: `The answer took about ${Math.round(result.responseSeconds)} seconds to submit. Aim to begin within 20-30 seconds; ask for a moment if needed.` });
  const strong = [];
  if (keywords.length) strong.push(`Cover the key concepts: ${keywords.slice(0, 6).join(", ")}.`);
  strong.push("State your approach step by step, in a logical order.");
  strong.push("Support the answer with one concrete example from your project or experience.");
  strong.push("Close with the result or what you learned.");
  const tips = mistakes.length
    ? mistakes.map((m) => ({
        "No answer given": "Practise a 30-second starter line for common questions so you can always begin.",
        "Answer too short": "Use the STAR pattern: Situation, Task, Action, Result — one or two sentences each.",
        "Answer lacked depth": "Add numbers where possible: dataset size, accuracy, time saved, users served.",
        "Missing key concepts": "Before answering, silently list 3 key terms the question expects, then include them naturally.",
        "No concrete example": "Keep two project stories ready and adapt them to different questions.",
        "Weak answer structure": "Begin with a one-line summary, then explain, then conclude with the outcome.",
        "Excessive filler words": "Record yourself for two minutes daily and count fillers; replace them with short pauses.",
        "Hindi used in an English interview": "Practise thinking in English for technical terms; prepare English opening lines in advance.",
        "Long delay before answering": "It is acceptable to say: \"Please allow me a moment to organise my thoughts.\" Then answer.",
      }[m.type] || "Practise this question aloud once and record your improved answer."))
    : ["This answer was strong. Maintain this structure and level of detail."];
  return { mistakes, missingKeywords: missing, strongAnswer: strong, tips };
}

export function topMistakes(results, events, language) {
  const counts = {};
  results.forEach((r) => analyzeAnswer(r, language).mistakes.forEach((m) => { counts[m.type] = (counts[m.type] || 0) + 1; }));
  (events || []).forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
  return Object.entries(counts).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count).slice(0, 5);
}

// ---------- Conversational agent behaviour ----------
// Strict timing rule: while the candidate's microphone is open, the
// interviewer stays completely silent; prompts are visual text only.
// Spoken prompts happen only with the microphone closed, after a genuine
// long silence (see decideAgentAction in speech.js).
export const AGENT_PROMPTS = {
  English: {
    takeTime: "Please take your time. There is no hurry.",
    repeatOffer: "Would you like me to repeat the question?",
    stillThere: "I am here whenever you are ready. Please begin when you feel comfortable.",
    continuePrompt: "I see. Please continue whenever you are ready, or submit your answer if you have finished.",
    tooLong: "Thank you for the detailed explanation. In the interest of time, let us move to the next question.",
    timeCheck: "We should keep an eye on the time for this question. Please conclude your answer shortly.",
    supportive: "You are doing well. Please relax and answer in your own words; there is no need to rush.",
    longAnswerNote: "Note: this answer is becoming long. Please conclude shortly so that all questions can be covered.",
    waiting: "Waiting patiently. Please begin whenever you are ready.",
  },
  Hindi: {
    takeTime: "कृपया अपना समय लीजिए। कोई शीघ्रता नहीं है।",
    repeatOffer: "क्या आप चाहेंगे कि मैं प्रश्न दोहराऊँ?",
    stillThere: "जब आप तैयार हों, कृपया प्रारंभ कीजिए। मैं यहीं हूँ।",
    continuePrompt: "समझ गया। जब आप तैयार हों तो कृपया जारी रखिए, या उत्तर पूर्ण हो गया हो तो जमा कर दीजिए।",
    tooLong: "विस्तृत विवरण के लिए धन्यवाद। समय को ध्यान में रखते हुए, आइए अगले प्रश्न की ओर बढ़ें।",
    timeCheck: "इस प्रश्न के लिए समय का ध्यान रखना चाहिए। कृपया अपना उत्तर शीघ्र समाप्त कीजिए।",
    supportive: "आप अच्छा कर रहे हैं। कृपया सहज रहें और अपने शब्दों में उत्तर दें; शीघ्रता की कोई आवश्यकता नहीं है।",
    longAnswerNote: "टिप्पणी: यह उत्तर लंबा हो रहा है। कृपया शीघ्र समाप्त कीजिए ताकि सभी प्रश्न पूरे हो सकें।",
    waiting: "धैर्यपूर्वक प्रतीक्षा की जा रही है। जब आप तैयार हों, कृपया प्रारंभ कीजिए।",
  },
};
export function agentPrompt(language, key) {
  return (AGENT_PROMPTS[language] || AGENT_PROMPTS.English)[key];
}
// Real-time acknowledgement based on the answer as it develops.
// Visual status text only — never spoken while the candidate answers.
export function liveAcknowledgement(answer, language) {
  const words = (answer || "").split(/\s+/).filter(Boolean).length;
  const lower = (answer || "").toLowerCase();
  const hi = language === "Hindi";
  if (words === 0) return hi ? "उत्तर की प्रतीक्षा है" : "Waiting for your answer";
  if (words < 15) return hi ? "जी, जारी रखिए" : "Yes, please continue";
  if (lower.includes("for example") || lower.includes("in my project")) return hi ? "रोचक, जारी रखिए" : "Interesting — please continue";
  if (words < 60) return hi ? "समझ गया" : "I see";
  if (words < 130) return hi ? "समझ गया, जारी रखिए" : "Understood — please continue";
  return hi ? "विस्तृत उत्तर, धन्यवाद" : "A detailed answer, thank you";
}
// Nervousness signal from completed answers: repeated very short answers or heavy fillers.
export function nervousnessLevel(results) {
  if (!results.length) return 0;
  const short = results.filter((r) => (r.words || 0) < 25).length;
  const fillers = results.reduce((a, r) => a + (r.fillers || 0), 0);
  return short * 2 + Math.floor(fillers / 4);
}
