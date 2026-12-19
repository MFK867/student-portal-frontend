import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ROLL_NO_REGEX = /^\d{4}-[A-Za-z]{2,5}-[A-Za-z]{2,5}-\d{2,5}$/;

export const StudentRegisterPage = () => {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [section, setSection] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { registerStudent } = useAuth();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@tuf.edu.pk')) {
      setError('Registration is restricted to official student email addresses ending in @tuf.edu.pk.');
      return;
    }

    if (!ROLL_NO_REGEX.test(studentId.trim())) {
      setError('Roll number must start with year (e.g. 2024-BS-CS-025). Format: YYYY-DEGREE-MAJOR-ROLL');
      return;
    }

    const parsedCgpa = parseFloat(cgpa);
    if (cgpa === '' || Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 4) {
      setError('Please enter a valid CGPA between 0.00 and 4.00.');
      return;
    }

    if (!['5A', '5B', '5C'].includes(section)) {
      setError('Please select your BS CS 5th semester section (5A, 5B, or 5C).');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      await registerStudent({
        name: name.trim(),
        student_id: studentId.trim().toUpperCase(),
        cgpa: Number(parsedCgpa.toFixed(2)),
        section: section,
        semester: 5,
        degree_program: 'BS Computer Science',
        email: normalizedEmail,
        password: password,
      });
      navigate('/student/dashboard');
    } catch (err) {
      const msg =
        err.response?.data?.detail || 'Registration failed. Please verify your details and try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC]">
      {/* Left Split-Screen Artwork Panel */}
      <aside className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#081226] via-[#071022] to-[#050B18] p-12 text-white">
        <div className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-85" />
        <div className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-[#1D63FF]/20 blur-3xl" />

        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-2.5 group w-fit">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D63FF] text-white shadow-sm group-hover:scale-105 transition-transform">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-white">Campus.</span>
              <span className="block text-xs font-medium text-slate-400">Project Portal</span>
            </div>
          </Link>
        </div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 my-auto space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1D63FF]/40 bg-[#1D63FF]/15 px-3.5 py-1.5 text-xs font-medium text-[#BFDBFE]">
            <Code2 className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span>BS-CS 5th Semester &bull; Sections 5A, 5B, 5C</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-white leading-tight xl:text-4xl">
            Submit Your{' '}
            <span className="bg-gradient-to-r from-[#60A5FA] to-[#1D63FF] bg-clip-text text-transparent">
              Web Project
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-300">
            Create your verified BS Computer Science student profile to unlock the guided four-step
            submission workspace.
          </p>

          <ul className="space-y-3 pt-2 text-xs text-slate-200">
            {[
              'Working application snapshot & 5 carousel showcase images',
              '2–3 minute video demonstration walkthrough',
              'Project documentation (.pdf/.docx) & source code ZIP archive',
              'Funding application entries (1–5) with verification screenshots',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#60A5FA] mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-white/10 bg-[#0E1D3D]/80 p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1D63FF]/20 text-[#60A5FA]">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">50-Mark Evaluation Standard</div>
              <div className="text-[11px] text-slate-400">
                Carousel (5), Video (5), Docs (5), Funding (10), UI/Mapping/Completion (25)
              </div>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 text-xs text-slate-400">
          Verified `@tuf.edu.pk` Academic Registration
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-4 py-8 sm:px-10 lg:px-14 bg-white">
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
          className="mx-auto my-auto w-full max-w-lg py-8"
        >
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#081226] sm:text-3xl">
              Student Registration
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Register with your `@tuf.edu.pk` email and BS-CS 5th Semester academic record.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                  Roll Number *
                </label>
                <div className="relative">
                  <Hash className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="2024-BS-CS-025"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-3 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#1D63FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                  Current CGPA *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  required
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  placeholder="e.g. 3.45"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                  BS-CS 5th Semester Section *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['5A', '5B', '5C'].map((sec) => {
                    const active = section === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSection(sec)}
                        className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#1D63FF] bg-[#1D63FF] text-white shadow-sm'
                            : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {sec}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                University Email Address (@tuf.edu.pk) *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.roll@tuf.edu.pk"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D63FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#081226]">
                Password * (min. 8 characters)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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

            <button
              type="submit"
              disabled={loading}
              className="btn-electric w-full py-3 text-sm mt-2"
            >
              <span>{loading ? 'Creating Student Account...' : 'Create Account & Continue'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#1D63FF] hover:underline">
              Sign in here
            </Link>
          </p>
        </motion.div>

        <div className="text-center lg:text-left text-[11px] text-slate-400">
          BS Computer Science &bull; Sections 5A, 5B, 5C
        </div>
      </main>
    </div>
  );
};

export default StudentRegisterPage;
