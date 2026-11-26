import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Building2,
  Pin,
  FileText,
  Download,
  Eye,
  AlertTriangle,
  Clock,
  Share2,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';

export const NoticeDetailPage = () => {
  const { id } = useParams();
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNotice = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/notices/${id}`);
        if (res.data.success) {
          setNotice(res.data.notice);
        }
      } catch (err) {
        console.error('Failed to load notice:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNotice();
  }, [id]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!notice) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-slate-500 mb-4">Notice not found or expired.</p>
        <Link
          to="/notices"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Notice Board
        </Link>
      </div>
    );
  }

  const isHighPriority = notice.priority === 'High Priority';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <Link
          to="/notices"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All Notices
        </Link>

        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
        >
          {copied ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Link Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Notice</span>
            </>
          )}
        </button>
      </div>

      <article className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs relative overflow-hidden">
        {/* Pinned banner indicator */}
        {notice.isPinned && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 text-xs font-bold rounded-full border border-amber-200/60 mb-4">
            <Pin className="w-3.5 h-3.5 text-amber-600" />
            <span>Pinned Announcement</span>
          </div>
        )}

        {/* Priority & Category badges */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="px-2.5 py-1 text-xs font-bold bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-200/50">
            {notice.category}
          </span>
          {isHighPriority && (
            <span className="px-2.5 py-1 text-xs font-bold bg-rose-50 text-rose-700 rounded-lg border border-rose-200 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              High Priority Notice
            </span>
          )}
          <span className="px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">
            Dept: {notice.department}
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug mb-4">
          {notice.title}
        </h1>

        {/* Notice Metadata */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pb-6 mb-6 border-b border-slate-100">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>Published: {new Date(notice.publishedAt).toLocaleDateString()}</span>
          </div>
          {notice.expiresAt && (
            <div className="flex items-center gap-1.5 text-amber-700">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>Valid Until: {new Date(notice.expiresAt).toLocaleDateString()}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-slate-400" />
            <span>Issued by: {notice.createdBy?.name || 'Academic Administration'}</span>
          </div>
          <div className="ml-auto text-[11px] text-slate-400">
            Views: {notice.viewsCount || 1}
          </div>
        </div>

        {/* Full Notice Content */}
        <div className="prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-wrap mb-8">
          {notice.description}
        </div>

        {/* Attachments Section */}
        {notice.attachments && notice.attachments.length > 0 && (
          <div className="pt-6 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
              Official Attachments ({notice.attachments.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {notice.attachments.map((att, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-white rounded-lg border border-slate-200 text-indigo-600 shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{att.originalName}</p>
                      <p className="text-[11px] text-slate-500">
                        {(att.fileSize / 1024).toFixed(1)} KB &bull; {att.mimeType?.split('/')[1]?.toUpperCase() || 'DOCUMENT'}
                      </p>
                    </div>
                  </div>

                  <a
                    href={att.url}
                    download={att.originalName}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors shrink-0"
                    title="Download document"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>
    </div>
  );
};

