import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Users,
  BriefcaseBusiness,
  ArrowLeft,
  Sparkles,
  Calendar,
  CheckCircle2,
  Mail,
  BellRing,
} from 'lucide-react';

export const ComingSoonPage = () => {
  const location = useLocation();
  const isFacultyInfo = location.pathname.includes('faculty-info');
  const [subscribed, setSubscribed] = useState(false);
  const [email, setEmail] = useState('');

  const config = isFacultyInfo
    ? {
        title: 'Faculty Information & Directory',
        subtitle:
          'Comprehensive faculty profiles, office locations, consultation hours, and academic research publications.',
        icon: Users,
        color: 'indigo',
        iconBg: 'bg-indigo-50 text-indigo-600',
        features: [
          'Department-wise searchable faculty directory',
          'Faculty consultation hours & office room availability',
          'Direct appointment scheduling & inquiry channels',
          'Academic credentials, research areas & publications',
        ],
        phase: 'Phase 2 Architecture Extensibility',
      }
    : {
        title: 'Placements & Career Opportunities',
        subtitle:
          'Unified campus recruitment tracking, upcoming company drives, internship announcements, and interview preparation resources.',
        icon: BriefcaseBusiness,
        color: 'emerald',
        iconBg: 'bg-emerald-50 text-emerald-600',
        features: [
          'Active placement drives with eligibility criteria & CTC packages',
          'Summer internship announcements & off-campus hiring circulars',
          'Direct application tracking and interview round schedules',
          'Previous years placement statistics and interview experience repository',
        ],
        phase: 'Phase 3 Architecture Extensibility',
      };

  const Icon = config.icon;

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 text-center animate-in fade-in duration-300">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm relative overflow-hidden">
        <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center shadow-md mb-6 transition-transform hover:scale-110 duration-200 bg-indigo-50 text-indigo-600">
          <Icon className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold mb-3 border border-indigo-200/50">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{config.phase}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
          {config.title}
        </h1>
        <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed mb-8">
          {config.subtitle}
        </p>

        {/* Feature Preview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto mb-10">
          {config.features.map((feature, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="text-xs text-slate-700 font-medium">{feature}</span>
            </div>
          ))}
        </div>

        {/* Extensibility Placeholder / Notification signup */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 max-w-md mx-auto">
          {subscribed ? (
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>You will be notified when this module launches in the next phase!</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-3">
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-700">
                <BellRing className="w-4 h-4 text-indigo-600" />
                <span>Get notified when this module goes live</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Enter college email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors shrink-0"
                >
                  Notify Me
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

