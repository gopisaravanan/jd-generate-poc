/**
 * Created by AI Assistant (Senior Dev Mode)
 * File: ChatInterface.tsx
 * Description: Chat interface component for conversational JD creation
 */

import { useState, useRef, useEffect } from 'react';
import { Message } from '../App';
import './ChatInterface.css';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  onSelectSuggestion: (suggestion: string) => void;
  onSubmitSelectedSuggestions: (suggestions: string[]) => void;
  isLoading: boolean;
  disabled: boolean;
  currentField: string | null;
}

export default function ChatInterface({ 
  messages, 
  onSendMessage, 
  onSelectSuggestion, 
  onSubmitSelectedSuggestions,
  isLoading, 
  disabled, 
  currentField 
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const [tags, setTags] = useState<{ [messageId: string]: string[] }>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tagInputContainerRef = useRef<HTMLDivElement>(null);
  
  // Check if current field supports multi-select
  const multiSelectFields = ['responsibilities', 'requiredSkills', 'benefits'];
  const isMultiSelectField = currentField && multiSelectFields.includes(currentField);
  
  // Get current message ID (last AI message with suggestions)
  const getCurrentMessageId = (): string | null => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.type === 'ai' && message.suggestions && message.suggestions.length > 0) {
        return message.id;
      }
    }
    return null;
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Clear tags when field changes
  useEffect(() => {
    setTags({});
    setInputValue('');
  }, [currentField]);

  // Focus input when tags change for multi-select fields
  useEffect(() => {
    if (isMultiSelectField && inputRef.current) {
      inputRef.current.focus();
    }
  }, [tags, isMultiSelectField]);

  const getCurrentTags = (): string[] => {
    const messageId = getCurrentMessageId();
    return messageId ? (tags[messageId] || []) : [];
  };

  const addTag = (tag: string) => {
    if (!tag.trim()) return;
    
    const messageId = getCurrentMessageId();
    if (!messageId) return;

    const trimmedTag = tag.trim();
    const currentTags = tags[messageId] || [];

    // Avoid duplicates
    if (currentTags.includes(trimmedTag)) {
      return;
    }

    setTags(prev => ({
      ...prev,
      [messageId]: [...currentTags, trimmedTag]
    }));
  };

  const removeTag = (tagToRemove: string) => {
    const messageId = getCurrentMessageId();
    if (!messageId) return;

    setTags(prev => ({
      ...prev,
      [messageId]: (prev[messageId] || []).filter(tag => tag !== tagToRemove)
    }));
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isLoading || disabled) return;

    if (!isMultiSelectField) {
      // For single-select, just handle Enter to submit
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (inputValue.trim()) {
          onSendMessage(inputValue.trim());
          setInputValue('');
        }
      }
      return;
    }

    // Multi-select field handling
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (inputValue.trim()) {
        addTag(inputValue.trim());
        setInputValue('');
      }
    } else if (e.key === 'Backspace' && inputValue === '') {
      // Remove last tag when backspace is pressed on empty input
      const currentTags = getCurrentTags();
      if (currentTags.length > 0) {
        removeTag(currentTags[currentTags.length - 1]);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLoading || disabled) return;

    if (isMultiSelectField) {
      // For multi-select, add current input as tag if not empty
      if (inputValue.trim()) {
        addTag(inputValue.trim());
        setInputValue('');
      }
      // Submit all tags
      const currentTags = getCurrentTags();
      if (currentTags.length > 0) {
        onSubmitSelectedSuggestions(currentTags);
        // Clear tags after submission
        const messageId = getCurrentMessageId();
        if (messageId) {
          setTags(prev => {
            const updated = { ...prev };
            delete updated[messageId];
            return updated;
          });
        }
      }
    } else {
      // For single-select, submit input value
      if (inputValue.trim()) {
        onSendMessage(inputValue.trim());
        setInputValue('');
      }
    }
  };

  const handleSuggestionClick = (_messageId: string, suggestion: string) => {
    if (isLoading || disabled) return;

    if (isMultiSelectField) {
      // Add as tag for multi-select fields
      addTag(suggestion);
    } else {
      // Submit immediately for single-select fields
      onSelectSuggestion(suggestion);
    }
  };

  return (
    <div className="chat-interface">
      <div className="chat-messages">
        {messages.length === 0 && !isLoading && (
          <div className="chat-empty">
            <p>Start a conversation to create your job description</p>
          </div>
        )}
        
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.type}`}>
            {message.type === 'ai' ? (
              <div className="message-avatar ai-avatar">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zm-2 10H6V7h12v12zm-9-6c-.83 0-1.5-.67-1.5-1.5S8.17 10 9 10s1.5.67 1.5 1.5S9.83 13 9 13zm7.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5zM8 15h8v2H8v-2z" fill="currentColor"/>
                </svg>
              </div>
            ) : (
              <div className="message-avatar user-avatar">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/>
                </svg>
              </div>
            )}
            <div className="message-content">
              <div className="message-text">{message.content}</div>
              {message.type === 'ai' && message.suggestions && message.suggestions.length > 0 && (
                <div className="suggestions-container">
                  {message.suggestions.map((suggestion, index) => {
                    const currentTags = getCurrentTags();
                    const isTagged = currentTags.includes(suggestion);
                    return (
                      <button
                        key={index}
                        onClick={() => handleSuggestionClick(message.id, suggestion)}
                        disabled={isLoading || disabled || isTagged}
                        className={`suggestion-chip ${isTagged ? 'tagged' : ''}`}
                        title={isTagged ? 'Already added' : 'Click to add'}
                      >
                        {suggestion}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="message ai">
            <div className="message-avatar ai-avatar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zm-2 10H6V7h12v12zm-9-6c-.83 0-1.5-.67-1.5-1.5S8.17 10 9 10s1.5.67 1.5 1.5S9.83 13 9 13zm7.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5zM8 15h8v2H8v-2z" fill="currentColor"/>
              </svg>
            </div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="chat-input-form">
        {isMultiSelectField ? (
          <div ref={tagInputContainerRef} className="tag-input-container">
            {getCurrentTags().map((tag, index) => (
              <div key={index} className="input-tag">
                <span className="input-tag-text">{tag}</span>
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  disabled={isLoading || disabled}
                  className="input-tag-remove"
                  aria-label={`Remove ${tag}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor"/>
                  </svg>
                </button>
              </div>
            ))}
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              placeholder={getCurrentTags().length === 0 ? "Type to add tags (e.g., TypeScript, Next.js) or select from suggestions above..." : "Add more tags..."}
              disabled={isLoading || disabled}
              className="tag-input-field"
            />
          </div>
        ) : (
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            placeholder="Type your response..."
            disabled={isLoading || disabled}
            className="chat-input"
          />
        )}
        <button
          type="submit"
          disabled={isLoading || disabled || (isMultiSelectField && getCurrentTags().length === 0 && !inputValue.trim()) || (!isMultiSelectField && !inputValue.trim())}
          className={isMultiSelectField ? "chat-submit-button" : "chat-send-button"}
          title={isMultiSelectField && getCurrentTags().length > 0 ? `Submit ${getCurrentTags().length} tag${getCurrentTags().length > 1 ? 's' : ''}` : 'Submit'}
        >
          {isMultiSelectField ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor"/>
            </svg>
          )}
        </button>
      </form>
    </div>
  );
}

