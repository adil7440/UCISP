import React, { useState, useEffect, useRef } from 'react';
import { Search, Sparkles, BookOpen, Megaphone, FileText, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export const DAASearchBar = () => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  // Autocomplete fetch using DAA Trie
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/dashboard/search/autocomplete?prefix=${encodeURIComponent(query.trim())}`);
        if (res.data.success) {
          setSuggestions(res.data.suggestions || []);
        }
      } catch (err) {
        console.error(err);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async (searchTerm = query) => {
    if (!searchTerm.trim()) return;
    try {
      setIsSearching(true);
      setIsOpen(true);
      const res = await api.get(`/dashboard/search?q=${encodeURIComponent(searchTerm.trim())}`);
      if (res.data.success) {
        setResults(res.data.results || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (item) => {
    setIsOpen(false);
    if (item.docType === 'NOTICE') {
      navigate(`/notices/${item.id}`);
    } else if (item.docType === 'STUDY_GROUP') {
      navigate(`/study-material?group=${item.id}`);
    } else if (item.docType === 'FILE') {
      navigate(`/study-material?group=${item.groupId}`);
    }
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto" ref={containerRef}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch();
        }}
        className="relative"
      >
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder="Search notices, study materials, subjects or courses..."
            className="w-full pl-11 pr-24 py-3 bg-white border border-slate-200 rounded-xl shadow-xs text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
          <button
            type="submit"
            className="absolute right-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Search
          </button>
        </div>
      </form>

      {/* Autocomplete / Results Popup */}
      {isOpen && (query.trim().length >= 2 || results.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden divide-y divide-slate-100">
          {/* Autocomplete suggestions bar from Trie */}
          {suggestions.length > 0 && results.length === 0 && (
            <div className="p-3 bg-slate-50">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2 px-1">
                Trie Autocomplete Suggestions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuery(s.word);
                      handleSearch(s.word);
                    }}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 rounded-md text-xs text-slate-700 transition-colors"
                  >
                    {s.word}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Inverted Index Results */}
          {isSearching ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Searching across Inverted Index with TF-IDF Ranking...
            </div>
          ) : results.length > 0 ? (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              <div className="px-4 py-2 bg-slate-50/50 flex items-center justify-between text-[11px] text-slate-400">
                <span>Ranked Search Results ({results.length})</span>
                <span className="text-[10px] text-indigo-600 font-medium">Ranked by DAA Engine</span>
              </div>
              {results.map((r, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectResult(r)}
                  className="p-3 hover:bg-indigo-50/50 cursor-pointer flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                      {r.docType === 'NOTICE' && <Megaphone className="w-4 h-4 text-amber-600" />}
                      {r.docType === 'STUDY_GROUP' && <BookOpen className="w-4 h-4 text-indigo-600" />}
                      {r.docType === 'FILE' && <FileText className="w-4 h-4 text-emerald-600" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {r.title || r.groupName || r.originalName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {r.department || r.subjectName || r.category || 'Academic Resource'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">
                      score {r.score}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </div>
              ))}
            </div>
          ) : query.trim().length >= 2 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              Press Enter or click Search to execute intelligent search for "{query}".
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

