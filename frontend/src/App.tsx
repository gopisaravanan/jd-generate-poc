/**
 * Created by AI Assistant (Senior Dev Mode)
 * File: App.tsx
 * Description: Main application component for Conversational Job Description Generator
 */

import { useState, useEffect, useRef } from 'react';
import ChatInterface from './components/ChatInterface';
import ProgressSidebar from './components/ProgressSidebar';
import './App.css';

export interface Message {
  id: string;
  type: 'ai' | 'user';
  content: string;
  timestamp: Date;
  suggestions?: string[];
  field?: string;
}

export interface CollectedData {
  jobTitle?: string;
  responsibilities?: string[];
  requiredSkills?: string[];
  experience?: string;
  education?: string;
  location?: string;
  salary?: string;
  benefits?: string[];
}

export interface ChecklistStatus {
  jobTitle: boolean;
  responsibilities: boolean;
  requiredSkills: boolean;
  experience: boolean;
  education: boolean;
  location: boolean;
  salary: boolean;
  benefits: boolean;
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [collectedData, setCollectedData] = useState<CollectedData>({});
  const [completion, setCompletion] = useState<number>(0);
  const [checklist, setChecklist] = useState<ChecklistStatus>({
    jobTitle: false,
    responsibilities: false,
    requiredSkills: false,
    experience: false,
    education: false,
    location: false,
    salary: false,
    benefits: false
  });
  const [currentField, setCurrentField] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedJD, setGeneratedJD] = useState<string>('');
  const [error, setError] = useState<string>('');

  // Start conversation on mount
  useEffect(() => {
    startConversation();
  }, []);

  const startConversation = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/conversation/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start conversation');
      }

      // Add AI's first message
      const aiMessage: Message = {
        id: Date.now().toString(),
        type: 'ai',
        content: data.question,
        timestamp: new Date(),
        suggestions: data.suggestions || [],
        field: data.field
      };

      setMessages([aiMessage]);
      setCurrentField(data.field);
      setCompletion(data.completion);
      setChecklist(data.checklist);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUserMessage = async (userResponse: string, isSuggestionClick = false) => {
    if (!currentField || isLoading) return;

    // For multi-select fields (responsibilities, requiredSkills, benefits), 
    // if clicking a suggestion, we might want to allow multiple selections
    // For now, we'll treat each click as a separate response
    const multiSelectFields = ['responsibilities', 'requiredSkills', 'benefits'];
    const isMultiSelect = multiSelectFields.includes(currentField);

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: userResponse,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/conversation/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          field: currentField,
          response: userResponse,
          collectedData
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process response');
      }

      // Update state
      setCollectedData(data.collectedData);
      setCompletion(data.completion);
      setChecklist(data.checklist);
      setCurrentField(data.field);

      // For multi-select fields, don't move to next question immediately
      // Allow user to select more suggestions or type custom input
      if (isMultiSelect && isSuggestionClick && data.field === currentField) {
        // Stay on the same field, update the question to ask for more
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'ai',
          content: data.question || `Great! Would you like to add more ${currentField === 'responsibilities' ? 'responsibilities' : currentField === 'requiredSkills' ? 'skills' : 'benefits'}?`,
          timestamp: new Date(),
          suggestions: data.suggestions || [],
          field: data.field
        };
        setMessages(prev => [...prev, aiMessage]);
      } else if (data.question) {
        // Move to next question
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'ai',
          content: data.question,
          timestamp: new Date(),
          suggestions: data.suggestions || [],
          field: data.field
        };
        setMessages(prev => [...prev, aiMessage]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process response');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateJD = async () => {
    if (completion < 80) {
      setError(`Need ${80 - completion}% more information to generate`);
      return;
    }

    setIsGenerating(true);
    setError('');

    try {
      const response = await fetch('/api/conversation/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collectedData })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate job description');
      }

      setGeneratedJD(data.jobDescription);
      
      // Add AI message with generated JD
      const aiMessage: Message = {
        id: Date.now().toString(),
        type: 'ai',
        content: `Here's your generated job description:\n\n${data.jobDescription}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate job description');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStartOver = () => {
    setMessages([]);
    setCollectedData({});
    setCompletion(0);
    setChecklist({
      jobTitle: false,
      responsibilities: false,
      requiredSkills: false,
      experience: false,
      education: false,
      location: false,
      salary: false,
      benefits: false
    });
    setCurrentField(null);
    setGeneratedJD('');
    setError('');
    startConversation();
  };

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1>Create New Job with AI</h1>
          <p>I'll guide you through creating a great job description.</p>
        </header>

        <div className="app-content">
          <div className="chat-section">
            <ChatInterface
              messages={messages}
              onSendMessage={(msg) => handleUserMessage(msg, false)}
              onSelectSuggestion={(suggestion) => handleUserMessage(suggestion, true)}
              onSubmitSelectedSuggestions={(suggestions) => {
                // Join multiple suggestions with commas for backend processing
                handleUserMessage(suggestions.join(', '), true);
              }}
              isLoading={isLoading}
              disabled={isGenerating || completion >= 100}
              currentField={currentField}
            />
          </div>

          <ProgressSidebar
            completion={completion}
            checklist={checklist}
            onGenerate={handleGenerateJD}
            onStartOver={handleStartOver}
            isGenerating={isGenerating}
            canGenerate={completion >= 80}
          />
        </div>

        {error && (
          <div className="error-banner">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
