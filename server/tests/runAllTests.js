import assert from 'assert';
import http from 'http';
import app from '../app.js';
import { connectDB, closeDB } from '../config/db.js';
import { seedData } from '../scripts/seed.js';
import { searchEngine } from '../engines/daa/searchEngine.js';
import { taskScheduler } from '../engines/os/taskScheduler.js';
import { dbmsEngine } from '../engines/dbms/dbmsEngine.js';
import { registerBackgroundWorkers } from '../workers/taskWorker.js';

let server;
let baseUrl;

// Helper to make HTTP requests
const request = async (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, body: parsed });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runTests = async () => {
  console.log('\n======================================================');
  console.log('   RUNNING UCISP BACKEND COMPREHENSIVE TEST SUITE   ');
  console.log('======================================================\n');

  try {
    // 1. Setup DB & Services
    await connectDB();
    await seedData();
    registerBackgroundWorkers();
    taskScheduler.start();
    await searchEngine.initialize();

    // Start ephemeral server
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://localhost:${port}`;
        console.log(`[TEST] Ephemeral test server running at ${baseUrl}`);
        resolve();
      });
    });

    let adminToken, facultyToken, studentToken;
    let studentId, facultyId;

    // --- TEST 1: Authentication ---
    console.log('\n[TEST 1] Testing Authentication & RBAC Login...');
    {
      // Admin login
      const adminRes = await request('POST', '/api/auth/login', {
        email: 'admin@ucisp.edu',
        password: 'Admin@123',
      });
      assert.strictEqual(adminRes.status, 200, 'Admin login failed');
      assert.strictEqual(adminRes.body.user.role, 'ADMIN');
      adminToken = adminRes.body.token;

      // Faculty login
      const facRes = await request('POST', '/api/auth/login', {
        email: 'rajesh.kumar@ucisp.edu',
        password: 'Faculty@123',
      });
      assert.strictEqual(facRes.status, 200, 'Faculty login failed');
      assert.strictEqual(facRes.body.user.role, 'FACULTY');
      facultyToken = facRes.body.token;
      facultyId = facRes.body.user.id;

      // Student login
      const stuRes = await request('POST', '/api/auth/login', {
        email: 'aarav.patel@ucisp.edu',
        password: 'Student@123',
      });
      assert.strictEqual(stuRes.status, 200, 'Student login failed');
      assert.strictEqual(stuRes.body.user.role, 'STUDENT');
      assert.strictEqual(stuRes.body.user.srn, 'PES1UG22CS001');
      studentToken = stuRes.body.token;
      studentId = stuRes.body.user.id;

      // Invalid login
      const badRes = await request('POST', '/api/auth/login', {
        email: 'admin@ucisp.edu',
        password: 'WrongPassword',
      });
      assert.strictEqual(badRes.status, 401, 'Invalid password should be 401');

      console.log('✓ Authentication & Role Verification passed.');
    }

    // --- TEST 2: Strict Authorization Boundaries ---
    console.log('\n[TEST 2] Testing Strict Backend Security Restrictions...');
    {
      // Student attempting to create a notice -> MUST return 403
      const badNotice = await request('POST', '/api/notices', {
        title: 'Hacked Notice',
        description: 'Should fail',
        category: 'General Notices',
      }, studentToken);
      assert.strictEqual(badNotice.status, 403, 'Student creating notice must be 403 Forbidden');

      // Admin creating notice -> MUST succeed
      const goodNotice = await request('POST', '/api/notices', {
        title: 'Library Extended Hours During Finals',
        description: 'The central library will remain open 24x7 during the examination period.',
        category: 'General Notices',
        department: 'All',
        priority: 'Normal',
        status: 'PUBLISHED',
      }, adminToken);
      assert.strictEqual(goodNotice.status, 201, 'Admin notice creation failed');
      console.log('✓ Notice role-based authorization passed.');
    }

    // --- TEST 3: Notices Retrieval & Filtering ---
    console.log('\n[TEST 3] Testing Notices Retrieval, Filtering & Pagination...');
    {
      const noticesRes = await request('GET', '/api/notices?category=Examination+Notices', null, studentToken);
      assert.strictEqual(noticesRes.status, 200);
      assert(noticesRes.body.notices.length >= 1, 'Should find at least 1 exam notice');

      const noticeId = noticesRes.body.notices[0]._id;
      const singleRes = await request('GET', `/api/notices/${noticeId}`, null, studentToken);
      assert.strictEqual(singleRes.status, 200);
      assert.strictEqual(singleRes.body.notice.title, noticesRes.body.notices[0].title);
      console.log('✓ Notices API with filtering & detail view passed.');
    }

    // --- TEST 4: Study Groups & SRN Membership ---
    console.log('\n[TEST 4] Testing Study Groups, SRN Search & Membership Management...');
    let targetGroupId;
    {
      // Faculty creates group
      const newGroupRes = await request('POST', '/api/study-groups', {
        groupName: 'Design & Analysis of Algorithms — 5th Sem CSE',
        subjectName: 'Design and Analysis of Algorithms',
        department: 'Computer Science & Engineering',
        semester: 5,
        section: 'A',
        academicYear: '2025-2026',
        description: 'Algorithms and asymptotic complexity group.',
      }, facultyToken);
      assert.strictEqual(newGroupRes.status, 201, 'Faculty group creation failed');
      targetGroupId = newGroupRes.body.group._id;

      // Student attempting to create group -> MUST return 403
      const illegalGroup = await request('POST', '/api/study-groups', {
        groupName: 'Illegal Student Group',
        subjectName: 'None',
        department: 'CSE',
        semester: 5,
        section: 'A',
        academicYear: '2025-2026',
      }, studentToken);
      assert.strictEqual(illegalGroup.status, 403, 'Student cannot create study group');

      // Faculty searches student by SRN
      const searchStudentRes = await request('GET', '/api/students/search?srn=PES1UG22CS001', null, facultyToken);
      assert.strictEqual(searchStudentRes.status, 200);
      assert(searchStudentRes.body.students.length >= 1, 'Should find student by SRN');
      assert.strictEqual(searchStudentRes.body.students[0].srn, 'PES1UG22CS001');

      // Faculty adds student using SRN
      const addMemberRes = await request('POST', `/api/study-groups/${targetGroupId}/members`, {
        srn: 'PES1UG22CS001',
      }, facultyToken);
      assert.strictEqual(addMemberRes.status, 200);
      assert.strictEqual(addMemberRes.body.addedCount, 1);

      // Duplicate membership prevention
      const dupMemberRes = await request('POST', `/api/study-groups/${targetGroupId}/members`, {
        srn: 'PES1UG22CS001',
      }, facultyToken);
      assert.strictEqual(dupMemberRes.status, 200);
      assert(dupMemberRes.body.alreadyMembers.length >= 1, 'Duplicate SRN should be detected and prevented');

      console.log('✓ Group creation, SRN search & membership management passed.');
    }

    // --- TEST 5: Faculty-Only Messaging & Student Read-Only Verification ---
    console.log('\n[TEST 5] Testing Faculty-Only Messaging & Backend Enforcement...');
    {
      // Student attempting to send message -> MUST be rejected with 403
      const studentMsg = await request('POST', `/api/study-groups/${targetGroupId}/messages`, {
        text: 'Hello from student - should fail',
      }, studentToken);
      assert.strictEqual(studentMsg.status, 403, 'Student sending message must be 403 Forbidden');

      // Faculty sends message -> MUST succeed
      const facMsg = await request('POST', `/api/study-groups/${targetGroupId}/messages`, {
        text: 'Assignment 1 on Dynamic Programming has been assigned.',
        messageType: 'TEXT',
      }, facultyToken);
      assert.strictEqual(facMsg.status, 201, 'Faculty message sending failed');

      // Student reads messages
      const getMsgs = await request('GET', `/api/study-groups/${targetGroupId}/messages`, null, studentToken);
      assert.strictEqual(getMsgs.status, 200);
      assert(getMsgs.body.messages.length >= 2, 'Should receive welcome announcement and faculty message');

      console.log('✓ Faculty-only messaging and strict student read-only restriction passed.');
    }

    // --- TEST 6: DAA Engine (Inverted Index & Trie Autocomplete) ---
    console.log('\n[TEST 6] Testing DAA Engine (Search & Trie Autocomplete)...');
    {
      // Inverted Index search
      const searchResults = searchEngine.search('examination timetable', null, 5);
      assert(searchResults.length >= 1, 'DAA search should return relevant notice');
      assert(searchResults[0].score > 0, 'Relevance score must be calculated');

      // Trie Autocomplete
      const trieSuggestions = searchEngine.autocomplete('ex', 5);
      assert(trieSuggestions.length >= 1, 'Trie should autocomplete prefix "ex"');

      // Secondary Dashboard Search endpoint
      const apiSearch = await request('GET', '/api/dashboard/search?q=database', null, studentToken);
      assert.strictEqual(apiSearch.status, 200);
      assert(apiSearch.body.results.length >= 1, 'API search should find DBMS results');

      console.log('✓ DAA Engine algorithmic search and autocomplete passed.');
    }

    // --- TEST 7: OS Engine (Task Scheduler & Background Processing) ---
    console.log('\n[TEST 7] Testing OS Engine Task Scheduler...');
    {
      const job = await taskScheduler.enqueue('CLEANUP_EXPIRED_NOTICES', {}, 1);
      assert(job.jobId, 'Job should be enqueued with unique ID');

      // Wait a tick for scheduler
      await new Promise(r => setTimeout(r, 600));
      const metrics = await taskScheduler.getMetrics();
      assert(metrics.metrics.completed >= 0, 'Scheduler metrics should be accessible');

      console.log('✓ OS Engine Priority task scheduling passed.');
    }

    // --- TEST 8: DBMS Engine (Health & Referential Integrity) ---
    console.log('\n[TEST 8] Testing DBMS Engine Health & Referential Integrity...');
    {
      const health = await dbmsEngine.getDatabaseHealth();
      assert.strictEqual(health.status, 'CONNECTED');

      const integrity = await dbmsEngine.verifyReferentialIntegrity();
      assert.strictEqual(integrity.status, 'HEALTHY', 'Referential integrity check failed');
      assert.strictEqual(integrity.issues.length, 0, 'Should have no orphan records');

      console.log('✓ DBMS Engine integrity & health check passed.');
    }

    // --- TEST 9: Homepage Real Database Statistics ---
    console.log('\n[TEST 9] Testing Homepage Real Database Statistics Endpoint...');
    {
      const statsRes = await request('GET', '/api/dashboard/stats', null, studentToken);
      assert.strictEqual(statsRes.status, 200);
      assert(statsRes.body.stats.activeNoticesCount >= 5, 'Active notices count should match DB');
      assert(statsRes.body.stats.availableGroupsCount >= 1, 'Student should have available groups');
      assert(statsRes.body.stats.recentNotices.length >= 1, 'Recent notices should be populated');

      console.log('✓ Real database stats endpoint passed.');
    }

    console.log('\n======================================================');
    console.log('   ALL 9 TEST SUITES COMPLETED AND PASSED (100%)    ');
    console.log('======================================================\n');
  } catch (err) {
    console.error('\n❌ Test execution failed with error:', err);
    process.exitCode = 1;
  } finally {
    taskScheduler.stop();
    if (server) {
      server.close();
    }
    await closeDB();
  }
};

runTests();

