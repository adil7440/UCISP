# UCISP — Unified College Information Search Platform
**A Centralized College Information & Academic Collaboration Platform**

---

## 1. Project Overview

**UCISP (Unified College Information Search Platform)** is a production-quality full-stack web platform built from scratch. It unifies academic notices, department circulars, faculty study materials, and academic communication for students, faculty, and administrators under one role-based web application.

---

## 2. Technology Stack

### Frontend
- **Framework**: React.js 18 + Vite
- **Language**: JavaScript (JSX only, strict no-TypeScript)
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM v6
- **HTTP Client**: Axios
- **Real-Time Client**: Socket.IO Client
- **Icons**: Lucide React
- **Animations**: Framer Motion

### Backend
- **Runtime**: Node.js v24 (ES Modules `"type": "module"`)
- **Web Framework**: Express.js
- **Architecture**: REST API + WebSockets
- **Authentication**: JWT (JSON Web Tokens) with 7-day expiration
- **Password Hashing**: bcryptjs (10 salt rounds)
- **File Uploads**: Multer (disk storage, MIME validation, 25MB max)
- **Real-time Engine**: Socket.IO
- **Security**: Helmet, Express Rate Limit, CORS

### Database
- **Database**: MongoDB
- **ODM**: Mongoose 8
- **Indexes**: Unique compound index `{ groupId: 1, studentId: 1 }` on `GroupMembership`, sparse unique index on Student `srn`, priority/status compound indexes on `Notice`, and atomic scheduling indexes on `TaskJob`.
- **In-process Engine**: Automatically includes `mongodb-memory-server` fallback for zero-configuration testing.

---

## 3. Four Core Engineering Engines

### E1 — OS Engine (Background Task Scheduling & Concurrency)
- **Task Queue**: MongoDB-backed task scheduler (`TaskJob` collection).
- **Scheduling Algorithms**: Priority Scheduling (High: 1, Normal: 2, Low: 3) combined with FCFS (First-Come, First-Served) within matching priority.
- **Worker Pool**: Configurable concurrency pool with atomic task claiming (`findOneAndUpdate` with `claimedBy` and `claimedAt`).
- **Resilience**: Exponential retry counter and execution timing metrics.
- **Workers Registered**:
  - `DISPATCH_GROUP_NOTIFICATIONS`: Async notification delivery to all enrolled students.
  - `DISPATCH_NOTICE_NOTIFICATIONS`: Async broadcast of high-priority notices.
  - `CLEANUP_EXPIRED_NOTICES`: Scheduled cleanup of expired notices.

### E2 — DBMS Engine (Reliable Persistence & Integrity)
- **Mongoose Persistence**: Fully typed schema validation across 9 collections (`User`, `Notice`, `StudyGroup`, `GroupMembership`, `GroupMessage`, `FileMetadata`, `Notification`, `AuditLog`, `TaskJob`).
- **Referential Integrity Verifier**: `verifyReferentialIntegrity()` scans for dangling foreign keys or orphan memberships.
- **Transactions Support**: `withTransaction()` wrapper with automatic fallback for standalone environments.
- **Security & Audit Logs**: Centralized `logAudit()` recording user actions, IP addresses, and target entities.

### E3 — DAA Engine (Intelligent Search & Autocomplete)
- **Text Preprocessing**: Tokenization, lowercasing, punctuation stripping, and stopword elimination.
- **Inverted Index**: Pure JavaScript `Map<term, Map<docId, Posting>>` inverted index storing term frequency (TF) and positions.
- **Relevance Ranking**: Logarithmic smoothed Inverse Document Frequency (IDF) and TF-IDF scoring with conjunction bonuses and priority multipliers.
- **Autocomplete**: Trie data structure supporting prefix search and frequency-ranked autocompletions for instant search.

### E4 — Web Technology Engine (Full-Stack Gateway)
- **Express Pipeline**: Strict Role-Based Access Control (`authenticate`, `authorize`, `requireFacultyOrAdmin`).
- **Real-Time WebSockets**: Socket.IO server broadcasting new notices, instant chat messages, and live unread badges.
- **Strict Authorization**: Students have strictly read-only access to academic groups. Backend rejects any attempt by a student to post messages or upload files with `403 Forbidden`.

---

## 4. User Roles and Permissions

| Feature | Student | Faculty | Admin |
|---|:---:|:---:|:---:|
| View Notices & Circulars | Yes | Yes | Yes |
| Download & Preview Attachments | Yes | Yes | Yes |
| Create, Edit & Delete Notices | No | No | **Yes** |
| Create Study Groups | No | **Yes** | **Yes** |
| Add Students via SRN | No | **Yes** | **Yes** |
| Post Messages & Upload Files | No | **Yes** | **Yes** |
| Read Group Messages (Read-Only) | **Yes** | Yes | Yes |
| User Provisioning & Deactivation | No | No | **Yes** |
| System Engines Monitoring | No | No | **Yes** |

---

## 5. Pre-Configured Test Credentials

| Role | Name | Email | Password | Identifier |
|---|---|---|---|---|
| **Student** | Aarav Patel | `aarav.patel@ucisp.edu` | `Student@123` | SRN: `PES1UG22CS001` |
| **Student** | Sneha Sharma | `sneha.sharma@ucisp.edu` | `Student@123` | SRN: `PES1UG22CS002` |
| **Faculty** | Dr. Rajesh Kumar | `rajesh.kumar@ucisp.edu` | `Faculty@123` | ID: `FAC-CSE-101` |
| **Faculty** | Prof. Sunita Rao | `sunita.rao@ucisp.edu` | `Faculty@123` | ID: `FAC-CSE-102` |
| **Admin** | Dr. H. S. Sharma | `admin@ucisp.edu` | `Admin@123` | Dean of Academics |

*Note: The login page includes quick-fill buttons to sign in with any of these accounts in one click.*

---

## 6. How to Run the Application

### 1. Start the Backend Server
```bash
cd server
npm start
```
The server will start on `http://localhost:5000`. If local MongoDB daemon is not running, it will automatically launch the in-process MongoDB engine and auto-seed the database.

### 2. Run Comprehensive Backend Test Suite
```bash
cd server
npm test
```
Runs the 9 test suites verifying authentication, strict student read-only restrictions, notices CRUD, SRN search & group enrollment, DAA search, OS task scheduling, and DBMS integrity.

### 3. Start the Frontend Client
```bash
cd client
npm run dev
```
Open `http://localhost:5173` in your browser.

