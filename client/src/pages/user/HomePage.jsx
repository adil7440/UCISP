import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Megaphone,
  BookOpen,
  Users,
  BriefcaseBusiness,
  ArrowRight,
  Clock,
  FileText,
  Bell,
  Sparkles,
  Layers,
  GraduationCap,
  ShieldCheck,
  Calendar,
  CalendarDays,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { DAASearchBar } from '../../components/DAASearchBar';
import api from '../../services/api';

export const HomePage = () => {
  const { user, isStudent, isFaculty, isAdmin } = useAuth();
  const [stats, setStats] = useState({
    activeNoticesCount: 0,
    availableGroupsCount: 0,
    unreadNotificationsCount: 0,
    recentNotices: [],
    recentMaterials: [],
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await api.get('/dashboard/stats');
        if (res.data.success) {
          setStats(res.data.stats);
        }
      } catch (err) {
        console.error('Failed to load dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const fourBlocks = [
    {
      id: 'notices',
      title: 'Notices & Announcements',
      description:
        'Stay updated with important college announcements, academic notices, examinations and circulars.',
      icon: Megaphone,
      path: '/notices',
      badge: `${stats.activeNoticesCount} Active`,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      color: 'indigo',
      accent: 'border-l-indigo-500',
      iconBg: 'bg-indigo-50 text-indigo-600',
      isComingSoon: false,
    },
    {
      id: 'study-material',
      title: 'Faculty Study Material',
      description:
        'Access subject-wise groups, faculty-shared notes, assignments, PDFs and academic resources.',
      icon: BookOpen,
      path: '/study-material',
      badge: `${stats.availableGroupsCount} Groups Available`,
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      color: 'emerald',
      accent: 'border-l-emerald-500',
      iconBg: 'bg-emerald-50 text-emerald-600',
      isComingSoon: false,
    },
    {
      id: 'faculty-info',
      title: 'Faculty Availability Finder',
      description:
        'Search faculty timetables, free lecture periods, confirmed cabin hours, and find suitable time to meet.',
      icon: Users,
      path: '/faculty-info',
      badge: 'Live Finder',
      badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
      color: 'sky',
      accent: 'border-l-sky-500',
      iconBg: 'bg-sky-50 text-sky-600',
      isComingSoon: false,
    },
    {
      id: 'events',
      title: 'College Events & Fests',
      description: 'Explore upcoming hackathons, workshops, fests, sports and campus activities.',
      icon: CalendarDays,
      path: '/events',
      badge: 'Live Events',
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      color: 'rose',
      accent: 'border-l-rose-500',
      iconBg: 'bg-rose-50 text-rose-600',
      isComingSoon: false,
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Welcome Section & Student Identity Card */}
      <section className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/10 relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-32 bottom-0 translate-y-12 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-indigo-200 border border-white/10">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-300" />
              <span>Unified College Information Search Platform</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Welcome to UCISP
            </h1>
            <p className="text-sm sm:text-base text-indigo-100/80 max-w-xl font-normal">
              Your centralized college information platform for notices, faculty course materials, and academic communication.
            </p>
          </div>

          {/* Student Profile Card (if student logged in) */}
          {isStudent && user && (
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5 shrink-0 max-w-sm w-full md:w-auto shadow-inner">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/30 text-white font-bold text-sm flex items-center justify-center border border-white/20">
                  {user.name?.charAt(0) || 'S'}
                </div>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{user.name}</p>
                  <p className="text-[11px] font-mono text-indigo-200 uppercase">
                    SRN: {user.srn || 'N/A'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-white/10">
                <div>
                  <span className="text-indigo-200 block text-[10px]">Department</span>
                  <span className="font-semibold text-white truncate block">
                    {user.department || 'Computer Science'}
                  </span>
                </div>
                <div>
                  <span className="text-indigo-200 block text-[10px]">Semester & Section</span>
                  <span className="font-semibold text-white">
                    Sem {user.semester || 5} &bull; Sec {user.section || 'A'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Faculty Profile Card */}
          {isFaculty && user && (
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5 shrink-0 max-w-sm w-full md:w-auto shadow-inner">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/30 text-white font-bold text-sm flex items-center justify-center border border-white/20">
                  {user.name?.charAt(0) || 'F'}
                </div>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{user.name}</p>
                  <p className="text-[11px] text-emerald-200 font-medium">
                    {user.designation || 'Faculty Member'}
                  </p>
                </div>
              </div>
              <div className="text-[11px] pt-2 border-t border-white/10 flex justify-between">
                <span className="text-indigo-200">Faculty ID: {user.facultyId || 'FAC-101'}</span>
                <span className="text-white font-medium">{user.department}</span>
              </div>
            </div>
          )}

          {/* Admin Profile Card */}
          {isAdmin && user && (
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5 shrink-0 max-w-sm w-full md:w-auto shadow-inner">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/30 text-amber-200 font-bold text-sm flex items-center justify-center border border-white/20">
                  <ShieldCheck className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{user.name}</p>
                  <p className="text-[11px] text-amber-200 font-medium">Administrator Privileges</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. THE FOUR MAIN NAVIGATION CARDS (Section 4 Priority Requirement) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Main Academic Modules</h2>
            <p className="text-xs text-slate-500">Access core campus services and departments</p>
          </div>
          <span className="text-[11px] text-slate-400 font-medium">4 Core Blocks</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {fourBlocks.map((block) => {
            const Icon = block.icon;
            return (
              <div
                key={block.id}
                onClick={() => navigate(block.path)}
                className={`group relative bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-slate-300 transition-all duration-200 cursor-pointer flex flex-col justify-between border-l-4 ${block.accent}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 ${block.iconBg}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${block.badgeColor}`}
                    >
                      {block.badge}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-2">
                    {block.title}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                    {block.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700 group-hover:text-indigo-600">
                  <span>{block.isComingSoon ? 'Explore Roadmap' : 'Open Module'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Secondary Intelligent Search (DAA Engine Powered) */}
      <section className="bg-slate-100/70 border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="max-w-xl mx-auto text-center mb-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Intelligent DAA Search Engine</span>
          </div>
          <p className="text-xs text-slate-500">
            Search notices, study notes, question papers, and courses via HashMap Inverted Index with Trie Autocomplete
          </p>
        </div>
        <DAASearchBar />
      </section>

      {/* 4. Real DB Statistics & Recent Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recently Published Active Notices */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Recent College Notices</h3>
            </div>
            <Link
              to="/notices"
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {stats.recentNotices.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No active notices published yet.</p>
            ) : (
              stats.recentNotices.map((n) => (
                <Link
                  key={n._id}
                  to={`/notices/${n._id}`}
                  className="block p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      {n.category}
                    </span>
                    {n.priority === 'High Priority' && (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                        High Priority
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-semibold text-slate-800 line-clamp-1">{n.title}</h4>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                    <span>Dept: {n.department}</span>
                    <span>&bull;</span>
                    <span>{new Date(n.publishedAt).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recently Shared Faculty Study Materials */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Recently Shared Study Materials</h3>
            </div>
            <Link
              to="/study-material"
              className="text-xs text-emerald-600 hover:text-emerald-800 font-semibold flex items-center gap-1"
            >
              Open groups <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {stats.recentMaterials.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No recent files shared in your active groups.
              </p>
            ) : (
              stats.recentMaterials.map((m) => (
                <Link
                  key={m._id}
                  to={`/study-material?group=${m.groupId?._id || m.groupId}`}
                  className="block p-3 rounded-xl hover:bg-emerald-50/40 border border-transparent hover:border-emerald-200 transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {m.groupId?.subjectName || 'Course'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h4 className="text-xs font-semibold text-slate-800 truncate">
                      {m.attachment?.originalName || m.text}
                    </h4>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 pl-6">
                    Shared by {m.senderId?.name} ({m.senderId?.designation || 'Faculty'})
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

