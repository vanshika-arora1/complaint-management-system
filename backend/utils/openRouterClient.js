const axios = require('axios');

/**
 * OpenRouter multi-model client with automatic fallback.
 * Tries each model in order. On any server-side or network error, moves to the next.
 */

const MODELS = [
  'deepseek/deepseek-v4-flash:free',        // ✅ confirmed working
  'nvidia/nemotron-3-nano-30b-a3b:free',    // ✅ confirmed working
  'liquid/lfm-2.5-1.2b-instruct:free',      // ✅ confirmed working
  'google/gemma-4-31b-it:free',             // fallback (rate limited, retry later)
  'meta-llama/llama-3.3-70b-instruct:free', // fallback (rate limited, retry later)
  'meta-llama/llama-3.2-3b-instruct:free',  // fallback (rate limited, retry later)
];

const BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Sends a chat completion request to OpenRouter with automatic model fallback.
 * @param {Array} messages - Array of {role, content} objects
 * @param {Object} options - Additional options (temperature, max_tokens, etc.)
 * @returns {Promise<{content: string, modelUsed: string}>}
 */
const chatWithFallback = async (messages, options = {}) => {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured in environment variables');
  }

  // Validate key format
  if (!apiKey.startsWith('sk-or-')) {
    throw new Error('Invalid OPENROUTER_API_KEY format. Key should start with sk-or-');
  }

  let lastError = null;

  for (let i = 0; i < MODELS.length; i++) {
    const model = MODELS[i];
    try {
      console.log(`🤖 Trying model: ${model}`);

      const response = await axios.post(
        BASE_URL,
        {
          model,
          messages,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.max_tokens ?? 1024,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5174',
            'X-Title': 'AI Complaint Management System',
          },
          timeout: 30000,
        }
      );

      const content = response.data?.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error(`Empty response from model ${model}`);
      }

      console.log(`✅ Success with model: ${model}`);
      return { content, modelUsed: model };

    } catch (error) {
      const status = error.response?.status;
      const openRouterMsg = error.response?.data?.error?.message
        || error.response?.data?.message
        || error.message;

      console.warn(`⚠️  Model ${model} failed (HTTP ${status || 'N/A'}): ${openRouterMsg}`);

      // Log full error body for debugging
      if (error.response?.data) {
        console.warn(`   OpenRouter response:`, JSON.stringify(error.response.data));
      }

      lastError = error;

      // ONLY stop retrying if OpenRouter says our API KEY itself is invalid (401)
      // Everything else (404 model not found, 429 rate limit, 500, 503, network errors)
      // should fall back to the next model
      const isAuthError = status === 401;

      if (isAuthError) {
        throw new Error(
          `OpenRouter authentication failed. Check your OPENROUTER_API_KEY. (${openRouterMsg})`
        );
      }

      // Fallback to next model
      if (i < MODELS.length - 1) {
        const delay = status === 429 ? 2000 : 500; // wait longer on rate limit
        console.log(`🔄 Falling back to next model in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  // All models exhausted
  const lastMsg = lastError?.response?.data?.error?.message
    || lastError?.response?.data?.message
    || lastError?.message
    || 'Unknown error';

  throw new Error(`All AI models are currently unavailable. Last error: ${lastMsg}`);
};

module.exports = { chatWithFallback, MODELS };

