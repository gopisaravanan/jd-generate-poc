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
  const [selectedSuggestions, setSelectedSuggestions] = useState<{ [messageId: string]: Set<string> }>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Check if current field supports multi-select
  const multiSelectFields = ['responsibilities', 'requiredSkills', 'benefits'];
  const isMultiSelectField = currentField && multiSelectFields.includes(currentField);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Clear selections when field changes
  useEffect(() => {
    setSelectedSuggestions({});
  }, [currentField]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inputValue.trim() || isLoading || disabled) return;

    onSendMessage(inputValue.trim());
    setInputValue('');
  };

  const handleSuggestionClick = (messageId: string, suggestion: string) => {
    if (isLoading || disabled) return;

    // For multi-select fields, toggle selection
    if (isMultiSelectField) {
      setSelectedSuggestions(prev => {
        const current = prev[messageId] || new Set<string>();
        const updated = new Set(current);
        
        if (updated.has(suggestion)) {
          updated.delete(suggestion);
        } else {
          updated.add(suggestion);
        }
        
        return {
          ...prev,
          [messageId]: updated
        };
      });
    } else {
      // For single-select fields, submit immediately
      onSelectSuggestion(suggestion);
    }
  };

  const handleSubmitSelected = (messageId: string) => {
    const selected = selectedSuggestions[messageId];
    if (!selected || selected.size === 0) return;

    const suggestionsArray = Array.from(selected);
    onSubmitSelectedSuggestions(suggestionsArray);
    
    // Clear selections for this message
    setSelectedSuggestions(prev => {
      const updated = { ...prev };
      delete updated[messageId];
      return updated;
    });
  };

  const isSuggestionSelected = (messageId: string, suggestion: string): boolean => {
    return selectedSuggestions[messageId]?.has(suggestion) || false;
  };

  const getSelectedCount = (messageId: string): number => {
    return selectedSuggestions[messageId]?.size || 0;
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
                    const isSelected = isSuggestionSelected(message.id, suggestion);
                    return (
                      <button
                        key={index}
                        onClick={() => handleSuggestionClick(message.id, suggestion)}
                        disabled={isLoading || disabled}
                        className={`suggestion-chip ${isSelected ? 'selected' : ''}`}
                      >
                        {isSelected && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="check-icon">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="currentColor"/>
                          </svg>
                        )}
                        {suggestion}
                      </button>
                    );
                  })}
                  {isMultiSelectField && getSelectedCount(message.id) > 0 && (
                    <button
                      onClick={() => handleSubmitSelected(message.id)}
                      disabled={isLoading || disabled}
                      className="submit-selected-button"
                    >
                      Add {getSelectedCount(message.id)} Selected
                    </button>
                  )}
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
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type your response..."
          disabled={isLoading || disabled}
          className="chat-input"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isLoading || disabled}
          className="chat-send-button"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" fill="currentColor"/>
          </svg>
        </button>
      </form>
    </div>
  );
}

