import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Code2,
  Eye,
  EyeOff,
  FolderGit2,
  GraduationCap,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC]">
      {/* Left Split-Screen Artwork Panel */}
      <aside className="relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#081226] via-[#071022] to-[#050B18] p-12 text-white">
        <div className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-85" />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#1D63FF]/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 -left-20 h-72 w-72 rounded-full bg-[#38BDF8]/10 blur-3xl" />

        {/* Top Brand */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D63FF] text-white shadow-sm group-hover:scale-105 transition-transform">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-white">Campus.</span>
              <span className="block text-xs font-medium text-slate-400">Project Portal</span>
            </div>
          </Link>
        </div>

        {/* Center Geometric Showcase Artwork */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 my-auto space-y-6 max-w-lg"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1D63FF]/40 bg-[#1D63FF]/15 px-3.5 py-1.5 text-xs font-medium text-[#BFDBFE]">
            <Code2 className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span>BS Computer Science &bull; 5th Semester</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white leading-[1.12]">
            Student Project{' '}
            <span className="bg-gradient-to-r from-[#60A5FA] to-[#1D63FF] bg-clip-text text-transparent">
              Showcase
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-300">
            Access your submission workspace to upload five showcase screenshots, project
            documentation, source archive, walkthrough video, and funding proofs — or open the
            faculty evaluation desk.
          </p>

          {/* Animated UI Mockup Card */}
          <div className="relative rounded-2xl border border-white/15 bg-[#0E1D3D]/80 p-5 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-500/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-500/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#1D63FF]" />
              </div>
              <span className="font-mono text-[11px] text-slate-400">Workspace Access</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3">
                <FolderGit2 className="h-4 w-4 text-[#60A5FA]" />
                <div className="mt-2 text-xs font-semibold text-white">Real Projects</div>
                <div className="text-[11px] text-slate-400">5-Slide Gallery</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3">
                <Code2 className="h-4 w-4 text-[#38BDF8]" />
                <div className="mt-2 text-xs font-semibold text-white">3 Sections</div>
                <div className="text-[11px] text-slate-400">5A &bull; 5B &bull; 5C</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#081226] p-3">
                <Award className="h-4 w-4 text-[#60A5FA]" />
                <div className="mt-2 text-xs font-semibold text-white">50 Marks</div>
                <div className="text-[11px] text-slate-400">Faculty Rubric</div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 text-xs text-slate-400">
          Web Technologies Academic Showcase &bull; BS-CS 5th Semester
        </div>
      </aside>

      {/* Right Authentication Form Panel */}
      <main className="lg:col-span-6 flex flex-col justify-between px-4 py-8 sm:px-10 lg:px-16 bg-white">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#081226] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Showcase</span>
          </Link>

          <Link to="/" className="flex lg:hidden items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D63FF] text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-[#081226]">Campus.</span>
          </Link>
        </div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mx-auto my-auto w-full max-w-md py-10"
        >
          <div className="mb-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#081226] sm:text-3xl">
              Welcome Back
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Sign in to access your workspace, manage project deliverables, or evaluate student
              submissions.
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@tuf.edu.pk or admin email"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1D63FF] focus:ring-[#1D63FF]"
                />
                <span>Remember session</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-electric w-full py-3 text-sm"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-500">
            Student without an account?{' '}
            <Link to="/register" className="font-semibold text-[#1D63FF] hover:underline">
              Create student account
            </Link>
          </p>
        </motion.div>

        <div className="text-center lg:text-left text-[11px] text-slate-400">
          BS Computer Science &bull; 5th Semester Project Portal
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
