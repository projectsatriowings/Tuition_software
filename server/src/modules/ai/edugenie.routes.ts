import { Router } from 'express';
import { authenticateToken, requireInstituteContext, requireRole } from '../../middleware/auth.js';
import { requireAiModule } from '../institutes/governance.service.js';
import {
  edugenieHealth,
  qaPost,
  qaGet,
  qaStream,
  qaNewChat,
  qaListConversations,
  qaGetConversation,
  qaDeleteConversation,
  explainConcept,
  summarizeText,
  listStaticExams,
  generateQuiz,
  generateFlashcards,
  getLearningRecommendations,
  createStudyPlan,
  getProgressDashboard,
  recordQuizAttempt,
  recordLearningActivity,
  createStudyPlanRecord,
  updateStudyPlanRecord,
  resetProgress,
} from './edugenie.controller.js';

const router = Router();

router.use(authenticateToken);
router.use(requireInstituteContext);
router.use(requireRole('STUDENT', 'STAFF', 'ACADEMIC_ADMIN', 'SUPER_ADMIN'));
router.use(requireAiModule('edugenAi'));

router.get('/health', edugenieHealth);

// Q&A & Conversations
router.get('/qa', qaGet);
router.post('/qa', qaPost);
router.post('/qa/stream', qaStream);
router.post('/qa/new-chat', qaNewChat);
router.get('/qa/conversations', qaListConversations);
router.get('/qa/conversations/:conversationId', qaGetConversation);
router.delete('/qa/conversations/:conversationId', qaDeleteConversation);

// Explain, Summarize, Quiz, Flashcards, Learning Path
router.get('/explain', explainConcept);
router.post('/explain', explainConcept);
router.post('/summarize', summarizeText);
router.get('/exams', listStaticExams);
router.post('/quiz', generateQuiz);
router.post('/flashcards/generate', generateFlashcards);
router.get('/learn/recommendations', getLearningRecommendations);
router.post('/learn/recommendations', getLearningRecommendations);
router.post('/learn/study-plan', createStudyPlan);

// Progress Dashboard
router.get('/progress/dashboard', getProgressDashboard);
router.post('/progress/quizzes', recordQuizAttempt);
router.post('/progress/activities', recordLearningActivity);
router.post('/progress/study-plans', createStudyPlanRecord);
router.patch('/progress/study-plans/:planId', updateStudyPlanRecord);
router.post('/progress/reset', resetProgress);

export default router;
