import React, { useState } from 'react';
import axios from 'axios';
import { GraduationCap, ArrowRight, ArrowLeft, Mail, Lock, User, BookOpen } from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export default function AuthPage({ onAuthSuccess, initialRole = 'Student', onBackToLanding }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: initialRole || 'Student'
  });
  const [error, setError] = useState('');
  const [noAccountFound, setNoAccountFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const portalRole = initialRole || 'Student';

  const switchToCreateAccount = () => {
    setIsLogin(false);
    setError('');
    setNoAccountFound(false);
    setFormData((prev) => ({
      username: '',
      email: prev.email,
      password: '',
      role: portalRole
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNoAccountFound(false);

    if (!isLogin && !formData.role) {
      setError('Please select whether you are a Student or Faculty.');
      return;
    }

    setLoading(true);

    const emailClean = formData.email.trim();
    const payload = isLogin
      ? {
          email: emailClean,
          password: formData.password,
          role: portalRole
        }
      : {
          username: formData.username.trim(),
          email: emailClean,
          password: formData.password,
          role: formData.role
        };

    try {
      let res;
      if (isLogin) {
        try {
          res = await axios.post(`${API_BASE}/api/auth/login`, payload, { timeout: 8000 });
        } catch (err) {
          const status = err.response?.status;
          const detail = String(err.response?.data?.detail || '');
          const isRouteMissing =
            status === 404 && !/no account|not found|does not exist|create account/i.test(detail);

          if (isRouteMissing) {
            res = await axios.post(`${API_BASE}/login`, payload, { timeout: 8000 });
          } else {
            throw err;
          }
        }
      } else {
        try {
          res = await axios.post(`${API_BASE}/api/auth/register`, payload, { timeout: 8000 });
        } catch (err) {
          if (err.response?.status === 404) {
            res = await axios.post(`${API_BASE}/register`, payload, { timeout: 8000 });
          } else {
            throw err;
          }
        }
      }

      const user = res.data?.user || (res.data?.email ? res.data : null);

      if (user) {
        const accountRole = String(user.role || 'Student').trim().toLowerCase();
        const expectedRole = String(portalRole).trim().toLowerCase();

        if (isLogin && accountRole !== expectedRole) {
          const actualLabel = accountRole === 'faculty' ? 'Faculty' : 'Student';
          const portalLabel = expectedRole === 'faculty' ? 'Faculty' : 'Student';
          setError(
            `This email is registered as a ${actualLabel} account. Please use the ${actualLabel} Sign In portal instead of ${portalLabel} Sign In.`
          );
          setLoading(false);
          return;
        }

        onAuthSuccess(user);
      } else if (!isLogin && (res.data?.success || res.status === 200)) {
        onAuthSuccess({
          username: formData.username.trim(),
          email: emailClean,
          role: formData.role
        });
      } else {
        setError('Unexpected response format received.');
      }
    } catch (err) {
      if (err.code === 'ECONNABORTED') {
        setError('Connection timed out. Check that your FastAPI server is running on port 8000.');
      } else if (err.message === 'Network Error') {
        setError('Network Error: Unable to reach backend server at 127.0.0.1:8000.');
      } else {
        const status = err.response?.status;
        const detail = typeof err.response?.data?.detail === 'string' ? err.response.data.detail : '';

        if (
          isLogin &&
          (status === 404 || /no account|not found|does not exist|create account/i.test(detail))
        ) {
          setNoAccountFound(true);
          setError('No account found. Create account first.');
        } else {
          setError(detail || err.message || 'Authentication failed.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6 selection:bg-blue-600 selection:text-white transition-colors">
      {/* Background Soft Glows */}
      <div className="absolute top-[-15%] left-[-10%] w-[550px] h-[550px] rounded-full bg-blue-400/20 dark:bg-blue-600/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[600px] h-[600px] rounded-full bg-blue-600/10 dark:bg-blue-800/10 blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      {onBackToLanding && (
        <button
          type="button"
          onClick={onBackToLanding}
          className="absolute top-6 left-6 z-20 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portal Overview</span>
        </button>
      )}

      {/* Main Form Card */}
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl shadow-blue-900/5 dark:shadow-black/40 p-8 sm:p-10 transition-all">
        {/* Top Logo Badge */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 dark:bg-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/30">
            <GraduationCap className="w-9 h-9 stroke-[2.2]" />
          </div>
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800 mb-3">
            {portalRole} Portal
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isLogin ? `${portalRole} Sign In` : 'Create Account'}
          </h1>
          <p className="text-base font-semibold text-slate-500 dark:text-slate-400 mt-2">
            AI Project Mentor
          </p>
        </div>

        {/* Error Box */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm rounded-xl font-semibold flex flex-col gap-2">
            <div className="flex items-start gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0 mt-1.5" />
              <span>{error}</span>
            </div>
            {noAccountFound && (
              <button
                type="button"
                onClick={switchToCreateAccount}
                className="self-start ml-4 text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
              >
                Create Account First →
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div>
              <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide mb-2">
                Full Name
              </label>
              <div className="relative">
                <User className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Morgan"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-base font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide mb-2">
              University Email
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="name@university.edu"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (error) {
                    setError('');
                    setNoAccountFound(false);
                  }
                }}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-base font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-xl text-base font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all"
              />
            </div>
          </div>

          {/* Role Selection on Register */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide mb-2">
                Select Your Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, role: 'Student' });
                    setError('');
                  }}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    formData.role === 'Student'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 shadow-sm shadow-blue-500/10'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center mb-2 transition-colors ${
                      formData.role === 'Student'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <GraduationCap className="w-6 h-6 stroke-[2.2]" />
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      formData.role === 'Student'
                        ? 'text-blue-900 dark:text-blue-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    Student
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Project Developer
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, role: 'Faculty' });
                    setError('');
                  }}
                  className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    formData.role === 'Faculty'
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 shadow-sm shadow-blue-500/10'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center mb-2 transition-colors ${
                      formData.role === 'Faculty'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <BookOpen className="w-6 h-6 stroke-[2.2]" />
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      formData.role === 'Faculty'
                        ? 'text-blue-900 dark:text-blue-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    Faculty
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Teacher / Mentor
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Action Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 py-3.5 px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base rounded-xl shadow-lg shadow-blue-600/30 hover:shadow-blue-600/40 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {isLogin ? 'Signing in...' : 'Creating account...'}
              </span>
            ) : (
              <>
                <span>{isLogin ? 'Sign In' : 'Get Started'}</span>
                <ArrowRight className="w-5 h-5 stroke-[2.5]" />
              </>
            )}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="mt-8 text-center pt-5 border-t border-slate-100 dark:border-slate-800">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setNoAccountFound(false);
                setFormData({
                  username: '',
                  email: '',
                  password: '',
                  role: portalRole
                });
              }}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:underline transition-colors ml-1 cursor-pointer"
            >
              {isLogin ? 'Create one here' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}