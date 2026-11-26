import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Sparkles,
  BookOpen,
  Megaphone,
  FileText,
  Users,
  ArrowRight,
  X,
  CornerDownLeft,
  Loader2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export const DAASearchBar = () => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [results, setResults] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // 1. Debounced Autocomplete fetch using DAA Trie (300ms)
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 1) {
      setSuggestions([]);
      setSelectedIndex(-1);
      setIsLoadingSuggestions(false);
      return;
    }

    setIsLoadingSuggestions(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/dashboard/autocomplete?q=${encodeURIComponent(trimmed)}`);
        if (res.data && res.data.success) {
          // Normalize suggestions to strings
          const rawList = res.data.suggestions || [];
          const stringList = rawList.map((item) =>
            typeof item === 'string' ? item : item.word || ''
          ).filter(Boolean);
          setSuggestions(stringList.slice(0, 8));
          setSelectedIndex(-1);
        }
      } catch (err) {
        console.error('[DAA Trie Autocomplete] Request failed:', err);
        setSuggestions([]);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // 2. Click outside to dismiss suggestions dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 3. Search execution using DAA Inverted Index with TF-IDF Ranking
  const handleSearch = async (searchTerm = query) => {
    const term = searchTerm.trim();
    if (!term) return;

    try {
      setIsSearching(true);
      setHasSearched(true);
      setIsOpen(true);
      setSuggestions([]); // hide autocomplete once searching
      setSelectedIndex(-1);

      const res = await api.get(`/dashboard/search?q=${encodeURIComponent(term)}`);
      if (res.data && res.data.success) {
        setResults(res.data.results || []);
      }
    } catch (err) {
      console.error('[DAA Inverted Index Search] Error:', err);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // 4. Selection of autocomplete suggestion
  const handleSelectSuggestion = (suggestionText) => {
    setQuery(suggestionText);
    setSuggestions([]);
    setSelectedIndex(-1);
    handleSearch(suggestionText);
  };

  // 5. Selection of ranked search result
  const handleSelectResult = (item) => {
    setIsOpen(false);
    if (item.docType === 'NOTICE') {
      navigate(`/notices/${item.id}`);
    } else if (item.docType === 'STUDY_GROUP') {
      navigate(`/study-material?group=${item.id}`);
    } else if (item.docType === 'FILE') {
      navigate(`/study-material?group=${item.groupId}`);
    } else if (item.docType === 'FACULTY') {
      navigate(`/faculty-info`);
    }
  };

  // 6. Keyboard navigation (ArrowUp, ArrowDown, Enter, Escape)
  const handleKeyDown = (e) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setSelectedIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setSelectedIndex((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        handleSelectSuggestion(suggestions[selectedIndex]);
      } else {
        handleSearch(query);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSelectedIndex(-1);
    }
  };

  // 7. Highlight matching prefix in suggestion string
  const renderHighlightedText = (text, prefix) => {
    if (!prefix || !text) return text;
    const lowerText = text.toLowerCase();
    const lowerPrefix = prefix.trim().toLowerCase();
    const matchIndex = lowerText.indexOf(lowerPrefix);

    if (matchIndex === -1) return text;

    const before = text.substring(0, matchIndex);
    const matched = text.substring(matchIndex, matchIndex + lowerPrefix.length);
    const after = text.substring(matchIndex + lowerPrefix.length);

    return (
      <span>
        {before}
        <span className="font-bold text-indigo-600 bg-indigo-50/80 px-0.5 rounded">
          {matched}
        </span>
        {after}
      </span>
    );
  };

  const clearQuery = () => {
    setQuery('');
    setSuggestions([]);
    setResults([]);
    setHasSearched(false);
    setSelectedIndex(-1);
    if (inputRef.current) inputRef.current.focus();
  };

  const showDropdown =
    isOpen &&
    (query.trim().length >= 1 || results.length > 0 || isSearching);

  return (
    <div className="relative w-full max-w-2xl mx-auto" ref={containerRef}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
            handleSelectSuggestion(suggestions[selectedIndex]);
          } else {
            handleSearch();
          }
        }}
        className="relative"
      >
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setHasSearched(false);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search notices, courses, subjects, timetables..."
            className="w-full pl-11 pr-28 py-3 bg-white border border-slate-200 rounded-xl shadow-xs text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
          />

          <div className="absolute right-2 flex items-center gap-1.5">
            {query && (
              <button
                type="button"
                onClick={clearQuery}
                aria-label="Clear search input"
                className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="submit"
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </form>

      {/* Autocomplete Suggestions & Ranked Results Dropdown */}
      {showDropdown && (
        <div
          role="listbox"
          className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150"
        >
          {/* Autocomplete Suggestions from Trie */}
          {suggestions.length > 0 && !hasSearched && (
            <div className="p-2 bg-white">
              <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-indigo-500" />
                  Suggestions (DAA Trie)
                </span>
                <span className="text-[10px] lowercase text-slate-400 font-normal">
                  use ↑↓ to navigate, ↵ to select
                </span>
              </div>

              <div className="mt-1 space-y-0.5">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="option"
                    aria-selected={selectedIndex === idx}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => handleSelectSuggestion(s)}
                    className={`w-full px-3.5 py-2 rounded-lg text-left text-sm flex items-center justify-between transition-colors group cursor-pointer ${
                      selectedIndex === idx
                        ? 'bg-indigo-50 text-indigo-900 font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Search
                        className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                          selectedIndex === idx
                            ? 'text-indigo-600'
                            : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      />
                      <span className="truncate">
                        {renderHighlightedText(s, query)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {selectedIndex === idx && (
                        <span className="text-[10px] text-indigo-500 font-medium flex items-center gap-0.5 bg-white/80 px-1.5 py-0.5 rounded border border-indigo-200/50">
                          <CornerDownLeft className="w-2.5 h-2.5" />
                          <span>Select</span>
                        </span>
                      )}
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          selectedIndex === idx
                            ? 'text-indigo-600 translate-x-0.5'
                            : 'text-slate-300 opacity-0 group-hover:opacity-100'
                        }`}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* No suggestions available state */}
          {!isLoadingSuggestions &&
            suggestions.length === 0 &&
            !hasSearched &&
            query.trim().length >= 2 && (
              <div className="p-4 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-1">
                <Search className="w-5 h-5 text-slate-300 stroke-[1.5]" />
                <p>
                  No matching suggestions for &ldquo;
                  <span className="font-semibold text-slate-600">{query}</span>
                  &rdquo;
                </p>
                <p className="text-[11px] text-slate-400">
                  Press Enter to run a full DAA keyword search
                </p>
              </div>
            )}

          {/* Loading indicator */}
          {(isLoadingSuggestions || isSearching) && (
            <div className="p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>
                {isSearching
                  ? 'Searching Inverted Index with TF-IDF Ranking...'
                  : 'Retrieving Trie suggestions...'}
              </span>
            </div>
          )}

          {/* DAA Inverted Index Search Results */}
          {!isSearching && hasSearched && (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              <div className="px-4 py-2 bg-slate-50/80 flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-semibold">
                  Search Results ({results.length})
                </span>
                <span className="text-[10px] text-indigo-600 font-medium">
                  Ranked by DAA TF-IDF Engine
                </span>
              </div>

              {results.length > 0 ? (
                results.map((r, i) => (
                  <div
                    key={i}
                    onClick={() => handleSelectResult(r)}
                    className="p-3.5 hover:bg-indigo-50/50 cursor-pointer flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                        {r.docType === 'NOTICE' && (
                          <Megaphone className="w-4 h-4 text-amber-600" />
                        )}
                        {r.docType === 'STUDY_GROUP' && (
                          <BookOpen className="w-4 h-4 text-indigo-600" />
                        )}
                        {r.docType === 'FILE' && (
                          <FileText className="w-4 h-4 text-emerald-600" />
                        )}
                        {r.docType === 'FACULTY' && (
                          <Users className="w-4 h-4 text-sky-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                          {r.title || r.groupName || r.originalName || r.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {r.department ||
                            r.subjectName ||
                            r.category ||
                            r.designation ||
                            'Academic Resource'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono border border-slate-200">
                        score {r.score}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-400">
                  No records found matching &ldquo;{query}&rdquo; in the DAA
                  Inverted Index.
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
