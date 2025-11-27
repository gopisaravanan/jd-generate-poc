/**
 * Created by AI Assistant (Senior Dev Mode)
 * File: server.js
 * Description: Express server for Conversational Job Description Generator API
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  getNextQuestion,
  processResponse,
  calculateCompletion,
  getChecklistStatus,
  generateFinalJD
} from './services/conversationHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'JD Generator API is running' });
});

// Start conversation - get first question
app.post('/api/conversation/start', async (req, res) => {
  try {
    const result = await getNextQuestion({});
    
    res.json({
      success: true,
      question: result.question,
      field: result.field,
      completion: result.completion,
      suggestions: result.suggestions || [],
      checklist: getChecklistStatus({})
    });
  } catch (error) {
    console.error('Error starting conversation:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to start conversation'
    });
  }
});

// Submit response and get next question
app.post('/api/conversation/respond', async (req, res) => {
  try {
    const { field, response, collectedData } = req.body;

    if (!field || !response) {
      return res.status(400).json({ error: 'Field and response are required' });
    }

    // Process the response
    const { collectedData: updatedData, completion } = processResponse(
      field,
      response,
      collectedData || {}
    );

    // Get next question
    const nextQuestion = await getNextQuestion(updatedData);

    res.json({
      success: true,
      question: nextQuestion.question,
      field: nextQuestion.field,
      completion: completion,
      suggestions: nextQuestion.suggestions || [],
      checklist: getChecklistStatus(updatedData),
      collectedData: updatedData
    });
  } catch (error) {
    console.error('Error processing response:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to process response'
    });
  }
});

// Generate final job description
app.post('/api/conversation/generate', async (req, res) => {
  try {
    const { collectedData } = req.body;

    if (!collectedData) {
      return res.status(400).json({ error: 'Collected data is required' });
    }

    const completion = calculateCompletion(collectedData);
    
    if (completion < 80) {
      return res.status(400).json({
        error: `Need ${80 - completion}% more information to generate`,
        completion
      });
    }

    const jobDescription = await generateFinalJD(collectedData);

    res.json({
      success: true,
      jobDescription,
      completion: 100
    });
  } catch (error) {
    console.error('Error generating job description:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate job description'
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
