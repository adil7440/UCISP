import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Copy,
  FileText,
  MapPin,
  Save,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../services/facultyService';
import { AddPeriodModal } from './AddPeriodModal';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ACTIVITY_COLORS = {
  Lecture: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  Lab: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  Tutorial: 'bg-sky-50 border-sky-200 text-sky-900',
  Seminar: 'bg-purple-50 border-purple-200 text-purple-900',
  Meeting: 'bg-amber-50 border-amber-200 text-amber-900',
};

export const FacultyTimetableManager = () => {
  const { user } = useAuth();
  const [activeDay, setActiveDay] = useState('Monday');
  const [timetable, setTimetable] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [targetCopyDay, setTargetCopyDay] = useState('Tuesday');

  // Profile editable fields
  const [cabinNumber, setCabinNumber] = useState('');
  const [officeLocation, setOfficeLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Document upload state
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      // Fetch faculty profile & timetable for current logged in user
      const profileRes = await facultyService.getFacultyById('me');
      if (profileRes.success) {
        setProfile(profileRes.data.profile);
        setCabinNumber(profileRes.data.profile.cabinNumber || '');
        setOfficeLocation(profileRes.data.profile.officeLocation || '');
        setPhone(profileRes.data.profile.phone || '');
        setTimetable(profileRes.data.timetable);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load timetable data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveEntry = async (entryData, entryId) => {
    if (entryId) {
      await facultyService.updateTimetableEntry(entryId, entryData);
      setSuccessMsg('Period updated successfully');
    } else {
      await facultyService.addTimetableEntry(entryData);
      setSuccessMsg('Period added successfully');
    }
    await fetchData();
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDeleteEntry = async (entryId) => {
    if (!window.confirm('Are you sure you want to delete this teaching period?')) return;
    try {
      await facultyService.deleteTimetableEntry(entryId);
      setSuccessMsg('Period deleted successfully');
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete period');
    }
  };

  const handleCopyDay = async () => {
    if (activeDay === targetCopyDay) {
      alert('Source and target days cannot be the same.');
      return;
    }

    const sourceEntries = timetable?.entries?.filter((e) => e.dayOfWeek === activeDay) || [];
    if (sourceEntries.length === 0) {
      alert(`No entries found on ${activeDay} to copy.`);
      return;
    }

    try {
      setLoading(true);
      // Add each entry to the target day
      for (const entry of sourceEntries) {
        try {
          await facultyService.addTimetableEntry({
            dayOfWeek: targetCopyDay,
            startTime: entry.startTime,
            endTime: entry.endTime,
            subjectName: entry.subjectName,
            semester: entry.semester,
            department: entry.department,
            section: entry.section,
            roomNumber: entry.roomNumber,
            activityType: entry.activityType,
            description: entry.description,
          });
        } catch (copyErr) {
          console.warn('Skipped conflicting entry during copy:', entry.subjectName);
        }
      }
      setCopyModalOpen(false);
      setActiveDay(targetCopyDay);
      setSuccessMsg(`Copied ${activeDay} schedule to ${targetCopyDay} successfully`);
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setError('Failed to copy timetable entries');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await facultyService.updateFacultyProfile({
        cabinNumber,
        officeLocation,
        phone,
      });
      setSuccessMsg('Cabin & office details updated successfully');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingDoc(true);
      const res = await facultyService.uploadTimetableDocument(file);
      if (res.success) {
        setSuccessMsg('Reference timetable document uploaded successfully');
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload timetable file');
    } finally {
      setUploadingDoc(false);
    }
  };

  const dayEntries =
    timetable?.entries
      ?.filter((e) => e.dayOfWeek === activeDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)) || [];

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-center gap-2 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Banner: Cabin & Location Config */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-indigo-600" />
          <span>Office & Cabin Location Configuration</span>
        </h3>
        <form
          onSubmit={handleUpdateProfile}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Cabin Number
            </label>
            <input
              type="text"
              value={cabinNumber}
              onChange={(e) => setCabinNumber(e.target.value)}
              placeholder="e.g. CSE-Cabin 204"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Office Building / Room Description
            </label>
            <input
              type="text"
              value={officeLocation}
              onChange={(e) => setOfficeLocation(e.target.value)}
              placeholder="e.g. Main Academic Block, 2nd Floor, Faculty Wing"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingProfile ? 'Saving...' : 'Save Office Info'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Timetable Management Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Header Actions */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Weekly Teaching Timetable
            </h2>
            <p className="text-xs text-slate-500">
              Manage your teaching periods, labs, and tutorials. Conflicts are checked automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCopyModalOpen(true)}
              className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy Day</span>
            </button>

            <button
              onClick={() => {
                setEditingEntry(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs shadow-indigo-600/20 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Period</span>
            </button>
          </div>
        </div>

        {/* Day Selector Pills */}
        <div className="px-5 sm:px-6 pt-4 border-b border-slate-100 flex items-center gap-2 overflow-x-auto pb-3">
          {DAYS.map((day) => {
            const count =
              timetable?.entries?.filter((e) => e.dayOfWeek === day).length || 0;
            return (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 border ${
                  activeDay === day
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{day}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                    activeDay === day
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Day Timetable List */}
        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading schedule...</div>
          ) : dayEntries.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl p-6">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No Teaching Periods on {activeDay}</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                You have not added any lecture or lab periods for this day. Click Add Period to populate your schedule.
              </p>
              <button
                onClick={() => {
                  setEditingEntry(null);
                  setIsModalOpen(true);
                }}
                className="mt-4 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Period to {activeDay}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {dayEntries.map((entry) => {
                const colorClass =
                  ACTIVITY_COLORS[entry.activityType] ||
                  'bg-slate-50 border-slate-200 text-slate-800';

                return (
                  <div
                    key={entry._id}
                    className={`p-4 rounded-2xl border transition-all hover:shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${colorClass}`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Time Block */}
                      <div className="p-2.5 rounded-xl bg-white/80 border border-inherit text-center shrink-0 min-w-[110px]">
                        <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-800">
                          <Clock className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{entry.startTime}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium">to</div>
                        <div className="text-[11px] font-bold text-slate-800">{entry.endTime}</div>
                      </div>

                      {/* Course / Period Information */}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-inherit shadow-2xs">
                            {entry.activityType}
                          </span>
                          <span className="text-xs font-semibold text-slate-600">
                            {entry.semester} {entry.department} &bull; Sec {entry.section}
                          </span>
                          {entry.roomNumber && (
                            <span className="text-xs font-medium text-slate-600 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              Room: {entry.roomNumber}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900">{entry.subjectName}</h4>
                        {entry.description && (
                          <p className="text-xs text-slate-500">{entry.description}</p>
                        )}
                      </div>
                    </div>

                    {/* Actions: Edit & Delete */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        onClick={() => {
                          setEditingEntry(entry);
                          setIsModalOpen(true);
                        }}
                        className="p-2 bg-white hover:bg-slate-100 text-slate-600 rounded-lg border border-slate-200 transition-colors"
                        title="Edit Period"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteEntry(entry._id)}
                        className="p-2 bg-white hover:bg-rose-50 text-rose-600 rounded-lg border border-rose-200 transition-colors"
                        title="Delete Period"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upload Timetable Document Section */}
        <div className="p-5 sm:p-6 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>Reference Timetable Document (PDF / Image)</span>
            </h4>
            <p className="text-xs text-slate-500">
              Upload your official department timetable sheet for students to download or inspect.
            </p>
            {profile?.timetableDocument?.url && (
              <a
                href={`http://localhost:5000${profile.timetableDocument.url}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center gap-1 mt-1"
              >
                <span>View uploaded document ({profile.timetableDocument.originalName})</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div>
            <label className="cursor-pointer px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors">
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span>{uploadingDoc ? 'Uploading...' : 'Upload Document'}</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileUpload}
                disabled={uploadingDoc}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Add / Edit Period Modal */}
      <AddPeriodModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        initialData={editingEntry}
        selectedDay={activeDay}
      />

      {/* Copy Day Modal */}
      {copyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Copy {activeDay}'s Schedule
            </h3>
            <p className="text-xs text-slate-500">
              Duplicate all teaching periods from {activeDay} to another working day:
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Day
              </label>
              <select
                value={targetCopyDay}
                onChange={(e) => setTargetCopyDay(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                {DAYS.filter((d) => d !== activeDay).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCopyModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCopyDay}
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700"
              >
                Copy Timetable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

