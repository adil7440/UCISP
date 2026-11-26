// Trie Node
class TrieNode {
  constructor() {
    this.children = new Map();
    this.isEndOfWord = false;
    this.frequency = 0;
    this.terms = new Set(); // Associated full search phrases/entities
  }
}

// Trie data structure for prefix-based autocompletion
export class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  // Insert word with associated reference/phrase
  insert(word, termRef = null) {
    if (!word || typeof word !== 'string') return;
    const cleanWord = word.trim().toLowerCase();
    if (!cleanWord) return;

    let current = this.root;
    for (const char of cleanWord) {
      if (!current.children.has(char)) {
        current.children.set(char, new TrieNode());
      }
      current = current.children.get(char);
    }
    current.isEndOfWord = true;
    current.frequency += 1;
    if (termRef) {
      current.terms.add(termRef);
    }
  }

  // Find node matching given prefix
  _findNode(prefix) {
    let current = this.root;
    for (const char of prefix) {
      if (!current.children.has(char)) {
        return null;
      }
      current = current.children.get(char);
    }
    return current;
  }

  // DFS traversal to collect top words and phrases matching prefix
  _collect(node, currentPrefix, results, limit = 10) {
    if (!node || results.length >= limit) return;

    if (node.isEndOfWord) {
      results.push({
        word: currentPrefix,
        frequency: node.frequency,
        terms: Array.from(node.terms),
      });
    }

    for (const [char, childNode] of node.children.entries()) {
      this._collect(childNode, currentPrefix + char, results, limit);
      if (results.length >= limit) break;
    }
  }

  // Autocomplete query returns ranked suggestions
  autocomplete(prefix, limit = 8) {
    if (!prefix || typeof prefix !== 'string') return [];
    const cleanPrefix = prefix.trim().toLowerCase();
    if (!cleanPrefix) return [];

    const startNode = this._findNode(cleanPrefix);
    if (!startNode) return [];

    const matches = [];
    this._collect(startNode, cleanPrefix, matches, limit * 2);

    // Sort by frequency descending
    matches.sort((a, b) => b.frequency - a.frequency);
    return matches.slice(0, limit);
  }

  clear() {
    this.root = new TrieNode();
  }
}

