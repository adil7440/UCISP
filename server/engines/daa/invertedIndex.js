// Standard academic English stop-word set
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', 'cannot', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'few', 'for',
  'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him',
  'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'let', 'me', 'more',
  'most', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought',
  'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such',
  'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were',
  'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your'
]);

export class InvertedIndex {
  constructor() {
    // Term -> Map<DocId, Posting>
    // Posting: { docId, docType, tf, positions: [], metadata: {} }
    this.index = new Map();
    // DocId -> Document Object
    this.documents = new Map();
    this.totalDocs = 0;
  }

  // Preprocessing and tokenization
  tokenize(text) {
    if (!text || typeof text !== 'string') return [];
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/[\s-]+/)
      .map(token => token.trim())
      .filter(token => token.length > 1 && !STOP_WORDS.has(token));
  }

  // Add or update document in the inverted index
  addDocument(docId, docType, textContent, metadata = {}) {
    // If document already exists, remove old postings first
    if (this.documents.has(docId)) {
      this.removeDocument(docId);
    }

    const tokens = this.tokenize(textContent);
    const tokenFreqMap = new Map();
    const tokenPositionsMap = new Map();

    tokens.forEach((token, index) => {
      tokenFreqMap.set(token, (tokenFreqMap.get(token) || 0) + 1);
      if (!tokenPositionsMap.has(token)) {
        tokenPositionsMap.set(token, []);
      }
      tokenPositionsMap.get(token).push(index);
    });

    const docLength = tokens.length || 1;

    for (const [token, count] of tokenFreqMap.entries()) {
      if (!this.index.has(token)) {
        this.index.set(token, new Map());
      }
      const postings = this.index.get(token);
      postings.set(docId, {
        docId,
        docType,
        tf: count / docLength, // Term frequency normalized
        rawCount: count,
        positions: tokenPositionsMap.get(token),
        metadata,
      });
    }

    this.documents.set(docId, {
      id: docId,
      docType,
      metadata,
      docLength,
      rawTokens: tokens,
    });

    this.totalDocs = this.documents.size;
  }

  // Remove document from the inverted index
  removeDocument(docId) {
    if (!this.documents.has(docId)) return;
    const doc = this.documents.get(docId);

    // Remove doc from all term postings
    for (const token of doc.rawTokens) {
      if (this.index.has(token)) {
        const postings = this.index.get(token);
        postings.delete(docId);
        if (postings.size === 0) {
          this.index.delete(token);
        }
      }
    }

    this.documents.delete(docId);
    this.totalDocs = this.documents.size;
  }

  // Calculate Inverse Document Frequency (IDF)
  getIdf(token) {
    const postings = this.index.get(token);
    const docFreq = postings ? postings.size : 0;
    if (docFreq === 0) return 0;
    // Smoothed logarithmic IDF
    return Math.log(1 + (this.totalDocs - docFreq + 0.5) / (docFreq + 0.5));
  }

  // Multi-keyword search with TF-IDF relevance ranking
  search(query, docTypeFilter = null, limit = 20) {
    const queryTokens = this.tokenize(query);
    if (queryTokens.length === 0) return [];

    const scores = new Map(); // DocId -> { score, matchedTokens: Set, docType, metadata }

    for (const token of queryTokens) {
      const postings = this.index.get(token);
      if (!postings) continue;

      const idf = this.getIdf(token);

      for (const [docId, posting] of postings.entries()) {
        if (docTypeFilter && posting.docType !== docTypeFilter) {
          continue;
        }

        const tf = posting.tf;
        const tfIdfScore = tf * idf;

        if (!scores.has(docId)) {
          scores.set(docId, {
            docId,
            docType: posting.docType,
            metadata: posting.metadata,
            score: 0,
            matchedTokens: new Set(),
          });
        }

        const entry = scores.get(docId);
        entry.score += tfIdfScore;
        entry.matchedTokens.add(token);
      }
    }

    // Boost documents that match multiple query keywords (conjunction bonus)
    for (const [docId, entry] of scores.entries()) {
      const matchRatio = entry.matchedTokens.size / queryTokens.length;
      entry.score = entry.score * (1 + matchRatio);
      
      // Optional priority boost from metadata
      if (entry.metadata?.priority === 'High Priority') {
        entry.score *= 1.35;
      }
      if (entry.metadata?.isPinned) {
        entry.score *= 1.5;
      }
    }

    const results = Array.from(scores.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => ({
        docId: item.docId,
        docType: item.docType,
        score: Number(item.score.toFixed(4)),
        matchedTokens: Array.from(item.matchedTokens),
        ...item.metadata,
      }));

    return results;
  }

  clear() {
    this.index.clear();
    this.documents.clear();
    this.totalDocs = 0;
  }
}

