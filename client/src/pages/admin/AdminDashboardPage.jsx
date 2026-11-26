import React, { useState, useEffect } from 'react';
import {
  Shield,
  Activity,
  Database,
  Cpu,
  Search,
  Users,
  UserPlus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  GraduationCap,
  Building2,
  Clock,
  Layers,
  ScanLine,
  Edit2,
} from 'lucide-react';
import api from '../../services/api';
import { StudentSheetOcrUpload } from '../../features/admin/StudentSheetOcrUpload';
import { EditUserModal } from '../../features/admin/EditUserModal';

export const AdminDashboardPage = () => {
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('engines'); // 'engines', 'users', 'provision', 'audits', 'ocr-sheet'
  const [loading, setLoading] = useState(true);
  const [rebuildingIndex, setRebuildingIndex] = useState(false);
  const [rebuildMessage, setRebuildMessage] = useState('');

  // Edit user modal
  const [editingUser, setEditingUser] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // User search/filter
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');

  // Provisioning form
  const [provisionType, setProvisionType] = useState('STUDENT');
  const [provisionData, setProvisionData] = useState({
    name: '',
    email: '',
    password: '',
    srn: '',
    department: 'Computer Science & Engineering',
    semester: 5,
    section: 'A',
    academicYear: '2025-2026',
    facultyId: '',
    designation: 'Assistant Professor',
  });
  const [provisionMessage, setProvisionMessage] = useState('');
  const [provisionError, setProvisionError] = useState('');

  const fetchSystemMetrics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/system-stats');
      if (res.data.success) {
        setMetrics(res.data);
      }
    } catch (err) {
      console.error('Failed to load system metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const params = {};
      if (userRoleFilter !== 'ALL') params.role = userRoleFilter;
      if (userSearch.trim()) params.search = userSearch.trim();

      const res = await api.get('/admin/users', { params });
      if (res.data.success) {
        setUsers(res.data.users);
      }
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  useEffect(() => {
    fetchSystemMetrics();
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [userRoleFilter]);

  const handleToggleUserStatus = async (userId) => {
    try {
      const res = await api.put(`/admin/users/${userId}/status`);
      if (res.data.success) {
        fetchUsers();
        fetchSystemMetrics();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Could not change account status.');
    }
  };

  const handleRebuildIndex = async () => {
    try {
      setRebuildingIndex(true);
      setRebuildMessage('');
      const res = await api.post('/admin/rebuild-index');
      if (res.data.success) {
        setRebuildMessage('DAA Inverted Index and Trie successfully re-indexed!');
        fetchSystemMetrics();
      }
    } catch (err) {
      setRebuildMessage('Rebuild failed.');
    } finally {
      setRebuildingIndex(false);
    }
  };

  const handleProvisionSubmit = async (e) => {
    e.preventDefault();
    setProvisionError('');
    setProvisionMessage('');

    try {
      const endpoint =
        provisionType === 'STUDENT'
          ? '/auth/register-student'
          : '/auth/register-faculty';

      const res = await api.post(endpoint, provisionData);
      if (res.data.success) {
        setProvisionMessage(res.data.message || 'Account provisioned successfully.');
        setProvisionData({
          name: '',
          email: '',
          password: '',
          srn: '',
          department: 'Computer Science & Engineering',
          semester: 5,
          section: 'A',
          academicYear: '2025-2026',
          facultyId: '',
          designation: 'Assistant Professor',
        });
        fetchUsers();
        fetchSystemMetrics();
      }
    } catch (err) {
      setProvisionError(err.response?.data?.message || 'Provisioning failed.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Shield className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Administrator Console
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            System engines monitoring, user provisioning, and referential integrity supervision.
          </p>
        </div>

        <button
          onClick={() => {
            fetchSystemMetrics();
            fetchUsers();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('engines')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
            activeTab === 'engines'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Cpu className="w-4 h-4" />
          <span>The 4 Engineering Engines</span>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts</span>
        </button>
        <button
          onClick={() => setActiveTab('provision')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
            activeTab === 'provision'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <span>Provision Single Account</span>
        </button>
        <button
          onClick={() => setActiveTab('ocr-sheet')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'ocr-sheet'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ScanLine className="w-4 h-4 text-amber-400" />
          <span>Sheet OCR Bulk Import</span>
          <span className="text-[9px] bg-amber-400/20 text-amber-600 font-extrabold px-1.5 py-0.5 rounded-full uppercase">
            Auto
          </span>
        </button>
        <button
          onClick={() => setActiveTab('audits')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
            activeTab === 'audits'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Audit Logs</span>
        </button>
      </div>

      {/* TAB 1: THE FOUR ENGINEERING ENGINES */}
      {activeTab === 'engines' && metrics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* E1: OS Engine Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs border-t-4 border-t-blue-500">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">E1 — OS Engine</h3>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                  Priority Task Scheduler
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                FCFS & Priority Background Scheduling, atomic task claiming, and concurrency control.
              </p>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Pending</span>
                  <span className="text-base font-bold text-amber-600">
                    {metrics.engines.osEngine.data?.metrics?.pending || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Completed</span>
                  <span className="text-base font-bold text-emerald-600">
                    {metrics.engines.osEngine.data?.metrics?.completed || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Active Workers</span>
                  <span className="text-base font-bold text-slate-800">
                    {metrics.engines.osEngine.data?.maxConcurrent || 3}
                  </span>
                </div>
              </div>
            </div>

            {/* E2: DBMS Engine Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs border-t-4 border-t-emerald-500">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">E2 — DBMS Engine</h3>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
                  {metrics.engines.dbmsEngine.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                MongoDB persistence, compound unique indexes, and referential integrity check.
              </p>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Users</span>
                  <span className="text-base font-bold text-slate-800">
                    {metrics.engines.dbmsEngine.integrity?.stats?.totalUsers || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Notices</span>
                  <span className="text-base font-bold text-slate-800">
                    {metrics.engines.dbmsEngine.integrity?.stats?.totalNotices || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Study Groups</span>
                  <span className="text-base font-bold text-slate-800">
                    {metrics.engines.dbmsEngine.integrity?.stats?.totalStudyGroups || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* E3: DAA Engine Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs border-t-4 border-t-purple-500">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Search className="w-5 h-5 text-purple-600" />
                  <h3 className="text-sm font-bold text-slate-900">E3 — DAA Engine</h3>
                </div>
                <button
                  onClick={handleRebuildIndex}
                  disabled={rebuildingIndex}
                  className="px-2.5 py-1 text-[10px] font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-md border border-purple-200 transition-colors"
                >
                  {rebuildingIndex ? 'Rebuilding...' : 'Re-index'}
                </button>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                HashMap Inverted Index with TF-IDF Relevance Ranking and Trie-based Autocomplete.
              </p>
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Indexed Docs</span>
                  <span className="text-base font-bold text-purple-700">
                    {metrics.engines.daaEngine.stats?.totalIndexedDocuments || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Vocabulary Terms</span>
                  <span className="text-base font-bold text-purple-700">
                    {metrics.engines.daaEngine.stats?.totalIndexedTerms || 0}
                  </span>
                </div>
              </div>
              {rebuildMessage && (
                <p className="text-[11px] text-purple-600 mt-2 text-center">{rebuildMessage}</p>
              )}
            </div>

            {/* E4: Web Technology Engine Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs border-t-4 border-t-amber-500">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">E4 — Web Tech Engine</h3>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 rounded-md border border-amber-200">
                  WebSocket & REST
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Express REST pipeline, JWT RBAC security, Helmet protection, and Socket.IO real-time delivery.
              </p>
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Socket Server</span>
                  <span className="text-base font-bold text-emerald-600">CONNECTED</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">REST Gateway</span>
                  <span className="text-base font-bold text-slate-800">HEALTHY</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER ACCOUNTS */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex gap-2">
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Roles</option>
                <option value="STUDENT">Students</option>
                <option value="FACULTY">Faculty</option>
                <option value="ADMIN">Administrators</option>
              </select>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchUsers();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, SRN, or email..."
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold"
              >
                Search
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-bold border-y border-slate-100">
                <tr>
                  <th className="py-2.5 px-3">Name & Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Identifier (SRN / ID)</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] font-semibold text-slate-700">
                      <p>{u.srn || u.facultyId || '—'}</p>
                      {u.dob && (
                        <p className="text-[10px] text-amber-700 font-medium">DOB: {u.dob}</p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-500">{u.department || 'General'}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setEditingUser(u);
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Edit user info & DOB"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {u.role !== 'ADMIN' && (
                          <button
                            onClick={() => handleToggleUserStatus(u._id)}
                            className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ${
                              u.isActive
                                ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={u.isActive ? 'Deactivate account' : 'Activate account'}
                          >
                            {u.isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PROVISION ACCOUNT */}
      {activeTab === 'provision' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 max-w-xl mx-auto shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Provision New Institutional Account</h2>
            <p className="text-xs text-slate-500">
              Administrator-controlled account provisioning for students and faculty.
            </p>
          </div>

          {provisionMessage && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium">
              {provisionMessage}
            </div>
          )}

          {provisionError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
              {provisionError}
            </div>
          )}

          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setProvisionType('STUDENT')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-colors ${
                provisionType === 'STUDENT'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              Provision Student
            </button>
            <button
              type="button"
              onClick={() => setProvisionType('FACULTY')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-colors ${
                provisionType === 'FACULTY'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              Provision Faculty
            </button>
          </div>

          <form onSubmit={handleProvisionSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={provisionData.name}
                onChange={(e) => setProvisionData({ ...provisionData, name: e.target.value })}
                placeholder="e.g. Aditi Rao"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Institutional Email *</label>
              <input
                type="email"
                required
                value={provisionData.email}
                onChange={(e) => setProvisionData({ ...provisionData, email: e.target.value })}
                placeholder="aditi.rao@ucisp.edu"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password *</label>
              <input
                type="password"
                required
                value={provisionData.password}
                onChange={(e) => setProvisionData({ ...provisionData, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {provisionType === 'STUDENT' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student SRN *
                    </label>
                    <input
                      type="text"
                      required
                      value={provisionData.srn}
                      onChange={(e) =>
                        setProvisionData({ ...provisionData, srn: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. PES1UG22CS009"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
                    <select
                      value={provisionData.semester}
                      onChange={(e) =>
                        setProvisionData({ ...provisionData, semester: parseInt(e.target.value, 10) })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>Semester {s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Section</label>
                    <input
                      type="text"
                      value={provisionData.section}
                      onChange={(e) => setProvisionData({ ...provisionData, section: e.target.value })}
                      placeholder="A"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                    <input
                      type="text"
                      value={provisionData.department}
                      onChange={(e) =>
                        setProvisionData({ ...provisionData, department: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Faculty ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={provisionData.facultyId}
                      onChange={(e) =>
                        setProvisionData({ ...provisionData, facultyId: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. FAC-CSE-105"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Designation</label>
                    <input
                      type="text"
                      value={provisionData.designation}
                      onChange={(e) =>
                        setProvisionData({ ...provisionData, designation: e.target.value })
                      }
                      placeholder="Associate Professor"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full mt-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
            >
              Provision Account
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audits' && metrics && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">System Security & Audit Trail</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {metrics.recentAudits?.map((audit) => (
              <div key={audit._id} className="py-2.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-slate-100 rounded-lg text-slate-600 font-mono text-[10px]">
                    {audit.userRole || 'SYS'}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">
                      {audit.action} &bull; {audit.targetEntity}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      User: {audit.userId?.name || 'System Service'} ({audit.userId?.email || 'N/A'})
                    </p>
                  </div>
                </div>
                <div className="text-right text-[10px] text-slate-400 shrink-0">
                  <p>{new Date(audit.createdAt).toLocaleTimeString()}</p>
                  <p>{new Date(audit.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SMART SHEET OCR BULK IMPORT */}
      {activeTab === 'ocr-sheet' && (
        <StudentSheetOcrUpload
          onEnrollmentComplete={() => {
            fetchUsers();
            fetchSystemMetrics();
          }}
        />
      )}

      {/* Edit User Account Modal */}
      <EditUserModal
        user={editingUser}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingUser(null);
        }}
        onUserUpdated={() => {
          fetchUsers();
          fetchSystemMetrics();
        }}
      />
    </div>
  );
};

