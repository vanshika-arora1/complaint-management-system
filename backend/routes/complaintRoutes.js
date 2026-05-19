const express = require('express');
const { body } = require('express-validator');
const {
  addComplaint,
  getAllComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
  searchByLocation,
} = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation for creating a complaint
const complaintValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('title').trim().notEmpty().withMessage('Complaint title is required'),
  body('description')
    .trim()
    .isLength({ min: 10 })
    .withMessage('Description must be at least 10 characters'),
  body('category').notEmpty().withMessage('Category is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
];

// All complaint routes are protected
router.use(protect);

router.get('/search', searchByLocation);            // GET /api/complaints/search?location=xxx
router.get('/', getAllComplaints);                   // GET /api/complaints
router.post('/', complaintValidation, addComplaint); // POST /api/complaints
router.get('/:id', getComplaintById);               // GET /api/complaints/:id
router.put('/:id', updateComplaint);                // PUT /api/complaints/:id
router.delete('/:id', deleteComplaint);             // DELETE /api/complaints/:id

module.exports = router;
