import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Users,
  MapPin,
  Clock,
  Calendar,
  Sparkles,
  Phone,
  Mail,
  ChevronLeft,
  FileText,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Layers,
  Settings,
  Grid,
  List,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../services/facultyService';
import { FindTimeToMeet } from './FindTimeToMeet';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ACTIVITY_COLORS = {
  Lecture: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  Lab: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  Tutorial: 'bg-sky-50 border-sky-200 text-sky-900',
  Seminar: 'bg-purple-50 border-purple-200 text-purple-900',
  Meeting: 'bg-amber-50 border-amber-200 text-amber-900',
};

const STATUS_CONFIGS = {
  AVAILABLE_IN_CABIN: {
    label: 'Available in Cabin',
    bg: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    ring: 'ring-emerald-400',
  },
  FREE: {
    label: 'Currently Free',
    bg: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    ring: 'ring-sky-400',
  },
  TEACHING: {
    label: 'Currently Teaching',
    bg: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    ring: 'ring-amber-400',
  },
  BUSY: {
    label: 'Busy / In Meeting',
    bg: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    ring: 'ring-rose-400',
  },
  UNAVAILABLE: {
    label: 'Unavailable',
    bg: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    ring: 'ring-slate-300',
  },
  ON_LEAVE: {
    label: 'On Leave',
    bg: 'bg-purple-500',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    ring: 'ring-purple-400',
  },
};

export const FacultyDetailsPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isFaculty, isAdmin } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'schedule'); // schedule | findMeet | cabin | document
  const [selectedDay, setSelectedDay] = useState(() => {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = dayNames[new Date().getDay()];
    return DAYS.includes(today) ? today : 'Monday';
  });
  const [viewMode, setViewMode] = useState('timeline'); // timeline | fullGrid

  const fetchFacultyDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await facultyService.getFacultyById(id);
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load faculty information');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacultyDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-xs text-slate-500">Loading faculty profile & schedule...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 mb-4 text-xs font-semibold">
          {error || 'Faculty record not found'}
        </div>
        <Link
          to="/faculty-info"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Faculty Directory</span>
        </Link>
      </div>
    );
  }

  const { faculty, profile, timetable, currentStatus, nextAvailableSlot } = data;
  const statusConfig = STATUS_CONFIGS[currentStatus?.status] || STATUS_CONFIGS.FREE;

  const isOwner =
    (user?._id && faculty?._id && user._id.toString() === faculty._id.toString()) ||
    (user?.id && faculty?._id && user.id.toString() === faculty._id.toString()) ||
    isAdmin;

  const dayEntries =
    timetable?.entries
      ?.filter((e) => e.dayOfWeek === selectedDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Back button */}
      <div>
        <Link
          to="/faculty-info"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Faculty Directory</span>
        </Link>
      </div>

      {/* Faculty Profile Hero Header */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-indigo-700 via-indigo-600 to-indigo-500 flex items-center justify-center text-white text-2xl font-black shadow-md shadow-indigo-500/20 shrink-0">
                {faculty.name?.charAt(0) || 'F'}
              </div>
              <span
                className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white ${statusConfig.bg}`}
                title={statusConfig.label}
              ></span>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-mono">
                  {faculty.facultyId || 'FAC-101'}
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusConfig.badge}`}
                >
                  {statusConfig.label}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {faculty.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                {faculty.designation || 'Faculty Member'} &bull; Department of {faculty.department}
              </p>

              {/* Office Location & Cabin badge */}
              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-500">
                <span className="flex items-center gap-1 font-semibold text-slate-800">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Cabin: {profile?.cabinNumber || 'Not Specified'}</span>
                </span>
                {profile?.officeLocation && (
                  <span className="text-slate-400">
                    &bull; {profile.officeLocation}
                  </span>
                )}
                <span className="flex items-center gap-1 text-slate-500">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{faculty.email}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons (Manage if owner / Meet button) */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
            {isOwner && (
              <button
                onClick={() => navigate('/faculty/manage-timetable')}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Edit My Schedule</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('findMeet')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
              <span>Find Time to Meet</span>
            </button>
          </div>
        </div>

        {/* Real-time Status Card & Next Available Slot */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6 pt-6 border-t border-slate-100">
          {/* Current Live State */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${statusConfig.bg} shrink-0 animate-pulse`}></div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Current Activity
              </span>
              <p className="text-xs font-bold text-slate-800">
                {currentStatus?.activityDescription || statusConfig.label}
              </p>
              {currentStatus?.currentRoom && (
                <p className="text-[11px] text-slate-500">
                  Location: {currentStatus.currentRoom}
                </p>
              )}
            </div>
          </div>

          {/* Next Available Slot */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center gap-3">
            <Clock className="w-5 h-5 text-indigo-600 shrink-0" />
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                Next Calculated Free Slot
              </span>
              {nextAvailableSlot?.availableNow ? (
                <p className="text-xs font-bold text-emerald-800">
                  Available Now! ({nextAvailableSlot.startTime} – {nextAvailableSlot.endTime})
                </p>
              ) : nextAvailableSlot ? (
                <p className="text-xs font-bold text-slate-800">
                  {nextAvailableSlot.day}: {nextAvailableSlot.startTime} – {nextAvailableSlot.endTime}
                  <span className="text-[11px] font-normal text-slate-500 ml-1">
                    ({nextAvailableSlot.type === 'CONFIRMED_CABIN' ? 'Cabin Hours' : 'Free Lecture Gap'})
                  </span>
                </p>
              ) : (
                <p className="text-xs text-slate-500 font-medium">Check weekly schedule below</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('schedule')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'schedule'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Weekly Timetable</span>
        </button>

        <button
          onClick={() => setActiveTab('findMeet')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'findMeet'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Find Time to Meet</span>
        </button>

        {profile?.timetableDocument?.url && (
          <button
            onClick={() => setActiveTab('document')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'document'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Official Sheet</span>
          </button>
        )}
      </div>

      {/* TAB CONTENT: 1. Weekly Timetable */}
      {activeTab === 'schedule' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Day Selector & View Mode Switcher */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            {/* Day Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {DAYS.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedDay === d
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-xl shrink-0 self-end sm:self-center">
              <button
                onClick={() => setViewMode('timeline')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  viewMode === 'timeline'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Timeline View"
              >
                <List className="w-3.5 h-3.5" />
                <span>Day View</span>
              </button>
              <button
                onClick={() => setViewMode('fullGrid')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  viewMode === 'fullGrid'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Weekly Grid View"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Weekly Grid</span>
              </button>
            </div>
          </div>

          {/* VIEW: Timeline / Day View */}
          {viewMode === 'timeline' && (
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Schedule for {selectedDay}
                </h3>
                <span className="text-xs text-slate-400">
                  {dayEntries.length} scheduled lectures/activities
                </span>
              </div>

              {dayEntries.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-600">No scheduled classes on {selectedDay}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Faculty is completely free for academic consultation.</p>
                </div>
              ) : (
                dayEntries.map((entry) => {
                  const colorClass =
                    ACTIVITY_COLORS[entry.activityType] ||
                    'bg-slate-50 border-slate-200 text-slate-800';

                  return (
                    <div
                      key={entry._id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${colorClass}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="p-2.5 rounded-xl bg-white/90 border border-inherit text-center shrink-0 min-w-[105px]">
                          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-900">
                            <Clock className="w-3 h-3 text-indigo-600" />
                            <span>{entry.startTime}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 block font-medium">to</span>
                          <span className="text-[11px] font-bold text-slate-900">{entry.endTime}</span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-inherit uppercase tracking-wider">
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
                            <p className="text-xs text-slate-600">{entry.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 self-end sm:self-center">
                        <span className="px-2.5 py-1 rounded-lg bg-white/80 border border-inherit text-[11px] font-bold text-slate-700">
                          Occupied
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* VIEW: Weekly Grid */}
          {viewMode === 'fullGrid' && (
            <div className="p-4 sm:p-6 overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="py-2.5 px-3 font-bold text-slate-700 w-28">Day</th>
                    <th className="py-2.5 px-3 font-bold text-slate-700">Teaching Periods & Schedule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {DAYS.map((day) => {
                    const entries =
                      timetable?.entries
                        ?.filter((e) => e.dayOfWeek === day)
                        .sort((a, b) => a.startTime.localeCompare(b.startTime)) || [];

                    return (
                      <tr key={day} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 font-bold text-slate-900 align-top">
                          {day}
                          <span className="block text-[10px] text-slate-400 font-normal">
                            {entries.length} slots
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {entries.length === 0 ? (
                            <span className="text-slate-400 italic text-[11px]">Free Day / No classes</span>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {entries.map((ent) => (
                                <div
                                  key={ent._id}
                                  className={`p-2 rounded-xl border text-[11px] max-w-xs ${
                                    ACTIVITY_COLORS[ent.activityType] || 'bg-slate-50 border-slate-200'
                                  }`}
                                >
                                  <div className="font-bold flex items-center justify-between gap-2">
                                    <span>{ent.startTime} - {ent.endTime}</span>
                                    <span className="text-[9px] px-1 bg-white rounded uppercase">
                                      {ent.activityType}
                                    </span>
                                  </div>
                                  <div className="font-semibold text-slate-800 truncate mt-0.5">
                                    {ent.subjectName}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    Room: {ent.roomNumber || 'TBA'} ({ent.semester})
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: 2. Find Time to Meet (Embedded Tool) */}
      {activeTab === 'findMeet' && (
        <FindTimeToMeet
          facultyId={faculty._id || faculty.id}
          facultyName={faculty.name}
          cabinNumber={profile?.cabinNumber}
          officeLocation={profile?.officeLocation}
        />
      )}

      {/* TAB CONTENT: 3. Reference Timetable Document */}
      {activeTab === 'document' && profile?.timetableDocument?.url && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Official Department Timetable Sheet
              </h3>
              <p className="text-xs text-slate-500">
                Uploaded document: {profile.timetableDocument.originalName}
              </p>
            </div>
            <a
              href={`http://localhost:5000${profile.timetableDocument.url}`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Document</span>
            </a>
          </div>

          <div className="bg-slate-100 rounded-xl p-4 text-center">
            {profile.timetableDocument.mimeType?.startsWith('image') ? (
              <img
                src={`http://localhost:5000${profile.timetableDocument.url}`}
                alt="Faculty Timetable"
                className="max-h-[600px] mx-auto rounded-lg shadow-sm border border-slate-200"
              />
            ) : (
              <div className="py-12">
                <FileText className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700">PDF Timetable Document</p>
                <a
                  href={`http://localhost:5000${profile.timetableDocument.url}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg"
                >
                  Download / View PDF
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
