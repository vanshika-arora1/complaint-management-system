const express = require('express');
const { analyzeComplaint } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/ai/analyze
router.post('/analyze', protect, analyzeComplaint);

module.exports = router;
