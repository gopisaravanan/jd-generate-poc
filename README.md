# Job Description Generator POC - Conversational AI

A proof-of-concept application for generating professional job descriptions using a conversational AI chatbot interface. The AI guides users through creating job descriptions by asking dynamic follow-up questions and tracks completion progress.

## 🎯 Features

- **Conversational Interface**: Chatbot-style UI that guides users through JD creation
- **Dynamic Question Flow**: AI asks contextual questions based on collected information
- **Completion Tracking**: Real-time progress indicator (80% threshold required for generation)
- **Checklist System**: Visual checklist showing which components have been collected
- **Multi-turn Conversation**: Handles back-and-forth dialogue naturally
- **LLM-Powered**: Uses OpenAI GPT-3.5-turbo for both question generation and JD creation

## 📁 Project Structure

```
jd-generate/
├── backend/                    # Express.js API server
│   ├── src/
│   │   ├── server.js          # Main server with conversation endpoints
│   │   └── services/
│   │       ├── conversationHandler.js  # Core conversation logic
│   │       └── jdGenerator.js          # Legacy JD generator (optional)
│   ├── package.json
│   └── .env.example
│
└── frontend/                   # React + TypeScript frontend
    ├── src/
    │   ├── components/
    │   │   ├── ChatInterface.tsx      # Chat UI component
    │   │   └── ProgressSidebar.tsx    # Progress & checklist sidebar
    │   ├── App.tsx                    # Main app component
    │   └── main.tsx
    ├── package.json
    └── vite.config.ts
```

## 🚀 Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```bash
cp .env.example .env
```

4. Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=your_actual_api_key_here
PORT=3001
NODE_ENV=development
```

5. Start the server:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## 💬 Usage

1. **Start Conversation**: The AI will automatically greet you and ask the first question
2. **Answer Questions**: Respond to each question as it appears
3. **Track Progress**: Watch the completion percentage and checklist update in real-time
4. **Generate JD**: Once you reach 80% completion, click "Generate Job Description"
5. **Review Result**: The generated JD will appear in the chat interface

## 🔌 API Endpoints

### POST `/api/conversation/start`
Starts a new conversation and returns the first question.

**Response:**
```json
{
  "success": true,
  "question": "Hi! Let's create a job posting together. What position are you hiring for?",
  "field": "jobTitle",
  "completion": 0,
  "checklist": {
    "jobTitle": false,
    "responsibilities": false,
    ...
  }
}
```

### POST `/api/conversation/respond`
Submits a user response and gets the next question.

**Request Body:**
```json
{
  "field": "jobTitle",
  "response": "Senior Software Engineer",
  "collectedData": {}
}
```

**Response:**
```json
{
  "success": true,
  "question": "Great! What are the main responsibilities for this role?",
  "field": "responsibilities",
  "completion": 20,
  "checklist": { ... },
  "collectedData": {
    "jobTitle": "Senior Software Engineer"
  }
}
```

### POST `/api/conversation/generate`
Generates the final job description (requires 80% completion).

**Request Body:**
```json
{
  "collectedData": {
    "jobTitle": "Senior Software Engineer",
    "responsibilities": [...],
    "requiredSkills": [...],
    ...
  }
}
```

**Response:**
```json
{
  "success": true,
  "jobDescription": "Generated job description text...",
  "completion": 100
}
```

## 🎨 Completion Logic

The system tracks completion based on weighted fields:

- **Job Title**: 20%
- **Responsibilities**: 15%
- **Required Skills**: 15%
- **Experience**: 12%
- **Education**: 10%
- **Location**: 10%
- **Salary**: 10%
- **Benefits**: 8%

**Total**: 100%

Generation is only allowed when completion reaches **80%**.

## 🛠️ Technologies Used

- **Backend**: Node.js, Express.js, OpenAI API
- **Frontend**: React, TypeScript, Vite
- **Styling**: CSS3 with modern design patterns
- **LLM**: OpenAI GPT-3.5-turbo

## 📝 Notes

- This is a POC (Proof of Concept) - minimal but functional
- Requires an OpenAI API key to function
- The core conversation logic is robust and production-ready
- UI matches the design shown in the screenshot
- Multi-turn conversation handling is implemented
- Completion tracking ensures quality JD generation

## 🔄 Quick Actions

- **Start Over**: Resets the conversation and clears all collected data
- **Save Draft**: (Coming soon) Save progress for later
