import React, { useState } from 'react';
import { Search, Plus, BookOpen, Clock, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const GroupList = ({
  groups,
  selectedGroupId,
  onSelectGroup,
  onOpenCreateGroup,
  loading,
}) => {
  const { isFaculty, isAdmin } = useAuth();
  const [search, setSearch] = useState('');

  const filteredGroups = groups.filter((g) => {
    const q = search.toLowerCase();
    return (
      g.groupName?.toLowerCase().includes(q) ||
      g.subjectName?.toLowerCase().includes(q) ||
      g.department?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-full flex flex-col bg-white border-r border-slate-200">
      {/* Top Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-bold text-slate-900">Study Groups</h2>
          <p className="text-[11px] text-slate-400">
            {groups.length} active subject channel{groups.length !== 1 ? 's' : ''}
          </p>
        </div>

        {(isFaculty || isAdmin) && (
          <button
            onClick={onOpenCreateGroup}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors shrink-0"
            title="Create a new academic study group"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Group</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="p-3 border-b border-slate-100 shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search academic groups..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      {/* Group Items Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading enrolled groups...
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            {search ? 'No groups matching search.' : 'No academic groups found.'}
          </div>
        ) : (
          filteredGroups.map((group) => {
            const isSelected = selectedGroupId === group._id;
            const hasUnread = (group.unreadCount || 0) > 0;

            return (
              <div
                key={group._id}
                onClick={() => onSelectGroup(group)}
                className={`p-3.5 cursor-pointer transition-colors flex items-start gap-3 relative ${
                  isSelected
                    ? 'bg-emerald-50/80 border-r-4 border-r-emerald-600'
                    : hasUnread
                    ? 'bg-indigo-50/40 hover:bg-slate-50'
                    : 'hover:bg-slate-50'
                }`}
              >
                {/* Group Avatar */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {group.subjectName?.charAt(0) || 'G'}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <h3 className="text-xs font-bold text-slate-900 truncate">
                      {group.groupName}
                    </h3>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(group.lastActivityAt || group.createdAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  <p className="text-[11px] font-semibold text-emerald-700 truncate">
                    {group.subjectName}
                  </p>

                  <div className="flex items-center justify-between gap-2 mt-1">
                    <p className="text-[11px] text-slate-500 truncate">
                      {group.lastMessageSnippet || 'No messages yet'}
                    </p>

                    {/* Unread Counter Badge */}
                    {hasUnread && (
                      <span className="shrink-0 min-w-[18px] h-[18px] px-1 bg-emerald-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center">
                        {group.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

