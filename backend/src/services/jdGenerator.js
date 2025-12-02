/**
 * Created by AI Assistant (Senior Dev Mode)
 * File: jdGenerator.js
 * Description: Core logic for generating job descriptions using LLM
 */

import OpenAI from 'openai';

import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generates a professional job description using LLM
 * @param {Object} jobData - Job information
 * @param {string} jobData.jobTitle - Job title (required)
 * @param {string} [jobData.companyName] - Company name
 * @param {string} [jobData.department] - Department
 * @param {string[]} [jobData.requirements] - Array of requirements
 * @param {string[]} [jobData.responsibilities] - Array of responsibilities
 * @param {string} [jobData.location] - Job location
 * @param {string} [jobData.employmentType] - Employment type (Full-time, Part-time, etc.)
 * @returns {Promise<string>} Generated job description
 */
export async function generateJobDescription(jobData) {
  const {
    jobTitle,
    companyName = '',
    department = '',
    requirements = [],
    responsibilities = [],
    location = '',
    employmentType = ''
  } = jobData;

  // Build the prompt for the LLM
  const prompt = buildPrompt({
    jobTitle,
    companyName,
    department,
    requirements,
    responsibilities,
    location,
    employmentType
  });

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
      max_tokens: 1500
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
 * Builds a structured prompt for job description generation
 * @param {Object} data - Job data
 * @returns {string} Formatted prompt
 */
function buildPrompt(data) {
  let prompt = `Generate a professional job description for the following position:\n\n`;
  
  prompt += `**Job Title:** ${data.jobTitle}\n`;
  
  if (data.companyName) {
    prompt += `**Company:** ${data.companyName}\n`;
  }
  
  if (data.department) {
    prompt += `**Department:** ${data.department}\n`;
  }
  
  if (data.location) {
    prompt += `**Location:** ${data.location}\n`;
  }
  
  if (data.employmentType) {
    prompt += `**Employment Type:** ${data.employmentType}\n`;
  }
  
  if (data.responsibilities && data.responsibilities.length > 0) {
    prompt += `\n**Key Responsibilities:**\n`;
    data.responsibilities.forEach((resp, idx) => {
      prompt += `${idx + 1}. ${resp}\n`;
    });
  }
  
  if (data.requirements && data.requirements.length > 0) {
    prompt += `\n**Requirements:**\n`;
    data.requirements.forEach((req, idx) => {
      prompt += `${idx + 1}. ${req}\n`;
    });
  }
  
  prompt += `\nPlease generate a complete job description that includes:\n`;
  prompt += `1. A compelling job overview/summary\n`;
  prompt += `2. Detailed responsibilities (expand on the provided ones if any)\n`;
  prompt += `3. Required qualifications and skills\n`;
  prompt += `4. Preferred qualifications (if applicable)\n`;
  prompt += `5. Company/role benefits or highlights (if applicable)\n`;
  prompt += `\nMake it professional, clear, and engaging. Format it with proper sections and bullet points.`;
  
  return prompt;
}

