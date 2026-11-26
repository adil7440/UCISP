import React from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Users,
  Award,
  ExternalLink,
  Mail,
  Phone,
  Sparkles,
  Tag,
  Building,
  GraduationCap,
} from 'lucide-react';

export const EventDetailModal = ({ isOpen, onClose, event }) => {
  if (!isOpen || !event) return null;

  const categoryColors = {
    Technical: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    Cultural: 'bg-purple-100 text-purple-800 border-purple-200',
    Sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Hackathon: 'bg-rose-100 text-rose-800 border-rose-200',
    Workshop: 'bg-amber-100 text-amber-800 border-amber-200',
    Seminar: 'bg-sky-100 text-sky-800 border-sky-200',
    Fest: 'bg-pink-100 text-pink-800 border-pink-200',
  };

  const badgeColor = categoryColors[event.category] || 'bg-slate-100 text-slate-800 border-slate-200';

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in overflow-y-auto">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[95vh] sm:max-h-[92vh] overflow-hidden flex flex-col my-2 sm:my-8">
        {/* Banner Image & Close Button */}
        <div className="relative h-48 sm:h-64 md:h-72 w-full overflow-hidden shrink-0 bg-slate-900">
          <img
            src={event.bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80'}
            alt={event.title}
            className="w-full h-full object-cover opacity-90 hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent"></div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 sm:top-4 sm:right-4 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-md transition-all shadow-md"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Category & Event Type Badges */}
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap gap-1.5 sm:gap-2">
            <span className={`text-[10px] sm:text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full border shadow-sm ${badgeColor}`}>
              {event.category}
            </span>
            <span className="text-[10px] sm:text-xs font-semibold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-black/50 text-white border border-white/20 backdrop-blur-md">
              {event.eventType}
            </span>
          </div>

          {/* Title on Banner */}
          <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 text-white">
            <h2 className="text-base sm:text-2xl font-extrabold tracking-tight drop-shadow-sm leading-tight">
              {event.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-200 mt-1 flex items-center gap-1.5 drop-shadow-sm">
              <Building className="w-3.5 h-3.5 text-indigo-300" />
              <span>Organized by: {event.organizer}</span>
            </p>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1">
          {/* Key Metrics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs">
            {/* Date */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Date
                </span>
                <span className="font-bold text-slate-800">
                  {formatDate(event.date)}
                  {event.endDate && event.endDate !== event.date && ` - ${formatDate(event.endDate)}`}
                </span>
              </div>
            </div>

            {/* Time */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Timings
                </span>
                <span className="font-bold text-slate-800">
                  {event.startTime} {event.endTime && `– ${event.endTime}`}
                </span>
              </div>
            </div>

            {/* Venue */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Venue
                </span>
                <span className="font-bold text-slate-800 truncate block max-w-[140px]" title={event.venue}>
                  {event.venue}
                </span>
              </div>
            </div>
          </div>

          {/* Target Audience / Semesters Card */}
          <div className="p-3.5 bg-indigo-50/60 border border-indigo-200/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-700 shrink-0" />
              <div>
                <span className="font-bold text-indigo-950 block">Target Audience & Eligibility:</span>
                <span className="text-[11px] text-indigo-800 font-medium">
                  {event.isAllSemesters
                    ? 'Open for Students of ALL Semesters (Sem 1 to Sem 8)'
                    : `Specifically curated for Semester(s): ${event.targetSemesters?.join(', ') || 'All'}`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 shrink-0">
              {event.isAllSemesters ? (
                <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-bold text-[10px]">
                  All Semesters
                </span>
              ) : (
                event.targetSemesters?.map((sem) => (
                  <span
                    key={sem}
                    className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-900 font-bold text-[10px] shadow-2xs"
                  >
                    Sem {sem}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Full Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              About This Event
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          {/* Highlights: Chief Guest & Prizes */}
          {(event.chiefGuest || event.prizes) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {event.chiefGuest && (
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-indigo-700 font-bold text-[11px]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Special Guest / Speaker</span>
                  </div>
                  <p className="font-semibold text-slate-800">{event.chiefGuest}</p>
                </div>
              )}

              {event.prizes && (
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-600 font-bold text-[11px]">
                    <Award className="w-3.5 h-3.5" />
                    <span>Prizes & Awards</span>
                  </div>
                  <p className="font-semibold text-slate-800">{event.prizes}</p>
                </div>
              )}
            </div>
          )}

          {/* Contact Details */}
          {(event.contactEmail || event.contactPhone) && (
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">Contact Organizer:</span>
              {event.contactEmail && (
                <a
                  href={`mailto:${event.contactEmail}`}
                  className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{event.contactEmail}</span>
                </a>
              )}
              {event.contactPhone && (
                <span className="flex items-center gap-1 text-slate-600 font-medium">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{event.contactPhone}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-medium">
            Published through College Student Affairs
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Close
            </button>
            {event.registrationUrl && (
              <a
                href={event.registrationUrl}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center gap-1.5"
              >
                <span>Register Now</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

