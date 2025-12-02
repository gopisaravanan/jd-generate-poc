/**
 * Created by AI Assistant (Senior Dev Mode)
 * File: conversationHandler.js
 * Description: Handles conversational flow for JD creation with completion tracking
 */

import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables before creating OpenAI client
dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Field weights for completion calculation
const FIELD_WEIGHTS = {
  jobTitle: 20,
  responsibilities: 15,
  requiredSkills: 15,
  experience: 12,
  education: 10,
  location: 10,
  salary: 10,
  benefits: 8
};

// Field order for questioning
const FIELD_ORDER = [
  'jobTitle',
  'responsibilities',
  'requiredSkills',
  'experience',
  'education',
  'location',
  'salary',
  'benefits'
];

/**
 * Calculates completion percentage based on collected fields
 * @param {Object} collectedData - Data collected so far
 * @returns {number} Completion percentage (0-100)
 */
export function calculateCompletion(collectedData) {
  let totalWeight = 0;
  let collectedWeight = 0;

  for (const [field, weight] of Object.entries(FIELD_WEIGHTS)) {
    totalWeight += weight;
    
    if (isFieldCollected(field, collectedData)) {
      collectedWeight += weight;
    }
  }

  return Math.round((collectedWeight / totalWeight) * 100);
}

/**
 * Checks if a field has been collected
 * @param {string} field - Field name
 * @param {Object} collectedData - Collected data
 * @returns {boolean}
 */
function isFieldCollected(field, collectedData) {
  const value = collectedData[field];
  
  if (!value) return false;
  
  if (Array.isArray(value)) {
    return value.length > 0 && value.some(item => item.trim() !== '');
  }
  
  return value.trim() !== '';
}

/**
 * Gets the checklist status for all fields
 * @param {Object} collectedData - Collected data
 * @returns {Object} Checklist status
 */
export function getChecklistStatus(collectedData) {
  const checklist = {};
  
  for (const field of FIELD_ORDER) {
    checklist[field] = isFieldCollected(field, collectedData);
  }
  
  return checklist;
}

/**
 * Determines the next question to ask based on collected data
 * @param {Object} collectedData - Data collected so far
 * @param {Array} conversationHistory - Previous conversation messages
 * @returns {Promise<Object>} Next question and updated data
 */
export async function getNextQuestion(collectedData, conversationHistory = []) {
  // Find the first uncollected field
  const nextField = FIELD_ORDER.find(field => !isFieldCollected(field, collectedData));
  
  if (!nextField) {
    return {
      question: null,
      field: null,
      completion: 100,
      suggestions: []
    };
  }

  // Generate contextual question using LLM
  const question = await generateContextualQuestion(nextField, collectedData, conversationHistory);
  
  // Generate suggestions for the field
  const suggestions = await generateSuggestions(nextField, collectedData);
  
  return {
    question,
    field: nextField,
    completion: calculateCompletion(collectedData),
    suggestions
  };
}

/**
 * Generates a contextual question for a field using LLM
 * @param {string} field - Field to ask about
 * @param {Object} collectedData - Already collected data
 * @param {Array} conversationHistory - Conversation history
 * @returns {Promise<string>} Generated question
 */
async function generateContextualQuestion(field, collectedData, conversationHistory) {
  const fieldQuestions = {
    jobTitle: "Hi! Let's create a job posting together. What position are you hiring for?",
    responsibilities: "Great! What are the main responsibilities for this role?",
    requiredSkills: "What skills and qualifications are required for this position?",
    experience: "How many years of experience are you looking for?",
    education: "What level of education is required?",
    location: "Where is this position located?",
    salary: "What's the salary range for this role?",
    benefits: "What benefits or perks does this position offer?"
  };

  // Use simple predefined questions for POC, can be enhanced with LLM later
  if (fieldQuestions[field]) {
    return fieldQuestions[field];
  }

  // Fallback: generate with LLM if needed
  try {
    const context = buildContextForQuestion(field, collectedData);
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a friendly HR assistant helping to create job descriptions. Ask one clear, conversational question at a time.'
        },
        {
          role: 'user',
          content: `Based on this context: ${context}\n\nAsk a natural, friendly question about: ${field}`
        }
      ],
      temperature: 0.7,
      max_tokens: 100
    });

    return completion.choices[0].message.content.trim();
  } catch (error) {
    // Fallback to predefined question
    return fieldQuestions[field] || `Tell me about ${field}`;
  }
}

/**
 * Builds context string for question generation
 * @param {string} field - Current field
 * @param {Object} collectedData - Collected data
 * @returns {string} Context string
 */
function buildContextForQuestion(field, collectedData) {
  const context = [];
  
  if (collectedData.jobTitle) {
    context.push(`Job Title: ${collectedData.jobTitle}`);
  }
  
  return context.join(', ') || 'Starting a new job description';
}

/**
 * Generates contextual suggestions for a field based on collected data
 * 
 * Uses OpenAI LLM to automatically generate role-specific suggestions.
 * For example, "React Developer" will automatically get suggestions like:
 * TypeScript, Redux, Tailwind CSS, Next.js, etc.
 * 
 * The LLM handles all role detection and suggestion generation automatically.
 * Fallback suggestions are only used if the API call fails.
 * 
 * @param {string} field - Field to generate suggestions for
 * @param {Object} collectedData - Collected data so far (includes jobTitle for context)
 * @returns {Promise<Array<string>>} Array of suggestions
 */
async function generateSuggestions(field, collectedData) {
  // Fields that support multiple selections (arrays)
  const multiSelectFields = ['responsibilities', 'requiredSkills', 'benefits'];
  const isMultiSelect = multiSelectFields.includes(field);
  
  // Don't generate suggestions for job title (first question)
  if (field === 'jobTitle') {
    return [];
  }

  try {
    const jobTitle = collectedData.jobTitle || '';
    const context = buildSuggestionContext(field, collectedData);
    
    // LLM automatically generates role-specific suggestions based on jobTitle
    const prompt = buildSuggestionPrompt(field, jobTitle, context, isMultiSelect);
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: field === 'requiredSkills' 
            ? 'You are an expert HR assistant specializing in technical recruitment. Generate popular, commonly-used technical skills and tools that are specifically relevant to the given job role. Focus on industry-standard technologies, popular frameworks, and complementary tools that are frequently mentioned together in job postings. Return a JSON object with a "suggestions" array containing strings.'
            : 'You are a helpful HR assistant. Generate relevant, practical suggestions that recruiters can quickly select. Return a JSON object with a "suggestions" array containing strings.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: field === 'requiredSkills' ? 400 : 300,
      response_format: { type: 'json_object' }
    });

    try {
      const response = JSON.parse(completion.choices[0].message.content);
      const suggestions = response.suggestions || [];
      
      // Ensure we return an array of strings, filter out empty values
      return Array.isArray(suggestions) 
        ? suggestions.filter(s => typeof s === 'string' && s.trim().length > 0)
        : [];
    } catch (parseError) {
      console.error('Error parsing suggestions JSON:', parseError);
      return getFallbackSuggestions(field, collectedData);
    }
  } catch (error) {
    console.error('Error generating suggestions:', error);
    // Return fallback suggestions
    return getFallbackSuggestions(field, collectedData);
  }
}

/**
 * Builds context for suggestion generation
 * @param {string} field - Current field
 * @param {Object} collectedData - Collected data
 * @returns {string} Context string
 */
function buildSuggestionContext(field, collectedData) {
  const context = [];
  
  if (collectedData.jobTitle) {
    context.push(`Job Title: ${collectedData.jobTitle}`);
  }
  if (collectedData.department) {
    context.push(`Department: ${collectedData.department}`);
  }
  if (collectedData.responsibilities && collectedData.responsibilities.length > 0) {
    context.push(`Responsibilities: ${collectedData.responsibilities.join(', ')}`);
  }
  
  return context.join('; ') || '';
}

/**
 * Builds prompt for suggestion generation
 * @param {string} field - Field to generate suggestions for
 * @param {string} jobTitle - Job title
 * @param {string} context - Additional context
 * @param {boolean} isMultiSelect - Whether field supports multiple selections
 * @returns {string} Formatted prompt
 */
function buildSuggestionPrompt(field, jobTitle, context, isMultiSelect) {
  const fieldPrompts = {
    responsibilities: `Generate 5-6 common responsibilities for a ${jobTitle} position in India. Make them specific and actionable, relevant to the Indian job market.`,
    requiredSkills: `Generate 8-10 popular and commonly required technical skills for a ${jobTitle} position in India. Focus on:
- Popular technologies, frameworks, and tools commonly used with this role
- Industry-standard skills that are frequently mentioned in job postings for this position
- Both core technologies and complementary/ecosystem tools
- Include both technical skills (programming languages, frameworks, libraries, tools) and essential soft skills

For example, if the role is "React Developer", suggest popular React ecosystem skills like: TypeScript, Tailwind CSS, Redux, Context API, Next.js, React Router, Jest, React Testing Library, etc.

Make suggestions specific, practical, and commonly used in the Indian job market for this exact role.`,
    experience: `Generate 4-5 common experience level options for a ${jobTitle} position in India (e.g., "0-1 years", "1-3 years", "3-5 years", "5+ years", etc.)`,
    education: `Generate 4-5 common education requirements for a ${jobTitle} position in India (e.g., "Bachelor's degree in Computer Science/Engineering", "B.Tech/B.E. in relevant field", "Master's degree preferred", "Diploma in relevant field", etc.)`,
    location: `Generate 5-6 common location options for India (e.g., "Remote", "Bangalore, Karnataka", "Mumbai, Maharashtra", "Hyderabad, Telangana", "Delhi NCR", "Pune, Maharashtra", "Chennai, Tamil Nadu", "Hybrid", etc.)`,
    salary: `Generate 4-5 common salary range options for a ${jobTitle} position in India. Use Indian Rupees (INR) format. Examples: "₹5 LPA - ₹8 LPA" (LPA = Lakhs Per Annum), "₹8 LPA - ₹12 LPA", "₹12 LPA - ₹18 LPA", etc. For senior positions, you can use ranges like "₹20 LPA - ₹30 LPA" or "₹30 LPA+".`,
    benefits: `Generate 6-8 common benefits and perks for a ${jobTitle} position in India (e.g., "Health insurance", "Provident Fund (PF)", "Gratuity", "Medical insurance for family", "Work from home", "Flexible working hours", "Performance bonus", "Stock options", "Learning and development opportunities", etc.)`
  };

  let prompt = fieldPrompts[field] || `Generate 5-6 relevant suggestions for ${field} in the Indian context`;
  
  if (context) {
    prompt += `\n\nContext: ${context}`;
  }
  
  prompt += `\n\nReturn a JSON object with a "suggestions" array containing the suggestions as strings. All suggestions should be relevant to the Indian job market and use Indian terminology where appropriate.`;
  
  return prompt;
}

/**
 * Returns fallback suggestions if LLM generation fails
 * 
 * NOTE: This is only used as a last resort when:
 * - OpenAI API is unavailable/down
 * - API key is invalid/missing
 * - Network errors occur
 * - JSON parsing fails
 * 
 * The LLM (via generateSuggestions) handles all role-specific suggestions automatically.
 * These fallbacks are generic and should rarely be used in production.
 * 
 * @param {string} field - Field name
 * @param {Object} collectedData - Collected data (not used for fallbacks, kept for API consistency)
 * @returns {Array<string>} Generic fallback suggestions
 */
function getFallbackSuggestions(field, collectedData) {
  // Generic fallback suggestions - LLM handles role-specific suggestions
  const fallbacks = {
    responsibilities: [
      'Develop and maintain software applications',
      'Collaborate with cross-functional teams',
      'Write clean, maintainable code',
      'Participate in code reviews',
      'Troubleshoot and debug applications',
      'Work with Indian and global teams'
    ],
    requiredSkills: [
      'Strong problem-solving skills',
      'Excellent communication skills (English)',
      'Team collaboration',
      'Attention to detail',
      'Time management',
      'Ability to work in fast-paced environment',
      'Git version control',
      'Agile/Scrum methodology'
    ],
    experience: [
      '0-1 years (Fresher)',
      '1-3 years',
      '3-5 years',
      '5-8 years',
      '8+ years'
    ],
    education: [
      "B.Tech/B.E. in Computer Science/IT",
      "B.Tech/B.E. in related field",
      "M.Tech/M.E. preferred",
      "Bachelor's degree in Computer Science",
      "Diploma in relevant field",
      "Relevant certifications"
    ],
    location: [
      'Remote',
      'Hybrid',
      'Bangalore, Karnataka',
      'Mumbai, Maharashtra',
      'Delhi NCR',
      'Hyderabad, Telangana',
      'Pune, Maharashtra',
      'Chennai, Tamil Nadu'
    ],
    salary: [
      '₹3 LPA - ₹6 LPA',
      '₹6 LPA - ₹10 LPA',
      '₹10 LPA - ₹15 LPA',
      '₹15 LPA - ₹25 LPA',
      '₹25 LPA+',
      'Competitive salary as per industry standards'
    ],
    benefits: [
      'Health insurance',
      'Provident Fund (PF)',
      'Gratuity',
      'Medical insurance for family',
      'Work from home',
      'Flexible working hours',
      'Performance bonus',
      'Stock options',
      'Learning and development opportunities',
      'Meal vouchers',
      'Transportation allowance'
    ]
  };

  return fallbacks[field] || [];
}

/**
 * Processes user response and updates collected data
 * @param {string} field - Field being answered
 * @param {string} response - User's response
 * @param {Object} collectedData - Current collected data
 * @returns {Object} Updated collected data and completion
 */
export function processResponse(field, response, collectedData) {
  const updatedData = { ...collectedData };
  
  // Handle array fields (multi-select)
  if (field === 'responsibilities' || field === 'requiredSkills' || field === 'benefits') {
    if (!updatedData[field]) {
      updatedData[field] = [];
    }
    // Split by newlines or commas, or add as single item
    const items = response.split(/[,\n]/).map(item => item.trim()).filter(item => item);
    if (items.length > 0) {
      // Add new items, avoiding duplicates
      const existing = updatedData[field] || [];
      const newItems = items.filter(item => !existing.includes(item));
      updatedData[field] = [...existing, ...newItems];
    }
  } else {
    // Single value fields
    updatedData[field] = response.trim();
  }
  
  const completion = calculateCompletion(updatedData);
  
  return {
    collectedData: updatedData,
    completion
  };
}

/**
 * Generates final job description from collected data
 * @param {Object} collectedData - All collected job data
 * @returns {Promise<string>} Generated job description
 */
export async function generateFinalJD(collectedData) {
  const prompt = buildJDGenerationPrompt(collectedData);
  
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a professional HR specialist and technical writer. Generate comprehensive, well-structured job descriptions that are clear, professional, and include all necessary sections.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    return completion.choices[0].message.content.trim();
  } catch (error) {
    if (error.code === 'api_key_not_set' || error.code === 'invalid_api_key') {
      throw new Error('OpenAI API key is not configured. Please set OPENAI_API_KEY in your .env file');
    }
    throw error;
  }
}

/**
 * Builds prompt for final JD generation
 * @param {Object} data - Collected job data
 * @returns {string} Formatted prompt
 */
function buildJDGenerationPrompt(data) {
  let prompt = `Generate a professional, comprehensive job description based on the following information:\n\n`;
  
  if (data.jobTitle) {
    prompt += `**Job Title:** ${data.jobTitle}\n`;
  }
  
  if (data.location) {
    prompt += `**Location:** ${data.location}\n`;
  }
  
  if (data.experience) {
    prompt += `**Experience Required:** ${data.experience}\n`;
  }
  
  if (data.education) {
    prompt += `**Education:** ${data.education}\n`;
  }
  
  if (data.salary) {
    prompt += `**Salary:** ${data.salary} (INR)\n`;
  }
  
  if (data.responsibilities && data.responsibilities.length > 0) {
    prompt += `\n**Responsibilities:**\n`;
    data.responsibilities.forEach((resp, idx) => {
      prompt += `${idx + 1}. ${resp}\n`;
    });
  }
  
  if (data.requiredSkills && data.requiredSkills.length > 0) {
    prompt += `\n**Required Skills:**\n`;
    data.requiredSkills.forEach((skill, idx) => {
      prompt += `${idx + 1}. ${skill}\n`;
    });
  }
  
  if (data.benefits && data.benefits.length > 0) {
    prompt += `\n**Benefits:**\n`;
    data.benefits.forEach((benefit, idx) => {
      prompt += `${idx + 1}. ${benefit}\n`;
    });
  }
  
  prompt += `\nPlease generate a complete job description for the Indian job market that includes:\n`;
  prompt += `1. A compelling job overview/summary\n`;
  prompt += `2. Detailed responsibilities (expand on the provided ones)\n`;
  prompt += `3. Required qualifications and skills\n`;
  prompt += `4. Preferred qualifications (if applicable)\n`;
  prompt += `5. Education and experience requirements (use Indian terminology like B.Tech, M.Tech, etc.)\n`;
  prompt += `6. Location and work arrangement details\n`;
  prompt += `7. Compensation and benefits information (use INR format, mention benefits like PF, Gratuity, etc.)\n`;
  prompt += `\nMake it professional, clear, and engaging. Format it with proper sections, headings, and bullet points. Use Indian English and terminology appropriate for the Indian job market.`;
  
  return prompt;
}

