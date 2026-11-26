import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  Search,
  MapPin,
  Clock,
  Sparkles,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  Settings,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../services/facultyService';
import { FacultyTimetableManager } from './FacultyTimetableManager';
import { FacultyAvailabilityManager } from './FacultyAvailabilityManager';

const DEPARTMENTS = [
  'All Departments',
  'Computer Science & Engineering',
  'Information Science & Engineering',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
];

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All Statuses' },
  { id: 'AVAILABLE_IN_CABIN', label: 'In Cabin' },
  { id: 'FREE', label: 'Currently Free' },
  { id: 'TEACHING', label: 'In Class / Teaching' },
  { id: 'AVAILABLE_NOW', label: 'Available Now' },
];

export const FacultyFinderPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isFaculty, isAdmin } = useAuth();

  // Tab for faculty/admins: 'directory' | 'myTimetable' | 'myAvailability'
  const [activeView, setActiveView] = useState(() => {
    return searchParams.get('tab') || 'directory';
  });

  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchFaculty = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (query.trim()) params.q = query.trim();
      if (selectedDept !== 'All Departments') params.department = selectedDept;

      const res = await facultyService.searchFaculty(params);
      if (res.success) {
        setFacultyList(res.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to search faculty directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaculty();
  }, [selectedDept]);

  // Debounced search on query
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchFaculty();
    }, 300);
    return () => clearTimeout(handler);
  }, [query]);

  // Filter list by status if requested
  const filteredFaculty = facultyList.filter((f) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'AVAILABLE_NOW') {
      return (
        f.currentStatus?.status === 'AVAILABLE_IN_CABIN' ||
        f.currentStatus?.status === 'FREE' ||
        f.profile?.quickStatus?.status === 'AVAILABLE_NOW'
      );
    }
    return f.currentStatus?.status === statusFilter;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Hero Header */}
      <section className="bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/10 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-sky-200 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>Timetable & Cabin Availability Search</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Faculty Availability Finder
            </h1>
            <p className="text-xs sm:text-sm text-sky-100/80 max-w-xl font-normal leading-relaxed">
              Find faculty teaching schedules, free lecture periods, confirmed cabin hours, and office locations to schedule your discussions.
            </p>
          </div>

          {(isFaculty || isAdmin) && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setActiveView('directory')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeView === 'directory'
                    ? 'bg-white text-indigo-950 shadow-md'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                Browse Directory
              </button>
              <button
                onClick={() => setActiveView('myTimetable')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeView === 'myTimetable'
                    ? 'bg-white text-indigo-950 shadow-md'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>My Timetable</span>
              </button>
              <button
                onClick={() => setActiveView('myAvailability')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeView === 'myAvailability'
                    ? 'bg-white text-indigo-950 shadow-md'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>My Cabin Slots & Status</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* RENDER VIEW: Faculty / Admin Self-Management */}
      {activeView === 'myTimetable' && (isFaculty || isAdmin) && (
        <FacultyTimetableManager />
      )}

      {activeView === 'myAvailability' && (isFaculty || isAdmin) && (
        <FacultyAvailabilityManager />
      )}

      {/* RENDER VIEW: Public / Student Directory */}
      {activeView === 'directory' && (
        <div className="space-y-6">
          {/* Search Bar & Filter Controls */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search faculty by name, department, or subject..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>

              {/* Refresh */}
              <button
                onClick={fetchFaculty}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Department Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-2 shrink-0">
                Department:
              </span>
              {DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border ${
                    selectedDept === dept
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {dept === 'All Departments' ? 'All' : dept.split(' ')[0]}
                </button>
              ))}
            </div>

            {/* Live Status Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-2 shrink-0">
                Current Status:
              </span>
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStatusFilter(s.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                    statusFilter === s.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Faculty Card Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Faculty Members ({filteredFaculty.length})
              </h3>
              <span className="text-xs text-slate-400">
                Calculated in real-time from official timetables
              </span>
            </div>

            {loading ? (
              <div className="py-20 text-center">
                <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-xs text-slate-400">Loading faculty availability...</p>
              </div>
            ) : filteredFaculty.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-slate-800">No Faculty Found</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Try adjusting your search criteria or clearing department filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredFaculty.map((item) => {
                  const { faculty, profile, currentStatus, nextAvailableSlot } = item;
                  const isAvailableInCabin = currentStatus?.status === 'AVAILABLE_IN_CABIN';
                  const isTeaching = currentStatus?.status === 'TEACHING';
                  const isFree = currentStatus?.status === 'FREE';

                  return (
                    <div
                      key={faculty._id || faculty.id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-xl hover:border-slate-300 transition-all flex flex-col justify-between group"
                    >
                      {/* Top Info */}
                      <div>
                        {/* Status Badge & Dept */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate max-w-[150px]">
                            {faculty.department}
                          </span>

                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                              isAvailableInCabin
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : isFree
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : isTeaching
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isAvailableInCabin
                                  ? 'bg-emerald-500'
                                  : isFree
                                  ? 'bg-sky-500'
                                  : isTeaching
                                  ? 'bg-amber-500'
                                  : 'bg-slate-400'
                              }`}
                            ></span>
                            {currentStatus?.status === 'AVAILABLE_IN_CABIN'
                              ? 'In Cabin'
                              : currentStatus?.status === 'TEACHING'
                              ? 'Teaching'
                              : currentStatus?.status === 'FREE'
                              ? 'Free Now'
                              : 'Off Duty'}
                          </span>
                        </div>

                        {/* Faculty Profile Details */}
                        <div className="flex items-start gap-3 mb-4">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-700 via-indigo-600 to-indigo-500 text-white font-black text-lg flex items-center justify-center shrink-0 shadow-xs">
                            {faculty.name?.charAt(0) || 'F'}
                          </div>

                          <div className="overflow-hidden">
                            <h4 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                              {faculty.name}
                            </h4>
                            <p className="text-xs text-slate-500 truncate">
                              {faculty.designation || 'Faculty Member'}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-700 mt-1">
                              <MapPin className="w-3 h-3 text-indigo-500 shrink-0" />
                              <span className="truncate">
                                Cabin: {profile?.cabinNumber || 'Main Office'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Current Activity Box */}
                        <div className="p-2.5 bg-slate-50 rounded-xl text-xs space-y-1 mb-3">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Current Status
                          </div>
                          <p className="font-semibold text-slate-800 line-clamp-1">
                            {currentStatus?.activityDescription || 'Free (No class in session)'}
                          </p>
                          {currentStatus?.currentRoom && (
                            <p className="text-[11px] text-slate-500">
                              Room: {currentStatus.currentRoom}
                            </p>
                          )}
                        </div>

                        {/* Next Available Slot Box */}
                        <div className="p-2.5 bg-indigo-50/50 border border-indigo-100/80 rounded-xl text-xs flex items-center gap-2 mb-4">
                          <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                          <div className="overflow-hidden">
                            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
                              Next Free Slot
                            </span>
                            <span className="text-[11px] font-semibold text-slate-800 truncate block">
                              {nextAvailableSlot?.availableNow ? (
                                <span className="text-emerald-700 font-bold">Available Now</span>
                              ) : nextAvailableSlot ? (
                                `${nextAvailableSlot.day}: ${nextAvailableSlot.startTime} - ${nextAvailableSlot.endTime}`
                              ) : (
                                'See full timetable'
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/faculty-info/${faculty._id || faculty.id}`)}
                          className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors text-center"
                        >
                          View Timetable
                        </button>
                        <button
                          onClick={() =>
                            navigate(`/faculty-info/${faculty._id || faculty.id}?tab=findMeet`)
                          }
                          className="py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1"
                          title="Find meeting slot"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Meet</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

