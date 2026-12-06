"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiService = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const db_js_1 = require("../db.js");
class GeminiService {
    static getApiKey(userId) {
        if (userId) {
            try {
                const stmt = db_js_1.db.prepare('SELECT gemini_api_key FROM user_settings WHERE user_id = ?');
                const row = stmt.get(userId);
                if (row?.gemini_api_key && row.gemini_api_key.trim().length > 0) {
                    return row.gemini_api_key.trim();
                }
            }
            catch (err) {
                console.error('Error fetching user gemini api key:', err);
            }
        }
        const envKey = (process.env.GEMINI_API_KEY || '').trim();
        if (envKey)
            return envKey;
        try {
            const row = db_js_1.db.prepare("SELECT gemini_api_key FROM user_settings WHERE gemini_api_key != '' LIMIT 1").get();
            if (row?.gemini_api_key && row.gemini_api_key.trim().length > 0) {
                return row.gemini_api_key.trim();
            }
        }
        catch (e) { }
        return '';
    }
    static getModel(userId) {
        if (userId) {
            try {
                const stmt = db_js_1.db.prepare('SELECT preferred_model FROM user_settings WHERE user_id = ?');
                const row = stmt.get(userId);
                if (row?.preferred_model)
                    return row.preferred_model;
            }
            catch (err) {
                // fallback
            }
        }
        return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    }
    /**
     * Universal call to Google Gemini with JSON structuring, timeouts, retries and fallback
     */
    static async callGemini(prompt, systemInstruction, userId, jsonMode = true) {
        const apiKey = this.getApiKey(userId);
        const model = this.getModel(userId);
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY_MISSING');
        }
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const body = {
            contents: [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ],
            generationConfig: {
                temperature: 0.3,
                topP: 0.95,
                maxOutputTokens: 4096,
            }
        };
        if (jsonMode) {
            body.generationConfig.responseMimeType = 'application/json';
        }
        if (systemInstruction) {
            body.systemInstruction = {
                parts: [{ text: systemInstruction }]
            };
        }
        let attempts = 0;
        const maxAttempts = 3;
        let lastError = null;
        while (attempts < maxAttempts) {
            attempts++;
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 35000);
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body),
                    signal: controller.signal
                });
                clearTimeout(timeoutId);
                if (!response.ok) {
                    const errText = await response.text();
                    if (response.status === 429) {
                        // Rate limit wait and retry
                        await new Promise(res => setTimeout(res, 2000 * attempts));
                        continue;
                    }
                    throw new Error(`Gemini API error [${response.status}]: ${errText}`);
                }
                const data = await response.json();
                const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (!text) {
                    throw new Error('Empty response from Gemini API');
                }
                return text;
            }
            catch (err) {
                lastError = err;
                if (err.name === 'AbortError') {
                    console.warn(`Gemini API call timed out (attempt ${attempts}/${maxAttempts})`);
                }
                else {
                    console.warn(`Gemini API call error (attempt ${attempts}/${maxAttempts}):`, err.message);
                }
                await new Promise(res => setTimeout(res, 1000 * attempts));
            }
        }
        throw lastError || new Error('Failed to communicate with Gemini API');
    }
    /**
     * Generate structured Roadmap from subject or uploaded text
     */
    static async generateRoadmap(subject, preferences, extractedText, userId) {
        const sysPrompt = `You are C3's Master Curriculum Architect. 
You design deep, progressive, modular educational roadmaps strictly adapted to the student's background, learning speed, difficulty, and goals.
Return ONLY valid JSON matching this schema:
{
  "title": "string",
  "subject": "string",
  "description": "string",
  "modules": [
    {
      "title": "string",
      "description": "string",
      "topics": [
        {
          "title": "string",
          "description": "string",
          "estimated_minutes": number,
          "difficulty": "beginner" | "medium" | "hard",
          "prerequisites": ["string"],
          "learning_objectives": ["string"]
        }
      ]
    }
  ]
}`;
        const userPrompt = `Subject to master: "${subject}"
Student Preferences:
- Preferred Difficulty: ${preferences.preferred_difficulty}
- Teaching Depth: ${preferences.teaching_depth}
- Learning Speed: ${preferences.learning_speed}
- Explanation Language: ${preferences.explanation_language}
- Custom Instruction: ${preferences.natural_language_instruction || 'None'}

${extractedText ? `SOURCE MATERIAL CONTENT (Analyze thoroughly and organize into logical modules):\n${extractedText.slice(0, 15000)}` : 'Generate a comprehensive, pedagogically sound, sequential curriculum starting from core foundations up to advanced master-level concepts.'}

Ensure every module contains 2 to 4 focused topics. Each topic must have clear learning objectives and realistic estimated completion minutes.`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, true);
            const cleaned = this.cleanJson(responseText);
            const parsed = JSON.parse(cleaned);
            if (!parsed.modules || !Array.isArray(parsed.modules) || parsed.modules.length === 0) {
                throw new Error('Invalid roadmap structure');
            }
            return parsed;
        }
        catch (err) {
            console.warn('Gemini roadmap generation fallback triggered:', err.message);
            return this.fallbackRoadmap(subject, preferences, extractedText);
        }
    }
    /**
     * Teach Concept: Generate detailed lesson for a topic
     */
    static async generateLesson(topicTitle, topicDescription, subject, preferences, userId) {
        const sysPrompt = `You are C3's Personal AI Tutor. 
Your goal is deep conceptual understanding, not rote memorization.
Explain concepts clearly using intuitive real-world examples, memorable analogies, breakdown of complex formulas/ideas, and explicit clarification of common misconceptions.
Return ONLY valid JSON matching this schema:
{
  "concept_summary": "High-impact summary in 2-3 sentences",
  "detailed_explanation": "Thorough markdown explanation with headers, bullet points, intuitive breakdown and code/formulas if applicable",
  "key_takeaways": ["Takeaway 1", "Takeaway 2", "Takeaway 3"],
  "real_world_examples": ["Concrete real world example 1", "Real world example 2"],
  "analogies": ["Intuitive analogy comparing this to familiar concepts"],
  "common_misconceptions": ["Misconception and why it is wrong"]
}`;
        const userPrompt = `Subject: ${subject}
Topic to teach: ${topicTitle}
Topic Overview: ${topicDescription}

Learner Profile & Preferences:
- Difficulty: ${preferences.preferred_difficulty}
- Depth: ${preferences.teaching_depth}
- Language: ${preferences.explanation_language}
- Special Custom Prompt: ${preferences.natural_language_instruction || 'Standard'}

Produce a masterclass-quality lesson tailored strictly to this student.`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, true);
            const cleaned = this.cleanJson(responseText);
            return JSON.parse(cleaned);
        }
        catch (err) {
            console.warn('Gemini lesson generation fallback triggered:', err.message);
            return this.fallbackLesson(topicTitle, subject, preferences);
        }
    }
    /**
     * Generate Practice Questions for active mastery evaluation
     */
    static async generatePracticeQuestions(topicTitle, lesson, count = 4, preferences, userId) {
        const sysPrompt = `You are C3's Adaptive Assessment Engine.
Create high-quality diagnostic questions that test true conceptual grasp, edge cases, and reasoning rather than trivial recall.
Respect the user's preferred question format (${preferences.question_format}) when possible, supporting a mix of:
- mcq: Multiple choice with 4 distinct plausible options. "correct_answer" is the index number (0, 1, 2, or 3).
- multi_select: Multiple correct options. "options" array, "correct_answer" is array of indices e.g. [0, 2].
- true_false: Options are ["True", "False"]. "correct_answer" is 0 for True or 1 for False.
- fill_blank: Options empty []. "correct_answer" is the correct word or phrase string.
- numerical: Options empty []. "correct_answer" is the numeric value or string.
- short_descriptive: Options empty []. "correct_answer" is key criteria / sample model answer.

Return ONLY a JSON array of question objects:
[
  {
    "question_text": "string",
    "question_type": "mcq" | "multi_select" | "true_false" | "fill_blank" | "numerical" | "short_descriptive",
    "options": ["string"],
    "correct_answer": any,
    "explanation": "Detailed pedagogical explanation of why this answer is right and others wrong",
    "difficulty": "beginner" | "medium" | "hard",
    "targeted_concept": "Specific sub-concept being tested"
  }
]`;
        const userPrompt = `Topic: ${topicTitle}
Lesson Summary: ${lesson.concept_summary}
Key Takeaways: ${lesson.key_takeaways.join('; ')}
Common Misconceptions: ${lesson.common_misconceptions.join('; ')}

Desired Question Count: ${count}
User Difficulty Level: ${preferences.preferred_difficulty}
User Question Format Preference: ${preferences.question_format}
Custom User Preferences: ${preferences.natural_language_instruction || 'None'}`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, true);
            const cleaned = this.cleanJson(responseText);
            const parsed = JSON.parse(cleaned);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
            throw new Error('Question array empty');
        }
        catch (err) {
            console.warn('Gemini question generation fallback triggered:', err.message);
            return this.fallbackQuestions(topicTitle, lesson, count, preferences);
        }
    }
    /**
     * Evaluate learner's answer with deep misconception diagnosis
     */
    static async evaluateAnswer(question, userAnswer, topicTitle, userId) {
        // For standard objective types (MCQ, True/False) with exact answer match:
        if (question.question_type === 'mcq' || question.question_type === 'true_false') {
            const isCorrect = Number(userAnswer) === Number(question.correct_answer);
            if (isCorrect) {
                return {
                    is_correct: true,
                    score_awarded: 100,
                    feedback: `Outstanding! Correct answer. ${question.explanation}`
                };
            }
        }
        if (question.question_type === 'multi_select') {
            const userArr = Array.isArray(userAnswer) ? userAnswer.map(Number).sort() : [];
            const correctArr = Array.isArray(question.correct_answer) ? question.correct_answer.map(Number).sort() : [];
            const isExactMatch = userArr.length === correctArr.length && userArr.every((v, i) => v === correctArr[i]);
            if (isExactMatch) {
                return {
                    is_correct: true,
                    score_awarded: 100,
                    feedback: `Spot on! You identified all correct choices. ${question.explanation}`
                };
            }
        }
        // Use Gemini for deep evaluation, diagnosis of misconceptions, and formative feedback
        const sysPrompt = `You are C3's Socratic Evaluator.
Analyze the student's answer against the target question and concept.
Return ONLY valid JSON:
{
  "is_correct": boolean,
  "score_awarded": number (0 to 100),
  "feedback": "Encouraging, clear feedback explaining what was right or where thinking went astray",
  "misconception_identified": "Specific misconception detected, or empty if fully correct",
  "reinforcement_tip": "A quick intuitive hint or micro-lesson to solidify understanding"
}`;
        const userPrompt = `Topic: ${topicTitle}
Question: ${question.question_text}
Question Type: ${question.question_type}
Options (if any): ${JSON.stringify(question.options)}
Expected Answer: ${JSON.stringify(question.correct_answer)}
Explanation: ${question.explanation}
Student's Submitted Answer: ${JSON.stringify(userAnswer)}`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, true);
            const cleaned = this.cleanJson(responseText);
            return JSON.parse(cleaned);
        }
        catch (err) {
            console.warn('Gemini evaluation fallback triggered:', err.message);
            // Fallback evaluation for text/numerical
            const userStr = String(userAnswer || '').trim().toLowerCase();
            const expStr = String(question.correct_answer || '').trim().toLowerCase();
            const isMatch = userStr === expStr || (expStr.length > 3 && userStr.includes(expStr));
            return {
                is_correct: isMatch,
                score_awarded: isMatch ? 100 : 0,
                feedback: isMatch
                    ? `Great job! Your answer matches the key concept. ${question.explanation}`
                    : `Not quite. The expected answer is: ${question.correct_answer}. ${question.explanation}`,
                misconception_identified: isMatch ? undefined : 'Confusion with core principle or terminology',
                reinforcement_tip: isMatch ? undefined : 'Review the definition and relate it to the core example.'
            };
        }
    }
    /**
     * Adaptive Step 4: Generate Reinforcement Mini-lesson & Fresh Targeted Questions when learner struggles
     */
    static async generateReinforcement(topicTitle, misconception, failedQuestion, preferences, userId) {
        const sysPrompt = `You are C3's Reinforcement Specialist.
A student failed a question due to a specific misconception. 
Do NOT repeat the old explanation. 
Instead:
1. Break down the concept into simpler intuitive steps.
2. Provide a fresh everyday analogy.
3. Generate 2 fresh, slightly simpler practice questions targeting this exact weak point.
Return ONLY valid JSON:
{
  "alternative_explanation": "Simple, step-by-step breakdown attacking the misconception directly",
  "simpler_analogy": "Memorable mental model",
  "targeted_questions": [
    {
      "question_text": "string",
      "question_type": "mcq" | "true_false" | "fill_blank",
      "options": ["string"],
      "correct_answer": any,
      "explanation": "string",
      "difficulty": "beginner",
      "targeted_concept": "string"
    }
  ]
}`;
        const userPrompt = `Topic: ${topicTitle}
Misconception identified: ${misconception || 'Student gave incorrect answer on foundational test'}
Failed Question: ${failedQuestion?.question_text || 'Core concept question'}
Learner's Explanation Language: ${preferences.explanation_language}
Difficulty: ${preferences.preferred_difficulty}`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, true);
            const cleaned = this.cleanJson(responseText);
            return JSON.parse(cleaned);
        }
        catch (err) {
            console.warn('Gemini reinforcement fallback triggered:', err.message);
            return {
                alternative_explanation: `Let's look at ${topicTitle} from a different perspective. Instead of memorizing definitions, notice how each component connects directly to the overall outcome. When broken down, the core principle is simply cause and effect.`,
                simpler_analogy: `Think of it like building with LEGO blocks: you can't construct the roof without securing the foundational base first.`,
                targeted_questions: [
                    {
                        question_text: `In simple terms, what is the fundamental purpose of ${topicTitle}?`,
                        question_type: 'mcq',
                        options: [
                            `To provide a structured and predictable foundation for the process`,
                            `To randomly alter outcomes without cause`,
                            `To bypass required prerequisites`,
                            `None of the above`
                        ],
                        correct_answer: 0,
                        explanation: `The foundational goal is to ensure stability and reliable outcomes.`,
                        difficulty: 'beginner',
                        targeted_concept: `${topicTitle} Core Purpose`
                    }
                ]
            };
        }
    }
    /**
     * Socratic Doubt Solver: Answer learner's question about the topic in real-time
     */
    static async solveDoubt(topicTitle, conceptSummary, detailedExplanation, userQuestion, userId) {
        const sysPrompt = `You are C3, an empathetic, world-class personal AI tutor.
A student is currently studying "${topicTitle}".
Current concept summary:
"${conceptSummary}"

Your goal is to answer their specific question or doubt with clarity, kindness, and pedagogical brilliance.
Guidelines:
1. Directly answer their doubt in 2-3 engaging, conversational paragraphs.
2. Use a vivid real-world analogy to make the intuition click immediately.
3. If relevant, show a clear, simple example or formula breakdown.
4. End with a friendly 1-sentence check for understanding.
5. Use clean formatting without raw HTML tags.`;
        const userPrompt = `My Question / Doubt about "${topicTitle}":
"${userQuestion}"`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, false);
            return this.cleanPunctuationAndText(responseText.trim());
        }
        catch (err) {
            console.warn('Gemini solveDoubt fallback triggered:', err.message);
            return `Great question about ${topicTitle}! When thinking about "${userQuestion}", remember the core intuition: ${conceptSummary} Think of it like tuning an instrument—small adjustments to your variables change the entire resonance of the system. Does that help clarify this concept?`;
        }
    }
    /**
     * Natural Language Preference Parser: Updates user preferences via conversational prompts
     */
    static async parseNaturalLanguagePreferences(instruction, currentPreferences, userId) {
        const sysPrompt = `You are C3's Adaptive Preference Interpreter.
Parse natural language student commands into updated learning preferences.
Return ONLY valid JSON:
{
  "preferred_difficulty": "beginner" | "intermediate" | "advanced",
  "question_format": "mcq" | "multi_select" | "true_false" | "numerical" | "mixed",
  "teaching_depth": "quick_overview" | "conceptual_practical" | "deep_dive_rigorous",
  "learning_speed": "fast_track" | "moderate" | "deliberate_mastery",
  "explanation_language": "string",
  "practice_frequency": "high" | "balanced" | "minimal",
  "daily_study_minutes": number,
  "natural_language_instruction": "string"
}`;
        const userPrompt = `Current Preferences: ${JSON.stringify(currentPreferences)}
User's Natural Language Request: "${instruction}"
Extract only changed or relevant fields, keeping sensible defaults.`;
        try {
            const responseText = await this.callGemini(userPrompt, sysPrompt, userId, true);
            const cleaned = this.cleanJson(responseText);
            return JSON.parse(cleaned);
        }
        catch (err) {
            // Heuristic fallback
            const lower = instruction.toLowerCase();
            const updates = {
                natural_language_instruction: instruction
            };
            if (lower.includes('hard') || lower.includes('difficult') || lower.includes('advanced')) {
                updates.preferred_difficulty = 'advanced';
            }
            else if (lower.includes('easy') || lower.includes('basic') || lower.includes('beginner')) {
                updates.preferred_difficulty = 'beginner';
            }
            if (lower.includes('only mcq') || lower.includes('mcqs') || lower.includes('multiple choice')) {
                updates.question_format = 'mcq';
            }
            else if (lower.includes('numerical') || lower.includes('math') || lower.includes('numbers')) {
                updates.question_format = 'numerical';
            }
            if (lower.includes('fast') || lower.includes('less time') || lower.includes('quick') || lower.includes('hurry')) {
                updates.learning_speed = 'fast_track';
            }
            else if (lower.includes('thorough') || lower.includes('deep') || lower.includes('in-depth')) {
                updates.teaching_depth = 'deep_dive_rigorous';
            }
            if (lower.includes('simple english')) {
                updates.explanation_language = 'Simple English';
            }
            return updates;
        }
    }
    // --- Helpers & Fallbacks ---
    static cleanPunctuationAndText(text) {
        if (!text)
            return '';
        let str = text;
        const mojibakeMap = {
            'â€”': '—',
            'â€“': '–',
            'â€™': "'",
            'â€˜': "'",
            'â€œ': '"',
            'â€\u009d': '"',
            'â€': '"',
            'â€¢': '•',
            'â†’': '→',
            'â†': '←',
            'â‡’': '⇒',
            'â‰¥': '≥',
            'â‰¤': '≤',
            'â‰\u00A0': '≠',
            'â‰': '≠',
            'âˆš': '√',
            'âˆž': '∞',
            'Â ': ' ',
            'Â': ''
        };
        for (const [bad, good] of Object.entries(mojibakeMap)) {
            str = str.split(bad).join(good);
        }
        return str;
    }
    static cleanJson(text) {
        let clean = this.cleanPunctuationAndText(text.trim());
        // 1. Strip markdown fences if present
        const codeBlockMatch = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (codeBlockMatch) {
            clean = codeBlockMatch[1].trim();
        }
        else {
            if (clean.startsWith('```json')) {
                clean = clean.replace(/^```json\s*/, '').replace(/\s*```$/, '');
            }
            else if (clean.startsWith('```')) {
                clean = clean.replace(/^```\s*/, '').replace(/\s*```$/, '');
            }
        }
        // 2. Extract balanced JSON bounds: find first { or [ and corresponding last } or ]
        const firstBrace = clean.indexOf('{');
        const firstBracket = clean.indexOf('[');
        if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
            const lastBrace = clean.lastIndexOf('}');
            if (lastBrace !== -1) {
                clean = clean.substring(firstBrace, lastBrace + 1);
            }
        }
        else if (firstBracket !== -1) {
            const lastBracket = clean.lastIndexOf(']');
            if (lastBracket !== -1) {
                clean = clean.substring(firstBracket, lastBracket + 1);
            }
        }
        // 3. Fix unescaped backslashes in JSON (e.g. \frac, \alpha, \times from LaTeX math)
        // In valid JSON strings, backslashes must be followed by ", \, /, b, f, n, r, t, or uXXXX
        // We protect already escaped valid characters and double escape lone backslashes
        try {
            JSON.parse(clean);
            return clean;
        }
        catch {
            // Step A: temporarily protect valid escape sequences
            const placeholder = '___ESCAPED_BS___';
            let fixed = clean.split('\\\\').join(placeholder);
            // Double-escape any backslash not followed by valid JSON escape character
            fixed = fixed.replace(/\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, '\\\\');
            fixed = fixed.split(placeholder).join('\\\\');
            // Step B: remove trailing commas before closing braces/brackets
            fixed = fixed.replace(/,\s*([}\]])/g, '$1');
            return fixed;
        }
    }
    static fallbackRoadmap(subject, preferences, extractedText) {
        return {
            title: `${subject} Mastery Roadmap`,
            subject: subject,
            description: `Structured adaptive learning path for ${subject}, tuned to ${preferences.preferred_difficulty} difficulty and ${preferences.learning_speed} pace.`,
            modules: [
                {
                    title: 'Module 1: Foundations & Core Concepts',
                    description: `Master the essential definitions, axioms, and introductory principles of ${subject}.`,
                    topics: [
                        {
                            title: `Introduction & Fundamentals of ${subject}`,
                            description: `Core principles, context, and fundamental building blocks.`,
                            estimated_minutes: 20,
                            difficulty: 'beginner',
                            prerequisites: [],
                            learning_objectives: [
                                `Define core concepts of ${subject}`,
                                `Understand why ${subject} matters`,
                                `Identify fundamental terminology`
                            ]
                        },
                        {
                            title: `Primary Mechanics & Operations`,
                            description: `How basic operations and procedures function in ${subject}.`,
                            estimated_minutes: 25,
                            difficulty: 'medium',
                            prerequisites: [`Introduction & Fundamentals of ${subject}`],
                            learning_objectives: [
                                `Apply primary operations`,
                                `Avoid common foundational errors`,
                                `Solve introductory problems`
                            ]
                        }
                    ]
                },
                {
                    title: 'Module 2: Intermediate Techniques & Structural Methods',
                    description: `Deepen understanding through combined mechanics, multi-step problem solving, and analytical patterns.`,
                    topics: [
                        {
                            title: `Systematic Methodologies in ${subject}`,
                            description: `Step-by-step frameworks for analyzing problems.`,
                            estimated_minutes: 30,
                            difficulty: 'medium',
                            prerequisites: [`Primary Mechanics & Operations`],
                            learning_objectives: [
                                `Implement analytical workflows`,
                                `Break complex scenarios into manageable components`
                            ]
                        },
                        {
                            title: `Edge Cases & Critical Caveats`,
                            description: `Where standard rules require careful qualification or constraints.`,
                            estimated_minutes: 30,
                            difficulty: 'hard',
                            prerequisites: [`Systematic Methodologies in ${subject}`],
                            learning_objectives: [
                                `Identify boundaries where standard assumptions fail`,
                                `Formulate robust alternative solutions`
                            ]
                        }
                    ]
                },
                {
                    title: 'Module 3: Advanced Applications & Synthesis',
                    description: `Real-world applications, comprehensive problem solving, and synthesis of learned concepts.`,
                    topics: [
                        {
                            title: `Real-World Case Studies & Applied Problems`,
                            description: `Tackle realistic scenarios combining multiple modules.`,
                            estimated_minutes: 35,
                            difficulty: 'hard',
                            prerequisites: [`Edge Cases & Critical Caveats`],
                            learning_objectives: [
                                `Synthesize cross-topic principles`,
                                `Critique practical implementations`
                            ]
                        },
                        {
                            title: `Final Mastery & Comprehensive Review`,
                            description: `Comprehensive evaluation and synthesis of ${subject}.`,
                            estimated_minutes: 30,
                            difficulty: 'hard',
                            prerequisites: [`Real-World Case Studies & Applied Problems`],
                            learning_objectives: [
                                `Demonstrate complete mastery across all modules`,
                                `Explain concepts fluently to beginners`
                            ]
                        }
                    ]
                }
            ]
        };
    }
    static fallbackLesson(topicTitle, subject, preferences) {
        return {
            concept_summary: `${topicTitle} is a foundational pillar within ${subject}. Understanding this concept enables you to analyze complex problems by breaking them down into manageable, predictable elements.`,
            detailed_explanation: `### Understanding ${topicTitle}

In studying **${subject}**, **${topicTitle}** serves as an indispensable building block. 

#### 1. The Core Principle
Rather than memorizing abstract formulas or isolated facts, focus on the underlying mechanism. At its heart, ${topicTitle} establishes a relationship between input conditions and expected outputs.

#### 2. Why It Matters
When working on real-world systems, failing to account for this concept frequently leads to subtle failures or miscalculations. By mastering the core rule here, you build intuition that makes future advanced topics much simpler.

#### 3. Step-by-Step Breakdown
1. **Identify the Given State**: Clarify variables, constraints, and assumptions.
2. **Apply the Transformation Rule**: Execute the core method associated with ${topicTitle}.
3. **Verify Edge Cases**: Check whether boundary conditions or non-standard states alter the result.

#### 4. Practical Takeaways
Keep this principle in mind: consistency in applying the fundamental steps yields predictable mastery.`,
            key_takeaways: [
                `Understand the core relationship before jumping to calculations`,
                `Always check boundary constraints and edge cases`,
                `Apply the standard 3-step verification workflow for reliable results`
            ],
            real_world_examples: [
                `Designing software architecture where modular separation prevents ripple errors`,
                `Financial risk modeling where missing boundary constraints leads to cascading false predictions`
            ],
            analogies: [
                `Think of ${topicTitle} like the transmission system in a vehicle: it translates raw engine power into controlled, forward momentum.`
            ],
            common_misconceptions: [
                `Believing that memorizing the final formula is sufficient without understanding what each variable represents.`
            ]
        };
    }
    static fallbackQuestions(topicTitle, lesson, count, preferences) {
        return [
            {
                question_text: `What is the primary role of ${topicTitle} within the broader study of this subject?`,
                question_type: 'mcq',
                options: [
                    `To act as a core structural building block enabling predictable outcomes`,
                    `To replace all preceding prerequisites without review`,
                    `To increase computational overhead unnecessarily`,
                    `To serve purely as theoretical notation with no practical application`
                ],
                correct_answer: 0,
                explanation: `${topicTitle} provides the essential structure that allows predictable analysis and prevents cascading errors.`,
                difficulty: 'medium',
                targeted_concept: 'Foundational Role & Definition'
            },
            {
                question_text: `True or False: Memorizing the end formula is completely sufficient to master ${topicTitle}, even if you do not understand the underlying variables.`,
                question_type: 'true_false',
                options: ['True', 'False'],
                correct_answer: 1, // False
                explanation: `False! Rote memorization fails as soon as non-standard edge cases or combined multi-step problems appear. True conceptual understanding of each variable is essential.`,
                difficulty: 'beginner',
                targeted_concept: 'Conceptual Grasp vs Rote Memorization'
            },
            {
                question_text: `Which of the following actions should be performed first when solving problems involving ${topicTitle}?`,
                question_type: 'mcq',
                options: [
                    `Identify given variables, constraints, and assumptions clearly`,
                    `Immediately guess the final numerical answer`,
                    `Skip directly to the most complex edge cases`,
                    `Assume all boundary constraints are zero`
                ],
                correct_answer: 0,
                explanation: `The first step in any robust problem-solving workflow is to clearly define the inputs, constraints, and operational context.`,
                difficulty: 'medium',
                targeted_concept: 'Systematic Workflow'
            },
            {
                question_text: `What usually happens when boundary conditions and edge cases are ignored in practical implementations of ${topicTitle}?`,
                question_type: 'mcq',
                options: [
                    `Subtle failures, erroneous outputs, or system breakdown`,
                    `The system automatically achieves maximum efficiency`,
                    `Prerequisites are automatically bypassed`,
                    `No impact at all`
                ],
                correct_answer: 0,
                explanation: `Ignoring boundary conditions is the leading cause of unexpected failures and miscalculations.`,
                difficulty: 'hard',
                targeted_concept: 'Edge Cases and Boundaries'
            }
        ];
    }
}
exports.GeminiService = GeminiService;
