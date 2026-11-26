import React from 'react';
import { GraduationCap, ShieldCheck, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="mt-auto bg-white border-t border-slate-200 py-6 text-xs text-slate-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-indigo-600" />
          <span className="font-semibold text-slate-700">UCISP</span>
          <span>&copy; {new Date().getFullYear()} Unified College Information Search Platform</span>
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> RBAC Enabled
          </span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-400">Academic Project (OS &bull; DBMS &bull; DAA &bull; Web Tech)</span>
        </div>
      </div>
    </footer>
  );
};

