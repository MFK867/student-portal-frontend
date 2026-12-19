import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please provide both email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const userData = await login(email.trim(), password, rememberMe);
      if (userData.role === 'student') {
        navigate('/student/dashboard');
      } else {
        navigate('/teacher/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.detail || 'Sign in failed. Check your email and password.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EFF3F4] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#D5DBE0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#536471] hover:text-[#121212] transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Project Directory</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/register" className="btn-primary px-4 py-2 text-xs">
              <span>Sign Up</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Card (No Box Logo) */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-md bento-card p-8 sm:p-9">
          <div className="border-b border-[#EFF3F4] pb-5 mb-6 text-center space-y-2">
            <span className="status-pill-green">
              <span className="w-1.5 h-1.5 rounded-full bg-[#039754]" />
              <span>BS-CS 5A &bull; 5B &bull; 5C</span>
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#121212]">
              Project Submission Portal
            </h1>
            <p className="text-xs text-[#536471]">Project Submission for BS-CS 5A 5B 5C</p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#121212] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. student@tuf.edu.pk or admin email"
                required
                className="w-full px-3.5 py-2.5 bg-[#EFF3F4]/60 focus:bg-white border border-[#D5DBE0] rounded-xl text-sm text-[#121212] placeholder:text-[#536471]/60 focus:outline-none focus:ring-2 focus:ring-[#121212]/10 focus:border-[#121212]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#121212] mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full px-3.5 py-2.5 bg-[#EFF3F4]/60 focus:bg-white border border-[#D5DBE0] rounded-xl text-sm text-[#121212] placeholder:text-[#536471]/60 focus:outline-none focus:ring-2 focus:ring-[#121212]/10 focus:border-[#121212]"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center space-x-2 text-xs text-[#536471] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#D5DBE0] text-[#121212] focus:ring-0"
                />
                <span>Remember session</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5 text-sm mt-2"
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="border-t border-[#EFF3F4] mt-6 pt-4 text-center">
            <p className="text-xs text-[#536471]">
              Student without an account?{' '}
              <Link to="/register" className="font-semibold text-[#121212] underline">
                Sign Up here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
