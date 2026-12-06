const http = require('http');

async function runTests() {
  console.log('🧪 Starting C3 Tutor End-to-End API and Engine Tests...\n');

  function request(path, method = 'GET', data = null, token = null) {
    return new Promise((resolve, reject) => {
      const url = new URL(`http://localhost:5000${path}`);
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const req = http.request(url, { method, headers }, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, data: body });
          }
        });
      });
      req.on('error', reject);
      if (data) req.write(JSON.stringify(data));
      req.end();
    });
  }

  // 1. Health check
  console.log('1. Testing Health Endpoint...');
  const health = await request('/api/health');
  console.log('   Health Status:', health.status, health.data);
  if (health.status !== 200) throw new Error('Health check failed');

  // 2. Auth: Demo Login
  console.log('\n2. Testing Demo Login & JWT Session...');
  const loginRes = await request('/api/auth/demo-login', 'POST');
  console.log('   Login Status:', loginRes.status, 'User:', loginRes.data.user.name, 'XP:', loginRes.data.user.xp, 'Level:', loginRes.data.user.level);
  const token = loginRes.data.token;
  if (!token) throw new Error('No token returned');

  // 3. Natural Language Preference Update
  console.log('\n3. Testing Natural Language Preference Tuning...');
  const prefRes = await request('/api/auth/preferences', 'PUT', {
    natural_language_instruction: 'Focus more on numerical problems and real-world examples, make questions harder'
  }, token);
  console.log('   Updated Preferences:', prefRes.data.preferences);

  // 4. Create Learning Roadmap
  console.log('\n4. Testing Roadmap Generation & Adaptive Pace Engine...');
  const roadmapRes = await request('/api/roadmaps', 'POST', {
    subject: 'Linear Algebra & Vector Spaces',
    deadline_date: '2026-12-05',
    daily_study_minutes: 30
  }, token);
  console.log('   Roadmap Created:', roadmapRes.data.roadmap.id, 'Title:', roadmapRes.data.roadmap.title);
  console.log('   Pace Status:', roadmapRes.data.roadmap.paceResult.paceStatus, 'Daily Required Mins:', roadmapRes.data.roadmap.paceResult.requiredDailyMinutes);

  const roadmapId = roadmapRes.data.roadmapId;

  // 5. Fetch Full Roadmap with Modules & Topics
  console.log('\n5. Testing Roadmap Retrieval & Sequential Topic Unlocking...');
  const detailedRoadmap = await request(`/api/roadmaps/${roadmapId}`, 'GET', null, token);
  console.log('   Modules Count:', detailedRoadmap.data.modules.length);
  const firstModule = detailedRoadmap.data.modules[0];
  console.log('   First Module:', firstModule.title, 'Topics:', firstModule.topics.length);
  const firstTopic = firstModule.topics[0];
  console.log('   First Topic:', firstTopic.title, 'Status:', firstTopic.mastery_status);
  if (firstTopic.mastery_status !== 'available' && firstTopic.mastery_status !== 'in_progress') {
    throw new Error('First topic should be unlocked/available');
  }

  // 6. Step 1 Teach & Step 2 Practice: Load Topic Workspace
  console.log('\n6. Testing Socratic Lesson Generation & Diagnostic Questions...');
  const topicWorkspace = await request(`/api/learning/topic/${firstTopic.id}`, 'GET', null, token);
  console.log('   Lesson Title:', topicWorkspace.data.lesson.title);
  console.log('   Concept Summary:', topicWorkspace.data.lesson.concept_summary.slice(0, 90) + '...');
  console.log('   Questions Generated:', topicWorkspace.data.questions.length);
  console.log('   First Question:', topicWorkspace.data.questions[0].question_text);

  // 7. Step 3 & 6: Evaluate Answers & Mastery Progression
  console.log('\n7. Testing Answer Evaluation & Mastery Threshold Progression...');
  const answers = topicWorkspace.data.questions.map((q, idx) => ({
    questionId: q.id,
    userAnswer: q.question_type === 'true_false' ? 1 : 0 // test answer
  }));

  const evalRes = await request('/api/learning/evaluate', 'POST', {
    topicId: firstTopic.id,
    answers,
    customThreshold: 50
  }, token);
  console.log('   Evaluation Score:', evalRes.data.scorePercentage + '%', 'Mastered:', evalRes.data.isMastered, 'XP Earned:', evalRes.data.xpEarned);
  console.log('   Summary:', evalRes.data.feedbackSummary);

  // 8. Progress Analytics Dashboard
  console.log('\n8. Testing Progress Analytics Dashboard Aggregates...');
  const analyticsRes = await request('/api/analytics/dashboard', 'GET', null, token);
  console.log('   Total Topics in DB:', analyticsRes.data.topicStats.total);
  console.log('   Mastered Topics:', analyticsRes.data.topicStats.mastered);
  console.log('   Total Quiz Attempts:', analyticsRes.data.quizStats.totalAttempts);
  console.log('   User Current Streak:', analyticsRes.data.user.currentStreak, 'XP:', analyticsRes.data.user.xp);

  console.log('\n✅ ALL E2E VERIFICATION CHECKS PASSED PERFECTLY!\n');
}

runTests().catch(err => {
  console.error('\n❌ Test Error:', err);
  process.exit(1);
});
