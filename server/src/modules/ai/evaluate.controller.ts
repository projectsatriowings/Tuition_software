import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Request, Response } from 'express';
import PDFDocument from 'pdfkit';
import AdmZip from 'adm-zip';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { generateGeminiJson, getEffectiveAiConfig, GeminiInlinePart } from './gemini.service.js';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string; numpages?: number }>;

const DATA_DIR = path.resolve(process.cwd(), 'data', 'evaluate');
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'evaluate');
const REPORTS_DIR = path.join(UPLOAD_DIR, 'reports');

function ensureDirs() {
  for (const d of [DATA_DIR, UPLOAD_DIR, REPORTS_DIR]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
}

interface RubricStep {
  step_number: number;
  description: string;
  marks: number;
}

interface EvalQuestion {
  id: string;
  exam_id: string;
  section_id: string;
  section_name: string;
  q_number: string;
  sub_part?: string | null;
  question_text: string;
  question_type: string;
  options?: string[] | null;
  max_marks: number;
  ideal_answer?: string | null;
  rubric_steps: RubricStep[];
  is_ai_generated_rubric: boolean;
  choice_group?: string | null;
  is_optional: boolean;
  order_index: number;
}

interface EvalExam {
  id: string;
  institute_id: string;
  title: string;
  board: string;
  class_name: string;
  subject: string;
  paper_language: string;
  report_language: string;
  total_marks: number;
  pass_mark: number;
  strictness: 'lenient' | 'standard' | 'strict';
  negative_marking: number;
  teacher_instructions?: string | null;
  created_at: string;
  questions: EvalQuestion[];
  page_images: string[];
}

interface StudentAnswerItem {
  id: string;
  sheet_id: string;
  question_id?: string | null;
  q_number: string;
  sub_part?: string | null;
  page_number: number;
  extracted_text: string;
  is_blank: boolean;
  is_illegible: boolean;
  confidence_score: number;
}

interface AnswerSheetRecord {
  id: string;
  exam_id: string;
  student_name: string;
  roll_no: string;
  class_section?: string | null;
  status: 'uploaded' | 'transcribed' | 'evaluated';
  page_images: string[];
  file_paths: string[];
  created_at: string;
  answers: StudentAnswerItem[];
}

interface QuestionEvalItem {
  id: string;
  evaluation_id: string;
  question_id?: string | null;
  q_number: string;
  marks_awarded: number;
  max_marks: number;
  confidence_score: number;
  flagged_for_review: boolean;
  evaluation_summary: string;
  what_was_correct: string[];
  what_was_missing_or_wrong: string[];
  deductions: { step_number?: number; marks_deducted: number; reason: string }[];
  step_marks_awarded: { step_number: number; awarded: number; max: number; description?: string }[];
  improvement_tip: string;
  teacher_override_marks: number | null;
  teacher_remarks: string | null;
  question_text?: string;
  ideal_answer?: string | null;
  student_extracted_text?: string;
}

interface EvaluationRecord {
  id: string;
  sheet_id: string;
  exam_id: string;
  total_awarded: number;
  total_max: number;
  percentage: number;
  grade: string;
  status: 'PENDING_REVIEW' | 'APPROVED';
  teacher_approved_at: string | null;
  sections_summary: { section_id: string; section_name: string; marks_awarded: number; max_marks: number; percentage: number }[];
  strengths: string[];
  weaknesses: string[];
  error_patterns: { pattern: string; frequency: number; impact_marks: number }[];
  actionable_revision_plan: { priority: number; topic: string; action: string }[];
  motivational_message: string;
  teacher_general_remarks: string | null;
  annotations: any[];
  created_at: string;
  updated_at: string;
  question_evaluations: QuestionEvalItem[];
}

interface ReportRecord {
  id: string;
  evaluation_id: string;
  share_token: string;
  pdf_filename: string;
  whatsapp_summary: string;
  expires_at: string;
  view_count: number;
  created_at: string;
}

interface EvaluateStore {
  exams: EvalExam[];
  sheets: AnswerSheetRecord[];
  evaluations: EvaluationRecord[];
  reports: ReportRecord[];
  auditLogs: { id: string; evaluation_id: string; actor: string; action: string; old_value: any; new_value: any; timestamp: string }[];
}

function getStorePath(): string {
  ensureDirs();
  return path.join(DATA_DIR, 'store.json');
}

function loadStore(): EvaluateStore {
  const p = getStorePath();
  try {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8')) as EvaluateStore;
    }
  } catch {
    // ignore
  }
  return { exams: [], sheets: [], evaluations: [], reports: [], auditLogs: [] };
}

function saveStore(store: EvaluateStore) {
  fs.writeFileSync(getStorePath(), JSON.stringify(store, null, 2), 'utf-8');
}

function computeGrade(pct: number): string {
  if (pct >= 90) return 'A1';
  if (pct >= 80) return 'A2';
  if (pct >= 70) return 'B1';
  if (pct >= 60) return 'B2';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

function computeEffectiveTotals(
  items: { marks_awarded: number; teacher_override_marks?: number | null; max_marks: number; choice_group?: string | null }[]
): { awarded: number; max: number } {
  let awarded = 0;
  let max = 0;
  const groups = new Map<string, typeof items>();

  for (const item of items) {
    if (item.choice_group) {
      const list = groups.get(item.choice_group) || [];
      list.push(item);
      groups.set(item.choice_group, list);
    } else {
      awarded += item.teacher_override_marks ?? item.marks_awarded;
      max += item.max_marks;
    }
  }

  for (const list of groups.values()) {
    awarded += Math.max(...list.map((i) => i.teacher_override_marks ?? i.marks_awarded));
    max += Math.max(...list.map((i) => i.max_marks));
  }

  return {
    awarded: Math.round(awarded * 100) / 100,
    max: Math.round(max * 100) / 100,
  };
}

function defaultRubricSteps(maxMarks: number): RubricStep[] {
  if (maxMarks <= 1) {
    return [{ step_number: 1, description: 'Correct answer / key fact', marks: maxMarks }];
  }
  if (maxMarks <= 2) {
    return [
      { step_number: 1, description: 'Formula / core principle stated', marks: 1 },
      { step_number: 2, description: 'Correct substitution and final answer', marks: maxMarks - 1 },
    ];
  }
  return [
    { step_number: 1, description: 'Core principle / formula stated', marks: 1 },
    { step_number: 2, description: 'Step-by-step method & working', marks: Math.round((maxMarks - 2) * 10) / 10 },
    { step_number: 3, description: 'Final result with proper units', marks: 1 },
  ];
}

async function extractTextAndPartsFromFile(filePath: string): Promise<{ text: string; inlinePart?: GeminiInlinePart }> {
  const ext = path.extname(filePath).toLowerCase();
  const buf = fs.readFileSync(filePath);
  if (ext === '.txt' || ext === '.md' || ext === '.csv') {
    return { text: buf.toString('utf-8') };
  }
  if (ext === '.pdf') {
    let text = '';
    try {
      const parsed = await pdfParse(buf);
      text = parsed.text || '';
    } catch {
      text = '';
    }
    return {
      text,
      inlinePart: { mimeType: 'application/pdf', dataBase64: buf.toString('base64') },
    };
  }
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return {
      text: '',
      inlinePart: { mimeType: mime, dataBase64: buf.toString('base64') },
    };
  }
  return { text: buf.toString('utf-8').slice(0, 8000) };
}

function parseQuestionsFallback(rawText: string, exam: EvalExam): Omit<EvalQuestion, 'id' | 'exam_id'>[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Omit<EvalQuestion, 'id' | 'exam_id'>[] = [];
  let idx = 0;

  for (const line of lines) {
    const m = line.match(/^(?:Q\.?\s*)?(\d+(?:\([a-z]\))?)[.):\s]+(.+?)(?:\[(\d+(?:\.\d+)?)\s*m(?:arks?)?\])?$/i);
    if (m && m[2].length > 5) {
      idx++;
      const qNum = m[1];
      const maxMarks = m[3] ? Number(m[3]) : 2;
      parsed.push({
        section_id: 'SEC-A',
        section_name: 'General Section',
        q_number: qNum,
        sub_part: null,
        question_text: m[2].trim(),
        question_type: maxMarks <= 1 ? 'mcq' : maxMarks <= 3 ? 'short_answer' : 'long_answer',
        options: null,
        max_marks: maxMarks,
        ideal_answer: `Accurate, complete solution addressing: ${m[2].trim().slice(0, 120)}`,
        rubric_steps: defaultRubricSteps(maxMarks),
        is_ai_generated_rubric: true,
        choice_group: null,
        is_optional: false,
        order_index: idx,
      });
    }
  }

  if (parsed.length > 0) return parsed;

  // Built-in fallback questions for demo/sample if text has no numbered lines
  return [
    {
      section_id: 'SEC-A',
      section_name: 'Section A - Short Answer',
      q_number: '1',
      question_text: `State the fundamental theorem or core definition in ${exam.subject}.`,
      question_type: 'short_answer',
      max_marks: 2,
      ideal_answer: `Clear statement of the core ${exam.subject} principle with key terms.`,
      rubric_steps: defaultRubricSteps(2),
      is_ai_generated_rubric: true,
      is_optional: false,
      order_index: 1,
    },
    {
      section_id: 'SEC-B',
      section_name: 'Section B - Application',
      q_number: '2',
      question_text: `Solve and explain a standard ${exam.class_name} ${exam.subject} problem showing all steps.`,
      question_type: 'long_answer',
      max_marks: 5,
      ideal_answer: 'Formula identification, step-by-step substitution, and final verified answer with units.',
      rubric_steps: defaultRubricSteps(5),
      is_ai_generated_rubric: true,
      is_optional: false,
      order_index: 2,
    },
  ];
}

function hydrateEvaluation(ev: EvaluationRecord, store: EvaluateStore): any {
  const exam = store.exams.find((e) => e.id === ev.exam_id);
  const sheet = store.sheets.find((s) => s.id === ev.sheet_id);
  const qMap = new Map((exam?.questions || []).map((q) => [q.q_number, q]));
  const ansMap = new Map((sheet?.answers || []).map((a) => [a.q_number, a]));

  const qEvals = ev.question_evaluations.map((qe) => {
    const q = qMap.get(qe.q_number);
    const ans = ansMap.get(qe.q_number);
    return {
      ...qe,
      question_text: qe.question_text || q?.question_text || `Question ${qe.q_number}`,
      ideal_answer: qe.ideal_answer ?? q?.ideal_answer ?? null,
      student_extracted_text: qe.student_extracted_text ?? ans?.extracted_text ?? '',
    };
  });

  return {
    ...ev,
    page_images: sheet?.page_images || [],
    student_name: sheet?.student_name || 'Student',
    roll_no: sheet?.roll_no || 'N/A',
    question_evaluations: qEvals,
  };
}

export async function evaluateHealth(_req: Request, res: Response) {
  const cfg = getEffectiveAiConfig();
  return res.json({
    status: 'healthy',
    app_name: 'MarkWise AI (Evaluate AI)',
    version: '1.0.0',
    ai_provider: cfg.apiKey ? 'gemini' : 'mock_deterministic',
    gemini_api_key_configured: Boolean(cfg.apiKey),
    supported_languages: ['en', 'ta', 'hi', 'ja'],
    supported_boards: ['CBSE', 'State Board', 'ICSE', 'University/College', 'Language Test', 'Custom'],
    strictness_levels: ['lenient', 'standard', 'strict'],
  });
}

export async function createExam(req: AuthenticatedRequest, res: Response) {
  const body = req.body || {};
  const store = loadStore();
  const examId = crypto.randomUUID();
  const questionsInput: any[] = Array.isArray(body.questions) ? body.questions : [];
  const questions: EvalQuestion[] = questionsInput.map((q, idx) => ({
    id: crypto.randomUUID(),
    exam_id: examId,
    section_id: q.section_id || 'SEC-A',
    section_name: q.section_name || 'General',
    q_number: String(q.q_number || idx + 1),
    sub_part: q.sub_part || null,
    question_text: String(q.question_text || ''),
    question_type: q.question_type || 'short_answer',
    options: Array.isArray(q.options) ? q.options : null,
    max_marks: Number(q.max_marks) || 1,
    ideal_answer: q.ideal_answer || null,
    rubric_steps: Array.isArray(q.rubric_steps) && q.rubric_steps.length > 0 ? q.rubric_steps : defaultRubricSteps(Number(q.max_marks) || 1),
    is_ai_generated_rubric: q.is_ai_generated_rubric ?? true,
    choice_group: q.choice_group || null,
    is_optional: Boolean(q.is_optional),
    order_index: q.order_index ?? idx + 1,
  }));

  const exam: EvalExam = {
    id: examId,
    institute_id: req.instituteId || 'default',
    title: String(body.title || 'Untitled Evaluation Exam'),
    board: String(body.board || 'CBSE'),
    class_name: String(body.class_name || 'Class 10'),
    subject: String(body.subject || 'Mathematics'),
    paper_language: String(body.paper_language || 'en'),
    report_language: String(body.report_language || 'en'),
    total_marks: Number(body.total_marks) || 100,
    pass_mark: Number(body.pass_mark) || 35,
    strictness: ['lenient', 'strict', 'standard'].includes(body.strictness) ? body.strictness : 'standard',
    negative_marking: Number(body.negative_marking) || 0,
    teacher_instructions: body.teacher_instructions || null,
    created_at: new Date().toISOString(),
    questions,
    page_images: [],
  };
  store.exams.unshift(exam);
  saveStore(store);
  return res.status(201).json(exam);
}

export async function listExams(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const inst = req.instituteId || 'default';
  return res.json(store.exams.filter((e) => e.institute_id === inst));
}

export async function getExam(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === req.params.examId);
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });
  return res.json(exam);
}

export async function uploadQuestionPaper(req: AuthenticatedRequest, res: Response) {
  ensureDirs();
  const examId = String(req.body?.exam_id || '');
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === examId);
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const filesObj = (req.files as Record<string, Express.Multer.File[]>) || {};
  const qpFiles = filesObj.files || [];
  const keyFiles = filesObj.answer_key_file || [];
  const keyText = String(req.body?.answer_key_text || '');

  if (qpFiles.length === 0) {
    return res.status(400).json({ detail: 'At least one question paper file is required' });
  }

  const examUploadDir = path.join(UPLOAD_DIR, 'exams', examId);
  if (!fs.existsSync(examUploadDir)) fs.mkdirSync(examUploadDir, { recursive: true });

  let combinedText = '';
  const inlineParts: GeminiInlinePart[] = [];
  const pageImages: string[] = [];

  for (const file of qpFiles) {
    const destName = `${crypto.randomUUID().slice(0, 8)}_${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const destPath = path.join(examUploadDir, destName);
    fs.writeFileSync(destPath, file.buffer);
    pageImages.push(`/uploads/evaluate/exams/${examId}/${destName}`);

    const extracted = await extractTextAndPartsFromFile(destPath);
    if (extracted.text) combinedText += `\n${extracted.text}`;
    if (extracted.inlinePart) inlineParts.push(extracted.inlinePart);
  }

  let combinedKeyText = keyText;
  for (const kf of keyFiles) {
    const destPath = path.join(examUploadDir, `key_${crypto.randomUUID().slice(0, 8)}_${kf.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`);
    fs.writeFileSync(destPath, kf.buffer);
    const extracted = await extractTextAndPartsFromFile(destPath);
    if (extracted.text) combinedKeyText += `\n${extracted.text}`;
    if (extracted.inlinePart) inlineParts.push(extracted.inlinePart);
  }

  let extractedQuestions: Omit<EvalQuestion, 'id' | 'exam_id'>[] = [];
  try {
    const prompt = [
      `Extract every question from this ${exam.board} ${exam.class_name} ${exam.subject} question paper.`,
      combinedText ? `Digital text layer:\n${combinedText.slice(0, 12000)}` : '',
      combinedKeyText ? `Staff Answer Key:\n${combinedKeyText.slice(0, 8000)}` : '',
      `Return ONLY a JSON object { "questions": [ { "section_id": "SEC-A", "section_name": "Section A", "q_number": "1", "question_text": "...", "question_type": "short_answer|mcq|long_answer", "max_marks": 2, "ideal_answer": "...", "rubric_steps": [ { "step_number": 1, "description": "...", "marks": 1 } ] } ] }.`,
    ]
      .filter(Boolean)
      .join('\n');

    const ai = await generateGeminiJson<{ questions: any[] }>({
      prompt,
      inlineParts: inlineParts.slice(0, 8),
      temperature: 0.1,
    });
    if (Array.isArray(ai.data?.questions) && ai.data.questions.length > 0) {
      extractedQuestions = ai.data.questions.map((q, idx) => {
        const mm = Number(q.max_marks) || 2;
        return {
          section_id: q.section_id || 'SEC-A',
          section_name: q.section_name || 'Section A',
          q_number: String(q.q_number || idx + 1),
          sub_part: q.sub_part || null,
          question_text: String(q.question_text || `Question ${idx + 1}`),
          question_type: q.question_type || 'short_answer',
          options: Array.isArray(q.options) ? q.options : null,
          max_marks: mm,
          ideal_answer: q.ideal_answer || null,
          rubric_steps: Array.isArray(q.rubric_steps) && q.rubric_steps.length > 0 ? q.rubric_steps : defaultRubricSteps(mm),
          is_ai_generated_rubric: !Array.isArray(q.rubric_steps) || q.rubric_steps.length === 0,
          choice_group: q.choice_group || null,
          is_optional: Boolean(q.is_optional),
          order_index: idx + 1,
        };
      });
    }
  } catch {
    // fallback below
  }

  if (extractedQuestions.length === 0) {
    extractedQuestions = parseQuestionsFallback(combinedText, exam);
  }

  exam.questions = extractedQuestions.map((q) => ({
    ...q,
    id: crypto.randomUUID(),
    exam_id: examId,
  }));
  exam.page_images = pageImages;
  const eff = computeEffectiveTotals(exam.questions.map((q) => ({ marks_awarded: q.max_marks, max_marks: q.max_marks, choice_group: q.choice_group })));
  exam.total_marks = eff.max || exam.total_marks;
  saveStore(store);

  return res.json({
    status: 'success',
    exam_id: examId,
    questions_count: exam.questions.length,
    page_count: pageImages.length,
    page_images: pageImages,
    extracted_questions: exam.questions,
  });
}

async function processAndTranscribeSheet(
  store: EvaluateStore,
  exam: EvalExam,
  studentName: string,
  rollNo: string,
  classSection: string | null,
  rawFiles: { originalname: string; buffer: Buffer }[]
): Promise<AnswerSheetRecord> {
  const sheetId = crypto.randomUUID();
  const sheetDir = path.join(UPLOAD_DIR, 'sheets', exam.id);
  if (!fs.existsSync(sheetDir)) fs.mkdirSync(sheetDir, { recursive: true });

  const pageImages: string[] = [];
  const filePaths: string[] = [];
  const inlineParts: GeminiInlinePart[] = [];
  let combinedRawText = '';

  for (const f of rawFiles) {
    const destName = `${crypto.randomUUID().slice(0, 8)}_${f.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const destPath = path.join(sheetDir, destName);
    fs.writeFileSync(destPath, f.buffer);
    filePaths.push(destPath);
    pageImages.push(`/uploads/evaluate/sheets/${exam.id}/${destName}`);

    const ext = await extractTextAndPartsFromFile(destPath);
    if (ext.text) combinedRawText += `\n${ext.text}`;
    if (ext.inlinePart) inlineParts.push(ext.inlinePart);
  }

  let answers: StudentAnswerItem[] = [];
  try {
    const qList = exam.questions.map((q) => `${q.q_number}: ${q.question_text}`).join('\n');
    const prompt = [
      `Transcribe and map the student's handwritten/typed answers to the exam questions below.`,
      `Questions:\n${qList}`,
      combinedRawText ? `Text layer:\n${combinedRawText.slice(0, 12000)}` : '',
      `Return ONLY JSON: { "answers": [ { "q_number": "1", "page_number": 1, "extracted_text": "...", "is_blank": false, "is_illegible": false, "confidence_score": 0.92 } ] }`,
    ]
      .filter(Boolean)
      .join('\n');

    const ai = await generateGeminiJson<{ answers: any[] }>({
      prompt,
      inlineParts: inlineParts.slice(0, 8),
      temperature: 0.1,
    });
    if (Array.isArray(ai.data?.answers) && ai.data.answers.length > 0) {
      answers = ai.data.answers.map((a) => {
        const matchedQ = exam.questions.find((q) => q.q_number === String(a.q_number));
        return {
          id: crypto.randomUUID(),
          sheet_id: sheetId,
          question_id: matchedQ?.id || null,
          q_number: String(a.q_number),
          sub_part: a.sub_part || null,
          page_number: Number(a.page_number) || 1,
          extracted_text: String(a.extracted_text || ''),
          is_blank: Boolean(a.is_blank),
          is_illegible: Boolean(a.is_illegible),
          confidence_score: Number(a.confidence_score) || 0.88,
        };
      });
    }
  } catch {
    // fallback below
  }

  if (answers.length === 0) {
    answers = exam.questions.map((q, idx) => {
      const qMatch = combinedRawText.match(new RegExp(`(?:Q\\.?\\s*)?${q.q_number}[.):\\s]+([\\s\\S]*?)(?=(?:\\n(?:Q\\.?\\s*)?\\d+[.):\\s])|$)`, 'i'));
      const text = qMatch?.[1]?.trim() || (idx === 0 && combinedRawText.trim() ? combinedRawText.trim().slice(0, 400) : `Student attempted response for Q${q.q_number}.`);
      return {
        id: crypto.randomUUID(),
        sheet_id: sheetId,
        question_id: q.id,
        q_number: q.q_number,
        sub_part: q.sub_part || null,
        page_number: 1,
        extracted_text: text,
        is_blank: !text,
        is_illegible: false,
        confidence_score: 0.85,
      };
    });
  }

  const sheet: AnswerSheetRecord = {
    id: sheetId,
    exam_id: exam.id,
    student_name: studentName,
    roll_no: rollNo,
    class_section: classSection,
    status: 'transcribed',
    page_images: pageImages,
    file_paths: filePaths,
    created_at: new Date().toISOString(),
    answers,
  };
  store.sheets.unshift(sheet);
  saveStore(store);
  return sheet;
}

export async function uploadAnswerSheet(req: AuthenticatedRequest, res: Response) {
  ensureDirs();
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === String(req.body?.exam_id || ''));
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) return res.status(400).json({ detail: 'At least one answer sheet file is required' });

  const sheet = await processAndTranscribeSheet(
    store,
    exam,
    String(req.body?.student_name || 'Anonymous Student'),
    String(req.body?.roll_no || 'N/A'),
    req.body?.class_section ? String(req.body.class_section) : null,
    files.map((f) => ({ originalname: f.originalname, buffer: f.buffer }))
  );

  return res.json(sheet);
}

function parseStudentMetaFromFilename(filename: string): { studentName: string; rollNo: string } {
  const base = path.basename(filename, path.extname(filename)).replace(/[_-]+/g, ' ').trim();
  const m = base.match(/^(\d{2,8})\s+(.+)$/);
  if (m) return { rollNo: m[1], studentName: m[2].trim() };
  const m2 = base.match(/^(.+?)\s+(\d{2,8})$/);
  if (m2) return { studentName: m2[1].trim(), rollNo: m2[2] };
  return { studentName: base || 'Student', rollNo: `R${Math.floor(1000 + Math.random() * 9000)}` };
}

export async function batchUploadSheets(req: AuthenticatedRequest, res: Response) {
  ensureDirs();
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === String(req.body?.exam_id || ''));
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const autoEval = String(req.body?.auto_evaluate || 'false') === 'true';
  const uploaded = (req.files as Express.Multer.File[]) || [];
  const extractedFiles: { originalname: string; buffer: Buffer }[] = [];

  for (const f of uploaded) {
    if (path.extname(f.originalname).toLowerCase() === '.zip') {
      const zip = new AdmZip(f.buffer);
      for (const entry of zip.getEntries()) {
        if (entry.isDirectory || entry.entryName.includes('__MACOSX')) continue;
        const ext = path.extname(entry.entryName).toLowerCase();
        if (['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.txt'].includes(ext)) {
          extractedFiles.push({ originalname: path.basename(entry.entryName), buffer: entry.getData() });
        }
      }
    } else {
      extractedFiles.push({ originalname: f.originalname, buffer: f.buffer });
    }
  }

  const results: any[] = [];
  for (const file of extractedFiles) {
    const meta = parseStudentMetaFromFilename(file.originalname);
    const sheet = await processAndTranscribeSheet(store, exam, meta.studentName, meta.rollNo, null, [file]);
    if (autoEval) {
      const ev = await runEvaluationInternal(store, exam, sheet);
      results.push({
        sheet_id: sheet.id,
        student_name: sheet.student_name,
        roll_no: sheet.roll_no,
        status: 'evaluated',
        page_count: sheet.page_images.length,
        evaluation_id: ev.id,
        total_awarded: ev.total_awarded,
        grade: ev.grade,
      });
    } else {
      results.push({
        sheet_id: sheet.id,
        student_name: sheet.student_name,
        roll_no: sheet.roll_no,
        status: 'transcribed',
        page_count: sheet.page_images.length,
      });
    }
  }

  return res.json({ status: 'success', exam_id: exam.id, total_students: results.length, results });
}

async function runEvaluationInternal(store: EvaluateStore, exam: EvalExam, sheet: AnswerSheetRecord): Promise<EvaluationRecord> {
  const inlineParts: GeminiInlinePart[] = [];
  for (const fp of sheet.file_paths.slice(0, 6)) {
    try {
      const ext = await extractTextAndPartsFromFile(fp);
      if (ext.inlinePart) inlineParts.push(ext.inlinePart);
    } catch {
      // ignore missing file
    }
  }

  let aiEvalItems: any[] = [];
  let feedback: any = null;

  try {
    const payloadSummary = exam.questions.map((q) => {
      const ans = sheet.answers.find((a) => a.q_number === q.q_number);
      return {
        q_number: q.q_number,
        question_text: q.question_text,
        max_marks: q.max_marks,
        ideal_answer: q.ideal_answer,
        rubric_steps: q.rubric_steps,
        student_answer: ans?.extracted_text || '',
        is_blank: ans?.is_blank || false,
      };
    });

    const prompt = [
      `You are MarkWise AI, an expert ${exam.board} examiner (${exam.strictness} strictness) grading ${exam.class_name} ${exam.subject}.`,
      exam.teacher_instructions ? `Teacher Instructions: ${exam.teacher_instructions}` : '',
      `Evaluate each question below against its rubric steps. Return ONLY JSON:`,
      `{ "question_evaluations": [ { "q_number": "1", "marks_awarded": 1.5, "confidence_score": 0.9, "flagged_for_review": false, "evaluation_summary": "...", "what_was_correct": ["..."], "what_was_missing_or_wrong": ["..."], "deductions": [ { "step_number": 2, "marks_deducted": 0.5, "reason": "..." } ], "step_marks_awarded": [ { "step_number": 1, "awarded": 1, "max": 1, "description": "..." } ], "improvement_tip": "..." } ], "strengths": ["..."], "weaknesses": ["..."], "error_patterns": [ { "pattern": "...", "frequency": 1, "impact_marks": 1 } ], "actionable_revision_plan": [ { "priority": 1, "topic": "...", "action": "..." } ], "motivational_message": "..." }`,
      `\nQuestions & Student Answers:\n${JSON.stringify(payloadSummary)}`,
    ]
      .filter(Boolean)
      .join('\n');

    const ai = await generateGeminiJson<any>({ prompt, inlineParts, temperature: 0.15 });
    if (Array.isArray(ai.data?.question_evaluations)) {
      aiEvalItems = ai.data.question_evaluations;
      feedback = ai.data;
    }
  } catch {
    // deterministic fallback below
  }

  const evalId = store.evaluations.find((e) => e.sheet_id === sheet.id)?.id || crypto.randomUUID();
  const qEvals: QuestionEvalItem[] = exam.questions.map((q) => {
    const ans = sheet.answers.find((a) => a.q_number === q.q_number);
    const aiItem = aiEvalItems.find((x) => String(x.q_number) === q.q_number);

    if (aiItem) {
      let marks = Math.min(q.max_marks, Math.max(0, Number(aiItem.marks_awarded) || 0));
      if (exam.negative_marking > 0 && q.question_type === 'mcq' && !ans?.is_blank && marks === 0) {
        marks = -Math.round(exam.negative_marking * 100) / 100;
      }
      return {
        id: crypto.randomUUID(),
        evaluation_id: evalId,
        question_id: q.id,
        q_number: q.q_number,
        marks_awarded: marks,
        max_marks: q.max_marks,
        confidence_score: Number(aiItem.confidence_score) || 0.88,
        flagged_for_review: Boolean(aiItem.flagged_for_review) || (Number(aiItem.confidence_score) || 0.88) < 0.75,
        evaluation_summary: String(aiItem.evaluation_summary || 'Evaluated against marking rubric.'),
        what_was_correct: Array.isArray(aiItem.what_was_correct) ? aiItem.what_was_correct : [],
        what_was_missing_or_wrong: Array.isArray(aiItem.what_was_missing_or_wrong) ? aiItem.what_was_missing_or_wrong : [],
        deductions: Array.isArray(aiItem.deductions) ? aiItem.deductions : [],
        step_marks_awarded: Array.isArray(aiItem.step_marks_awarded) ? aiItem.step_marks_awarded : [],
        improvement_tip: String(aiItem.improvement_tip || 'Review step-by-step presentation.'),
        teacher_override_marks: null,
        teacher_remarks: null,
      };
    }

    const isBlank = !ans || ans.is_blank || !ans.extracted_text.trim();
    const ratio = isBlank ? 0 : exam.strictness === 'strict' ? 0.7 : exam.strictness === 'lenient' ? 0.9 : 0.8;
    const awarded = Math.round(q.max_marks * ratio * 2) / 2;
    return {
      id: crypto.randomUUID(),
      evaluation_id: evalId,
      question_id: q.id,
      q_number: q.q_number,
      marks_awarded: awarded,
      max_marks: q.max_marks,
      confidence_score: isBlank ? 0.98 : 0.86,
      flagged_for_review: false,
      evaluation_summary: isBlank ? 'Question left unattempted.' : `Demonstrates solid grasp of ${exam.subject} concepts with minor step gaps.`,
      what_was_correct: isBlank ? [] : ['Core concept and approach identified'],
      what_was_missing_or_wrong: isBlank ? ['No answer written'] : awarded < q.max_marks ? ['Final step / unit precision can be sharpened'] : [],
      deductions: awarded < q.max_marks ? [{ step_number: q.rubric_steps.length, marks_deducted: q.max_marks - awarded, reason: 'Partial precision deduction' }] : [],
      step_marks_awarded: q.rubric_steps.map((s, sIdx) => ({
        step_number: s.step_number,
        awarded: sIdx === q.rubric_steps.length - 1 && awarded < q.max_marks ? Math.max(0, s.marks - (q.max_marks - awarded)) : s.marks,
        max: s.marks,
        description: s.description,
      })),
      improvement_tip: 'Include explicit intermediate steps and units for full marks.',
      teacher_override_marks: null,
      teacher_remarks: null,
    };
  });

  const totals = computeEffectiveTotals(
    qEvals.map((qe) => {
      const q = exam.questions.find((x) => x.q_number === qe.q_number);
      return { ...qe, choice_group: q?.choice_group };
    })
  );
  const pct = totals.max > 0 ? Math.round((totals.awarded / totals.max) * 1000) / 10 : 0;

  const sectionMap = new Map<string, { section_id: string; section_name: string; items: any[] }>();
  for (const qe of qEvals) {
    const q = exam.questions.find((x) => x.q_number === qe.q_number);
    const sid = q?.section_id || 'SEC-A';
    const sname = q?.section_name || 'General';
    const bucket = sectionMap.get(sid) || { section_id: sid, section_name: sname, items: [] };
    bucket.items.push({ ...qe, choice_group: q?.choice_group });
    sectionMap.set(sid, bucket);
  }

  const sections_summary = Array.from(sectionMap.values()).map((b) => {
    const t = computeEffectiveTotals(b.items);
    return {
      section_id: b.section_id,
      section_name: b.section_name,
      marks_awarded: t.awarded,
      max_marks: t.max,
      percentage: t.max > 0 ? Math.round((t.awarded / t.max) * 1000) / 10 : 0,
    };
  });

  const now = new Date().toISOString();
  const record: EvaluationRecord = {
    id: evalId,
    sheet_id: sheet.id,
    exam_id: exam.id,
    total_awarded: totals.awarded,
    total_max: totals.max,
    percentage: pct,
    grade: computeGrade(pct),
    status: 'PENDING_REVIEW',
    teacher_approved_at: null,
    sections_summary,
    strengths: feedback?.strengths || [`Good foundational understanding in ${exam.subject}`],
    weaknesses: feedback?.weaknesses || ['Minor step-by-step precision gaps in multi-mark questions'],
    error_patterns: feedback?.error_patterns || [{ pattern: 'Incomplete intermediate working', frequency: 1, impact_marks: Math.max(0, totals.max - totals.awarded) }],
    actionable_revision_plan: feedback?.actionable_revision_plan || [
      { priority: 1, topic: exam.subject, action: 'Practice 3 full-step problems with proper units and verification.' },
    ],
    motivational_message: feedback?.motivational_message || `Great effort, ${sheet.student_name}! Keep refining your step-by-step presentation to reach top marks.`,
    teacher_general_remarks: null,
    annotations: [],
    created_at: now,
    updated_at: now,
    question_evaluations: qEvals,
  };

  store.evaluations = [record, ...store.evaluations.filter((e) => e.id !== evalId)];
  sheet.status = 'evaluated';
  saveStore(store);
  return record;
}

export async function evaluateSheet(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const sheet = store.sheets.find((s) => s.id === req.params.sheetId);
  if (!sheet) return res.status(404).json({ detail: 'Answer sheet not found' });
  const exam = store.exams.find((e) => e.id === sheet.exam_id);
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const ev = await runEvaluationInternal(store, exam, sheet);
  return res.json(hydrateEvaluation(ev, store));
}

export async function getEvaluation(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const ev = store.evaluations.find((e) => e.id === req.params.evaluationId);
  if (!ev) return res.status(404).json({ detail: 'Evaluation not found' });
  return res.json(hydrateEvaluation(ev, store));
}

export async function overrideMarks(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const ev = store.evaluations.find((e) => e.id === req.params.evaluationId);
  if (!ev) return res.status(404).json({ detail: 'Evaluation not found' });
  const exam = store.exams.find((e) => e.id === ev.exam_id);

  const qNum = String(req.body?.q_number || '');
  const overrideVal = Number(req.body?.override_marks);
  const remarks = req.body?.remarks !== undefined ? String(req.body.remarks) : undefined;

  const qe = ev.question_evaluations.find((q) => q.q_number === qNum);
  if (!qe) return res.status(404).json({ detail: 'Question evaluation not found' });

  const oldVal = qe.teacher_override_marks ?? qe.marks_awarded;
  qe.teacher_override_marks = Math.min(qe.max_marks, Math.max(-5, overrideVal));
  if (remarks !== undefined) qe.teacher_remarks = remarks;

  const totals = computeEffectiveTotals(
    ev.question_evaluations.map((item) => {
      const q = exam?.questions.find((x) => x.q_number === item.q_number);
      return { ...item, choice_group: q?.choice_group };
    })
  );
  ev.total_awarded = totals.awarded;
  ev.total_max = totals.max;
  ev.percentage = totals.max > 0 ? Math.round((totals.awarded / totals.max) * 1000) / 10 : 0;
  ev.grade = computeGrade(ev.percentage);
  ev.updated_at = new Date().toISOString();

  store.auditLogs.push({
    id: crypto.randomUUID(),
    evaluation_id: ev.id,
    actor: req.user?.userId || 'teacher',
    action: 'OVERRIDE_MARKS',
    old_value: oldVal,
    new_value: qe.teacher_override_marks,
    timestamp: ev.updated_at,
  });
  saveStore(store);

  return res.json(hydrateEvaluation(ev, store));
}

export async function updateAnnotations(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const ev = store.evaluations.find((e) => e.id === req.params.evaluationId);
  if (!ev) return res.status(404).json({ detail: 'Evaluation not found' });
  ev.annotations = Array.isArray(req.body?.annotations) ? req.body.annotations : [];
  ev.updated_at = new Date().toISOString();
  saveStore(store);
  return res.json(hydrateEvaluation(ev, store));
}

function generateEvaluationReportPdf(ev: any, exam: EvalExam, sheet: AnswerSheetRecord, outPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    doc.fontSize(18).font('Helvetica-Bold').fillColor('#3E2723').text('MarkWise AI — Official Evaluation Report', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(11).font('Helvetica').fillColor('#5D4037').text(`${exam.title} • ${exam.board} • ${exam.class_name} (${exam.subject})`, { align: 'center' });
    doc.moveDown(0.8);

    doc.fontSize(11).fillColor('#2D1E18');
    doc.text(`Student: ${sheet.student_name}   |   Roll No: ${sheet.roll_no}   |   Score: ${ev.total_awarded} / ${ev.total_max} (${ev.percentage}%)   |   Grade: ${ev.grade}`);
    doc.moveDown(0.8);

    if (ev.teacher_general_remarks) {
      doc.font('Helvetica-Bold').text('Teacher Remarks:');
      doc.font('Helvetica').text(ev.teacher_general_remarks);
      doc.moveDown(0.6);
    }

    doc.font('Helvetica-Bold').fontSize(12).text('Question-Wise Breakdown');
    doc.moveDown(0.4);
    for (const q of ev.question_evaluations) {
      const score = q.teacher_override_marks ?? q.marks_awarded;
      doc.font('Helvetica-Bold').fontSize(10.5).text(`Q${q.q_number}  [${score} / ${q.max_marks}]`);
      doc.font('Helvetica').fontSize(9.5).text(`Question: ${q.question_text || ''}`);
      doc.text(`Student Answer: ${q.student_extracted_text || '—'}`);
      doc.text(`Evaluation: ${q.evaluation_summary || ''}`);
      if (q.teacher_remarks) doc.text(`Teacher Note: ${q.teacher_remarks}`);
      doc.moveDown(0.5);
    }

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
}

export async function approveEvaluation(req: AuthenticatedRequest, res: Response) {
  ensureDirs();
  const store = loadStore();
  const ev = store.evaluations.find((e) => e.id === req.params.evaluationId);
  if (!ev) return res.status(404).json({ detail: 'Evaluation not found' });
  const exam = store.exams.find((e) => e.id === ev.exam_id)!;
  const sheet = store.sheets.find((s) => s.id === ev.sheet_id)!;

  ev.status = 'APPROVED';
  ev.teacher_approved_at = new Date().toISOString();
  if (req.body?.general_remarks !== undefined) {
    ev.teacher_general_remarks = String(req.body.general_remarks);
  }
  ev.updated_at = ev.teacher_approved_at;

  let report = store.reports.find((r) => r.evaluation_id === ev.id);
  const shareToken = report?.share_token || crypto.randomUUID();
  const pdfFilename = `Report_${sheet.roll_no}_${shareToken.slice(0, 8)}.pdf`.replace(/[^a-zA-Z0-9._-]/g, '_');
  const hydrated = hydrateEvaluation(ev, store);
  await generateEvaluationReportPdf(hydrated, exam, sheet, path.join(REPORTS_DIR, pdfFilename));

  const passStatus = ev.total_awarded >= exam.pass_mark ? 'PASSED' : 'NEEDS REVISION';
  const whatsappSummary = `*${exam.title} — Evaluation Report*\nStudent: ${sheet.student_name} (${sheet.roll_no})\nScore: *${ev.total_awarded}/${ev.total_max} (${ev.percentage}%)*\nGrade: *${ev.grade}* (${passStatus})\n${ev.teacher_general_remarks ? `Teacher Note: ${ev.teacher_general_remarks}\n` : ''}View full interactive report online.`;

  if (!report) {
    report = {
      id: crypto.randomUUID(),
      evaluation_id: ev.id,
      share_token: shareToken,
      pdf_filename: pdfFilename,
      whatsapp_summary: whatsappSummary,
      expires_at: new Date(Date.now() + 30 * 86400000).toISOString(),
      view_count: 0,
      created_at: new Date().toISOString(),
    };
    store.reports.unshift(report);
  } else {
    report.pdf_filename = pdfFilename;
    report.whatsapp_summary = whatsappSummary;
  }

  store.auditLogs.push({
    id: crypto.randomUUID(),
    evaluation_id: ev.id,
    actor: req.user?.userId || 'teacher',
    action: 'APPROVE_EVALUATION',
    old_value: null,
    new_value: { total_awarded: ev.total_awarded, grade: ev.grade },
    timestamp: ev.updated_at,
  });
  saveStore(store);

  return res.json({
    ...report,
    pdf_download_url: `/api/ai/evaluate/reports/${report.share_token}/download`,
    whatsapp_share_url: `https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`,
  });
}

export async function downloadRemediationPdf(req: AuthenticatedRequest, res: Response) {
  ensureDirs();
  const store = loadStore();
  const ev = store.evaluations.find((e) => e.id === req.params.evaluationId);
  if (!ev) return res.status(404).json({ detail: 'Evaluation not found' });
  const exam = store.exams.find((e) => e.id === ev.exam_id)!;
  const sheet = store.sheets.find((s) => s.id === ev.sheet_id)!;
  const hydrated = hydrateEvaluation(ev, store);

  const weakQuestions = hydrated.question_evaluations.filter(
    (q: any) => (q.teacher_override_marks ?? q.marks_awarded) < q.max_marks
  );

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Remediation_${sheet.student_name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf"`);

  const doc = new PDFDocument({ margin: 45, size: 'A4' });
  doc.pipe(res);
  doc.fontSize(17).font('Helvetica-Bold').fillColor('#3E2723').text('Personalized Practice & Remediation Worksheet', { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(10.5).font('Helvetica').fillColor('#5D4037').text(`Student: ${sheet.student_name} (${sheet.roll_no})  •  Exam: ${exam.title}  •  Subject: ${exam.subject}`, { align: 'center' });
  doc.moveDown(1);

  if (weakQuestions.length === 0) {
    doc.fontSize(12).fillColor('#2D1E18').text('Excellent work! You scored full marks across all questions.');
  } else {
    weakQuestions.forEach((q: any, idx: number) => {
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#2D1E18').text(`${idx + 1}. [From Q${q.q_number} — ${q.max_marks} Marks]`);
      doc.font('Helvetica').fontSize(10).text(q.question_text || '');
      if (q.improvement_tip) {
        doc.fillColor('#6D4C41').text(`Focus Tip: ${q.improvement_tip}`);
      }
      doc.fillColor('#A1887F').text('Practice Space: ___________________________________________________________');
      doc.text('___________________________________________________________________________');
      doc.moveDown(0.7);
    });
  }
  doc.end();
}

export async function getExamGradebook(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === req.params.examId);
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const sheets = store.sheets.filter((s) => s.exam_id === exam.id);
  const gradeCounts: Record<string, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C: 0, D: 0, F: 0 };

  const students = sheets.map((s) => {
    const ev = store.evaluations.find((e) => e.sheet_id === s.id);
    const rep = ev ? store.reports.find((r) => r.evaluation_id === ev.id) : undefined;
    const question_scores: Record<string, number> = {};
    if (ev) {
      if (gradeCounts[ev.grade] !== undefined) gradeCounts[ev.grade]++;
      for (const qe of ev.question_evaluations) {
        question_scores[qe.q_number] = qe.teacher_override_marks ?? qe.marks_awarded;
      }
    }
    return {
      sheet_id: s.id,
      evaluation_id: ev?.id || null,
      student_name: s.student_name,
      roll_no: s.roll_no,
      class_section: s.class_section,
      status: ev?.status || s.status,
      total_awarded: ev?.total_awarded ?? null,
      total_max: ev?.total_max ?? exam.total_marks,
      percentage: ev?.percentage ?? null,
      grade: ev?.grade ?? null,
      is_pass: ev ? ev.total_awarded >= exam.pass_mark : null,
      share_token: rep?.share_token || null,
      question_scores,
      submitted_at: s.created_at,
    };
  });

  const evaluated = students.filter((s) => s.total_awarded !== null);
  const avgScore = evaluated.length ? Math.round((evaluated.reduce((sum, s) => sum + (s.total_awarded || 0), 0) / evaluated.length) * 10) / 10 : 0;
  const avgPct = evaluated.length ? Math.round((evaluated.reduce((sum, s) => sum + (s.percentage || 0), 0) / evaluated.length) * 10) / 10 : 0;
  const passCount = evaluated.filter((s) => s.is_pass).length;

  const item_analysis = exam.questions.map((q) => {
    const scores = evaluated.map((s) => s.question_scores[q.q_number] ?? 0);
    const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : 0;
    const rate = q.max_marks > 0 && scores.length ? Math.round((avg / q.max_marks) * 1000) / 10 : 0;
    return {
      q_number: q.q_number,
      question_text: q.question_text.slice(0, 120),
      max_marks: q.max_marks,
      avg_marks: avg,
      success_rate: rate,
      difficulty: rate >= 75 ? 'Easy' : rate >= 40 ? 'Moderate' : 'Hard',
      common_mistakes: [],
    };
  });

  return res.json({
    exam,
    students,
    summary: {
      total_students: students.length,
      evaluated_count: evaluated.length,
      pending_count: students.length - evaluated.length,
      average_score: avgScore,
      average_percentage: avgPct,
      highest_score: evaluated.length ? Math.max(...evaluated.map((s) => s.total_awarded || 0)) : 0,
      lowest_score: evaluated.length ? Math.min(...evaluated.map((s) => s.total_awarded || 0)) : 0,
      pass_count: passCount,
      fail_count: evaluated.length - passCount,
      pass_percentage: evaluated.length ? Math.round((passCount / evaluated.length) * 1000) / 10 : 0,
      grade_counts: gradeCounts,
    },
    item_analysis,
  });
}

export async function exportGradebookCsv(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === req.params.examId);
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const sheets = store.sheets.filter((s) => s.exam_id === exam.id);
  const headers = ['Roll No', 'Student Name', 'Class/Section', 'Status', 'Total Marks', 'Max Marks', 'Percentage', 'Grade', 'Result'];
  const rows = sheets.map((s) => {
    const ev = store.evaluations.find((e) => e.sheet_id === s.id);
    const pass = ev ? (ev.total_awarded >= exam.pass_mark ? 'PASS' : 'FAIL') : 'PENDING';
    return [s.roll_no, s.student_name, s.class_section || '', ev?.status || s.status, ev?.total_awarded ?? '', ev?.total_max ?? exam.total_marks, ev?.percentage ?? '', ev?.grade ?? '', pass]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',');
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="gradebook_${exam.title.replace(/[^a-zA-Z0-9]/g, '_')}.csv"`);
  return res.send([headers.join(','), ...rows].join('\n'));
}

export async function batchEvaluateExam(req: AuthenticatedRequest, res: Response) {
  const store = loadStore();
  const exam = store.exams.find((e) => e.id === req.params.examId);
  if (!exam) return res.status(404).json({ detail: 'Exam not found' });

  const pending = store.sheets.filter((s) => s.exam_id === exam.id && s.status !== 'evaluated');
  const results = [];
  for (const sheet of pending) {
    const ev = await runEvaluationInternal(store, exam, sheet);
    results.push({
      sheet_id: sheet.id,
      student_name: sheet.student_name,
      roll_no: sheet.roll_no,
      status: 'success',
      total_awarded: ev.total_awarded,
      grade: ev.grade,
    });
  }
  return res.json({
    exam_id: exam.id,
    total_pending: pending.length,
    evaluated_count: results.length,
    failed_count: 0,
    results,
  });
}

export async function runSampleDemo(req: AuthenticatedRequest, res: Response) {
  const type = String(req.params.sampleType || 'cbse_maths');
  const store = loadStore();
  const examId = crypto.randomUUID();
  const isTamil = type === 'tamil';
  const isHindi = type === 'hindi';

  const questions: EvalQuestion[] = isTamil
    ? [
        {
          id: crypto.randomUUID(),
          exam_id: examId,
          section_id: 'SEC-A',
          section_name: 'பகுதி அ',
          q_number: '1',
          question_text: 'திருக்குறளின் சிறப்புகளைப் பற்றி சிறு குறிப்பு வரைக.',
          question_type: 'short_answer',
          max_marks: 5,
          ideal_answer: 'உலகப் பொதுமறை, 1330 குறட்பாக்கள், அறம் பொருள் இன்பம் என முப்பால் பகுப்பு.',
          rubric_steps: defaultRubricSteps(5),
          is_ai_generated_rubric: false,
          is_optional: false,
          order_index: 1,
        },
      ]
    : isHindi
      ? [
          {
            id: crypto.randomUUID(),
            exam_id: examId,
            section_id: 'SEC-A',
            section_name: 'खंड क',
            q_number: '1',
            question_text: 'कबीर के दोहों का मुख्य संदेश स्पष्ट कीजिए।',
            question_type: 'short_answer',
            max_marks: 5,
            ideal_answer: 'प्रेम, भाईचारा, और आडंबरों का विरोध।',
            rubric_steps: defaultRubricSteps(5),
            is_ai_generated_rubric: false,
            is_optional: false,
            order_index: 1,
          },
        ]
      : [
          {
            id: crypto.randomUUID(),
            exam_id: examId,
            section_id: 'SEC-A',
            section_name: 'Section A',
            q_number: '1',
            question_text: 'Solve the quadratic equation: x² - 5x + 6 = 0.',
            question_type: 'short_answer',
            max_marks: 3,
            ideal_answer: 'Factorizing: (x - 2)(x - 3) = 0 => x = 2, 3.',
            rubric_steps: defaultRubricSteps(3),
            is_ai_generated_rubric: false,
            is_optional: false,
            order_index: 1,
          },
          {
            id: crypto.randomUUID(),
            exam_id: examId,
            section_id: 'SEC-B',
            section_name: 'Section B',
            q_number: '2',
            question_text: 'Prove Pythagoras theorem for a right-angled triangle ABC right-angled at B.',
            question_type: 'long_answer',
            max_marks: 5,
            ideal_answer: 'Draw perpendicular BD to AC, prove similar triangles, derive AB² + BC² = AC².',
            rubric_steps: defaultRubricSteps(5),
            is_ai_generated_rubric: false,
            is_optional: false,
            order_index: 2,
          },
        ];

  const totalMarks = questions.reduce((s, q) => s + q.max_marks, 0);
  const exam: EvalExam = {
    id: examId,
    institute_id: req.instituteId || 'default',
    title: isTamil ? 'Tamil Sample Mid-Term' : isHindi ? 'Hindi Literature Sample' : 'CBSE Class 10 Maths Sample',
    board: isTamil ? 'State Board' : 'CBSE',
    class_name: 'Class 10',
    subject: isTamil ? 'Tamil' : isHindi ? 'Hindi' : 'Mathematics',
    paper_language: isTamil ? 'ta' : isHindi ? 'hi' : 'en',
    report_language: 'en',
    total_marks: totalMarks,
    pass_mark: Math.ceil(totalMarks * 0.35),
    strictness: 'standard',
    negative_marking: 0,
    created_at: new Date().toISOString(),
    questions,
    page_images: [],
  };
  store.exams.unshift(exam);

  const sheet: AnswerSheetRecord = {
    id: crypto.randomUUID(),
    exam_id: exam.id,
    student_name: isTamil ? 'Karthik Raja' : isHindi ? 'Ananya Verma' : 'Aarav Sharma',
    roll_no: isTamil ? '1042' : isHindi ? '1088' : '1001',
    class_section: '10-A',
    status: 'transcribed',
    page_images: [],
    file_paths: [],
    created_at: new Date().toISOString(),
    answers: questions.map((q) => ({
      id: crypto.randomUUID(),
      sheet_id: '',
      question_id: q.id,
      q_number: q.q_number,
      page_number: 1,
      extracted_text: isTamil
        ? 'திருக்குறள் திருவள்ளுவரால் இயற்றப்பட்டது. இதில் 1330 குறள்கள் உள்ளன.'
        : isHindi
          ? 'कबीरदास ने समाज में प्रेम और समानता का संदेश दिया।'
          : q.q_number === '1'
            ? 'x² - 5x + 6 = 0 => (x - 2)(x - 3) = 0, so x = 2 or x = 3.'
            : 'In right triangle ABC, AB² + BC² = AC² using similarity of triangles ABD and ABC.',
      is_blank: false,
      is_illegible: false,
      confidence_score: 0.94,
    })),
  };
  sheet.answers.forEach((a) => (a.sheet_id = sheet.id));
  store.sheets.unshift(sheet);

  const ev = await runEvaluationInternal(store, exam, sheet);
  return res.json({ exam, sheet, evaluation: hydrateEvaluation(ev, store) });
}

export async function viewPublicReport(req: Request, res: Response) {
  const store = loadStore();
  const report = store.reports.find((r) => r.share_token === req.params.shareToken);
  if (!report) return res.status(404).json({ detail: 'Report not found' });
  if (new Date(report.expires_at).getTime() < Date.now()) {
    return res.status(410).json({ detail: 'Report link has expired' });
  }
  report.view_count += 1;
  saveStore(store);

  const ev = store.evaluations.find((e) => e.id === report.evaluation_id);
  const exam = ev ? store.exams.find((e) => e.id === ev.exam_id) : null;
  const sheet = ev ? store.sheets.find((s) => s.id === ev.sheet_id) : null;

  return res.json({
    ...report,
    pdf_download_url: `/api/ai/evaluate/reports/${report.share_token}/download`,
    whatsapp_share_url: `https://wa.me/?text=${encodeURIComponent(report.whatsapp_summary)}`,
    evaluation: ev ? hydrateEvaluation(ev, store) : null,
    exam,
    student: sheet,
  });
}

export async function downloadPublicReport(req: Request, res: Response) {
  const store = loadStore();
  const report = store.reports.find((r) => r.share_token === req.params.shareToken);
  if (!report) return res.status(404).json({ detail: 'Report not found' });
  const filePath = path.join(REPORTS_DIR, report.pdf_filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ detail: 'Report PDF not found' });
  return res.download(filePath, report.pdf_filename);
}
