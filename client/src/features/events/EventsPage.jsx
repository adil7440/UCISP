import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import {
  CalendarDays,
  Plus,
  Search,
  Filter,
  Sparkles,
  Calendar as CalendarIcon,
  Tag,
  Layers,
  GraduationCap,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trophy,
  Flame,
  Award,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EventCard } from './EventCard';
import { EventDetailModal } from './EventDetailModal';
import { CreateEventModal } from './CreateEventModal';

const CATEGORIES = [
  'All',
  'Technical',
  'Cultural',
  'Sports',
  'Hackathon',
  'Workshop',
  'Seminar',
  'Fest',
  'Academic',
  'Other'
];

export const EventsPage = () => {
  const { user, isAdmin, isFaculty } = useAuth();
  const canManageEvents = isAdmin || isFaculty;

  // State
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSemester, setSelectedSemester] = useState(user?.semester ? String(user.semester) : 'all');
  const [timeFilter, setTimeFilter] = useState('upcoming'); // 'upcoming', 'past', 'all'
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'calendar'

  // Modals
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Calendar View State
  const [calCurrentDate, setCalCurrentDate] = useState(new Date());
  const [selectedCalDate, setSelectedCalDate] = useState(null);

  // Fetch events from API
  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (selectedCategory && selectedCategory !== 'All') {
        params.category = selectedCategory;
      }
      if (selectedSemester && selectedSemester !== 'all') {
        params.semester = selectedSemester;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      if (timeFilter !== 'all') {
        params.timeFilter = timeFilter;
      }

      const res = await api.get('/events', { params });
      setEvents(res.data.events || []);
    } catch (err) {
      console.error('Failed to load events:', err);
      setError(err.response?.data?.message || 'Failed to load college events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [selectedCategory, selectedSemester, timeFilter]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle viewing event details
  const handleOpenDetail = (event) => {
    setSelectedEvent(event);
    setIsDetailModalOpen(true);
  };

  // Handle Event created successfully
  const handleEventCreated = (newEvent) => {
    fetchEvents();
  };

  // Filtered events count for stats
  const totalUpcomingCount = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return events.filter(e => e.date >= today).length;
  }, [events]);

  const hackathonAndTechCount = useMemo(() => {
    return events.filter(e => ['Technical', 'Hackathon', 'Workshop'].includes(e.category)).length;
  }, [events]);

  const culturalAndSportsCount = useMemo(() => {
    return events.filter(e => ['Cultural', 'Sports', 'Fest'].includes(e.category)).length;
  }, [events]);

  // Calendar calculations
  const calYear = calCurrentDate.getFullYear();
  const calMonth = calCurrentDate.getMonth();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  // Map events to date strings (YYYY-MM-DD)
  const eventsByDate = useMemo(() => {
    const map = {};
    events.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [events]);

  const changeCalMonth = (delta) => {
    setCalCurrentDate(new Date(calYear, calMonth + delta, 1));
  };

  const selectedDateEvents = selectedCalDate ? (eventsByDate[selectedCalDate] || []) : [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      {/* 1. Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 p-5 sm:p-8 md:p-10 text-white shadow-xl shadow-indigo-950/20">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute right-1/4 -bottom-20 w-72 h-72 rounded-full bg-pink-500/20 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 top-1/2 w-48 h-48 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold uppercase tracking-wider text-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>Campus Life & Happenings</span>
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              College Events & Fests
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-indigo-100/90 leading-relaxed">
              Explore upcoming hackathons, technical workshops, cultural fests, sports tournaments, and guest lectures across all departments.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
            {canManageEvents && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-sm shadow-lg shadow-orange-500/30 hover:from-amber-400 hover:to-orange-400 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus className="w-5 h-5" />
                <span>+ Add College Event</span>
              </button>
            )}

            {/* View Mode Toggle */}
            <div className="inline-flex p-1 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 w-full sm:w-auto justify-center">
              <button
                onClick={() => setViewMode('cards')}
                className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all text-center ${
                  viewMode === 'cards'
                    ? 'bg-white text-indigo-900 shadow-md'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Interactive Blocks
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all text-center ${
                  viewMode === 'calendar'
                    ? 'bg-white text-indigo-900 shadow-md'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                Calendar View
              </button>
            </div>
          </div>
        </div>

        {/* Quick Stats Pill Strip */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-black text-white">{events.length}</p>
              <p className="text-[10px] sm:text-xs text-indigo-200">Total Listed</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-400/20 text-cyan-300 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-black text-white">{hackathonAndTechCount}</p>
              <p className="text-[10px] sm:text-xs text-indigo-200">Tech & Hacks</p>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-pink-400/20 text-pink-300 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-black text-white">{culturalAndSportsCount}</p>
              <p className="text-[10px] sm:text-xs text-indigo-200">Cultural & Sports</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Filter & Search Bar */}
      <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 sm:gap-4">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, guest, organizer, or venue..."
              className="w-full pl-10 sm:pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs sm:text-sm transition-all placeholder:text-slate-400 font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold bg-slate-100 px-2 py-0.5 rounded-md"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Time Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl flex-1 sm:flex-initial justify-between sm:justify-start">
              <button
                onClick={() => setTimeFilter('upcoming')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
                  timeFilter === 'upcoming'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Upcoming
              </button>
              <button
                onClick={() => setTimeFilter('past')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
                  timeFilter === 'past'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Past
              </button>
              <button
                onClick={() => setTimeFilter('all')}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
                  timeFilter === 'all'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
            </div>

            {/* Target Semester Filter */}
            <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full sm:w-auto py-2 px-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="all">All Semesters</option>
                {user?.semester && (
                  <option value={String(user.semester)}>
                    ⭐ Sem {user.semester} Only
                  </option>
                )}
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedSemester('all');
                setTimeFilter('upcoming');
              }}
              title="Reset Filters"
              className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category Pills Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap pl-1 pr-2 flex items-center gap-1.5">
            <Tag className="w-3 h-3" />
            Category:
          </span>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Main Content: Cards Grid OR Calendar View */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-500">Loading college events & fests...</p>
        </div>
      ) : error ? (
        <div className="p-8 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-rose-900">Could not load events</h3>
          <p className="text-xs text-rose-700">{error}</p>
          <button
            onClick={fetchEvents}
            className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition"
          >
            Try Again
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        /* CARDS GRID VIEW */
        events.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 p-8 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
              <CalendarDays className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">No events found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              We couldn't find any events matching your selected category, semester, or search query.
            </p>
            {canManageEvents && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 transition shadow-sm"
              >
                + Add First Event
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard
                key={event._id}
                event={event}
                onSelect={handleOpenDetail}
              />
            ))}
          </div>
        )
      ) : (
        /* MONTHLY CALENDAR VIEW */
        <div className="space-y-6">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm">
            {/* Calendar Header with month switcher */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 sm:pb-6 border-b border-slate-100">
              <div>
                <h2 className="text-lg sm:text-2xl font-black text-slate-900">
                  {calCurrentDate.toLocaleDateString('default', { month: 'long', year: 'numeric' })}
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                  Dates with a <span className="text-rose-600 font-bold">red dot</span> have events. Tap any date to view.
                </p>
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  onClick={() => changeCalMonth(-1)}
                  className="p-1.5 sm:p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition"
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" />
                </button>
                <button
                  onClick={() => setCalCurrentDate(new Date())}
                  className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  Today
                </button>
                <button
                  onClick={() => changeCalMonth(1)}
                  className="p-1.5 sm:p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition"
                  title="Next Month"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700" />
                </button>
              </div>
            </div>

            {/* Days Header */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10px] sm:text-xs font-bold text-slate-400 py-2 sm:py-3">
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                <div key={`empty-${idx}`} className="min-h-[50px] sm:min-h-[80px] rounded-xl sm:rounded-2xl bg-slate-50/50" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const dayEvents = eventsByDate[dStr] || [];
                const hasEvents = dayEvents.length > 0;
                const isSelected = selectedCalDate === dStr;
                const isToday = dStr === new Date().toISOString().split('T')[0];

                return (
                  <div
                    key={dStr}
                    onClick={() => setSelectedCalDate(dStr)}
                    className={`min-h-[50px] sm:min-h-[80px] p-1 sm:p-2 rounded-xl sm:rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                      isSelected
                        ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/40'
                        : hasEvents
                        ? 'border-rose-200 bg-rose-50/20 hover:border-rose-400 hover:shadow-sm'
                        : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] sm:text-xs font-bold w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-700'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {hasEvents && (
                        <span
                          className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500 ring-2 ring-rose-200 animate-pulse"
                          title={`${dayEvents.length} event(s)`}
                        />
                      )}
                    </div>

                    {hasEvents ? (
                      <div className="space-y-0.5 overflow-hidden">
                        {dayEvents.slice(0, 1).map((ev) => (
                          <div
                            key={ev._id}
                            className="text-[8px] sm:text-[10px] font-bold text-rose-700 bg-white/90 px-1 py-0.5 rounded border border-rose-200 truncate"
                          >
                            {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 1 && (
                          <div className="hidden sm:block text-[9px] font-bold text-rose-500 pl-0.5">
                            +{dayEvents.length - 1} more
                          </div>
                        )}
                      </div>
                    ) : (
                      <div />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Date Events Detail Drawer/Section */}
          {selectedCalDate && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Events on {new Date(selectedCalDate + 'T00:00:00').toLocaleDateString('default', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedDateEvents.length} event(s) scheduled on this day
                  </p>
                </div>
                <button
                  onClick={() => setSelectedCalDate(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 font-bold px-2 py-1 rounded-lg hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              {selectedDateEvents.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No events scheduled on this day.
                  {canManageEvents && (
                    <div className="mt-3">
                      <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                      >
                        Plan an Event on this Date
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {selectedDateEvents.map((event) => (
                    <EventCard
                      key={event._id}
                      event={event}
                      onSelect={handleOpenDetail}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. Event Detail Modal */}
      <EventDetailModal
        event={selectedEvent}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedEvent(null);
        }}
      />

      {/* 5. Create Event Modal (Admin / Faculty) */}
      <CreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onEventCreated={handleEventCreated}
      />
    </div>
  );
};

export default EventsPage;
