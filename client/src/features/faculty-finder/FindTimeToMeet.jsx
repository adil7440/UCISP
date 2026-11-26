import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Sparkles,
  MapPin,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  Filter,
} from 'lucide-react';
import facultyService from '../../services/facultyService';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const PRESETS = [
  { id: 'allDay', label: 'All Day (8 AM - 5 PM)', start: '08:00 AM', end: '05:00 PM' },
  { id: 'morning', label: 'Morning (8 AM - 12 PM)', start: '08:00 AM', end: '12:00 PM' },
  { id: 'afternoon', label: 'Afternoon (12 PM - 3 PM)', start: '12:00 PM', end: '03:00 PM' },
  { id: 'evening', label: 'Late Afternoon (3 PM - 5 PM)', start: '03:00 PM', end: '05:00 PM' },
  { id: 'custom', label: 'Custom Range', start: '09:00 AM', end: '01:00 PM' },
];

export const FindTimeToMeet = ({ facultyId, facultyName, cabinNumber, officeLocation }) => {
  const [selectedDay, setSelectedDay] = useState(() => {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = dayNames[new Date().getDay()];
    return DAYS.includes(today) ? today : 'Monday';
  });

  const [selectedPreset, setSelectedPreset] = useState('allDay');
  const [startTime, setStartTime] = useState('08:00 AM');
  const [endTime, setEndTime] = useState('05:00 PM');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const handlePresetChange = (presetId) => {
    setSelectedPreset(presetId);
    const preset = PRESETS.find((p) => p.id === presetId);
    if (preset && presetId !== 'custom') {
      setStartTime(preset.start);
      setEndTime(preset.end);
    }
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!facultyId) return;

    try {
      setLoading(true);
      setError(null);
      const res = await facultyService.findMeetingSlots(facultyId, {
        day: selectedDay,
        startTime,
        endTime,
      });
      if (res.success) {
        setResults(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to find meeting slots');
    } finally {
      setLoading(false);
    }
  };

  // Search automatically on mount or when day changes
  useEffect(() => {
    handleSearch();
  }, [selectedDay, facultyId]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 text-white">
        <div className="flex items-center gap-2 mb-2">
          <div className="p-1.5 bg-sky-500/20 text-sky-300 rounded-lg">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
            Smart Slot Matcher
          </span>
        </div>
        <h3 className="text-lg sm:text-xl font-bold tracking-tight">
          Find a Time to Meet {facultyName || 'Faculty'}
        </h3>
        <p className="text-xs text-slate-300 mt-1 max-w-xl">
          Pick a day and preferred time interval. The algorithm computes confirmed cabin availability hours and free periods without scheduled lectures.
        </p>
      </div>

      {/* Filter Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/50 space-y-4">
        {/* Day Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Select Day
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all text-center border ${
                  selectedDay === d
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-600/30'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Time Presets & Range */}
        <div className="space-y-3 pt-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Preferred Time Range
          </label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  selectedPreset === p.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {selectedPreset === 'custom' && (
            <div className="grid grid-cols-2 gap-3 max-w-md pt-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  From
                </label>
                <input
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="09:00 AM"
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  To
                </label>
                <input
                  type="text"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder="01:00 PM"
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={handleSearch}
              disabled={loading}
              className="px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Filter className="w-3.5 h-3.5" />
              {loading ? 'Analyzing Timetable...' : 'Check Availability'}
            </button>
          </div>
        </div>
      </div>

      {/* Results Container */}
      <div className="p-5 sm:p-6 space-y-6">
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
            <div className="w-6 h-6 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
            <span>Evaluating faculty timetable & cabin records...</span>
          </div>
        ) : results ? (
          <div className="space-y-6">
            {/* Top Recommendation Highlight */}
            {results.recommendedSlot ? (
              <div className="bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Recommended Best Time to Meet</span>
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-slate-900">
                    {results.recommendedSlot.startTime} – {results.recommendedSlot.endTime} on {selectedDay}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span className="font-semibold text-emerald-700">
                      {results.recommendedSlot.type === 'CONFIRMED_CABIN'
                        ? 'Confirmed In Cabin'
                        : 'Free Period (No scheduled lecture)'}
                    </span>
                    {(cabinNumber || results.recommendedSlot.location) && (
                      <span className="flex items-center gap-1 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {results.recommendedSlot.location || `Cabin: ${cabinNumber}`}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  <span className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-xs">
                    Optimal Slot
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">No Available Free Slots in Selected Time</p>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Faculty is completely occupied with lectures or meetings on {selectedDay} between {startTime} and {endTime}. Please select another day or expand your time range.
                  </p>
                </div>
              </div>
            )}

            {/* Detailed Slot Categorization */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Confirmed Cabin Slots */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                    <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Confirmed Cabin Hours
                    </h5>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    {results.confirmedCabinSlots?.length || 0} slots
                  </span>
                </div>

                {results.confirmedCabinSlots?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No confirmed cabin slots specified for this window.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {results.confirmedCabinSlots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl flex items-center justify-between"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-emerald-950">
                            {slot.startTime} – {slot.endTime}
                          </p>
                          <p className="text-[11px] text-emerald-700 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {slot.location || `Cabin: ${cabinNumber || 'Faculty Office'}`}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded">
                          Confirmed
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Free Teaching Periods */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-sky-500"></div>
                    <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Timetable Free Periods
                    </h5>
                  </div>
                  <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
                    {results.timetableFreeSlots?.length || 0} slots
                  </span>
                </div>

                {results.timetableFreeSlots?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No lecture gaps in this time window.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {results.timetableFreeSlots.map((slot, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-sky-50/60 border border-sky-200 rounded-xl flex items-center justify-between"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-sky-950">
                            {slot.startTime} – {slot.endTime}
                          </p>
                          <p className="text-[11px] text-sky-700">
                            No class scheduled ({slot.durationMinutes || 60} mins)
                          </p>
                        </div>
                        <span className="text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300 px-2 py-0.5 rounded">
                          Free Slot
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Busy / Scheduled Lectures */}
            {results.busySlots?.length > 0 && (
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Occupied Periods on {selectedDay} ({results.busySlots.length})
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {results.busySlots.map((busy, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-white border border-slate-200 rounded-lg text-xs flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                        <span>{busy.startTime} – {busy.endTime}</span>
                        <span className="text-rose-600 bg-rose-50 px-1.5 py-0.2 rounded text-[10px]">
                          Busy
                        </span>
                      </div>
                      <p className="font-semibold text-slate-800 truncate">{busy.subjectName}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Room: {busy.roomNumber || 'N/A'} ({busy.activityType || 'Lecture'})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

