import React, { useState, useEffect } from 'react';
import {
  Clock,
  MapPin,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Zap,
  Calendar,
  X,
} from 'lucide-react';
import facultyService from '../../services/facultyService';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const FacultyAvailabilityManager = () => {
  const [profile, setProfile] = useState(null);
  const [cabinSlots, setCabinSlots] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Quick Status Form State
  const [quickStatus, setQuickStatus] = useState('AVAILABLE_NOW');
  const [quickMessage, setQuickMessage] = useState('');
  const [quickDurationHours, setQuickDurationHours] = useState(1);
  const [savingQuick, setSavingQuick] = useState(false);

  // Add Cabin Slot Form State
  const [newSlot, setNewSlot] = useState({
    dayOfWeek: 'Monday',
    startTime: '11:00 AM',
    endTime: '12:00 PM',
    location: '',
    description: 'Walk-ins welcome / Office hours',
  });
  const [addingSlot, setAddingSlot] = useState(false);

  // Exception Form State
  const [exceptionForm, setExceptionForm] = useState({
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00 AM',
    endTime: '05:00 PM',
    exceptionType: 'LEAVE',
    reason: '',
  });
  const [addingException, setAddingException] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const profileRes = await facultyService.getFacultyById('me');
      if (profileRes.success) {
        setProfile(profileRes.data.profile);
        setNewSlot((prev) => ({
          ...prev,
          location: profileRes.data.profile.cabinNumber || '',
        }));

        const availRes = await facultyService.getFacultyAvailability('me');
        if (availRes.success) {
          setCabinSlots(availRes.data.availability || []);
        }

        const excRes = await facultyService.getScheduleExceptions('me');
        if (excRes.success) {
          setExceptions(excRes.data.exceptions || []);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load availability data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSetQuickStatus = async (status, defaultMsg, defaultHours) => {
    try {
      setSavingQuick(true);
      const expiresAt = new Date(Date.now() + (defaultHours || quickDurationHours) * 60 * 60 * 1000).toISOString();
      const res = await facultyService.setQuickStatus({
        status: status || quickStatus,
        message: defaultMsg !== undefined ? defaultMsg : quickMessage,
        expiresAt,
      });
      if (res.success) {
        setSuccessMsg(`Live status updated to ${status || quickStatus}`);
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update live status');
    } finally {
      setSavingQuick(false);
    }
  };

  const handleClearQuickStatus = async () => {
    try {
      setSavingQuick(true);
      const res = await facultyService.clearQuickStatus();
      if (res.success) {
        setSuccessMsg('Live status cleared. Operating on standard timetable schedule.');
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      setError('Failed to clear live status');
    } finally {
      setSavingQuick(false);
    }
  };

  const handleAddCabinSlot = async (e) => {
    e.preventDefault();
    try {
      setAddingSlot(true);
      const res = await facultyService.createFacultyAvailability(newSlot);
      if (res.success) {
        setSuccessMsg('Confirmed cabin slot added successfully');
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add cabin slot');
    } finally {
      setAddingSlot(false);
    }
  };

  const handleDeleteCabinSlot = async (id) => {
    if (!window.confirm('Delete this confirmed cabin slot?')) return;
    try {
      await facultyService.deleteFacultyAvailability(id);
      setSuccessMsg('Cabin slot removed');
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete slot');
    }
  };

  const handleAddException = async (e) => {
    e.preventDefault();
    try {
      setAddingException(true);
      const res = await facultyService.createScheduleException(exceptionForm);
      if (res.success) {
        setSuccessMsg('Schedule exception recorded');
        setExceptionForm({
          date: new Date().toISOString().split('T')[0],
          startTime: '09:00 AM',
          endTime: '05:00 PM',
          exceptionType: 'LEAVE',
          reason: '',
        });
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record exception');
    } finally {
      setAddingException(false);
    }
  };

  const handleDeleteException = async (id) => {
    if (!window.confirm('Remove this schedule exception?')) return;
    try {
      await facultyService.deleteScheduleException(id);
      setSuccessMsg('Schedule exception removed');
      await fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      setError('Failed to delete exception');
    }
  };

  const activeQuick = profile?.quickStatus?.status;

  return (
    <div className="space-y-6">
      {/* Alert Banners */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Real-Time Quick Status Overrides */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Live Status Override
              </h3>
              <p className="text-xs text-slate-500">
                Instantly broadcast your immediate availability to students searching for you.
              </p>
            </div>
          </div>

          {activeQuick && (
            <button
              onClick={handleClearQuickStatus}
              disabled={savingQuick}
              className="text-xs text-rose-600 hover:text-rose-700 font-bold bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg border border-rose-200 transition-colors"
            >
              Clear Live Override
            </button>
          )}
        </div>

        {activeQuick && (
          <div className="mb-4 p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-xs font-bold text-indigo-950">
                Active Live Status: <span className="uppercase">{activeQuick}</span>
              </p>
              {profile.quickStatus.message && (
                <span className="text-xs text-indigo-700 italic">
                  &bull; "{profile.quickStatus.message}"
                </span>
              )}
            </div>
            <span className="text-[11px] text-indigo-600 font-medium">
              Expires: {new Date(profile.quickStatus.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <button
            onClick={() => handleSetQuickStatus('AVAILABLE_NOW', 'In Cabin. Students may drop in.', 1)}
            disabled={savingQuick}
            className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-900 text-left transition-all group"
          >
            <span className="text-xs font-bold block flex items-center justify-between">
              Available Now
              <span className="w-2 h-2 rounded-full bg-emerald-500 group-hover:scale-125 transition-transform"></span>
            </span>
            <span className="text-[11px] text-emerald-700 mt-1 block">
              In Cabin for next 1 hour
            </span>
          </button>

          <button
            onClick={() => handleSetQuickStatus('BUSY_NOW', 'In a departmental discussion', 0.5)}
            disabled={savingQuick}
            className="p-3 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 text-left transition-all group"
          >
            <span className="text-xs font-bold block flex items-center justify-between">
              Busy Now
              <span className="w-2 h-2 rounded-full bg-amber-500 group-hover:scale-125 transition-transform"></span>
            </span>
            <span className="text-[11px] text-amber-700 mt-1 block">
              Temporarily busy for 30 mins
            </span>
          </button>

          <button
            onClick={() => handleSetQuickStatus('AVAILABLE_AFTER', 'Will be in cabin after 2:00 PM', 3)}
            disabled={savingQuick}
            className="p-3 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-sky-900 text-left transition-all group"
          >
            <span className="text-xs font-bold block flex items-center justify-between">
              Available Later
              <span className="w-2 h-2 rounded-full bg-sky-500 group-hover:scale-125 transition-transform"></span>
            </span>
            <span className="text-[11px] text-sky-700 mt-1 block">
              Free later this afternoon
            </span>
          </button>

          <button
            onClick={() => handleSetQuickStatus('UNAVAILABLE_TODAY', 'Out of campus on official duty', 8)}
            disabled={savingQuick}
            className="p-3 rounded-xl border border-slate-200 bg-slate-100/80 hover:bg-slate-200/80 text-slate-800 text-left transition-all group"
          >
            <span className="text-xs font-bold block flex items-center justify-between">
              Unavailable Today
              <span className="w-2 h-2 rounded-full bg-slate-400 group-hover:scale-125 transition-transform"></span>
            </span>
            <span className="text-[11px] text-slate-600 mt-1 block">
              On leave or campus absence
            </span>
          </button>
        </div>
      </div>

      {/* 2. Confirmed Cabin Availability Slots */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="pb-3 mb-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Confirmed Cabin Availability Hours</span>
          </h3>
          <p className="text-xs text-slate-500">
            Designate confirmed slots where you are guaranteed to be in your cabin for student counseling and project doubts.
          </p>
        </div>

        {/* Add Slot Form */}
        <form onSubmit={handleAddCabinSlot} className="bg-slate-50/70 p-4 rounded-xl border border-slate-200 mb-5">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
            Add Weekly Confirmed Slot
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Day
              </label>
              <select
                value={newSlot.dayOfWeek}
                onChange={(e) => setNewSlot({ ...newSlot, dayOfWeek: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                From
              </label>
              <input
                type="text"
                value={newSlot.startTime}
                onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                placeholder="11:00 AM"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                To
              </label>
              <input
                type="text"
                value={newSlot.endTime}
                onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                placeholder="12:00 PM"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Location
              </label>
              <input
                type="text"
                value={newSlot.location}
                onChange={(e) => setNewSlot({ ...newSlot, location: e.target.value })}
                placeholder="e.g. Cabin 204"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={addingSlot}
                className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addingSlot ? 'Adding...' : 'Confirm Slot'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Existing Confirmed Slots List */}
        <div className="space-y-2">
          {cabinSlots.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              No confirmed cabin hours added yet. Add a slot above so students know when you are in your office.
            </p>
          ) : (
            cabinSlots.map((slot) => (
              <div
                key={slot._id}
                className="p-3 bg-emerald-50/50 border border-emerald-200/80 rounded-xl flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold">
                    {slot.dayOfWeek}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {slot.startTime} – {slot.endTime}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {slot.location || profile?.cabinNumber || 'Cabin Office'}
                      {slot.description && ` &bull; ${slot.description}`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteCabinSlot(slot._id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. Schedule Exceptions (Leaves / Special Absences) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="pb-3 mb-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-purple-600" />
            <span>Schedule Exceptions (Leave & Absence)</span>
          </h3>
          <p className="text-xs text-slate-500">
            Mark specific dates where you are on leave, at a conference, or otherwise unavailable.
          </p>
        </div>

        {/* Add Exception Form */}
        <form onSubmit={handleAddException} className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-slate-50/70 p-4 rounded-xl border border-slate-200 mb-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Date
            </label>
            <input
              type="date"
              value={exceptionForm.date}
              onChange={(e) => setExceptionForm({ ...exceptionForm, date: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Type
            </label>
            <select
              value={exceptionForm.exceptionType}
              onChange={(e) => setExceptionForm({ ...exceptionForm, exceptionType: e.target.value })}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
            >
              <option value="LEAVE">On Leave</option>
              <option value="BUSY">Official Duty</option>
              <option value="UNAVAILABLE">Unavailable</option>
              <option value="EXTRA_LECTURE">Extra Lecture</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Reason / Note
            </label>
            <input
              type="text"
              value={exceptionForm.reason}
              onChange={(e) => setExceptionForm({ ...exceptionForm, reason: e.target.value })}
              placeholder="e.g. Attending NBA accreditation meeting"
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 font-medium"
              required
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={addingException}
              className="w-full py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{addingException ? 'Recording...' : 'Add Exception'}</span>
            </button>
          </div>
        </form>

        {/* Existing Exceptions List */}
        <div className="space-y-2">
          {exceptions.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">
              No upcoming leaves or schedule exceptions recorded.
            </p>
          ) : (
            exceptions.map((exc) => (
              <div
                key={exc._id}
                className="p-3 bg-purple-50/50 border border-purple-200/80 rounded-xl flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-200 text-purple-800">
                      {exc.exceptionType}
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {new Date(exc.date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{exc.reason}</p>
                </div>

                <button
                  onClick={() => handleDeleteException(exc._id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

