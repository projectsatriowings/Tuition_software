import { Router } from 'express';
import multer from 'multer';
import { authenticateToken, requireInstituteContext, requireRole } from '../../middleware/auth.js';
import { requireAiModule } from '../institutes/governance.service.js';
import {
  evaluateHealth,
  createExam,
  listExams,
  getExam,
  uploadQuestionPaper,
  uploadAnswerSheet,
  batchUploadSheets,
  evaluateSheet,
  getEvaluation,
  overrideMarks,
  updateAnnotations,
  approveEvaluation,
  downloadRemediationPdf,
  getExamGradebook,
  exportGradebookCsv,
  batchEvaluateExam,
  runSampleDemo,
  viewPublicReport,
  downloadPublicReport,
} from './evaluate.controller.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// Public Student/Parent Report endpoints
router.get('/reports/view/:shareToken', viewPublicReport);
router.get('/reports/:shareToken/download', downloadPublicReport);
router.get('/health', evaluateHealth);

// Authenticated Staff & Admin endpoints
router.use(authenticateToken);
router.use(requireInstituteContext);
router.use(requireRole('STAFF', 'ACADEMIC_ADMIN', 'SUPER_ADMIN'));
router.use(requireAiModule('evaluateAi'));

router.post('/exams', createExam);
router.get('/exams', listExams);
router.get('/exams/:examId', getExam);
router.get('/exams/:examId/gradebook', getExamGradebook);
router.get('/exams/:examId/gradebook/export', exportGradebookCsv);
router.post('/exams/:examId/batch-evaluate', batchEvaluateExam);

router.post(
  '/papers/question-paper/upload',
  upload.fields([
    { name: 'files', maxCount: 15 },
    { name: 'answer_key_file', maxCount: 5 },
  ]),
  uploadQuestionPaper
);
router.post('/papers/answer-sheet/upload', upload.array('files', 15), uploadAnswerSheet);
router.post('/papers/batch-upload', upload.array('files', 30), batchUploadSheets);

router.post('/evaluations/evaluate/:sheetId', evaluateSheet);
router.get('/evaluations/:evaluationId', getEvaluation);
router.post('/evaluations/:evaluationId/override', overrideMarks);
router.put('/evaluations/:evaluationId/annotations', updateAnnotations);
router.post('/evaluations/:evaluationId/approve', approveEvaluation);
router.get('/evaluations/:evaluationId/remediation-pdf', downloadRemediationPdf);

router.post('/samples/:sampleType', runSampleDemo);

export default router;
