import React, { useState } from 'react';
import {
  X,
  Search,
  UserPlus,
  Check,
  AlertCircle,
  Copy,
  Sparkles,
  Users,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import api from '../../services/api';

export const AddStudentModal = ({ isOpen, onClose, group, onStudentAdded }) => {
  const [activeTab, setActiveTab] = useState('importCode'); // 'importCode' | 'srn'

  // SRN Search State
  const [searchSrn, setSearchSrn] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Group Code Import State
  const [importCode, setImportCode] = useState('');
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [previewGroup, setPreviewGroup] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  // Feedback Messages
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen || !group) return null;

  // Verify group code to preview student count and group details
  const handleVerifyCode = async (e) => {
    e?.preventDefault();
    const clean = importCode.trim().toUpperCase();
    if (!clean) return;

    if (clean === group.groupCode) {
      setErrorMessage('You entered the code for this current group. Please enter a different group code to import from.');
      setPreviewGroup(null);
      return;
    }

    try {
      setIsVerifyingCode(true);
      setErrorMessage('');
      setStatusMessage('');
      const res = await api.get(`/study-groups/by-code/${clean}`);
      if (res.data.success) {
        setPreviewGroup(res.data.group);
      }
    } catch (err) {
      setPreviewGroup(null);
      setErrorMessage(err.response?.data?.message || 'Invalid group code. Please check and try again.');
    } finally {
      setIsVerifyingCode(false);
    }
  };

  // Perform bulk student import from group code
  const handleImportFromGroupCode = async () => {
    const clean = importCode.trim().toUpperCase();
    if (!clean) return;

    try {
      setIsImporting(true);
      setErrorMessage('');
      setStatusMessage('');

      const res = await api.post(`/study-groups/${group._id}/import-by-code`, {
        groupCode: clean,
      });

      if (res.data.success) {
        setStatusMessage(res.data.message || `Successfully imported students into ${group.groupName}.`);
        setImportCode('');
        setPreviewGroup(null);
        onStudentAdded();
        setTimeout(() => {
          onClose();
        }, 1800);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to import students from group code.');
    } finally {
      setIsImporting(false);
    }
  };

  // Individual SRN search
  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!searchSrn.trim()) return;

    try {
      setIsSearching(true);
      setErrorMessage('');
      const res = await api.get('/students/search', {
        params: {
          srn: searchSrn.trim(),
          department: group.department !== 'All' ? group.department : undefined,
        },
      });

      if (res.data.success) {
        setSearchResults(res.data.students || []);
        if (res.data.students.length === 0) {
          setErrorMessage(`No registered students found matching SRN: "${searchSrn}"`);
        }
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Error searching student database.');
    } finally {
      setIsSearching(false);
    }
  };

  const toggleStudentSelection = (student) => {
    if (selectedStudents.some((s) => s._id === student._id)) {
      setSelectedStudents(selectedStudents.filter((s) => s._id !== student._id));
    } else {
      setSelectedStudents([...selectedStudents, student]);
    }
  };

  const handleAddStudentsToGroup = async () => {
    if (selectedStudents.length === 0) return;

    try {
      setIsSubmitting(true);
      setErrorMessage('');
      setStatusMessage('');

      const studentIds = selectedStudents.map((s) => s._id);
      const res = await api.post(`/study-groups/${group._id}/members`, {
        studentIds,
      });

      if (res.data.success) {
        setStatusMessage(
          `Successfully enrolled ${res.data.addedCount} student(s) into ${group.groupName}.`
        );
        setSelectedStudents([]);
        setSearchResults([]);
        setSearchSrn('');
        onStudentAdded();
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Failed to add student to group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 mb-0.5">
              <UserPlus className="w-3.5 h-3.5" />
              <span>Enroll Students into Study Group</span>
            </div>
            <h2 className="text-base font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
              {group.groupName}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-slate-100 bg-slate-50/50 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('importCode');
              setErrorMessage('');
              setStatusMessage('');
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
              activeTab === 'importCode'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sync by Group Code (Batch)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('srn');
              setErrorMessage('');
              setStatusMessage('');
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
              activeTab === 'srn'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search by SRN</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {statusMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* TAB 1: IMPORT FROM GROUP CODE */}
          {activeTab === 'importCode' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-gradient-to-r from-indigo-50/70 to-purple-50/50 rounded-xl border border-indigo-100 text-xs text-slate-600">
                <p className="font-semibold text-indigo-950 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Instant Class Batch Enrollment
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Paste the <strong className="text-indigo-900">Group Code</strong> of another group (found in that group's <em className="text-slate-700">Group Info</em>) to import all its enrolled students into <strong className="text-slate-800">{group.groupName}</strong> without retyping any SRNs.
                </p>
              </div>

              {/* Code Input Form */}
              <form onSubmit={handleVerifyCode} className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Enter Source Group Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={importCode}
                      onChange={(e) => {
                        setImportCode(e.target.value.toUpperCase());
                        setPreviewGroup(null);
                      }}
                      placeholder="e.g. GRP-CSE5A-XXXX..."
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isVerifyingCode || !importCode.trim()}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors shrink-0 disabled:opacity-40"
                  >
                    {isVerifyingCode ? 'Checking...' : 'Check Code'}
                  </button>
                </div>
              </form>

              {/* Preview Group Card */}
              {previewGroup && (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3 animate-in fade-in">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                        Source Group Found
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{previewGroup.groupName}</h4>
                      <p className="text-xs text-slate-600 mt-0.5">{previewGroup.subjectName}</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {previewGroup.department} &bull; Sem {previewGroup.semester} (Sec {previewGroup.section})
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-600 text-white shadow-2xs">
                        <Users className="w-3.5 h-3.5" />
                        <span>{previewGroup.memberCount} Students</span>
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between">
                    <span className="text-[11px] text-emerald-900 font-medium">
                      Instructor: {previewGroup.facultyName}
                    </span>
                    <button
                      type="button"
                      onClick={handleImportFromGroupCode}
                      disabled={isImporting || previewGroup.memberCount === 0}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isImporting ? 'Importing Students...' : `Import All ${previewGroup.memberCount} Students`}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SEARCH BY SRN */}
          {activeTab === 'srn' && (
            <div className="space-y-4">
              {/* SRN Search Box */}
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={searchSrn}
                    onChange={(e) => setSearchSrn(e.target.value)}
                    placeholder="Enter student SRN (e.g. PES1UG22CS001)..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors shrink-0 disabled:opacity-50"
                >
                  {isSearching ? 'Searching...' : 'Search'}
                </button>
              </form>

              {/* Search Results List */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Search Results
                </span>

                {searchResults.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Search students by their official institutional Student Registration Number (SRN).
                  </div>
                ) : (
                  searchResults.map((student) => {
                    const isSelected = selectedStudents.some((s) => s._id === student._id);
                    return (
                      <div
                        key={student._id}
                        onClick={() => toggleStudentSelection(student)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-indigo-50/70 border-indigo-300 ring-1 ring-indigo-500/20'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              isSelected
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {student.name?.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {student.name}
                              </p>
                              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 bg-slate-100 text-indigo-700 rounded border border-slate-200">
                                {student.srn}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {student.department} &bull; Sem {student.semester} &bull; Sec {student.section}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                            isSelected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">
            {activeTab === 'srn'
              ? `${selectedStudents.length} student${selectedStudents.length !== 1 ? 's' : ''} selected`
              : 'Paste code to import whole class'}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            {activeTab === 'srn' && (
              <button
                type="button"
                onClick={handleAddStudentsToGroup}
                disabled={selectedStudents.length === 0 || isSubmitting}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-40"
              >
                {isSubmitting ? 'Enrolling...' : 'Add Selected'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
