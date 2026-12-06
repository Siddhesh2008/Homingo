# C3 — A Tutor for Every Learner
## AI-Powered Adaptive Learning Platform

> Inspired by **Duolingo's** gamification & habit-forming mechanics and **Gizmo's** personalized Socratic learning experience, while maintaining its own distinct cognitive identity.

---

## 🎯 The Core Philosophy

> **"A student should not move forward simply because they completed a lesson. They should move forward because they demonstrated sufficient understanding."**

---

## 🌟 Key Architectural Features

### 1. Adaptive Learning Pace Engine
- Calculates personalized velocity based on syllabus size, days remaining until deadline, topic complexity, and daily available study time.
- Dynamically shifts between `on_track`, `ahead`, `behind`, and `unrealistic` states.
- Issues proactive warnings when a requested schedule is mathematically unrealistic, guiding the student to prioritize foundational prerequisites.
- Never prematurely marks topics as mastered just to meet a deadline.

### 2. Duolingo-Inspired 6-Step Mastery Loop
1. **Teach**: One bite-sized concept at a time with intuitive real-world analogies, practical examples, key takeaways, and explicit clarification of common misconceptions.
2. **Practice**: Dynamic diagnostic questions (MCQs, Multi-Select, True/False, Fill in the Blanks, Numericals, Short Descriptive).
3. **Evaluate**: Real-time diagnostic evaluation detecting reasoning patterns, accuracy, and conceptual misunderstandings.
4. **Reinforce**: When struggling below the configurable mastery threshold (default: 80%), C3 diagnoses the root misconception, delivers an alternative explanation, and generates fresh targeted questions.
5. **Retest**: Verifies that the student has genuinely resolved the misconception before progressing.
6. **Mastery**: Unlocks subsequent chapters only upon demonstrating true mastery; celebrates milestones with celebratory animations and XP rewards.

### 3. Natural Language Preference Tuning
Learners can instruct the tutor in natural conversational language at any time:
- *"Make the questions harder"*
- *"Teach me using only MCQs"*
- *"Cover more syllabus in less time"*
- *"Explain everything from the basics with real-world examples"*
- *"Focus on numerical problems"*

The AI automatically recalibrates difficulty, depth, and question formats across sessions.

### 4. Document-to-Roadmap Material Extraction
- Upload PDFs, DOCX, and TXT files (lecture notes, textbooks, course syllabi).
- Automatically extracts content, detects subject boundaries, prerequisites, and estimates realistic study time per topic.
- Allows learners to preview and refine their roadmap before starting.

### 5. Gamification, Streaks & Anti-Exploit XP Engine
- **Duolingo-grade streak system**: Only counts calendar days with verified learning activities (opening the app alone does not count).
- **10 Level & Title Progression**:
  1. Level 1: Curious Beginner (0-150 XP)
  2. Level 2: Knowledge Seeker (151-350 XP)
  3. Level 3: Quick Learner (351-650 XP)
  4. Level 4: Rising Scholar (651-1100 XP)
  5. Level 5: Concept Explorer (1101-1700 XP)
  6. Level 6: Skilled Thinker (1701-2500 XP)
  7. Level 7: Knowledge Master (2501-3500 XP)
  8. Level 8: Grand Scholar (3501-4800 XP)
  9. Level 9: Elite Intellectual (4801-6500 XP)
  10. Level 10: Legendary Mind (6500+ XP)
- **Anti-Exploit Protection**: Prevents duplicate XP exploitation by hashing activity milestones and enforcing transactional validation.
- **Achievements & Badges**: First Discovery, Flame Ignited (3-day streak), Unstoppable Habit (7-day streak), Sharp Mind, Persistent Scholar, and Curriculum Master.

### 6. Relational Database with Complete Persistence
- Built with high-performance SQLite (`node:sqlite`) with WAL mode, foreign keys, indexes, and full relational tables (`users`, `user_preferences`, `user_settings`, `roadmaps`, `modules`, `topics`, `lessons`, `quiz_questions`, `quiz_attempts`, `daily_streaks`, `xp_transactions`, `achievements`).
- All progress, streaks, accuracy, and roadmaps persist across logins.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Canvas Confetti, Vite.
- **Backend**: Node.js (v24), Express, TypeScript, `node:sqlite` (native zero-dependency relational engine).
- **AI Integration**: Google Gemini API (`gemini-2.5-flash`, `gemini-1.5-flash`), with structured JSON generation, rate-limit retries, exponential backoff, and robust cognitive fallback engines.
- **Document Processing**: `pdf-parse` (PDF extraction), `mammoth` (DOCX extraction), `multer` (secure uploads).
- **Authentication**: Salted Bcrypt hashing + JSON Web Tokens (JWT).

---

## 🚀 Quick Start Guide

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment (Optional)
Open `.env` to configure your Google Gemini API key:
```env
PORT=5000
JWT_SECRET=your_jwt_secret_key
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```
*(You can also configure or change your Gemini API key and model directly inside the app in Profile & Settings!)*

### 3. Build the Application
```bash
npm run build:client
npm run build:server
```

### 4. Run the Server
```bash
npm start
```
Open [http://localhost:5000](http://localhost:5000) in your browser!

### 5. Instant Test / Demo Access
Click the **"Instant Demo Account (1-Click Login)"** button on the sign-in modal to immediately explore pre-populated progress, streaks, XP, and active roadmaps without manual registration.
