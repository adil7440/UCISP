import { InvertedIndex } from './invertedIndex.js';
import { Trie } from './trie.js';
import { Notice } from '../../models/Notice.js';
import { StudyGroup } from '../../models/StudyGroup.js';
import { FileMetadata } from '../../models/FileMetadata.js';
import { FacultyProfile } from '../../models/FacultyProfile.js';

class SearchEngine {
  constructor() {
    this.invertedIndex = new InvertedIndex();
    this.trie = new Trie();
    this.isInitialized = false;
  }

  // Populate Inverted Index and Trie from Database
  async initialize() {
    try {
      console.log('[DAA Engine] Initializing Inverted Index & Autocomplete Trie...');
      this.invertedIndex.clear();
      this.trie.clear();

      // 1. Index active notices
      const notices = await Notice.find({ status: { $ne: 'DRAFT' } }).lean();
      for (const notice of notices) {
        this.indexNotice(notice);
      }

      // 2. Index active study groups
      const groups = await StudyGroup.find({ isActive: true }).lean();
      for (const group of groups) {
        this.indexStudyGroup(group);
      }

      // 3. Index shared files/resources
      const files = await FileMetadata.find().lean();
      for (const file of files) {
        this.indexFile(file);
      }

      // 4. Index faculty profiles
      const faculties = await FacultyProfile.find().lean();
      for (const fac of faculties) {
        this.indexFacultyProfile(fac);
      }

      // 5. Pre-seed common academic campus keywords and phrases into Trie for instant autocomplete
      const COMMON_CAMPUS_SEARCH_TERMS = [
        'examination',
        'exam timetable',
        'exam results',
        'extension',
        'exam schedule',
        'database management systems',
        'design and analysis of algorithms',
        'operating systems',
        'computer networks',
        'study material',
        'faculty availability',
        'faculty timetable',
        'college events',
        'hackathon registration',
        'minor elective form',
        'library schedule',
        'academic calendar',
        'placement circular',
        'internship guidelines',
      ];

      for (const term of COMMON_CAMPUS_SEARCH_TERMS) {
        this.trie.insert(term, term);
        const subWords = term.split(' ');
        for (const sw of subWords) {
          if (sw.length > 2) {
            this.trie.insert(sw, term);
          }
        }
      }

      this.isInitialized = true;
      console.log(`[DAA Engine] Indexed ${this.invertedIndex.totalDocs} documents across notices, groups, and academic materials.`);
    } catch (err) {
      console.error('[DAA Engine] Initialization error:', err.message);
    }
  }

  indexNotice(notice) {
    const textContent = `${notice.title} ${notice.description} ${notice.category} ${notice.department}`;
    const docId = `notice_${notice._id}`;
    
    this.invertedIndex.addDocument(docId, 'NOTICE', textContent, {
      id: notice._id,
      title: notice.title,
      category: notice.category,
      department: notice.department,
      priority: notice.priority,
      isPinned: notice.isPinned,
      publishedAt: notice.publishedAt,
    });

    // Populate Trie with title words and keywords
    const tokens = this.invertedIndex.tokenize(notice.title);
    for (const token of tokens) {
      this.trie.insert(token, notice.title);
    }
    // Also index 2-word phrase bigrams from notice title into Trie
    for (let i = 0; i < tokens.length - 1; i++) {
      const bigram = `${tokens[i]} ${tokens[i + 1]}`;
      this.trie.insert(bigram, notice.title);
    }

    this.trie.insert(notice.category, notice.title);
    this.trie.insert(notice.department, notice.title);
  }

  indexStudyGroup(group) {
    const textContent = `${group.groupName} ${group.subjectName} ${group.department} Sem ${group.semester} ${group.description || ''}`;
    const docId = `group_${group._id}`;

    this.invertedIndex.addDocument(docId, 'STUDY_GROUP', textContent, {
      id: group._id,
      groupName: group.groupName,
      subjectName: group.subjectName,
      department: group.department,
      semester: group.semester,
      section: group.section,
    });

    const tokens = this.invertedIndex.tokenize(`${group.groupName} ${group.subjectName}`);
    for (const token of tokens) {
      this.trie.insert(token, group.groupName);
    }
    for (let i = 0; i < tokens.length - 1; i++) {
      const bigram = `${tokens[i]} ${tokens[i + 1]}`;
      this.trie.insert(bigram, group.groupName);
    }
  }

  indexFile(file) {
    const textContent = `${file.originalName} ${file.mimeType}`;
    const docId = `file_${file._id}`;

    this.invertedIndex.addDocument(docId, 'FILE', textContent, {
      id: file._id,
      originalName: file.originalName,
      fileSize: file.fileSize,
      mimeType: file.mimeType,
      groupId: file.groupId,
    });

    const tokens = this.invertedIndex.tokenize(file.originalName);
    for (const token of tokens) {
      this.trie.insert(token, file.originalName);
    }
  }

  indexFacultyProfile(fac) {
    const textContent = `${fac.name} ${fac.department} ${fac.designation} ${fac.cabinNumber} ${fac.facultyId}`;
    const docId = `faculty_${fac.userId || fac._id}`;

    this.invertedIndex.addDocument(docId, 'FACULTY', textContent, {
      id: fac.userId || fac._id,
      name: fac.name,
      department: fac.department,
      designation: fac.designation,
      cabinNumber: fac.cabinNumber,
      facultyId: fac.facultyId,
    });

    const tokens = this.invertedIndex.tokenize(`${fac.name} ${fac.department} ${fac.designation}`);
    for (const token of tokens) {
      this.trie.insert(token, fac.name);
    }
  }

  removeNotice(noticeId) {
    this.invertedIndex.removeDocument(`notice_${noticeId}`);
  }

  removeStudyGroup(groupId) {
    this.invertedIndex.removeDocument(`group_${groupId}`);
  }

  removeFile(fileId) {
    this.invertedIndex.removeDocument(`file_${fileId}`);
  }

  // Unified intelligent search
  search(query, typeFilter = null, limit = 15) {
    return this.invertedIndex.search(query, typeFilter, limit);
  }

  // Autocomplete suggestions
  autocomplete(prefix, limit = 6) {
    return this.trie.autocomplete(prefix, limit);
  }

  getStats() {
    return {
      totalIndexedDocuments: this.invertedIndex.totalDocs,
      totalIndexedTerms: this.invertedIndex.index.size,
      isInitialized: this.isInitialized,
    };
  }
}

export const searchEngine = new SearchEngine();

