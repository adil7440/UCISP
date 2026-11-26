import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

import { connectDB, closeDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Notice } from '../models/Notice.js';
import { StudyGroup } from '../models/StudyGroup.js';
import { GroupMembership } from '../models/GroupMembership.js';
import { GroupMessage } from '../models/GroupMessage.js';
import { FileMetadata } from '../models/FileMetadata.js';
import { Notification } from '../models/Notification.js';
import { AuditLog } from '../models/AuditLog.js';
import { TaskJob } from '../models/TaskJob.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { FacultyTimetable } from '../models/FacultyTimetable.js';
import { FacultyAvailability } from '../models/FacultyAvailability.js';
import { FacultyScheduleExceptions } from '../models/FacultyScheduleExceptions.js';

// Helper to create sample file on disk
const createSampleFile = (filename, content) => {
  const uploadDir = path.resolve('uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const filePath = path.join(uploadDir, filename);
  fs.writeFileSync(filePath, content, 'utf8');
  return {
    filePath,
    fileSize: Buffer.byteLength(content, 'utf8'),
  };
};

export const seedData = async () => {
  try {
    console.log('--- Starting UCISP Comprehensive Database Seeding ---');

    // Clean existing collections
    await User.deleteMany({});
    await Notice.deleteMany({});
    await StudyGroup.deleteMany({});
    await GroupMembership.deleteMany({});
    await GroupMessage.deleteMany({});
    await FileMetadata.deleteMany({});
    await Notification.deleteMany({});
    await AuditLog.deleteMany({});
    await TaskJob.deleteMany({});
    await FacultyProfile.deleteMany({});
    await FacultyTimetable.deleteMany({});
    await FacultyAvailability.deleteMany({});
    await FacultyScheduleExceptions.deleteMany({});

    console.log('Cleared existing collections.');

    // 1. Create Administrator
    const adminPassword = await User.hashPassword('Admin@123');
    const admin = await User.create({
      name: 'Dr. H. S. Sharma',
      email: 'admin@ucisp.edu',
      passwordHash: adminPassword,
      role: 'ADMIN',
      designation: 'Dean of Academic Affairs & Chief Administrator',
      department: 'Administration',
    });
    console.log('Created Admin:', admin.email);

    // 2. Create Faculty Members
    const facultyPassword = await User.hashPassword('Faculty@123');
    const faculty1 = await User.create({
      name: 'Dr. Rajesh Kumar',
      email: 'rajesh.kumar@ucisp.edu',
      passwordHash: facultyPassword,
      role: 'FACULTY',
      facultyId: 'FAC-CSE-101',
      department: 'Computer Science & Engineering',
      designation: 'Professor & Head of DBMS Lab',
      phone: '+91 98450 12345',
    });

    const faculty2 = await User.create({
      name: 'Prof. Sunita Rao',
      email: 'sunita.rao@ucisp.edu',
      passwordHash: facultyPassword,
      role: 'FACULTY',
      facultyId: 'FAC-CSE-102',
      department: 'Computer Science & Engineering',
      designation: 'Associate Professor',
      phone: '+91 98450 23456',
    });

    const faculty3 = await User.create({
      name: 'Dr. Vikram Malhotra',
      email: 'vikram.malhotra@ucisp.edu',
      passwordHash: facultyPassword,
      role: 'FACULTY',
      facultyId: 'FAC-ECE-201',
      department: 'Electronics & Communication Engineering',
      designation: 'Associate Professor',
      phone: '+91 98450 34567',
    });
    console.log('Created Faculty accounts.');

    // 2.1 Create Faculty Profiles with Cabins and Working Hours
    await FacultyProfile.create([
      {
        userId: faculty1._id,
        facultyId: faculty1.facultyId,
        name: faculty1.name,
        email: faculty1.email,
        department: faculty1.department,
        designation: faculty1.designation,
        cabinNumber: 'Cabin 304, 3rd Floor, Academic Block B',
        officeLocation: 'Department of Computer Science & Engineering',
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        workingHours: { start: '08:00', end: '17:00' },
      },
      {
        userId: faculty2._id,
        facultyId: faculty2.facultyId,
        name: faculty2.name,
        email: faculty2.email,
        department: faculty2.department,
        designation: faculty2.designation,
        cabinNumber: 'Cabin 210, 2nd Floor, Academic Block A',
        officeLocation: 'Department of Computer Science & Engineering',
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: { start: '08:30', end: '16:30' },
      },
      {
        userId: faculty3._id,
        facultyId: faculty3.facultyId,
        name: faculty3.name,
        email: faculty3.email,
        department: faculty3.department,
        designation: faculty3.designation,
        cabinNumber: 'Cabin 108, Ground Floor, ECE Block',
        officeLocation: 'Department of Electronics & Communication Engineering',
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        workingHours: { start: '08:00', end: '16:00' },
      },
    ]);
    console.log('Created Faculty Profiles.');

    // 2.2 Create Faculty Timetables
    await FacultyTimetable.create([
      {
        facultyId: faculty1._id,
        academicYear: '2025-2026',
        semester: '5th Semester',
        entries: [
          // Monday
          { dayOfWeek: 'Monday', startTime: '08:00', endTime: '09:00', subjectName: 'Database Management Systems', semester: 5, section: 'A', roomNumber: 'CSE-204', activityType: 'LECTURE' },
          { dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00', subjectName: 'Database Systems Lab', semester: 5, section: 'A', roomNumber: 'Lab-3', activityType: 'LAB' },
          { dayOfWeek: 'Monday', startTime: '11:00', endTime: '12:00', subjectName: 'Computer Networks', semester: 5, section: 'B', roomNumber: 'CSE-202', activityType: 'LECTURE' },
          { dayOfWeek: 'Monday', startTime: '14:00', endTime: '15:00', subjectName: 'Advanced Database Architectures', semester: 7, section: 'A', roomNumber: 'CSE-301', activityType: 'LECTURE' },
          // Tuesday
          { dayOfWeek: 'Tuesday', startTime: '09:00', endTime: '10:00', subjectName: 'Database Management Systems', semester: 5, section: 'B', roomNumber: 'CSE-204', activityType: 'LECTURE' },
          { dayOfWeek: 'Tuesday', startTime: '10:00', endTime: '11:00', subjectName: 'Computer Networks', semester: 5, section: 'A', roomNumber: 'CSE-202', activityType: 'LECTURE' },
          { dayOfWeek: 'Tuesday', startTime: '13:00', endTime: '14:00', subjectName: 'Faculty Department Meeting', roomNumber: 'Conf-1', activityType: 'MEETING' },
          { dayOfWeek: 'Tuesday', startTime: '15:00', endTime: '16:00', subjectName: 'DBMS Remedial & Tutorial', semester: 5, section: 'A', roomNumber: 'CSE-204', activityType: 'TUTORIAL' },
          // Wednesday
          { dayOfWeek: 'Wednesday', startTime: '08:00', endTime: '09:00', subjectName: 'Database Management Systems', semester: 5, section: 'A', roomNumber: 'CSE-204', activityType: 'LECTURE' },
          { dayOfWeek: 'Wednesday', startTime: '10:00', endTime: '12:00', subjectName: 'Computer Networks Lab', semester: 5, section: 'A', roomNumber: 'Lab-4', activityType: 'LAB' },
          { dayOfWeek: 'Wednesday', startTime: '14:00', endTime: '15:00', subjectName: 'Distributed Systems Seminar', semester: 7, section: 'A', roomNumber: 'CSE-305', activityType: 'LECTURE' },
          // Thursday
          { dayOfWeek: 'Thursday', startTime: '09:00', endTime: '10:00', subjectName: 'Computer Networks', semester: 5, section: 'A', roomNumber: 'CSE-202', activityType: 'LECTURE' },
          { dayOfWeek: 'Thursday', startTime: '11:00', endTime: '12:00', subjectName: 'Database Management Systems', semester: 5, section: 'B', roomNumber: 'CSE-204', activityType: 'LECTURE' },
          { dayOfWeek: 'Thursday', startTime: '14:00', endTime: '16:00', subjectName: 'Project Guidance & Review', roomNumber: 'Lab-7', activityType: 'LAB' },
          // Friday
          { dayOfWeek: 'Friday', startTime: '08:00', endTime: '09:00', subjectName: 'Database Management Systems', semester: 5, section: 'A', roomNumber: 'CSE-204', activityType: 'LECTURE' },
          { dayOfWeek: 'Friday', startTime: '10:00', endTime: '11:00', subjectName: 'Computer Networks', semester: 5, section: 'B', roomNumber: 'CSE-202', activityType: 'LECTURE' },
          { dayOfWeek: 'Friday', startTime: '15:00', endTime: '16:00', subjectName: 'Department Academic Council', roomNumber: 'Boardroom', activityType: 'MEETING' },
        ],
      },
      {
        facultyId: faculty2._id,
        academicYear: '2025-2026',
        semester: '5th Semester',
        entries: [
          { dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00', subjectName: 'Operating Systems', semester: 5, section: 'A', roomNumber: 'CSE-105', activityType: 'LECTURE' },
          { dayOfWeek: 'Monday', startTime: '11:00', endTime: '12:00', subjectName: 'Unix System Programming', semester: 5, section: 'A', roomNumber: 'CSE-105', activityType: 'LECTURE' },
          { dayOfWeek: 'Tuesday', startTime: '08:30', endTime: '09:30', subjectName: 'Operating Systems', semester: 5, section: 'A', roomNumber: 'CSE-105', activityType: 'LECTURE' },
          { dayOfWeek: 'Tuesday', startTime: '11:00', endTime: '13:00', subjectName: 'OS Kernel Lab', semester: 5, section: 'A', roomNumber: 'Lab-2', activityType: 'LAB' },
          { dayOfWeek: 'Wednesday', startTime: '09:00', endTime: '10:00', subjectName: 'Operating Systems', semester: 5, section: 'B', roomNumber: 'CSE-106', activityType: 'LECTURE' },
          { dayOfWeek: 'Thursday', startTime: '10:00', endTime: '11:00', subjectName: 'Operating Systems', semester: 5, section: 'A', roomNumber: 'CSE-105', activityType: 'LECTURE' },
          { dayOfWeek: 'Friday', startTime: '09:00', endTime: '10:00', subjectName: 'Operating Systems', semester: 5, section: 'B', roomNumber: 'CSE-106', activityType: 'LECTURE' },
        ],
      },
      {
        facultyId: faculty3._id,
        academicYear: '2025-2026',
        semester: '5th Semester',
        entries: [
          { dayOfWeek: 'Monday', startTime: '08:00', endTime: '09:00', subjectName: 'Digital Signal Processing', semester: 5, section: 'A', roomNumber: 'ECE-201', activityType: 'LECTURE' },
          { dayOfWeek: 'Tuesday', startTime: '10:00', endTime: '12:00', subjectName: 'DSP Simulation Lab', semester: 5, section: 'A', roomNumber: 'DSP-Lab', activityType: 'LAB' },
          { dayOfWeek: 'Wednesday', startTime: '09:00', endTime: '10:00', subjectName: 'Digital Signal Processing', semester: 5, section: 'A', roomNumber: 'ECE-201', activityType: 'LECTURE' },
        ],
      },
    ]);
    console.log('Created Faculty Timetables.');

    // 2.3 Create Confirmed Cabin Availability Slots
    await FacultyAvailability.create([
      // Dr. Rajesh Kumar
      { facultyId: faculty1._id, dayOfWeek: 'Monday', startTime: '10:00', endTime: '11:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 304', description: 'Office Hours: Doubt clearance and project reviews' },
      { facultyId: faculty1._id, dayOfWeek: 'Monday', startTime: '12:00', endTime: '13:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 304', description: 'Open consultations for students' },
      { facultyId: faculty1._id, dayOfWeek: 'Tuesday', startTime: '11:00', endTime: '12:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 304', description: 'Mentoring and elective guidance' },
      { facultyId: faculty1._id, dayOfWeek: 'Wednesday', startTime: '09:00', endTime: '10:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 304', description: 'DBMS assignment help' },
      { facultyId: faculty1._id, dayOfWeek: 'Friday', startTime: '11:00', endTime: '12:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 304', description: 'Pre-exam consultations' },
      // Prof. Sunita Rao
      { facultyId: faculty2._id, dayOfWeek: 'Monday', startTime: '10:00', endTime: '11:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 210', description: 'OS lab viva and doubts' },
      { facultyId: faculty2._id, dayOfWeek: 'Tuesday', startTime: '10:00', endTime: '11:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 210', description: 'Student consultations' },
      { facultyId: faculty2._id, dayOfWeek: 'Thursday', startTime: '11:00', endTime: '12:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 210', description: 'Weekly open office hour' },
      // Dr. Vikram Malhotra
      { facultyId: faculty3._id, dayOfWeek: 'Monday', startTime: '09:00', endTime: '10:00', availabilityStatus: 'AVAILABLE_IN_CABIN', location: 'Cabin 108', description: 'DSP doubts and project advice' },
    ]);
    console.log('Created Confirmed Cabin Availability slots.');

    // 3. Create Students
    const studentPassword = await User.hashPassword('Student@123');
    const studentsData = [
      {
        name: 'Aarav Patel',
        email: 'aarav.patel@ucisp.edu',
        srn: 'PES1UG22CS001',
        department: 'Computer Science & Engineering',
        semester: 5,
        section: 'A',
      },
      {
        name: 'Sneha Sharma',
        email: 'sneha.sharma@ucisp.edu',
        srn: 'PES1UG22CS002',
        department: 'Computer Science & Engineering',
        semester: 5,
        section: 'A',
      },
      {
        name: 'Rohan Kulkarni',
        email: 'rohan.kulkarni@ucisp.edu',
        srn: 'PES1UG22CS003',
        department: 'Computer Science & Engineering',
        semester: 5,
        section: 'B',
      },
      {
        name: 'Ananya Gupta',
        email: 'ananya.gupta@ucisp.edu',
        srn: 'PES1UG22EC001',
        department: 'Electronics & Communication Engineering',
        semester: 5,
        section: 'A',
      },
      {
        name: 'Siddharth Nair',
        email: 'siddharth.nair@ucisp.edu',
        srn: 'PES1UG22CS004',
        department: 'Computer Science & Engineering',
        semester: 5,
        section: 'A',
      },
    ];

    const students = [];
    for (const s of studentsData) {
      const student = await User.create({
        ...s,
        passwordHash: studentPassword,
        role: 'STUDENT',
        academicYear: '2025-2026',
      });
      students.push(student);
    }
    console.log(`Created ${students.length} Student accounts.`);

    // 4. Create Notice Attachments
    const sampleExamPdf = createSampleFile(
      'sample-exam-schedule-2026.pdf',
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000052 00000 n \n0000000101 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n185\n%%EOF\n'
    );

    const sampleCircularDoc = createSampleFile(
      'sample-academic-circular.docx',
      'Unified College Information Search Platform (UCISP) Academic Circular - Instructions for Odd Semester Examinations.'
    );

    // 5. Create Notices
    const noticesData = [
      {
        title: 'End-Semester Examination Time Table & Guidelines - Nov/Dec 2026',
        description: 'The comprehensive timetable for the 5th and 7th semester Bachelor of Technology examination has been approved by the Office of the Controller of Examinations. All students must strictly bring their valid institutional ID card and hall ticket. Mobile phones and electronic smartwatches are strictly prohibited in the exam hall.',
        category: 'Examination Notices',
        department: 'All',
        priority: 'High Priority',
        isPinned: true,
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 3600 * 1000 * 12),
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 30),
        attachments: [
          {
            originalName: 'End_Sem_Exam_Schedule_2026.pdf',
            storedName: 'sample-exam-schedule-2026.pdf',
            mimeType: 'application/pdf',
            fileSize: sampleExamPdf.fileSize,
            storagePath: sampleExamPdf.filePath,
            url: '/api/files/download-raw/sample-exam-schedule-2026.pdf?name=End_Sem_Exam_Schedule_2026.pdf',
          },
        ],
        createdBy: admin._id,
      },
      {
        title: 'Important Circular: Submission of Minor Degree Elective Options for 6th Semester',
        description: 'All 5th semester students who have maintained a cumulative GPA of 7.50 and above and are currently pursuing Honor or Minor specializations in AI/ML, Cloud Computing, or Cybersecurity must submit their elective preference form before 25th November 2026.',
        category: 'Important Circulars',
        department: 'Computer Science & Engineering',
        priority: 'High Priority',
        isPinned: true,
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 3600 * 1000 * 24),
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 15),
        attachments: [
          {
            originalName: 'Minor_Elective_Guidelines.docx',
            storedName: 'sample-academic-circular.docx',
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            fileSize: sampleCircularDoc.fileSize,
            storagePath: sampleCircularDoc.filePath,
            url: '/api/files/download-raw/sample-academic-circular.docx?name=Minor_Elective_Guidelines.docx',
          },
        ],
        createdBy: admin._id,
      },
      {
        title: 'Annual Inter-Collegiate Technical Hackathon: InnovateX 2026',
        description: 'The Department of Computer Science & Engineering cordially invites student teams to participate in InnovateX 2026, a 36-hour hackathon focusing on AI applications, Sustainable Tech, and Decentralized Systems. Cash prizes worth Rs. 1,50,000 to be won.',
        category: 'Events and Activities',
        department: 'All',
        priority: 'Normal',
        isPinned: false,
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 3600 * 1000 * 48),
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 20),
        createdBy: admin._id,
      },
      {
        title: 'Revised Academic Calendar for Odd Semester 2026-2027',
        description: 'Please note the revised schedule of internal assessments, project evaluation deadlines, and study leave commencement for all undergraduate departments.',
        category: 'Academic Notices',
        department: 'All',
        priority: 'Medium Priority',
        isPinned: false,
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 3600 * 1000 * 72),
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 60),
        createdBy: admin._id,
      },
      {
        title: 'Declaration of Public Holiday on Account of Founder Commemoration Day',
        description: 'The college campus and academic departments shall remain closed on Monday, 20th November 2026, in honor of the institutional Founder Commemoration Day. Regular classes resume Tuesday.',
        category: 'Holiday Announcements',
        department: 'All',
        priority: 'Normal',
        isPinned: false,
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 3600 * 1000 * 96),
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 10),
        createdBy: admin._id,
      },
    ];

    for (const n of noticesData) {
      await Notice.create(n);
    }
    console.log(`Created ${noticesData.length} active notices.`);

    // 6. Create Study Groups
    const group1 = await StudyGroup.create({
      groupName: 'DBMS — 5th Semester — CSE',
      subjectName: 'Database Management Systems',
      department: 'Computer Science & Engineering',
      semester: 5,
      section: 'A & B',
      academicYear: '2025-2026',
      description: 'Official academic study group for Database Management Systems (CS501). Lecture slides, relational algebra practice sheets, SQL laboratory manuals, and previous year question papers will be posted here.',
      facultyId: faculty1._id,
      lastActivityAt: new Date(),
      lastMessageSnippet: 'Uploaded Unit 3 Relational Calculus and Normalization Notes',
      lastMessageType: 'FILE',
    });

    const group2 = await StudyGroup.create({
      groupName: 'Operating Systems — 5th Semester — CSE',
      subjectName: 'Operating Systems',
      department: 'Computer Science & Engineering',
      semester: 5,
      section: 'A',
      academicYear: '2025-2026',
      description: 'Official academic group for Operating Systems (CS502). Concepts in Process Scheduling, Semaphores, Memory Management, and Linux kernel programming.',
      facultyId: faculty2._id,
      lastActivityAt: new Date(Date.now() - 3600 * 1000 * 4),
      lastMessageSnippet: 'Please review the Deadlock Detection algorithm before tomorrow lab session.',
      lastMessageType: 'TEXT',
    });

    const group3 = await StudyGroup.create({
      groupName: 'Computer Networks — 5th Semester — CSE',
      subjectName: 'Computer Networks',
      department: 'Computer Science & Engineering',
      semester: 5,
      section: 'A',
      academicYear: '2025-2026',
      description: 'Official group for Computer Networks (CS503). OSI model, TCP/IP protocol suite, IP subnetting, and socket programming materials.',
      facultyId: faculty1._id,
      lastActivityAt: new Date(Date.now() - 3600 * 1000 * 8),
      lastMessageSnippet: 'Socket programming tutorial problem set attached.',
      lastMessageType: 'FILE',
    });

    console.log('Created Study Groups.');

    // 7. Add Student Memberships
    // Aarav Patel (PES1UG22CS001) in Group 1, 2, 3
    await GroupMembership.create([
      { groupId: group1._id, studentId: students[0]._id, lastReadAt: new Date(Date.now() - 3600 * 1000 * 2) },
      { groupId: group2._id, studentId: students[0]._id, lastReadAt: new Date() },
      { groupId: group3._id, studentId: students[0]._id, lastReadAt: new Date(Date.now() - 3600 * 1000 * 10) },
      // Sneha Sharma in Group 1 & 2
      { groupId: group1._id, studentId: students[1]._id, lastReadAt: new Date() },
      { groupId: group2._id, studentId: students[1]._id, lastReadAt: new Date() },
      // Rohan Kulkarni in Group 1 & 3
      { groupId: group1._id, studentId: students[2]._id, lastReadAt: new Date() },
      { groupId: group3._id, studentId: students[2]._id, lastReadAt: new Date() },
      // Siddharth Nair in Group 1
      { groupId: group1._id, studentId: students[4]._id, lastReadAt: new Date() },
    ]);
    console.log('Created Group Memberships.');

    // 8. Create Sample Academic Material Files and Messages
    const dbmsPdf = createSampleFile(
      'DBMS_Unit_1_and_2_Relational_Algebra.pdf',
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000052 00000 n \n0000000101 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n185\n%%EOF\n'
    );

    const dbmsFileMeta = await FileMetadata.create({
      originalName: 'DBMS_Unit_1_and_2_Relational_Algebra.pdf',
      storedName: 'DBMS_Unit_1_and_2_Relational_Algebra.pdf',
      mimeType: 'application/pdf',
      fileSize: dbmsPdf.fileSize,
      storagePath: dbmsPdf.filePath,
      uploadedBy: faculty1._id,
      groupId: group1._id,
    });

    // Messages in Group 1 (DBMS)
    await GroupMessage.create([
      {
        groupId: group1._id,
        senderId: faculty1._id,
        senderRole: 'FACULTY',
        messageType: 'ANNOUNCEMENT',
        text: 'Welcome to the Database Management Systems (CS501) academic study group. Please check this group regularly for lecture handouts, lab program references, and question banks.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 48),
      },
      {
        groupId: group1._id,
        senderId: faculty1._id,
        senderRole: 'FACULTY',
        messageType: 'TEXT',
        text: 'Good morning everyone. The internal assessment for Unit 1 and Unit 2 will be held next Tuesday during regular lecture hours. Coverage includes ER Diagrams, Relational Model, and Relational Algebra operators.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 24),
      },
      {
        groupId: group1._id,
        senderId: faculty1._id,
        senderRole: 'FACULTY',
        messageType: 'FILE',
        text: 'Here are the comprehensive lecture slides and solved practice problems for Relational Algebra and Tuple Relational Calculus.',
        attachment: {
          fileId: dbmsFileMeta._id,
          originalName: dbmsFileMeta.originalName,
          storedName: dbmsFileMeta.storedName,
          mimeType: dbmsFileMeta.mimeType,
          fileSize: dbmsFileMeta.fileSize,
          url: `/api/files/${dbmsFileMeta._id}/download`,
        },
        createdAt: new Date(Date.now() - 3600 * 1000 * 2),
      },
    ]);

    // Messages in Group 2 (Operating Systems)
    await GroupMessage.create([
      {
        groupId: group2._id,
        senderId: faculty2._id,
        senderRole: 'FACULTY',
        messageType: 'ANNOUNCEMENT',
        text: 'Welcome students to Operating Systems (CS502). All course materials will be provided exclusively through this channel.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 36),
      },
      {
        groupId: group2._id,
        senderId: faculty2._id,
        senderRole: 'FACULTY',
        messageType: 'TEXT',
        text: 'Please review the Deadlock Detection algorithm and Bankers Algorithm before tomorrow lab session. Bring your lab observation notebooks.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 4),
      },
    ]);

    // 9. Initial Notifications
    await Notification.create([
      {
        userId: students[0]._id,
        groupId: group1._id,
        type: 'STUDY_MATERIAL',
        title: 'New Material in DBMS — 5th Semester — CSE',
        message: 'Dr. Rajesh Kumar shared: DBMS_Unit_1_and_2_Relational_Algebra.pdf',
        link: `/study-material?group=${group1._id}`,
        isRead: false,
      },
      {
        userId: students[0]._id,
        type: 'NOTICE',
        title: '[High Priority] Examination Notices',
        message: 'End-Semester Examination Time Table & Guidelines - Nov/Dec 2026',
        link: `/notices`,
        isRead: false,
      },
    ]);

    console.log('Seeded Initial Notifications.');
    console.log('--- UCISP Database Seeding Complete ---');
  } catch (err) {
    console.error('Error during seeding:', err);
    throw err;
  }
};

// If run directly via CLI
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  (async () => {
    await connectDB();
    await seedData();
    await closeDB();
    process.exit(0);
  })();
}

