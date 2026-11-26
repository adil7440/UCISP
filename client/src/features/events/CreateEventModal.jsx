import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Users,
  Image as ImageIcon,
  Building,
  GraduationCap,
  Award,
  Link as LinkIcon,
  Phone,
  Mail,
  Info,
} from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Hackathon',
  'Workshop',
  'Seminar',
  'Fest',
  'Academic',
  'Other',
];

const EVENT_TYPES = [
  'Open to All',
  'Registration Required',
  'Team Event',
  'Competition',
  'Invitation Only',
];

const PRESET_BANNERS = [
  { label: 'Hackathon / Tech', url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Cultural / Fest', url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Workshop / AI', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Sports Tournament', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Robotics / Expo', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80' },
  { label: 'Auditorium / Seminar', url: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80' },
];

const ALL_SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export const CreateEventModal = ({ isOpen, onClose, onEventCreated }) => {
  const [formData, setFormData] = useState({
    title: '',
    shortDescription: '',
    description: '',
    category: 'Technical',
    eventType: 'Open to All',
    date: '',
    endDate: '',
    startTime: '10:00 AM',
    endTime: '04:00 PM',
    venue: '',
    organizer: 'College Student Activity Council',
    isAllSemesters: true,
    targetSemesters: [1, 2, 3, 4, 5, 6, 7, 8],
    bannerImage: PRESET_BANNERS[0].url,
    registrationUrl: '',
    registrationDeadline: '',
    chiefGuest: '',
    prizes: '',
    contactEmail: '',
    contactPhone: '',
  });

  // Calendar State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [calendarEventsMap, setCalendarEventsMap] = useState({});
  const [hoveredEventTooltip, setHoveredEventTooltip] = useState(null); // { date, events, x, y }

  // Conflict state
  const [conflictWarning, setConflictWarning] = useState(null);
  const [dismissConflict, setDismissConflict] = useState(false);

  // Submitting
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch calendar events whenever month/year changes
  const fetchMonthEvents = async (year, month) => {
    try {
      const res = await api.get('/events/calendar', {
        params: { year, month },
      });
      if (res.data.success) {
        setCalendarEventsMap(res.data.dateMap || {});
      }
    } catch (err) {
      console.error('Failed to load month calendar events:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const y = calendarDate.getFullYear();
      const m = calendarDate.getMonth() + 1;
      fetchMonthEvents(y, m);
    }
  }, [isOpen, calendarDate]);

  // Check date conflict whenever user changes date
  useEffect(() => {
    if (!formData.date) {
      setConflictWarning(null);
      return;
    }

    const checkConflict = async () => {
      try {
        const res = await api.get('/events/check-conflict', {
          params: { date: formData.date },
        });
        if (res.data.success && res.data.hasConflict) {
          setConflictWarning(res.data.events);
          setDismissConflict(false);
        } else {
          setConflictWarning(null);
        }
      } catch (err) {
        console.error('Conflict check error:', err);
      }
    };

    checkConflict();
  }, [formData.date]);

  if (!isOpen) return null;

  // Calendar calculations
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const monthName = calendarDate.toLocaleString('default', { month: 'long' });

  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonth = () => {
    setCalendarDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCalendarDate(new Date(year, month + 1, 1));
  };

  const handleSelectDateFromCalendar = (dayNum) => {
    const formattedMonth = String(month + 1).padStart(2, '0');
    const formattedDay = String(dayNum).padStart(2, '0');
    const dateStr = `${year}-${formattedMonth}-${formattedDay}`;
    setFormData((prev) => ({ ...prev, date: dateStr }));
  };

  // Target semester helpers
  const handleToggleAllSemesters = () => {
    if (formData.isAllSemesters) {
      setFormData((prev) => ({
        ...prev,
        isAllSemesters: false,
        targetSemesters: [5], // default to current semester
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        isAllSemesters: true,
        targetSemesters: ALL_SEMESTERS,
      }));
    }
  };

  const handleToggleSemester = (sem) => {
    if (formData.isAllSemesters) {
      // Switching from all to custom
      setFormData((prev) => ({
        ...prev,
        isAllSemesters: false,
        targetSemesters: [sem],
      }));
      return;
    }

    const current = [...formData.targetSemesters];
    const index = current.indexOf(sem);
    if (index > -1) {
      if (current.length === 1) return; // keep at least one
      current.splice(index, 1);
    } else {
      current.push(sem);
    }
    current.sort((a, b) => a - b);

    const isAll = current.length === 8;
    setFormData((prev) => ({
      ...prev,
      isAllSemesters: isAll,
      targetSemesters: current,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Event title is required.');
      return;
    }
    if (!formData.date) {
      setError('Event date is required.');
      return;
    }
    if (!formData.startTime) {
      setError('Start time is required.');
      return;
    }
    if (!formData.venue.trim()) {
      setError('Event venue is required.');
      return;
    }
    if (!formData.description.trim()) {
      setError('Detailed description is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await api.post('/events', formData);
      if (res.data.success) {
        onEventCreated(res.data.event);
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish college event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[95vh] sm:max-h-[92vh] overflow-hidden flex flex-col my-2 sm:my-6">
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Publish College Event
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500">
                Announce fests, hackathons, workshops, and sports tournaments with conflict checking
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form & Calendar Container */}
        <form onSubmit={handleSubmit} className="p-3.5 sm:p-5 space-y-4 sm:space-y-6 overflow-y-auto flex-1">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* SECTION 1: INTERACTIVE MONTH CALENDAR WITH RED CIRCLES & CONFLICT DETECTION */}
          <div className="p-4 sm:p-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/50 via-slate-50 to-white shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>College Events Schedule Calendar & Conflict Checker</span>
                </span>
                <p className="text-[11px] text-slate-500">
                  Dates marked with a <strong className="text-rose-600 font-bold">Red Circle</strong> have existing events. Hover over them to inspect event details and timings!
                </p>
              </div>

              {/* Month Switcher Controls */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 shadow-2xs"
                  title="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-800 min-w-[110px] text-center">
                  {monthName} {year}
                </span>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 shadow-2xs"
                  title="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="relative bg-white rounded-2xl border border-slate-200/80 p-3 shadow-2xs">
              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <span key={d} className="text-[10px] font-bold text-slate-400 uppercase py-1">
                    {d}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {/* Empty days before month starts */}
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-9 rounded-xl bg-slate-50/50"></div>
                ))}

                {/* Days of current month */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const formattedMonth = String(month + 1).padStart(2, '0');
                  const formattedDay = String(dayNum).padStart(2, '0');
                  const dateStr = `${year}-${formattedMonth}-${formattedDay}`;

                  const eventsOnDay = calendarEventsMap[dateStr] || [];
                  const hasEvents = eventsOnDay.length > 0;
                  const isSelected = formData.date === dateStr;

                  return (
                    <div
                      key={dateStr}
                      onClick={(e) => {
                        handleSelectDateFromCalendar(dayNum);
                        if (hasEvents) {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredEventTooltip({
                            dateStr,
                            events: eventsOnDay,
                            x: Math.max(140, Math.min(window.innerWidth - 140, rect.left + rect.width / 2)),
                            y: Math.max(80, rect.top - 10),
                          });
                        } else {
                          setHoveredEventTooltip(null);
                        }
                      }}
                      onMouseEnter={(e) => {
                        if (hasEvents) {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredEventTooltip({
                            dateStr,
                            events: eventsOnDay,
                            x: Math.max(140, Math.min(window.innerWidth - 140, rect.left + rect.width / 2)),
                            y: Math.max(80, rect.top - 10),
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredEventTooltip(null)}
                      className={`relative h-10 sm:h-11 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all border text-xs font-semibold select-none ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/30'
                          : hasEvents
                          ? 'bg-rose-50/60 border-rose-200 hover:bg-rose-100/70 text-slate-900'
                          : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="text-xs leading-none">{dayNum}</span>

                      {/* RED CIRCLE / DOT BADGE FOR PLANNED EVENTS */}
                      {hasEvents && (
                        <div className="mt-1 flex items-center justify-center">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-rose-600 animate-pulse ring-2 ring-rose-200'
                            }`}
                            title={`${eventsOnDay.length} event(s) scheduled`}
                          ></span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* FLOATING HOVER TOOLTIP ON MOUSE SCROLL / HOVER OVER RED CIRCLE */}
              {hoveredEventTooltip && (
                <div
                  className="fixed z-50 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-slate-950 text-white p-3 rounded-2xl shadow-2xl border border-slate-800 text-left min-w-[240px] max-w-xs animate-in fade-in zoom-in-95 duration-150"
                  style={{
                    left: `${hoveredEventTooltip.x}px`,
                    top: `${hoveredEventTooltip.y}px`,
                  }}
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 mb-1.5">
                    <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                      <span>Scheduled Event(s)</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {hoveredEventTooltip.dateStr}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {hoveredEventTooltip.events.map((ev, idx) => (
                      <div key={idx} className="text-xs space-y-0.5">
                        <p className="font-bold text-slate-100 leading-snug">{ev.title}</p>
                        <p className="text-[11px] text-amber-300 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-400" />
                          <span>{ev.startTime} {ev.endTime && `– ${ev.endTime}`}</span>
                        </p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span className="truncate">{ev.venue}</span>
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Tooltip arrow */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-950"></div>
                </div>
              )}
            </div>

            {/* DATE CONFLICT WARNING POP-UP / BANNER */}
            {conflictWarning && conflictWarning.length > 0 && !dismissConflict && (
              <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl animate-in fade-in slide-in-from-top-2 text-xs text-rose-900 shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-rose-200 text-rose-800 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5 text-rose-700 animate-bounce" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-rose-900 text-sm">
                        Date Clash / Conflict Warning!
                      </h4>
                      <p className="text-rose-800 mt-0.5 leading-relaxed">
                        There is already <strong>{conflictWarning.length} event(s)</strong> scheduled on this date (<strong>{formData.date}</strong>):
                      </p>
                      <ul className="mt-2 space-y-1 bg-white/70 p-2.5 rounded-xl border border-rose-200">
                        {conflictWarning.map((c, idx) => (
                          <li key={idx} className="flex flex-wrap items-center justify-between text-xs font-semibold text-rose-950 gap-2">
                            <span>&bull; "{c.title}"</span>
                            <span className="text-[11px] text-rose-700 font-mono">
                              {c.startTime} {c.endTime && `– ${c.endTime}`} ({c.venue})
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-rose-700 mt-2">
                        You can still proceed if they occur in different venues or times.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDismissConflict(true)}
                    className="p-1 rounded-lg text-rose-500 hover:text-rose-800 hover:bg-rose-100 transition-colors"
                    title="Dismiss warning"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: BASIC EVENT DETAILS */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Event Details
            </h3>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Event Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. TechNova 2026: 24-Hour National Hackathon"
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
              />
            </div>

            {/* Category & Event Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Event Format / Type *
                </label>
                <select
                  value={formData.eventType}
                  onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Date & Timings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Event Date (YYYY-MM-DD) *
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Start Time *
                </label>
                <input
                  type="text"
                  required
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  placeholder="e.g. 10:00 AM"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  End Time (Optional)
                </label>
                <input
                  type="text"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  placeholder="e.g. 05:00 PM"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>
            </div>

            {/* Venue & Organizer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Venue / Location *
                </label>
                <input
                  type="text"
                  required
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  placeholder="e.g. Main Auditorium / CSE Seminar Hall"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Organizing Body / Club
                </label>
                <input
                  type="text"
                  value={formData.organizer}
                  onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                  placeholder="e.g. Robotics Club & Dept of CSE"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              </div>
            </div>

            {/* SECTION 3: TARGET AUDIENCE / SEMESTERS */}
            <div className="p-4 bg-indigo-50/60 border border-indigo-200/80 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    <span>Target Audience: For Which Semesters?</span>
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Select which semester students can see and attend this event.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleAllSemesters}
                  className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${
                    formData.isAllSemesters
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                  }`}
                >
                  {formData.isAllSemesters ? '✓ Open to All Semesters' : 'Make Open to All'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {ALL_SEMESTERS.map((sem) => {
                  const isChecked = formData.isAllSemesters || formData.targetSemesters.includes(sem);
                  return (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => handleToggleSemester(sem)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                        isChecked
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>Sem {sem}</span>
                      {isChecked && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Banner Photo Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Event Poster / Banner Photo URL
              </label>
              <input
                type="text"
                value={formData.bannerImage}
                onChange={(e) => setFormData({ ...formData, bannerImage: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Presets:</span>
                {PRESET_BANNERS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setFormData({ ...formData, bannerImage: p.url })}
                    className="text-[11px] font-semibold text-indigo-700 hover:underline px-2 py-0.5 bg-slate-100 hover:bg-indigo-50 rounded-md border border-slate-200"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Descriptions */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Detailed Description *
              </label>
              <textarea
                rows={4}
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Complete event details, rules, guidelines, eligibility, stages, schedule, perks..."
                className="w-full px-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Chief Guest & Prizes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keynote Speaker / Chief Guest
                </label>
                <input
                  type="text"
                  value={formData.chiefGuest}
                  onChange={(e) => setFormData({ ...formData, chiefGuest: e.target.value })}
                  placeholder="e.g. Dr. K. Radhakrishnan (Former ISRO Chairman)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prizes & Awards
                </label>
                <input
                  type="text"
                  value={formData.prizes}
                  onChange={(e) => setFormData({ ...formData, prizes: e.target.value })}
                  placeholder="e.g. Cash Pool INR 1,00,000 + Medals"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* Registration Link & Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registration Link (Optional)
                </label>
                <input
                  type="url"
                  value={formData.registrationUrl}
                  onChange={(e) => setFormData({ ...formData, registrationUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone / Organizer
                </label>
                <input
                  type="text"
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  placeholder="+91 98450 XXXXX"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Publishing Event...' : 'Publish College Event'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

