import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar, X, Check } from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Generate years from 1990 to 2015 (ideal for college students)
const YEARS = Array.from({ length: 26 }, (_, i) => 1990 + i);

export const MaterialDobPickerModal = ({ isOpen, onClose, onSelectDate, initialDate }) => {
  // Parse initialDate (supports DD/MM/YYYY or DD-MM-YYYY or continuous digits)
  const parseInitial = () => {
    if (initialDate && typeof initialDate === 'string') {
      const parts = initialDate.split(/[\/\-.]/);
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const y = parseInt(parts[2], 10);
        if (!isNaN(d) && !isNaN(m) && !isNaN(y) && y > 1900 && y < 2100) {
          return { day: d, month: m, year: y };
        }
      }
    }
    // Default to typical college birth year (2006)
    return { day: 1, month: 0, year: 2006 };
  };

  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedMonth, setSelectedMonth] = useState(0);
  const [selectedYear, setSelectedYear] = useState(2006);

  // View mode: 'calendar' or 'year'
  const [viewMode, setViewMode] = useState('calendar');

  const yearListRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      const parsed = parseInitial();
      setSelectedDay(parsed.day);
      setSelectedMonth(parsed.month);
      setSelectedYear(parsed.year);
      setViewMode('calendar');
    }
  }, [isOpen, initialDate]);

  // Auto-scroll to selected year when switching to year picker view
  useEffect(() => {
    if (viewMode === 'year' && yearListRef.current) {
      const selectedYearEl = yearListRef.current.querySelector(`[data-year="${selectedYear}"]`);
      if (selectedYearEl) {
        selectedYearEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }, [viewMode, selectedYear]);

  if (!isOpen) return null;

  // Calculations for current displayed month/year
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const firstDayIndex = new Date(selectedYear, selectedMonth, 1).getDay(); // 0 is Sunday

  // Selected date object for header formatting
  const safeDay = Math.min(selectedDay, daysInMonth);
  const selectedDateObj = new Date(selectedYear, selectedMonth, safeDay);
  const dayOfWeekName = DAY_NAMES[selectedDateObj.getDay()];
  const formattedHeaderDate = `${dayOfWeekName}, ${safeDay}. ${MONTH_SHORT[selectedMonth]}`;

  // Month navigation
  const prevMonth = (e) => {
    e.stopPropagation();
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const nextMonth = (e) => {
    e.stopPropagation();
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleYearSelect = (year) => {
    setSelectedYear(year);
    setViewMode('calendar');
  };

  const handleConfirm = () => {
    const formattedDay = String(safeDay).padStart(2, '0');
    const formattedMonth = String(selectedMonth + 1).padStart(2, '0');
    const dateStr = `${formattedDay}/${formattedMonth}/${selectedYear}`;
    onSelectDate(dateStr);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-xs w-full overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* 1. Header (Blue/Indigo Material Header) */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 p-5 text-white shadow-md relative">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'year' ? 'calendar' : 'year')}
              className={`text-xs font-bold tracking-wider uppercase transition-all px-2 py-0.5 rounded-md ${
                viewMode === 'year'
                  ? 'bg-white/25 text-white font-extrabold ring-1 ring-white/50'
                  : 'text-indigo-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {selectedYear}
            </button>
            <span className="text-[10px] text-indigo-200 font-semibold uppercase tracking-wider">
              {viewMode === 'year' ? 'Select Year' : 'Tap year to change'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className="mt-1 text-left block w-full focus:outline-none group"
          >
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-xs group-hover:opacity-90">
              {formattedHeaderDate}
            </h2>
          </button>
        </div>

        {/* 2. Body View: Calendar Month Grid OR Year Selector */}
        {viewMode === 'calendar' ? (
          <div className="p-4 space-y-3">
            {/* Month Navigation Row */}
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-800">
                {MONTH_NAMES[selectedMonth]} {selectedYear}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-1 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
                  title="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-1 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
                  title="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {DAYS_SHORT.map((d, i) => (
                <span key={i} className="text-[11px] font-bold text-slate-400 py-1">
                  {d}
                </span>
              ))}
            </div>

            {/* Month Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty offset days */}
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} className="w-8 h-8" />
              ))}

              {/* Days in Month */}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const isSelected = dayNum === safeDay;

                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => setSelectedDay(dayNum)}
                    className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30 scale-105'
                        : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-600'
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Year Picker List (Scrollable list matching screenshot step 2) */
          <div
            ref={yearListRef}
            className="p-3 max-h-64 overflow-y-auto space-y-1 text-center scrollbar-thin divide-y divide-slate-50"
          >
            {YEARS.map((y) => {
              const isSelected = y === selectedYear;
              return (
                <button
                  key={y}
                  data-year={y}
                  type="button"
                  onClick={() => handleYearSelect(y)}
                  className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isSelected
                      ? 'text-indigo-600 font-extrabold text-xl bg-indigo-50 scale-105 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-sm'
                  }`}
                >
                  {y}
                </button>
              );
            })}
          </div>
        )}

        {/* 3. Footer Action Buttons (Cancel / Set) */}
        <div className="p-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-slate-500 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition-colors uppercase tracking-wider text-[11px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors uppercase tracking-wider text-[11px] font-bold"
          >
            Confirm DOB
          </button>
        </div>
      </div>
    </div>
  );
};
export default MaterialDobPickerModal;
