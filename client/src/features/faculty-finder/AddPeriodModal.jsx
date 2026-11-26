import React, { useState, useEffect } from 'react';
import { X, Clock, BookOpen, MapPin, AlertTriangle, Check, Layers } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ACTIVITY_TYPES = [
  { value: 'Lecture', label: 'Lecture', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'Lab', label: 'Practical / Lab', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'Tutorial', label: 'Tutorial', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { value: 'Seminar', label: 'Seminar', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'Meeting', label: 'Meeting / Dept Duty', color: 'bg-amber-50 text-amber-700 border-amber-200' },
];

const STANDARD_TIMES = [
  '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
];

export const AddPeriodModal = ({ isOpen, onClose, onSave, initialData = null, selectedDay = 'Monday' }) => {
  const [formData, setFormData] = useState({
    dayOfWeek: selectedDay,
    startTime: '09:00 AM',
    endTime: '10:00 AM',
    subjectName: '',
    semester: '4th Sem',
    department: 'CSE',
    section: 'A',
    roomNumber: '',
    activityType: 'Lecture',
    description: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        dayOfWeek: initialData.dayOfWeek || selectedDay,
        startTime: initialData.startTime || '09:00 AM',
        endTime: initialData.endTime || '10:00 AM',
        subjectName: initialData.subjectName || '',
        semester: initialData.semester || '4th Sem',
        department: initialData.department || 'CSE',
        section: initialData.section || 'A',
        roomNumber: initialData.roomNumber || '',
        activityType: initialData.activityType || 'Lecture',
        description: initialData.description || '',
      });
    } else {
      setFormData((prev) => ({
        ...prev,
        dayOfWeek: selectedDay,
      }));
    }
    setError(null);
  }, [initialData, selectedDay, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subjectName.trim()) {
      setError('Subject name is required');
      return;
    }
    if (!formData.startTime || !formData.endTime) {
      setError('Start and End times are required');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onSave(formData, initialData?._id);
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to save timetable period';
      const conflict = err.response?.data?.conflictingEntry;
      if (conflict) {
        setError(`Overlap Conflict: Already scheduled with "${conflict.subjectName}" (${conflict.startTime} - ${conflict.endTime}) on ${conflict.dayOfWeek}.`);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialData ? 'Edit Timetable Period' : 'Add Teaching Period'}
            </h2>
            <p className="text-xs text-slate-500">
              Enter subject, room and timing for faculty schedule
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Schedule Conflict / Error</p>
                <p className="mt-0.5 leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {/* Day of Week */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Day of the Week
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {DAYS.map((day) => (
                <button
                  type="button"
                  key={day}
                  onClick={() => setFormData({ ...formData, dayOfWeek: day })}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-lg border text-center transition-all ${
                    formData.dayOfWeek === day
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          {/* Timing Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time
              </label>
              <div className="relative">
                <input
                  type="text"
                  list="start-times"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  placeholder="e.g. 09:00 AM"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  required
                />
                <datalist id="start-times">
                  {STANDARD_TIMES.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Time
              </label>
              <div className="relative">
                <input
                  type="text"
                  list="end-times"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  placeholder="e.g. 10:00 AM"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  required
                />
                <datalist id="end-times">
                  {STANDARD_TIMES.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* Subject Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subject Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.subjectName}
              onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })}
              placeholder="e.g. Database Management Systems (DBMS)"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              required
            />
          </div>

          {/* Activity Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Activity Type
            </label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map((type) => (
                <button
                  type="button"
                  key={type.value}
                  onClick={() => setFormData({ ...formData, activityType: type.value })}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all ${
                    formData.activityType === type.value
                      ? `${type.color} ring-2 ring-indigo-500 ring-offset-1 shadow-xs`
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {/* Semester, Section, Room */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Semester
              </label>
              <input
                type="text"
                value={formData.semester}
                onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                placeholder="e.g. 5th Sem"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Section
              </label>
              <input
                type="text"
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                placeholder="e.g. A"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Room No.
              </label>
              <input
                type="text"
                value={formData.roomNumber}
                onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                placeholder="e.g. CSE-204"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Department & Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department
              </label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="e.g. CSE"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description / Notes
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional notes or topic"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 disabled:opacity-50 transition-all flex items-center gap-1.5"
            >
              {loading ? (
                <span>Saving...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{initialData ? 'Update Period' : 'Add Period'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

