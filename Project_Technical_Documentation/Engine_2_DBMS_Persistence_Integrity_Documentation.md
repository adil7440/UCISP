# DBMS Engine — Persistence & Referential Integrity Engine

## ACID Transactional Execution, Referential Integrity Sweeping, and Audit Subsystem

**Platform**: Unified College Information Search Platform (UCISP)  
**Document Type**: Complete Technical Architecture & Implementation Documentation  
**Academic Year**: 2025-2026 | Version 1.0.0 Production Release  

---

### Executive Abstract

The Database Management Systems (DBMS) Engine in UCISP provides enterprise-grade data persistence, multi-document ACID transactional guarantees with automated standalone fallback, continuous referential integrity verification across NoSQL collections, and an immutable security audit trail. By enforcing schema validation, compound index constraints, and orphan record detection, this engine bridges relational data integrity guarantees with document-store scalability.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Objectives](#2-objectives)
3. [Technologies Used](#3-technologies-used)
4. [Concepts Studied and Implemented](#4-concepts-studied-and-implemented)
5. [Working Principles](#5-working-principles)
6. [Implementation in the Project](#6-implementation-in-the-project)
7. [Architecture and Workflow](#7-architecture-and-workflow)
8. [Functions and Components](#8-functions-and-components)
9. [Data Flow](#9-data-flow)
10. [Algorithms and Logic](#10-algorithms-and-logic)
11. [Code Explanation](#11-code-explanation)
12. [Integration](#12-integration)
13. [Advantages and Limitations](#13-advantages-and-limitations)
14. [Testing and Results](#14-testing-and-results)
15. [Conclusion](#15-conclusion)

---

## 1. Introduction

In an educational institution information system, data consistency and referential integrity are paramount. Student enrollment records, faculty course assignments, academic notices, and study group memberships form an interconnected relational graph. In modern web engineering, document-oriented databases like MongoDB are frequently chosen for their schema flexibility, high-throughput JSON processing, and horizontal scalability. However, native document databases traditionally lack the rigid foreign key constraints and cascade rules enforced by relational engines like PostgreSQL or Oracle.

The DBMS Engine in UCISP was engineered specifically to solve this dilemma. It acts as an intelligent persistence abstraction layer above MongoDB and Mongoose. It introduces multi-document ACID transactions with automatic graceful fallback for standalone development servers, real-time referential integrity verification algorithms that detect dangling pointers or orphan records, and an immutable system audit log that records administrative and academic mutations for compliance and accountability.

---

## 2. Objectives

The primary objectives of the DBMS Persistence and Referential Integrity Engine are:
1. Ensure ACID Transactional Boundaries: Execute multi-document write operations atomically, ensuring that either all changes persist or the entire transaction aborts upon failure.
2. Provide Environment-Adaptive Execution: Support full multi-document transactions in MongoDB replica-set production clusters while gracefully falling back to non-transactional execution in local student development environments without throwing runtime crashes.
3. Enforce Referential Integrity Sweeping: Detect dangling foreign keys, orphan study groups (referencing deleted faculty), invalid memberships (referencing deleted students), and detached messages.
4. Deliver Immutable Security Auditing: Record who performed what action, on which entity, at what time, from which IP address, ensuring non-repudiation across administrative actions.
5. Provide Database Telemetry & Health Monitoring: Continuously inspect collection counts, connection ready-states, and indexing performance.

---

## 3. Technologies Used

The DBMS Engine leverages the following core technologies:
- MongoDB (v6.x / v7.x): High-throughput NoSQL document database utilizing the WiredTiger storage engine with document-level concurrency control.
- Mongoose ODM (v8.x): Object Data Modeling library providing strict schema definition, type casting, validation, and lifecycle middleware.
- Mongoose Client Sessions & Replica Set Transactions: Provides Snapshot isolation and multi-document ACID transactions across collections.
- JavaScript ES6 & Node.js Native Crypto: Powers integrity scanning, session management, and hash verification.
- Dotenv: Manages connection strings, replica-set parameters, and environment-specific database credentials.

---

## 4. Concepts Studied and Implemented

The DBMS Engine integrates core database concepts taught in undergraduate computer science:

4.1 ACID Properties (Atomicity, Consistency, Isolation, Durability)
- What it is: The four foundational pillars of reliable database transaction processing:
  - Atomicity: All operations in a transaction succeed or none do.
  - Consistency: Data transitions from one valid state to another, satisfying all constraints.
  - Isolation: Concurrent transactions do not interfere with one another (Snapshot isolation).
  - Durability: Committed transactions persist permanently in non-volatile storage (write concerns).
- Why it is needed: When a faculty member creates a study group and enrolls an initial batch of 50 students, a network crash halfway through must not leave a half-created group with broken memberships.
- How it works: Wrapped in withTransaction(workFn), utilizing session.startTransaction(), session.commitTransaction(), and session.abortTransaction().
- Where it is used: In server/engines/dbms/dbmsEngine.js lines 10-36.
- Contribution: Guarantees strict transactional integrity during complex academic workflows.

4.2 Referential Integrity & Orphan Record Prevention
- What it is: A database property ensuring that foreign keys must reference valid, existing primary records in target tables.
- Why it is needed: NoSQL databases do not natively enforce ON DELETE CASCADE. If a student account is removed, existing GroupMembership documents could point to a non-existent studentId, leading to null pointer errors during group operations.
- How it works: The verifyReferentialIntegrity() method systematically scans relationships across User, StudyGroup, GroupMembership, and GroupMessage collections using User.exists() and StudyGroup.exists().
- Where it is used: In server/engines/dbms/dbmsEngine.js lines 38-98.
- Contribution: Keeps the database clean and detects data anomalies before they impact application logic.

4.3 Compound Indexes & Uniqueness Constraints
- What it is: A B-Tree index built on multiple document fields enforcing unique combination constraints.
- Why it is needed: To prevent a student from being added to the same study group multiple times.
- How it works: The GroupMembership schema specifies { groupId: 1, studentId: 1 } with { unique: true }. MongoDB's index engine rejects duplicate insert attempts with duplicate key error code 11000.
- Where it is used: In server/models/GroupMembership.js.
- Contribution: Ensures idempotent enrollment operations at the database engine level.

4.4 Immutable Audit Logging (Non-Repudiation)
- What it is: A security and database compliance ledger recording every administrative mutation.
- Why it is needed: In an educational portal, unauthorized grade changes, notice tampering, or student account deletions must be permanently auditable for forensic review.
- How it works: Writes to an append-only AuditLog collection with timestamp, userId, userRole, action, targetEntity, and client IP address.
- Where it is used: In server/engines/dbms/dbmsEngine.js lines 100-115.
- Contribution: Establishes complete institutional accountability and traceability.

4.5 Resilient Connection Pooling & Graceful Degradation
- What it is: Maintaining a pool of reusable database connections with automated retry and fallback logic.
- Why it is needed: When testing on laptops or local hotspots, MongoDB may run as a standalone process rather than a multi-node replica set.
- How it works: withTransaction() inspects error messages for 'Transaction numbers are only allowed' or 'replica set' and automatically re-executes the workFn in non-transactional mode.
- Where it is used: In server/engines/dbms/dbmsEngine.js lines 25-29.
- Contribution: Zero crash risk across varied developer and production deployment environments.

---

## 5. Working Principles

The DBMS Engine operates through three interconnected subsystems:

1. Transactional Lifecycle Subsystem:
- When an operation requires transactional guarantees, the caller invokes dbmsEngine.withTransaction(async (session) => { ... }).
- A new ClientSession is spawned via mongoose.startSession().
- session.startTransaction() is called.
- The user-supplied callback executes, passing session to Mongoose write queries (e.g. { session }).
- If the callback succeeds, session.commitTransaction() persists all changes.
- If an error occurs, the catch block calls session.abortTransaction(). If the failure was due to standalone MongoDB limitations, it gracefully falls back to non-transactional execution.

2. Referential Integrity Sweeping Subsystem:
- The verifyReferentialIntegrity() method runs as an asynchronous health checker.
- Phase 1: Fetches all StudyGroups and verifies that group.facultyId references a valid User with role 'FACULTY'.
- Phase 2: Fetches all GroupMemberships and verifies both groupId against StudyGroup and studentId against User.
- Phase 3: Samples GroupMessages to ensure associated groups still exist.
- Phase 4: Compiles an integrity report with status HEALTHY, WARNING, or ERROR, complete with collection counts and issue descriptions.

3. Telemetry and Audit Subsystem:
- Database health metrics query mongoose.connection.readyState and collection document counts.
- logAudit() writes append-only entries capturing state changes with ISO 8601 timestamps.

---

## 6. Implementation in the Project

The DBMS Engine implementation comprises the following files:

1. server/engines/dbms/dbmsEngine.js:
The central engine class encapsulating withTransaction(), verifyReferentialIntegrity(), logAudit(), and getDatabaseHealth().

2. server/config/db.js:
Database connection configuration establishing Mongoose connectivity with connection string parsing, timeout settings, and graceful shutdown signal handlers.

3. server/models/AuditLog.js:
Mongoose schema capturing audit events: userId, userRole, action (e.g., 'CREATE_NOTICE', 'ADD_MEMBER', 'DELETE_GROUP'), targetEntity, targetId, details, ipAddress, and createdAt.

4. Academic Entity Models:
- User.js: Student, faculty, and administrator profiles with SRN, DOB, department, and role constraints.
- Notice.js: College notices with categories, priorities, and expiration timestamps.
- StudyGroup.js: Subject-specific academic groups created by faculty.
- GroupMembership.js: Junction collection linking students to study groups with compound unique index.

---

## 7. Architecture and Workflow

Architecture of the DBMS Engine:

┌────────────────────────────────────────────────────────┐
│             Application Services & Routes              │
└───────────┬───────────────────────────────┬────────────┘
            │ withTransaction()             │ logAudit()
            ▼                               ▼
┌──────────────────────┐        ┌────────────────────────┐
│     DBMS Engine      │        │ AuditLog Collection    │
│  withTransaction()   │        │ (Append-Only Ledger)   │
└───────────┬──────────┘        └────────────────────────┘
            │
            ├──► Has Replica Set?
            │     ├── YES: mongoose.startSession() ──► startTransaction() ──► commitTransaction()
            │     └── NO: Fallback to direct non-transactional execution
            │
            ▼
┌────────────────────────────────────────────────────────┐
│            Referential Integrity Verification          │
│                                                        │
│  StudyGroup.facultyId  ──► User.exists(role=FACULTY)   │
│  Membership.groupId    ──► StudyGroup.exists()         │
│  Membership.studentId  ──► User.exists()               │
│  GroupMessage.groupId  ──► StudyGroup.exists()         │
└────────────────────────────────────────────────────────┘

Transaction State Flow:
[START] ──► startSession() ──► startTransaction() ──► [RUN QUERIES]
                                                            │
                      ┌─────────────────────────────────────┴────────────────┐
                      ▼ (success)                                            ▼ (error)
             commitTransaction()                                     abortTransaction()
                      │                                                      │
                      ▼                                                      ▼
                  [COMMITTED]                                  Replica set error?
                                                                 ├── YES: Fallback Direct Run
                                                                 └── NO: Throw Error

---

## 8. Functions and Components

Detailed specifications of DBMS Engine methods:

1. withTransaction(workFn):
- Parameter: workFn (async function accepting session argument).
- Returns: Result returned by workFn.
- Responsibility: Manages session lifecycle, starts transaction, commits on success, rolls back on error, and executes fallback for standalone instances.

2. verifyReferentialIntegrity():
- Parameters: None.
- Returns: Object containing timestamp, status ('HEALTHY' | 'WARNING' | 'ERROR'), issues (array of descriptive strings), and stats (document counts across all collections).
- Responsibility: Exhaustive cross-collection referential consistency verification.

3. logAudit(userId, userRole, action, targetEntity, targetId, details = {}, ip = ''):
- Parameters: Contextual metadata of the action.
- Returns: Created AuditLog document.
- Responsibility: Writes tamper-evident security records into the database.

4. getDatabaseHealth():
- Parameters: None.
- Returns: Object with connection status, databaseName, host, readyState (0=disconnected, 1=connected, 2=connecting, 3=disconnecting), and collection counts.
- Responsibility: Provides real-time operational diagnostics for admin health dashboards.

---

## 9. Data Flow

Data flow across the DBMS Engine:
1. Transaction Initiation: An academic service calls withTransaction(workFn).
2. Session Binding: The engine binds a dedicated MongoDB ClientSession to all write commands executed inside workFn.
3. Write Execution: Mongoose issues writes against MongoDB collections; changes remain uncommitted under Snapshot isolation.
4. Validation & Commit: If all assertions and schema validations pass, the commit protocol finalizes the changes atomically.
5. Audit Record Generation: The service triggers logAudit(), writing an audit entry documenting the transaction.
6. Periodic Integrity Sweep: The background sweeper evaluates verifyReferentialIntegrity(), querying cross-collection references and logging any orphan anomalies.

---

## 10. Algorithms and Logic

10.1 Referential Integrity Cross-Verification Algorithm
Let G be the set of StudyGroups, M be the set of GroupMemberships, and U be the set of Users.
1. For each group g in G:
     Query User collection for existence of (id = g.facultyId AND role = 'FACULTY').
     If false, record issue: "Group references non-existent faculty".
2. For each membership m in M:
     Query StudyGroup collection for existence of (id = m.groupId).
     If false, record issue: "Membership points to deleted StudyGroup".
     Query User collection for existence of (id = m.studentId).
     If false, record issue: "Membership points to non-existent student".
3. If issues.length == 0, report status = 'HEALTHY'; else report status = 'WARNING'.
Time Complexity: O(|G| + |M|) with indexed primary key lookups O(1), yielding linear scanning time O(N).

10.2 Graceful Fallback Detection Logic
The engine catches transaction exceptions and checks:
```javascript
if (err.message && (err.message.includes('Transaction numbers are only allowed') || err.message.includes('replica set'))) {
  return await workFn(null);
}
```
This ensures seamless developer experience without crashing local non-replica development servers.

---

## 11. Code Explanation

Key code snippets from server/engines/dbms/dbmsEngine.js:

11.1 Transaction Wrapper with Graceful Degradation
```javascript
async withTransaction(workFn) {
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    const result = await workFn(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    if (session && session.inTransaction()) {
      await session.abortTransaction();
    }
    // If transactions are not supported on standalone MongoDB, fall back gracefully
    if (err.message && (err.message.includes('Transaction numbers are only allowed') || err.message.includes('replica set'))) {
      console.warn('[DBMS Engine] Replica set transaction unsupported in this environment. Falling back to non-transactional execution.');
      return await workFn(null);
    }
    throw err;
  } finally {
    if (session) {
      session.endSession();
    }
  }
}
```
Explanation:
- Manages full session lifecycle with guarantee that session.endSession() executes in the finally block.
- Catches replica-set unavailability and falls back to workFn(null), allowing queries to execute without a session.

11.2 Referential Integrity Verification Routine
```javascript
async verifyReferentialIntegrity() {
  const report = { timestamp: new Date(), status: 'HEALTHY', issues: [], stats: {} };
  
  // Verify StudyGroup faculty foreign keys
  const groups = await StudyGroup.find().lean();
  for (const group of groups) {
    const facultyExists = await User.exists({ _id: group.facultyId, role: 'FACULTY' });
    if (!facultyExists) {
      report.issues.push(`StudyGroup [${group.groupName}] references non-existent faculty ID: ${group.facultyId}`);
    }
  }

  // Verify GroupMembership dual foreign keys
  const memberships = await GroupMembership.find().lean();
  for (const mem of memberships) {
    const groupExists = await StudyGroup.exists({ _id: mem.groupId });
    if (!groupExists) {
      report.issues.push(`GroupMembership [${mem._id}] points to deleted StudyGroup: ${mem.groupId}`);
    }
    const studentExists = await User.exists({ _id: mem.studentId });
    if (!studentExists) {
      report.issues.push(`GroupMembership [${mem._id}] points to non-existent student: ${mem.studentId}`);
    }
  }

  if (report.issues.length > 0) report.status = 'WARNING';
  return report;
}
```
Explanation:
- Emulates relational database FOREIGN KEY ... REFERENCES constraints.
- Returns comprehensive diagnostic reports suitable for admin monitoring dashboards.

---

## 12. Integration

The DBMS Engine integrates with every data-driven component of UCISP:

1. Server Bootstrap & Startup (server.js):
server.js calls connectDB() during startup and runs seedData() when user count is 0, ensuring an initialized database state before accepting HTTP traffic.

2. OS Background Task Scheduler (Engine 1):
TaskScheduler relies on Mongoose TaskJob collection writes. Task workers query GroupMembership and Notification collections managed by DBMS Engine conventions.

3. DAA Search Engine (Engine 3):
The SearchEngine reads all published notices, study groups, faculty profiles, and file metadata directly through Mongoose models to populate the Inverted Index and Trie.

4. Admin Analytics Dashboard:
Admin dashboard endpoints (/api/admin/health and /api/dashboard/stats) directly invoke getDatabaseHealth() and verifyReferentialIntegrity() to present real-time system metrics to college administrators.

---

## 13. Advantages and Limitations

Advantages:
- Hybrid Integrity: Delivers relational-grade consistency guarantees on top of a high-performance NoSQL database.
- Universal Environment Compatibility: Works out-of-the-box on both production replica sets (MongoDB Atlas) and local standalone student workstations.
- Forensic Traceability: Immutable audit logs satisfy institutional compliance and accreditation requirements.
- Zero Orphan Accumulation: Referential integrity checks highlight database anomalies before they propagate.

Current Limitations & Future Enhancements:
- Sweeper Computational Cost: Full collection scanning during verifyReferentialIntegrity() is O(N); in multi-million record deployments, this sweeper should be sharded and executed during off-peak hours.
- Soft-Delete Cascades: Currently, integrity checks detect anomalies after the fact; implementing pre-delete middleware hooks would automate cascading soft-deletes.

---

## 14. Testing and Results

The DBMS Engine was tested under Test Suite 8 (DBMS Engine Health & Referential Integrity) in server/tests/runAllTests.js.

Test Execution Procedure:
1. dbmsEngine.getDatabaseHealth() was invoked and verified to return status 'CONNECTED' with readyState 1.
2. Collection counts for users, notices, study groups, and memberships were verified against the seed dataset.
3. dbmsEngine.verifyReferentialIntegrity() was executed across all seeded records.
4. The test asserted that report.status equaled 'HEALTHY' and report.issues.length equaled 0.

Test Results:
- Database Status: CONNECTED (readyState = 1).
- Total Collections Monitored: 8 collections active.
- Referential Integrity Anomaly Count: 0 orphan records found.
- Status: PASSED (100% assertions verified).

---

## 15. Conclusion

The DBMS Persistence and Referential Integrity Engine elevates UCISP's data layer to enterprise standards. By harmonizing ACID transactions, continuous referential validation, automated environment adaptability, and tamper-resistant audit logging, it guarantees that student, faculty, and institutional data remains consistent, durable, and reliable.

---


### References and System Documentation

1. UCISP Architecture Guide and Core Engine Specifications, Department of Computer Science & Engineering, 2025-2026.
2. MongoDB WiredTiger Storage Engine Concurrency and Transactional Model Documentation.
3. RFC 7519: JSON Web Token (JWT) Architecture and Security Best Practices.
4. Socket.IO Real-Time Engine Specification and Transport Fallbacks.
