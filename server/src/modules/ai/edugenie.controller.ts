import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { generateGeminiJson, generateGeminiText, getEffectiveAiConfig } from './gemini.service.js';

interface ConversationMessage {
  id: number;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ConversationRecord {
  id: string;
  workspace_id: string;
  title: string;
  subject: string | null;
  difficulty: string | null;
  grade_level: string | null;
  language: string;
  created_at: string;
  updated_at: string;
  messages: ConversationMessage[];
}

interface QuizAttemptRecord {
  id: number;
  topic: string;
  subject: string | null;
  difficulty: string | null;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  details: any[];
  created_at: string;
}

interface LearningActivityRecord {
  id: number;
  activity_type: string;
  topic: string;
  subject: string | null;
  difficulty: string | null;
  status: 'in_progress' | 'completed';
  notes: string | null;
  created_at: string;
  completed_at: string | null;
}

interface StudyPlanRecord {
  id: number;
  goal: string;
  subject: string | null;
  level: string;
  available_time: string;
  target_date: string | null;
  total_sessions: number;
  completed_sessions: number;
  progress_percentage: number;
  status: 'active' | 'completed' | 'archived';
  plan_content: string | null;
  created_at: string;
  updated_at: string;
}

interface EdugenWorkspaceStore {
  nextId: number;
  conversations: ConversationRecord[];
  quiz_attempts: QuizAttemptRecord[];
  learning_activities: LearningActivityRecord[];
  study_plans: StudyPlanRecord[];
}

const STORE_DIR = path.resolve(process.cwd(), 'data', 'edugenie');

function getWorkspaceKey(req: AuthenticatedRequest): string {
  const inst = req.instituteId || 'default';
  const uid = req.user?.userId || 'student';
  return `${inst}_${uid}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function loadStore(req: AuthenticatedRequest): EdugenWorkspaceStore {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  const filePath = path.join(STORE_DIR, `${getWorkspaceKey(req)}.json`);
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as EdugenWorkspaceStore;
    }
  } catch {
    // ignore corrupt store
  }
  return {
    nextId: 1,
    conversations: [],
    quiz_attempts: [],
    learning_activities: [],
    study_plans: [],
  };
}

function saveStore(req: AuthenticatedRequest, store: EdugenWorkspaceStore) {
  if (!fs.existsSync(STORE_DIR)) {
    fs.mkdirSync(STORE_DIR, { recursive: true });
  }
  const filePath = path.join(STORE_DIR, `${getWorkspaceKey(req)}.json`);
  fs.writeFileSync(filePath, JSON.stringify(store, null, 2), 'utf-8');
}

function generateFollowups(topicText: string, language?: string | null): string[] {
  const lower = topicText.toLowerCase();
  if (language === 'tamil' || language === 'tanglish') {
    return [
      'Explain this with a real-life example',
      'Give me 3 practice questions on this topic',
      'Summarize key points for exam revision',
    ];
  }
  if (lower.includes('photo') || lower.includes('cell') || lower.includes('bio')) {
    return [
      'Draw a simple diagram or flowchart of this process',
      'What are the most common exam questions on this?',
      'Quiz me with 3 MCQs to test my understanding',
    ];
  }
  if (lower.includes('python') || lower.includes('code') || lower.includes('loop') || lower.includes('algorithm')) {
    return [
      'Show me a step-by-step trace with an example',
      'What are common mistakes students make here?',
      'Give me a short coding practice problem',
    ];
  }
  if (lower.includes('math') || lower.includes('equation') || lower.includes('triangle') || lower.includes('pythagor')) {
    return [
      'Solve another practice problem step-by-step',
      'What formula sheet points should I memorize?',
      'Give me a quick 3-question quiz on this',
    ];
  }
  return [
    'Explain this even more simply with an analogy',
    'Give me 3 exam-style practice questions',
    'Summarize this into quick revision notes',
  ];
}

function buildQaPrompt(params: {
  question: string;
  subject?: string | null;
  difficulty?: string | null;
  grade_level?: string | null;
  language?: string | null;
  explanation_style?: string | null;
  response_length?: string | null;
  history?: { role: string; content: string }[];
}): { prompt: string; effectiveLength: 'short' | 'normal' | 'detailed' } {
  const qLower = params.question.toLowerCase();
  let effectiveLength: 'short' | 'normal' | 'detailed' =
    params.response_length === 'normal' || params.response_length === 'detailed'
      ? params.response_length
      : 'short';

  if (
    qLower.includes('explain in detail') ||
    qLower.includes('step by step') ||
    qLower.includes('step-by-step') ||
    qLower.includes('deep dive') ||
    params.explanation_style === 'detailed'
  ) {
    effectiveLength = 'detailed';
  }

  let detectedLang = params.language || 'english';
  if (qLower.includes('in tamil') || /[\u0B80-\u0BFF]/.test(params.question)) {
    detectedLang = 'tamil';
  } else if (qLower.includes('tanglish')) {
    detectedLang = 'tanglish';
  }

  const lengthGuide =
    effectiveLength === 'short'
      ? 'Keep the answer concise (2-5 clear sentences), direct, and student-friendly.'
      : effectiveLength === 'normal'
        ? 'Provide 1-2 well-structured paragraphs with a quick example.'
        : 'Provide a structured 5-section breakdown: ### Direct Answer, ### Conceptual Explanation, ### Step-by-Step / Visual Breakdown (use Mermaid flowchart or KaTeX math $...$ where helpful), ### Practical Example, and ### Key Takeaways.';

  const historyBlock = (params.history || [])
    .slice(-8)
    .map((h) => `${h.role === 'assistant' || h.role === 'tutor' ? 'Tutor' : 'Student'}: ${String(h.content).slice(0, 1500)}`)
    .join('\n');

  const prompt = [
    'You are EduGenie, a warm, encouraging, and crystal-clear AI tutor for school and college tuition students.',
    lengthGuide,
    params.subject ? `Subject: ${params.subject}` : '',
    params.grade_level ? `Grade Level: ${params.grade_level}` : '',
    params.difficulty ? `Difficulty: ${params.difficulty}` : '',
    params.explanation_style ? `Explanation Style: ${params.explanation_style}` : '',
    detectedLang === 'tamil'
      ? 'Respond in clear, natural Tamil (with English technical terms in parentheses where helpful).'
      : detectedLang === 'tanglish'
        ? 'Respond in friendly Tanglish (Tamil words written in English script, clear for students).'
        : 'Respond in clear English.',
    historyBlock ? `\nRecent Conversation:\n${historyBlock}` : '',
    `\nStudent Question: ${params.question}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { prompt, effectiveLength };
}

function fallbackQaAnswer(question: string, effectiveLength: string): string {
  const lower = question.toLowerCase();
  if (lower.includes('photosynthesis')) {
    return effectiveLength === 'detailed'
      ? `### Direct Answer\n**Photosynthesis** is the process by which green plants convert light energy, water, and carbon dioxide into glucose (food) and oxygen.\n\n### Formula\n$$6CO_2 + 6H_2O \\xrightarrow{\\text{Light + Chlorophyll}} C_6H_{12}O_6 + 6O_2$$\n\n### Key Takeaways\n- Occurs inside **chloroplasts** containing chlorophyll.\n- Light reactions capture energy; the Calvin cycle builds glucose.\n- Releases oxygen as an essential byproduct.`
      : `**Photosynthesis** is how green plants make their own food (glucose) using sunlight, carbon dioxide ($CO_2$), and water ($H_2O$), releasing oxygen ($O_2$) as a byproduct.`;
  }
  if (lower.includes('pythagor')) {
    return `In a right-angled triangle, the square of the hypotenuse equals the sum of the squares of the other two sides:\n$$a^2 + b^2 = c^2$$\nFor example, if $a = 3$ and $b = 4$, then $c = \\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$.`;
  }
  if (lower.includes('binary search')) {
    return `**Binary Search** finds a target in a **sorted** list by repeatedly dividing the search interval in half ($O(\\log n)$ time). Compare the middle element with the target: if smaller, search the right half; if larger, search the left half.`;
  }
  return `### AI Tutor Offline Mode\nLive Gemini AI is currently unconfigured or unreachable, so here is a structured study tip for **"${question.slice(0, 80)}"**:\n\n1. Break the concept into its core definition and key formula or rule.\n2. Work through one concrete example step-by-step.\n3. Configure a valid \`GEMINI_API_KEY\` in Settings or \`.env\` to unlock full live tutoring.`;
}

export async function edugenieHealth(_req: AuthenticatedRequest, res: Response) {
  const cfg = getEffectiveAiConfig();
  return res.json({
    status: 'healthy',
    service: 'EduGenie',
    version: '1.0.0',
    ai_configured: Boolean(cfg.apiKey),
  });
}

async function handleQaInternal(req: AuthenticatedRequest, payload: any) {
  const question = String(payload.question || '').trim();
  if (!question || question.length > 5000) {
    throw { status: 400, message: 'Question must be between 1 and 5000 characters' };
  }

  const store = loadStore(req);
  let convId = payload.conversation_id ? String(payload.conversation_id).trim() : '';
  let conv = convId ? store.conversations.find((c) => c.id === convId) : undefined;

  if (!conv) {
    convId = convId || `conv_${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    conv = {
      id: convId,
      workspace_id: 'default',
      title: question.slice(0, 48) + (question.length > 48 ? '...' : ''),
      subject: payload.subject || null,
      difficulty: payload.difficulty || null,
      grade_level: payload.grade_level || null,
      language: payload.language || 'english',
      created_at: now,
      updated_at: now,
      messages: [],
    };
    store.conversations.unshift(conv);
  }

  const history =
    Array.isArray(payload.history) && payload.history.length > 0
      ? payload.history
      : conv.messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));

  const { prompt, effectiveLength } = buildQaPrompt({
    question,
    subject: payload.subject,
    difficulty: payload.difficulty,
    grade_level: payload.grade_level,
    language: payload.language,
    explanation_style: payload.explanation_style,
    response_length: payload.response_length,
    history,
  });

  let answer: string;
  try {
    const aiRes = await generateGeminiText({ prompt, temperature: 0.5, timeoutMs: 30000 });
    answer = aiRes.text;
  } catch (err: any) {
    console.warn('[EdugenAI Gemini Fallback]', err?.message || err);
    answer = fallbackQaAnswer(question, effectiveLength);
  }

  const now = new Date().toISOString();
  conv.messages.push(
    { id: store.nextId++, conversation_id: conv.id, role: 'user', content: question, created_at: now },
    { id: store.nextId++, conversation_id: conv.id, role: 'assistant', content: answer, created_at: now }
  );
  conv.updated_at = now;
  if (conv.title === 'New Learning Session') {
    conv.title = question.slice(0, 48) + (question.length > 48 ? '...' : '');
  }
  saveStore(req, store);

  return {
    answer,
    conversation_id: conv.id,
    subject: payload.subject || conv.subject || null,
    difficulty: payload.difficulty || conv.difficulty || null,
    grade_level: payload.grade_level || conv.grade_level || null,
    language: payload.language || conv.language || 'english',
    response_length: effectiveLength,
    adapted: true,
    suggested_followups: generateFollowups(question, payload.language),
  };
}

export async function qaPost(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await handleQaInternal(req, req.body || {});
    return res.json(result);
  } catch (err: any) {
    return res.status(err?.status || 500).json({ error: err?.message || 'Failed to answer question' });
  }
}

export async function qaGet(req: AuthenticatedRequest, res: Response) {
  try {
    const result = await handleQaInternal(req, req.query || {});
    return res.json(result);
  } catch (err: any) {
    return res.status(err?.status || 500).json({ error: err?.message || 'Failed to answer question' });
  }
}

export async function qaStream(req: AuthenticatedRequest, res: Response) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const result = await handleQaInternal(req, req.body || {});
    const words = result.answer.split(/(\s+)/);
    for (let i = 0; i < words.length; i += 6) {
      const chunk = words.slice(i, i + 6).join('');
      res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
    }
    res.write(
      `data: ${JSON.stringify({
        done: true,
        conversation_id: result.conversation_id,
        response_length: result.response_length,
        suggested_followups: result.suggested_followups,
      })}\n\n`
    );
    res.end();
  } catch (err: any) {
    res.write(`data: ${JSON.stringify({ error: err?.message || 'Error generating streaming response.' })}\n\n`);
    res.end();
  }
}

export async function qaNewChat(req: AuthenticatedRequest, res: Response) {
  const store = loadStore(req);
  const now = new Date().toISOString();
  const id = `conv_${crypto.randomBytes(6).toString('hex')}`;
  store.conversations.unshift({
    id,
    workspace_id: 'default',
    title: 'New Learning Session',
    subject: (req.query.subject as string) || null,
    difficulty: null,
    grade_level: (req.query.grade_level as string) || null,
    language: (req.query.language as string) || 'english',
    created_at: now,
    updated_at: now,
    messages: [],
  });
  saveStore(req, store);
  return res.json({ conversation_id: id, status: 'created', title: 'New Learning Session' });
}

export async function qaListConversations(req: AuthenticatedRequest, res: Response) {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const store = loadStore(req);
  return res.json(
    store.conversations.slice(0, limit).map(({ messages: _m, ...rest }) => rest)
  );
}

export async function qaGetConversation(req: AuthenticatedRequest, res: Response) {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const store = loadStore(req);
  const conv = store.conversations.find((c) => c.id === req.params.conversationId);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });
  return res.json(conv.messages.slice(-limit));
}

export async function qaDeleteConversation(req: AuthenticatedRequest, res: Response) {
  const store = loadStore(req);
  store.conversations = store.conversations.filter((c) => c.id !== req.params.conversationId);
  saveStore(req, store);
  return res.json({ status: 'cleared', conversation_id: req.params.conversationId, success: true });
}

export async function explainConcept(req: AuthenticatedRequest, res: Response) {
  const src = req.method === 'GET' ? req.query : req.body || {};
  const topic = String(src.topic || '').trim();
  const level = src.level ? String(src.level) : null;
  const style = src.style ? String(src.style) : null;
  if (!topic) return res.status(400).json({ error: 'Topic is required' });

  const prompt = [
    `Explain the concept "${topic}" for a student.`,
    level ? `Target level: ${level}` : '',
    style ? `Teaching style: ${style}` : '',
    'Structure clearly with Markdown headings: ### Conceptual Overview, ### Detailed Breakdown, ### Practical Example / Analogy, and ### Key Takeaways.',
    'Use LaTeX math ($...$) where appropriate.',
  ]
    .filter(Boolean)
    .join('\n');

  let explanation: string;
  try {
    const ai = await generateGeminiText({ prompt, temperature: 0.4 });
    explanation = ai.text;
  } catch {
    explanation = `### Conceptual Overview\n**${topic}** is a foundational topic${level ? ` (${level} level)` : ''}.\n\n### Detailed Breakdown\n- Focus on the core definition and why it matters.\n- Connect each step to how problems are solved in exams.\n\n### Practical Example\nApply **${topic}** to a simple real-world scenario before attempting complex numericals.\n\n### Key Takeaways\n- Summarize the main rule in one sentence.\n- Practice 2-3 sample problems to lock it in.`;
  }

  return res.json({ topic, explanation, level, style, adapted: true });
}

export async function summarizeText(req: AuthenticatedRequest, res: Response) {
  const body = req.body || {};
  const text = String(body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Source text is required' });
  const format = String(body.format || 'short');
  const length = String(body.length || 'medium');
  const topic = body.topic ? String(body.topic) : null;
  const includeChecklist = body.include_checklist !== false;
  const includePractice = Boolean(body.include_practice_questions);

  const prompt = [
    `Summarize the following study material strictly from the source text.`,
    `Format: ${format}. Length: ${length}.`,
    topic ? `Focus Topic: ${topic}.` : '',
    includeChecklist ? 'Include a Markdown "## Topic Revision Checklist" section with [ ] checkboxes.' : '',
    includePractice ? 'Include a "## Quick Practice Questions" section with 3 short questions.' : '',
    `\nSource Text:\n${text.slice(0, 10000)}`,
  ]
    .filter(Boolean)
    .join('\n');

  let summary: string;
  try {
    const ai = await generateGeminiText({ prompt, temperature: 0.3 });
    summary = ai.text;
  } catch {
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const count = length === 'short' ? 2 : length === 'detailed' ? 6 : 4;
    const core = sentences.slice(0, count).join(' ');
    summary = `### Summary (${format.replace(/_/g, ' ')})\n${core || text.slice(0, 400)}${
      includeChecklist ? `\n\n### Revision Checklist\n- [ ] Review key definitions\n- [ ] Practice core examples\n- [ ] Self-test main concepts` : ''
    }`;
  }

  return res.json({ summary, format, length, topic });
}

export async function listStaticExams(_req: AuthenticatedRequest, res: Response) {
  const exams = [
    { id: 'calc', title: 'Calculus & Derivatives', subject: 'Mathematics', questions_count: 3 },
    { id: 'phys', title: 'Laws of Motion & Mechanics', subject: 'Physics', questions_count: 3 },
    { id: 'bio', title: 'Cellular Respiration & Photosynthesis', subject: 'Biology', questions_count: 3 },
    { id: 'cs', title: 'Algorithms & Data Structures', subject: 'Computer Science', questions_count: 3 },
    { id: 'chem', title: 'Atomic Structure & Bonding', subject: 'Chemistry', questions_count: 3 },
  ];
  return res.json({ status: 'success', exams, count: exams.length });
}

export async function generateQuiz(req: AuthenticatedRequest, res: Response) {
  const topic = String(req.body?.text || 'General Knowledge').trim() || 'General Knowledge';
  const prompt = `Generate 3 multiple-choice questions on "${topic}". Return ONLY a strict JSON array of 3 objects, each with: "question" (string), "options" (array of 4 strings), and "answer" (exact string matching one of options).`;

  try {
    const ai = await generateGeminiJson<any[]>({ prompt, temperature: 0.4 });
    const list = Array.isArray(ai.data) ? ai.data : [];
    const valid = list.filter((q) => q?.question && Array.isArray(q.options) && q.options.length >= 2 && q.answer);
    if (valid.length > 0) {
      return res.json({ quiz: valid.slice(0, 5) });
    }
  } catch {
    // fallback below
  }

  return res.json({
    quiz: [
      {
        question: `Which statement best describes the core principle of ${topic}?`,
        options: [
          `Understanding the foundational rules and relationships of ${topic}`,
          `Memorizing unrelated dates without context`,
          `Skipping problem-solving practice`,
          `Ignoring definitions and formulas`,
        ],
        answer: `Understanding the foundational rules and relationships of ${topic}`,
      },
      {
        question: `When solving exam questions on ${topic}, what is the most effective first step?`,
        options: [
          'Identify the given values and target concept',
          'Guess an answer immediately',
          'Skip reading the question carefully',
          'Leave out units and steps',
        ],
        answer: 'Identify the given values and target concept',
      },
      {
        question: `How can you verify your answer in ${topic}?`,
        options: [
          'Cross-check each step and test with a simple case',
          'Never review your work',
          'Change units randomly',
          'Ignore edge cases',
        ],
        answer: 'Cross-check each step and test with a simple case',
      },
    ],
  });
}

export async function generateFlashcards(req: AuthenticatedRequest, res: Response) {
  const topic = String(req.body?.topic || '').trim();
  if (!topic) return res.status(400).json({ error: 'Topic is required' });
  const subject = req.body?.subject ? String(req.body.subject) : null;
  const difficulty = req.body?.difficulty ? String(req.body.difficulty) : null;
  const count = Math.min(10, Math.max(1, Number(req.body?.count) || 5));

  const prompt = `Create ${count} high-yield study flashcards for "${topic}"${subject ? ` (${subject})` : ''}${difficulty ? ` at ${difficulty} difficulty` : ''}. Return ONLY a JSON array of objects with: "id" (number 1..${count}), "front" (question/prompt), "back" (concise answer), "hint" (short memory cue).`;

  try {
    const ai = await generateGeminiJson<any>({ prompt, temperature: 0.4 });
    const rawList = Array.isArray(ai.data) ? ai.data : ai.data?.cards || ai.data?.flashcards || [];
    if (Array.isArray(rawList) && rawList.length > 0) {
      const cards = rawList.slice(0, count).map((c: any, idx: number) => ({
        id: idx + 1,
        front: String(c.front || `Key concept ${idx + 1} in ${topic}`),
        back: String(c.back || 'Review definition and example.'),
        hint: c.hint ? String(c.hint) : null,
      }));
      return res.json({ topic, subject, count: cards.length, cards });
    }
  } catch {
    // fallback below
  }

  const cards = Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    front: `${topic} — Core Concept #${idx + 1}`,
    back: `Key principle #${idx + 1} for ${topic}: focus on definition, formula/rule, and a worked example.`,
    hint: `Recall the main idea behind part ${idx + 1}`,
  }));
  return res.json({ topic, subject, count: cards.length, cards });
}

export async function getLearningRecommendations(req: AuthenticatedRequest, res: Response) {
  const src = req.method === 'GET' ? req.query : req.body || {};
  const topic = String(src.topic || '').trim();
  if (!topic) return res.status(400).json({ error: 'Topic is required' });
  const subject = src.subject ? String(src.subject) : null;
  const difficulty = src.difficulty ? String(src.difficulty) : null;
  const goals = src.goals ? String(src.goals) : null;
  const quizResults = Array.isArray(src.quiz_results) ? src.quiz_results : [];

  const weakQuestions = quizResults.filter((r: any) => !r.is_correct);
  const basedOnQuiz = quizResults.length > 0;

  const prompt = [
    `Create an adaptive learning roadmap in Markdown for "${topic}".`,
    subject ? `Subject: ${subject}` : '',
    difficulty ? `Target difficulty: ${difficulty}` : '',
    goals ? `Student goals: ${goals}` : '',
    basedOnQuiz
      ? `Quiz performance: ${quizResults.length - weakQuestions.length}/${quizResults.length} correct. Weak questions: ${weakQuestions.map((w: any) => w.question).join('; ')}`
      : '',
    'Return ONLY a JSON object with keys: "recommendation" (Markdown string), "weak_concepts" (string[]), "next_topics" (string[]), "prerequisites" (string[]), "revision_activities" (string[]).',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const ai = await generateGeminiJson<any>({ prompt, temperature: 0.4 });
    if (ai.data?.recommendation) {
      return res.json({
        topic,
        recommendation: ai.data.recommendation,
        subject,
        difficulty,
        based_on_quiz: basedOnQuiz,
        weak_concepts: ai.data.weak_concepts || null,
        next_topics: ai.data.next_topics || [],
        prerequisites: ai.data.prerequisites || [],
        revision_activities: ai.data.revision_activities || [],
      });
    }
  } catch {
    // fallback below
  }

  return res.json({
    topic,
    recommendation: `### Adaptive Learning Path: ${topic}\n\n1. **Foundation Review:** Revisit core definitions and prerequisites.\n2. **Guided Practice:** Solve 5 progressive problems from easy to exam level.\n3. **Active Recall:** Test yourself with flashcards and a timed mini-quiz.${
      weakQuestions.length > 0 ? `\n\n### Focus Areas from Your Quiz\n- Review the ${weakQuestions.length} missed question(s) before moving forward.` : ''
    }`,
    subject,
    difficulty,
    based_on_quiz: basedOnQuiz,
    weak_concepts: weakQuestions.length > 0 ? [`Core concepts of ${topic}`] : null,
    next_topics: [`Advanced ${topic}`, `${topic} Exam Problems`],
    prerequisites: [`Foundations of ${subject || topic}`],
    revision_activities: ['Solve 5 practice questions', 'Review 5 flashcards', 'Write a 1-page summary'],
  });
}

export async function createStudyPlan(req: AuthenticatedRequest, res: Response) {
  const body = req.body || {};
  const goal = String(body.goal || '').trim();
  const availableTime = String(body.available_time || '1 hour / day').trim();
  const subject = body.subject ? String(body.subject) : null;
  const level = String(body.level || 'beginner');
  const targetDate = body.target_date ? String(body.target_date) : null;
  if (!goal) return res.status(400).json({ error: 'Learning goal is required' });

  const prompt = `Create a structured Markdown study plan for goal "${goal}"${subject ? ` in ${subject}` : ''}. Level: ${level}. Available time: ${availableTime}.${targetDate ? ` Target timeframe: ${targetDate}.` : ''} Include Overview, 4-7 Study Sessions, Progress Checkpoints, and Study Tips.`;

  let plan: string;
  try {
    const ai = await generateGeminiText({ prompt, temperature: 0.4 });
    plan = ai.text;
  } catch {
    plan = `### Study Plan: ${goal}\n- **Level:** ${level}\n- **Schedule:** ${availableTime}\n\n#### Session 1–2: Core Concepts\nRead notes and build a concept map.\n\n#### Session 3–4: Guided Practice\nWork through solved examples and flashcards.\n\n#### Session 5–6: Exam Problems\nAttempt timed practice questions and review mistakes.\n\n#### Session 7: Final Revision\nTake a self-quiz and review weak spots.`;
  }

  return res.json({
    goal,
    subject,
    level,
    available_time: availableTime,
    target_date: targetDate,
    plan,
    disclaimer: 'Saved to your TuitionOS student study workspace.',
  });
}

export async function getProgressDashboard(req: AuthenticatedRequest, res: Response) {
  const store = loadStore(req);
  const totalQuizzes = store.quiz_attempts.length;
  const avgScore =
    totalQuizzes > 0
      ? Math.round((store.quiz_attempts.reduce((s, q) => s + q.score_percentage, 0) / totalQuizzes) * 10) / 10
      : 0;
  const bestScore =
    totalQuizzes > 0 ? Math.max(...store.quiz_attempts.map((q) => q.score_percentage)) : 0;

  const weakQuizzes = store.quiz_attempts.filter((q) => q.score_percentage < 70);
  const recommended_practice = [
    ...weakQuizzes.slice(0, 3).map((q) => ({
      topic: q.topic,
      reason: `Scored ${q.score_percentage}% — revisit key concepts and retry a quiz.`,
      priority: 'high',
      source: 'quiz_review',
    })),
    ...store.learning_activities.slice(0, 2).map((a) => ({
      topic: a.topic,
      reason: `Continue building mastery after your recent ${a.activity_type.replace(/_/g, ' ')}.`,
      priority: 'normal',
      source: 'next_step',
    })),
  ];

  if (recommended_practice.length === 0) {
    recommended_practice.push({
      topic: 'Photosynthesis',
      reason: 'Start with a quick concept explanation or 3-question quiz to build your streak!',
      priority: 'normal',
      source: 'prerequisite',
    });
  }

  return res.json({
    mode: 'TuitionOS Student Workspace',
    workspace_mode: 'TuitionOS Student Workspace',
    total_quizzes: totalQuizzes,
    total_quiz_attempts: totalQuizzes,
    average_quiz_score: avgScore,
    avg_score_percentage: avgScore,
    best_quiz_score: bestScore,
    best_score_percentage: bestScore,
    total_activities: store.learning_activities.length,
    completed_topics_count: new Set(store.learning_activities.map((a) => a.topic)).size,
    recent_quizzes: store.quiz_attempts.slice(0, 5),
    recent_quiz_attempts: store.quiz_attempts.slice(0, 5),
    recent_activities: store.learning_activities.slice(0, 8),
    active_study_plans: store.study_plans.slice(0, 5),
    recommended_practice,
    recommendations: recommended_practice,
    disclaimer: 'Progress is persisted per student in your TuitionOS workspace.',
  });
}

export async function recordQuizAttempt(req: AuthenticatedRequest, res: Response) {
  const body = req.body || {};
  const topic = String(body.topic || '').trim();
  const totalQ = Math.max(1, Number(body.total_questions) || 1);
  const correct = Math.min(totalQ, Math.max(0, Number(body.correct_answers) || 0));
  if (!topic) return res.status(400).json({ error: 'Topic is required' });

  const store = loadStore(req);
  const now = new Date().toISOString();
  const scorePct = Math.round((correct / totalQ) * 1000) / 10;

  const attempt: QuizAttemptRecord = {
    id: store.nextId++,
    topic,
    subject: body.subject || null,
    difficulty: body.difficulty || null,
    total_questions: totalQ,
    correct_answers: correct,
    score_percentage: scorePct,
    details: Array.isArray(body.details) ? body.details : [],
    created_at: now,
  };
  store.quiz_attempts.unshift(attempt);
  store.learning_activities.unshift({
    id: store.nextId++,
    activity_type: 'quiz',
    topic,
    subject: attempt.subject,
    difficulty: attempt.difficulty,
    status: 'completed',
    notes: `Scored ${correct}/${totalQ} (${scorePct}%)`,
    created_at: now,
    completed_at: now,
  });
  saveStore(req, store);
  return res.status(201).json(attempt);
}

export async function recordLearningActivity(req: AuthenticatedRequest, res: Response) {
  const body = req.body || {};
  const topic = String(body.topic || '').trim();
  const activityType = String(body.activity_type || 'explanation');
  if (!topic) return res.status(400).json({ error: 'Topic is required' });

  const store = loadStore(req);
  const now = new Date().toISOString();
  const act: LearningActivityRecord = {
    id: store.nextId++,
    activity_type: activityType,
    topic,
    subject: body.subject || null,
    difficulty: body.difficulty || null,
    status: body.status === 'in_progress' ? 'in_progress' : 'completed',
    notes: body.notes || null,
    created_at: now,
    completed_at: body.status === 'in_progress' ? null : now,
  };
  store.learning_activities.unshift(act);
  saveStore(req, store);
  return res.status(201).json(act);
}

export async function createStudyPlanRecord(req: AuthenticatedRequest, res: Response) {
  const body = req.body || {};
  const goal = String(body.goal || '').trim();
  if (!goal) return res.status(400).json({ error: 'Goal is required' });

  const store = loadStore(req);
  const now = new Date().toISOString();
  const totalSessions = Math.min(50, Math.max(1, Number(body.total_sessions) || 7));
  const plan: StudyPlanRecord = {
    id: store.nextId++,
    goal,
    subject: body.subject || null,
    level: String(body.level || 'beginner'),
    available_time: String(body.available_time || '1 hour / day'),
    target_date: body.target_date || null,
    total_sessions: totalSessions,
    completed_sessions: 0,
    progress_percentage: 0,
    status: 'active',
    plan_content: body.plan_content || null,
    created_at: now,
    updated_at: now,
  };
  store.study_plans.unshift(plan);
  store.learning_activities.unshift({
    id: store.nextId++,
    activity_type: 'study_plan',
    topic: goal,
    subject: plan.subject,
    difficulty: plan.level,
    status: 'in_progress',
    notes: `${plan.available_time} (${totalSessions} sessions)`,
    created_at: now,
    completed_at: null,
  });
  saveStore(req, store);
  return res.status(201).json(plan);
}

export async function updateStudyPlanRecord(req: AuthenticatedRequest, res: Response) {
  const planId = Number(req.params.planId);
  const store = loadStore(req);
  const plan = store.study_plans.find((p) => p.id === planId);
  if (!plan) return res.status(404).json({ error: 'Study plan not found' });

  if (req.body?.completed_sessions !== undefined) {
    plan.completed_sessions = Math.min(plan.total_sessions, Math.max(0, Number(req.body.completed_sessions)));
    plan.progress_percentage = Math.round((plan.completed_sessions / plan.total_sessions) * 100);
    if (!req.body?.status && plan.completed_sessions >= plan.total_sessions) {
      plan.status = 'completed';
    }
  }
  if (req.body?.status) {
    plan.status = req.body.status;
  }
  plan.updated_at = new Date().toISOString();
  saveStore(req, store);
  return res.json(plan);
}

export async function resetProgress(req: AuthenticatedRequest, res: Response) {
  const store = loadStore(req);
  store.quiz_attempts = [];
  store.learning_activities = [];
  store.study_plans = [];
  saveStore(req, store);
  return res.json({
    status: 'success',
    cleared: true,
    message: 'Student AI progress reset successfully.',
  });
}
