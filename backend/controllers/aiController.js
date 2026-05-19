const { chatWithFallback } = require('../utils/openRouterClient');
const Complaint = require('../models/Complaint');

/**
 * @desc    Analyze a complaint using AI (priority, department, response, summary)
 * @route   POST /api/ai/analyze
 * @access  Private
 */
const analyzeComplaint = async (req, res, next) => {
  try {
    const { complaintId, title, description, category, location } = req.body;

    if (!description || !title) {
      return res.status(400).json({
        success: false,
        message: 'Complaint title and description are required for AI analysis',
      });
    }

    const prompt = `You are an AI assistant for a government complaint management system. Analyze the following complaint and respond ONLY with valid JSON.

Complaint Details:
- Title: ${title}
- Description: ${description}
- Category: ${category || 'Not specified'}
- Location: ${location || 'Not specified'}

Respond with this exact JSON structure (no markdown, no extra text):
{
  "priority": "Low | Medium | High | Critical",
  "department": "Name of the responsible government department",
  "autoResponse": "A polite, professional acknowledgment message to the complainant (2-3 sentences)",
  "summary": "A concise 1-2 sentence summary of the complaint"
}

Priority guidelines:
- Critical: Life-threatening, safety hazard, major infrastructure failure
- High: Significant inconvenience affecting many people, urgent repair needed
- Medium: Moderate issue, affects daily life but not dangerous
- Low: Minor issue, cosmetic, non-urgent`;

    const messages = [
      {
        role: 'system',
        content:
          'You are an expert complaint analyst for a government system. Always respond with valid JSON only, no markdown code blocks.',
      },
      { role: 'user', content: prompt },
    ];

    const { content, modelUsed } = await chatWithFallback(messages, {
      temperature: 0.3,
      max_tokens: 512,
    });

    // Parse AI response (strip markdown if any)
    let aiResult;
    try {
      const cleaned = content.replace(/```json\n?|\n?```/g, '').trim();
      aiResult = JSON.parse(cleaned);
    } catch (parseError) {
      console.error('Failed to parse AI response:', content);
      // Attempt to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        aiResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('AI returned an invalid response format. Please try again.');
      }
    }

    // Validate required fields
    const required = ['priority', 'department', 'autoResponse', 'summary'];
    for (const field of required) {
      if (!aiResult[field]) {
        aiResult[field] = getDefaultValue(field);
      }
    }

    // If complaintId provided, save AI results to the complaint
    if (complaintId) {
      await Complaint.findByIdAndUpdate(
        complaintId,
        {
          aiPriority: aiResult.priority,
          aiDepartment: aiResult.department,
          aiResponse: aiResult.autoResponse,
          aiSummary: aiResult.summary,
        },
        { new: true }
      );
    }

    res.status(200).json({
      success: true,
      modelUsed,
      data: {
        priority: aiResult.priority,
        department: aiResult.department,
        autoResponse: aiResult.autoResponse,
        summary: aiResult.summary,
      },
    });
  } catch (error) {
    console.error('AI Analysis Error:', error.message);

    if (error.message?.includes('All AI models')) {
      return res.status(503).json({
        success: false,
        message: 'AI service is temporarily unavailable. Please try again later.',
        error: error.message,
      });
    }

    next(error);
  }
};

// Default values if AI parsing fails
const getDefaultValue = (field) => {
  const defaults = {
    priority: 'Medium',
    department: 'General Administration',
    autoResponse:
      'Thank you for submitting your complaint. Our team has received your report and will review it promptly.',
    summary: 'Complaint submitted and is under review.',
  };
  return defaults[field] || 'N/A';
};

module.exports = { analyzeComplaint };
