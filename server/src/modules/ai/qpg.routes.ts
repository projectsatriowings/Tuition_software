import { Router } from 'express';
import multer from 'multer';
import { authenticateToken, requireInstituteContext, requireRole } from '../../middleware/auth.js';
import { requireAiModule } from '../institutes/governance.service.js';
import {
  listBoards,
  getAiSettings,
  testAiSettings,
  updateAiSettings,
  updateInstitutionSettings,
  uploadSyllabus,
  listSyllabi,
  getSyllabus,
  updateSyllabusText,
  deleteSyllabus,
  analyzeSyllabus,
  createPaper,
  listPapers,
  getPaper,
  generatePaperQuestions,
  updateQuestion,
  regenerateQuestion,
  deleteQuestion,
  generateAnswerKey,
  runQualityAudit,
  downloadQuestionPaperPdf,
  downloadAnswerKeyPdf,
  createShareLink,
  deletePaper,
  getPublicSharedPaper,
} from './qpg.controller.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// Public share & PDF download endpoints
router.get('/public/share/:token', getPublicSharedPaper);
router.get('/papers/:id/pdf/questions', downloadQuestionPaperPdf);

// Authenticated Staff & Admin endpoints
router.use(authenticateToken);
router.use(requireInstituteContext);
router.use(requireRole('STAFF', 'ACADEMIC_ADMIN', 'SUPER_ADMIN'));
router.use(requireAiModule('questionPaperAi'));

router.get('/boards', listBoards);
router.get('/settings/ai', getAiSettings);
router.post('/settings/ai/test', testAiSettings);
router.put('/settings/ai', updateAiSettings);
router.put('/settings/institution', updateInstitutionSettings);

router.post('/syllabus/upload', upload.array('files', 10), uploadSyllabus);
router.get('/syllabus', listSyllabi);
router.get('/syllabus/:id', getSyllabus);
router.put('/syllabus/:id/text', updateSyllabusText);
router.delete('/syllabus/:id', deleteSyllabus);
router.post('/syllabus/:id/analyze', analyzeSyllabus);

router.post('/papers', createPaper);
router.get('/papers', listPapers);
router.get('/papers/:id', getPaper);
router.post('/papers/:id/generate', generatePaperQuestions);
router.put('/papers/:id/questions/:qId', updateQuestion);
router.post('/papers/:id/questions/:qId/regenerate', regenerateQuestion);
router.delete('/papers/:id/questions/:qId', deleteQuestion);
router.post('/papers/:id/answer-key/generate', generateAnswerKey);
router.post('/papers/:id/audit', runQualityAudit);
router.get('/papers/:id/pdf/answers', downloadAnswerKeyPdf);
router.post('/papers/:id/share', createShareLink);
router.delete('/papers/:id', deletePaper);

export default router;
