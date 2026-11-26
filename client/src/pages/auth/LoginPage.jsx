import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { GraduationCap, Lock, Mail, ArrowRight, AlertCircle, ShieldAlert, Sparkles, Calendar, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MaterialDobPickerModal } from '../../components/MaterialDobPickerModal';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isDobPickerOpen, setIsDobPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isExpired = new URLSearchParams(location.search).get('expired');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      const user = await login(email, password);
      // Redirect based on role or intended destination
      const destination = location.state?.from?.pathname || (user.role === 'ADMIN' ? '/' : '/');
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Demo credential autofill helper
  const handleQuickFill = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-100 to-slate-200/80 px-4 py-12">
      <div className="max-w-md w-full">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 mb-4">
            <GraduationCap className="w-9 h-9" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            UCISP Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Unified College Information Search Platform
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200/80 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">Sign in to your account</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your institutional credentials to access your dashboard.
            </p>
          </div>

          {isExpired && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-xs text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>Your session has expired. Please sign in again to continue.</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700 animate-in fade-in">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Institutional Email or Student SRN
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. 02FE24BCS077 or name@ucisp.edu"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Password <span className="text-[11px] font-normal text-slate-400">(Students: Date of Birth)</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password or DOB (DD/MM/YYYY)"
                  className="w-full pl-9 pr-28 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                />

                <div className="absolute right-2 flex items-center gap-1">
                  {/* Password visibility toggle */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>

                  {/* Material DOB Calendar Trigger Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDobPickerOpen(true);
                      setShowPassword(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-all border border-indigo-200 shadow-2xs"
                    title="Select Date of Birth using Material Calendar"
                  >
                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Pick DOB</span>
                  </button>
                </div>
              </div>

              {/* Student Calendar Guidance */}
              <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <p className="text-[11px] text-indigo-600 flex items-center gap-1 font-medium">
                  <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
                  <span>Students: Click <strong>"Pick DOB"</strong> to select Date of Birth.</span>
                </p>
                {password && /^\d{2}\/\d{2}\/\d{4}$/.test(password) && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto">
                    Selected DOB: {password}
                  </span>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Logins Section */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" /> Instant Demo Sign-In
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill('aarav.patel@ucisp.edu', 'Student@123')}
                className="p-2 text-center bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 rounded-lg transition-colors"
              >
                <p className="text-[11px] font-bold text-slate-800">Student</p>
                <p className="text-[9px] text-slate-500 truncate">Aarav (CSE)</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('rajesh.kumar@ucisp.edu', 'Faculty@123')}
                className="p-2 text-center bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 rounded-lg transition-colors"
              >
                <p className="text-[11px] font-bold text-slate-800">Faculty</p>
                <p className="text-[9px] text-slate-500 truncate">Dr. Rajesh</p>
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('admin@ucisp.edu', 'Admin@123')}
                className="p-2 text-center bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 rounded-lg transition-colors"
              >
                <p className="text-[11px] font-bold text-slate-800">Admin</p>
                <p className="text-[9px] text-slate-500 truncate">Dean Office</p>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          Institutional accounts are provisioned by College Administration.
        </p>
      </div>

      {/* Material Design Date of Birth Picker Modal */}
      <MaterialDobPickerModal
        isOpen={isDobPickerOpen}
        onClose={() => setIsDobPickerOpen(false)}
        initialDate={password}
        onSelectDate={(dateStr) => {
          setPassword(dateStr);
          setShowPassword(true);
        }}
      />
    </div>
  );
};

