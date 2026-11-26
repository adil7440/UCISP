import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Paperclip,
  Info,
  ArrowLeft,
  FileText,
  Download,
  Eye,
  CheckCheck,
  AlertCircle,
  File,
  FileCode,
  Image,
  BookOpen,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

export const GroupChat = ({
  group,
  onBackToList,
  onOpenGroupInfo,
  onMessageSent,
}) => {
  const { user, isStudent, isFaculty, isAdmin } = useAuth();
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileCaption, setFileCaption] = useState('');
  const [previewModalUrl, setPreviewModalUrl] = useState(null);
  const [previewModalTitle, setPreviewModalTitle] = useState('');

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const currentUserId = user?._id || user?.id;
  const groupFacultyId = group?.facultyId?._id || group?.facultyId;
  const isOwner =
    isAdmin || (isFaculty && (groupFacultyId?.toString() === currentUserId?.toString() || !groupFacultyId));
  const canPost = isFaculty || isAdmin;

  const fetchMessages = async () => {
    if (!group?._id) return;
    try {
      setLoading(true);
      const res = await api.get(`/study-groups/${group._id}/messages`);
      if (res.data.success) {
        setMessages(res.data.messages || []);
      }
    } catch (err) {
      console.error('Failed to load group messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [group?._id]);

  // Real-time socket message reception
  useEffect(() => {
    if (!socket || !group?._id) return;

    socket.emit('join_group', group._id);

    const handleNewMessage = (newMsg) => {
      setMessages((prev) => {
        // Prevent duplicate messages if already present
        if (prev.some((m) => m._id === newMsg._id)) return prev;
        return [...prev, newMsg];
      });
      if (onMessageSent) onMessageSent();
    };

    const handleDeleteMessage = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    };

    socket.on('NEW_MESSAGE', handleNewMessage);
    socket.on('MESSAGE_DELETED', handleDeleteMessage);

    return () => {
      socket.emit('leave_group', group._id);
      socket.off('NEW_MESSAGE', handleNewMessage);
      socket.off('MESSAGE_DELETED', handleDeleteMessage);
    };
  }, [socket, group?._id]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send Text Message (Faculty/Admin only)
  const handleSendTextMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || isSending) return;

    try {
      setIsSending(true);
      const res = await api.post(`/study-groups/${group._id}/messages`, {
        text: text.trim(),
        messageType: 'TEXT',
      });

      if (res.data.success) {
        setText('');
        setMessages((prev) => [...prev, res.data.data]);
        if (onMessageSent) onMessageSent();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setIsSending(false);
    }
  };

  // Upload File (Faculty/Admin only)
  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile || isSending) return;

    try {
      setIsSending(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (fileCaption.trim()) {
        formData.append('caption', fileCaption.trim());
      }

      const res = await api.post(`/study-groups/${group._id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setSelectedFile(null);
        setFileCaption('');
        setMessages((prev) => [...prev, res.data.data]);
        if (onMessageSent) onMessageSent();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to upload document.');
    } finally {
      setIsSending(false);
    }
  };

  const getFileIcon = (mimeType, originalName) => {
    const ext = originalName?.split('.').pop()?.toLowerCase();
    if (mimeType?.includes('pdf') || ext === 'pdf') {
      return <FileText className="w-6 h-6 text-rose-600" />;
    }
    if (mimeType?.includes('image') || ['jpg', 'jpeg', 'png'].includes(ext)) {
      return <Image className="w-6 h-6 text-indigo-600" />;
    }
    if (ext === 'doc' || ext === 'docx') {
      return <FileText className="w-6 h-6 text-blue-600" />;
    }
    if (ext === 'ppt' || ext === 'pptx') {
      return <FileCode className="w-6 h-6 text-amber-600" />;
    }
    return <File className="w-6 h-6 text-slate-600" />;
  };

  const isPreviewable = (mimeType, originalName) => {
    const ext = originalName?.split('.').pop()?.toLowerCase();
    return (
      mimeType?.includes('pdf') ||
      mimeType?.includes('image') ||
      ['pdf', 'jpg', 'jpeg', 'png'].includes(ext)
    );
  };

  const handleDownload = async (fileId, fileName) => {
    try {
      const res = await api.get(`/files/${fileId}/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      alert('Could not download file. Verify your membership access.');
    }
  };

  const handlePreview = (fileId, fileName) => {
    // Open preview endpoint in modal or new tab
    const token = localStorage.getItem('ucisp_token');
    const previewUrl = `${api.defaults.baseURL}/files/${fileId}/preview?token=${token}`;
    setPreviewModalUrl(previewUrl);
    setPreviewModalTitle(fileName);
  };

  if (!group) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50/50">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
          <BookOpen className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-800">Select an Academic Group</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1">
          Choose a subject group from the left sidebar to view faculty messages, lecture handouts, and course materials.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-slate-100/50 relative overflow-hidden">
      {/* 1. Chat Header */}
      <div className="h-16 bg-white border-b border-slate-200 px-4 flex items-center justify-between shrink-0 shadow-2xs z-10">
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Back Button */}
          <button
            onClick={onBackToList}
            className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">
            {group.subjectName?.charAt(0) || 'G'}
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate leading-tight">
              {group.groupName}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              {group.facultyId?.name} &bull; {group.memberCount || 0} students &bull; Sem {group.semester}
            </p>
          </div>
        </div>

        {/* Group Info Trigger */}
        <button
          onClick={onOpenGroupInfo}
          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0 flex items-center gap-1.5 text-xs font-semibold"
          title="View Group Information & Enrolled Students"
        >
          <Info className="w-4 h-4" />
          <span className="hidden sm:inline">Group Info</span>
        </button>
      </div>

      {/* 2. Message History Area (WhatsApp-inspired academic chat feed) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2">
            <div className="w-7 h-7 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-slate-400">Loading course conversation...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No messages posted in this group yet.
          </div>
        ) : (
          messages.map((msg) => {
            const isAnnouncement = msg.messageType === 'ANNOUNCEMENT';
            const isFile = msg.messageType === 'FILE';
            const senderName = msg.senderId?.name || 'Faculty Instructor';
            const designation = msg.senderId?.designation || 'Faculty';

            if (isAnnouncement) {
              return (
                <div key={msg._id} className="flex justify-center my-3">
                  <div className="max-w-md bg-amber-50/90 border border-amber-200/80 rounded-xl px-4 py-2 text-center text-xs text-amber-900 shadow-2xs">
                    <span className="font-bold text-[10px] uppercase tracking-wider block text-amber-800 mb-0.5">
                      Announcement
                    </span>
                    <p className="leading-relaxed">{msg.text}</p>
                    <span className="text-[10px] text-amber-600/80 mt-1 block">
                      {new Date(msg.createdAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg._id} className="flex flex-col items-start max-w-xl">
                {/* Sender badge */}
                <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px]">
                  <span className="font-bold text-slate-800">{senderName}</span>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    {designation}
                  </span>
                </div>

                {/* Message Bubble */}
                <div className="bg-white rounded-2xl rounded-tl-xs p-4 border border-slate-200 shadow-xs space-y-2.5 max-w-full">
                  {/* File Attachment Card */}
                  {isFile && msg.attachment && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs shrink-0">
                          {getFileIcon(msg.attachment.mimeType, msg.attachment.originalName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 truncate" title={msg.attachment.originalName}>
                            {msg.attachment.originalName}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            {(msg.attachment.fileSize / 1024).toFixed(1)} KB &bull;{' '}
                            {msg.attachment.originalName?.split('.').pop()?.toUpperCase()} Document
                          </p>
                        </div>
                      </div>

                      {/* Download & Preview Actions */}
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                        <button
                          onClick={() =>
                            handleDownload(
                              msg.attachment.fileId?._id || msg.attachment.fileId,
                              msg.attachment.originalName
                            )
                          }
                          className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>

                        {isPreviewable(msg.attachment.mimeType, msg.attachment.originalName) && (
                          <button
                            onClick={() =>
                              handlePreview(
                                msg.attachment.fileId?._id || msg.attachment.fileId,
                                msg.attachment.originalName
                              )
                            }
                            className="py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Text body */}
                  {msg.text && (
                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {msg.text}
                    </p>
                  )}

                  {/* Timestamp */}
                  <div className="flex items-center justify-end text-[10px] text-slate-400 pt-1">
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 3. Composer / Read-Only Banner */}
      <div className="bg-white border-t border-slate-200 p-3 sm:p-4 shrink-0">
        {/* Selected file preview pill */}
        {selectedFile && (
          <div className="mb-2 p-2 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center justify-between text-xs text-indigo-900">
            <div className="flex items-center gap-2 truncate">
              <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-semibold truncate">{selectedFile.name}</span>
              <span className="text-[10px] text-indigo-500">
                ({(selectedFile.size / 1024).toFixed(1)} KB)
              </span>
            </div>
            <button
              onClick={() => setSelectedFile(null)}
              className="text-xs text-indigo-700 hover:text-indigo-900 font-bold px-2 py-0.5"
            >
              Cancel
            </button>
          </div>
        )}

        {canPost ? (
          /* FACULTY / ADMIN COMPOSER */
          <form
            onSubmit={selectedFile ? handleFileUpload : handleSendTextMessage}
            className="flex items-center gap-2"
          >
            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  setSelectedFile(e.target.files[0]);
                }
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0"
              title="Upload Notes or Documents (PDF, DOCX, PPT, Images up to 25MB)"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={selectedFile ? fileCaption : text}
              onChange={(e) =>
                selectedFile ? setFileCaption(e.target.value) : setText(e.target.value)
              }
              placeholder={
                selectedFile
                  ? 'Add an optional caption for this document...'
                  : 'Share announcements, lecture updates or instructions...'
              }
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />

            <button
              type="submit"
              disabled={(!text.trim() && !selectedFile) || isSending}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors shrink-0 disabled:opacity-40"
            >
              {isSending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </form>
        ) : (
          /* STUDENT READ-ONLY INFORMATIONAL BANNER */
          <div className="py-2.5 px-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Only faculty members can share messages and study materials in this group.</span>
          </div>
        )}
      </div>

      {/* Modal for PDF / Image Preview */}
      {previewModalUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 truncate">{previewModalTitle}</h3>
              <button
                onClick={() => setPreviewModalUrl(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                Close Preview
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-2">
              <iframe
                src={previewModalUrl}
                title={previewModalTitle}
                className="w-full h-full rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

