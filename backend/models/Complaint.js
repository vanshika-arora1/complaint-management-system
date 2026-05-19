const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Water Supply',
        'Electricity',
        'Sanitation',
        'Roads & Infrastructure',
        'Public Safety',
        'Healthcare',
        'Education',
        'Environment',
        'Other',
      ],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved', 'Rejected'],
      default: 'Pending',
    },
    // AI Analysis fields
    aiPriority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: null,
    },
    aiDepartment: {
      type: String,
      default: null,
    },
    aiResponse: {
      type: String,
      default: null,
    },
    aiSummary: {
      type: String,
      default: null,
    },
    // Reference to the user who submitted
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast location searches
ComplaintSchema.index({ location: 'text', title: 'text', description: 'text' });
ComplaintSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model('Complaint', ComplaintSchema);
