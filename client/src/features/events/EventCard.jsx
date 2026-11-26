import React from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Info,
  ExternalLink,
  Sparkles,
  GraduationCap,
  Trash2,
} from 'lucide-react';

export const EventCard = ({ event, onOpenDetails, onSelect, isAdmin, onDelete }) => {
  const handleOpen = onOpenDetails || onSelect || (() => {});
  const categoryStyles = {
    Technical: {
      badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      dot: 'bg-indigo-500',
    },
    Cultural: {
      badge: 'bg-purple-50 text-purple-700 border-purple-200',
      dot: 'bg-purple-500',
    },
    Sports: {
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    Hackathon: {
      badge: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
    },
    Workshop: {
      badge: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    Seminar: {
      badge: 'bg-sky-50 text-sky-700 border-sky-200',
      dot: 'bg-sky-500',
    },
    Fest: {
      badge: 'bg-pink-50 text-pink-700 border-pink-200',
      dot: 'bg-pink-500',
    },
  };

  const style = categoryStyles[event.category] || {
    badge: 'bg-slate-50 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return { day: '', month: '', year: '' };
    try {
      const d = new Date(dateStr + 'T00:00:00');
      const day = d.getDate();
      const month = d.toLocaleDateString('en-US', { month: 'short' });
      const year = d.getFullYear();
      return { day, month, year };
    } catch {
      return { day: dateStr, month: '', year: '' };
    }
  };

  const dateObj = formatDate(event.date);

  return (
    <div className="group bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-slate-300 transition-all duration-300 overflow-hidden flex flex-col justify-between">
      <div>
        {/* Banner Image with Date Badge Overlay */}
        <div className="relative h-48 w-full overflow-hidden bg-slate-900 cursor-pointer" onClick={() => handleOpen(event)}>
          <img
            src={event.bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80'}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-95"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/30"></div>

          {/* Date Chip */}
          <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md rounded-2xl p-2 text-center shadow-lg border border-white/40 shrink-0 min-w-[50px]">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-600 leading-none">
              {dateObj.month}
            </span>
            <span className="block text-lg font-black text-slate-900 leading-tight">
              {dateObj.day}
            </span>
          </div>

          {/* Category Chip */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shadow-xs backdrop-blur-md ${style.badge}`}>
              {event.category}
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(event._id);
                }}
                className="p-1 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white transition-colors"
                title="Delete event"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Event Type & Organizer on image bottom */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-slate-200">
            <span className="font-semibold text-white drop-shadow-sm truncate max-w-[200px]">
              {event.organizer}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-black/40 border border-white/20 backdrop-blur-xs text-[10px] font-medium text-white">
              {event.eventType}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5 space-y-3">
          {/* Target Semester Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Audience:
            </span>
            {event.isAllSemesters ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                All Semesters (1–8)
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/60">
                Semesters: {event.targetSemesters?.join(', ')}
              </span>
            )}
          </div>

          {/* Event Title */}
          <h3
            onClick={() => handleOpen(event)}
            className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors cursor-pointer line-clamp-1"
          >
            {event.title}
          </h3>

          {/* Short Description */}
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {event.shortDescription || event.description}
          </p>

          {/* Timing & Venue details */}
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="font-medium text-slate-700">
                {event.startTime} {event.endTime && `– ${event.endTime}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="font-medium text-slate-700 truncate" title={event.venue}>
                {event.venue}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="px-5 pb-5 pt-1">
        <button
          type="button"
          onClick={() => handleOpen(event)}
          className="w-full py-2.5 px-4 bg-slate-100 hover:bg-indigo-600 text-slate-700 hover:text-white rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 group/btn shadow-2xs hover:shadow-md hover:shadow-indigo-600/20"
        >
          <Info className="w-3.5 h-3.5 text-slate-400 group-hover/btn:text-white transition-colors" />
          <span>View Complete Info</span>
        </button>
      </div>
    </div>
  );
};

