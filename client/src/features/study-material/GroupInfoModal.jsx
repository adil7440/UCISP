import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  UserPlus,
  Trash2,
  GraduationCap,
  Building2,
  Calendar,
  AlertCircle,
  UserX,
  BookOpen,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';

export const GroupInfoModal = ({
  isOpen,
  onClose,
  group,
  isOwner,
  onOpenAddStudent,
  onGroupUpdated,
}) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!group?.groupCode) return;
    navigator.clipboard.writeText(group.groupCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fetchMembers = async () => {
    if (!group?._id) return;
    try {
      setLoading(true);
      const res = await api.get(`/study-groups/${group._id}/members`);
      if (res.data.success) {
        setMembers(res.data.members || []);
      }
    } catch (err) {
      console.error('Failed to load group members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && group) {
      fetchMembers();
    }
  }, [isOpen, group]);

  if (!isOpen || !group) return null;

  const handleRemoveMember = async (studentId, studentName) => {
    if (!window.confirm(`Are you sure you want to remove ${studentName} from this group?`)) {
      return;
    }

    try {
      await api.delete(`/study-groups/${group._id}/members/${studentId}`);
      fetchMembers();
      onGroupUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove student.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 truncate max-w-xs sm:max-w-sm">
                {group.groupName}
              </h2>
              <p className="text-xs text-slate-500 font-medium">{group.subjectName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Group details card */}
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Department
                </span>
                <span className="font-semibold text-slate-800">{group.department}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Semester & Section
                </span>
                <span className="font-semibold text-slate-800">
                  Sem {group.semester} &bull; Section {group.section}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/60 grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Faculty Instructor
                </span>
                <span className="font-semibold text-slate-800">
                  {group.facultyId?.name || 'Assigned Professor'}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  {group.facultyId?.designation}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Academic Year
                </span>
                <span className="font-semibold text-slate-800">{group.academicYear}</span>
              </div>
            </div>

            {group.description && (
              <div className="pt-2 border-t border-slate-200/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Description
                </span>
                <p className="text-slate-600 mt-0.5">{group.description}</p>
              </div>
            )}
          </div>

          {/* Group Student Import Code */}
          <div className="bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-slate-50 border border-indigo-200/70 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Group Student Sync Code</span>
              </div>
              <span className="text-[10px] font-semibold bg-indigo-100/80 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200/50">
                Faculty Import
              </span>
            </div>

            <div className="flex items-center gap-2">
              <code className="text-xs font-mono font-bold bg-white px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-950 tracking-wider flex-1 text-center select-all shadow-2xs">
                {group.groupCode || 'GRP-CS5A-XXXX'}
              </code>
              <button
                type="button"
                onClick={handleCopyCode}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                  copied
                    ? 'bg-emerald-600 text-white shadow-emerald-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                }`}
                title="Copy code to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug">
              Paste this code in any other group (under <strong className="text-slate-700">Add Students &rarr; Import from Code</strong>) or when creating a new group to instantly enroll all <strong className="text-indigo-700">{members.length}</strong> students.
            </p>
          </div>

          {/* Members list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Enrolled Students ({members.length})
                </span>
              </div>

              {isOwner && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAddStudent();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition-colors border border-indigo-200/50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Students</span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading student roster...</div>
            ) : members.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No students enrolled in this group yet. Faculty can add students using their SRN.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {members.map((m) => (
                  <div
                    key={m._id}
                    className="p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 bg-white flex items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {m.name?.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-slate-800 truncate">{m.name}</p>
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 bg-slate-100 text-indigo-700 rounded border border-slate-200">
                            {m.srn}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">
                          {m.department} &bull; Sem {m.semester}
                        </p>
                      </div>
                    </div>

                    {isOwner && (
                      <button
                        onClick={() => handleRemoveMember(m._id, m.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                        title="Remove student from group"
                      >
                        <UserX className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 text-right">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

