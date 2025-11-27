/**
 * Created by AI Assistant (Senior Dev Mode)
 * File: ProgressSidebar.tsx
 * Description: Sidebar component showing completion progress and checklist
 */

import { ChecklistStatus } from '../App';
import './ProgressSidebar.css';

interface ProgressSidebarProps {
  completion: number;
  checklist: ChecklistStatus;
  onGenerate: () => void;
  onStartOver: () => void;
  isGenerating: boolean;
  canGenerate: boolean;
}

const FIELD_LABELS: Record<keyof ChecklistStatus, string> = {
  jobTitle: 'Job title',
  responsibilities: 'Responsibilities',
  requiredSkills: 'Required skills',
  experience: 'Experience',
  education: 'Education',
  location: 'Location',
  salary: 'Salary',
  benefits: 'Benefits'
};

export default function ProgressSidebar({
  completion,
  checklist,
  onGenerate,
  onStartOver,
  isGenerating,
  canGenerate
}: ProgressSidebarProps) {
  const remainingPercent = Math.max(0, 80 - completion);
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - (completion / 100) * circumference;

  return (
    <div className="progress-sidebar">
      <div className="completion-section">
        <h3>Completion</h3>
        <div className="progress-circle-container">
          <svg className="progress-circle" width="120" height="120">
            <circle
              className="progress-circle-bg"
              cx="60"
              cy="60"
              r="45"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="8"
            />
            <circle
              className="progress-circle-fill"
              cx="60"
              cy="60"
              r="45"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="progress-percentage">{completion}%</div>
        </div>
      </div>

      <div className="checklist-section">
        <h3>Job Description Components</h3>
        <ul className="checklist">
          {Object.entries(FIELD_LABELS).map(([field, label]) => (
            <li key={field} className={`checklist-item ${checklist[field as keyof ChecklistStatus] ? 'checked' : ''}`}>
              <span className="checklist-icon">
                {checklist[field as keyof ChecklistStatus] ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="currentColor"/>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/>
                  </svg>
                )}
              </span>
              <span className="checklist-label">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="generate-section">
        {canGenerate ? (
          <button
            onClick={onGenerate}
            disabled={isGenerating}
            className="generate-button"
          >
            {isGenerating ? 'Generating...' : 'Generate Job Description'}
          </button>
        ) : (
          <div className="generate-prompt">
            Need {remainingPercent}% more to generate!
          </div>
        )}
      </div>

      <div className="quick-actions">
        <button onClick={onStartOver} className="action-button secondary">
          Start Over
        </button>
        <button className="action-button secondary" disabled>
          Save Draft
        </button>
      </div>
    </div>
  );
}

