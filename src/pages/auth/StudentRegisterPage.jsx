import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const StudentRegisterPage = () => {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [section, setSection] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  const ROLL_NO_REGEX = /^\d{4}-[A-Za-z]{2,5}-[A-Za-z]{2,5}-\d{2,5}$/;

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
      const msg = err.response?.data?.detail || 'Registration failed. Please check your inputs.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen studio-grid-bg flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Project Directory</span>
          </Link>
          <Link to="/login" className="btn-secondary px-3.5 py-1.5 text-xs font-semibold">
            Sign In
          </Link>
        </div>
      </header>

      <div className="flex-1 flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-md bento-card p-8 sm:p-9">
          {/* Header */}
          <div className="border-b border-slate-100 pb-5 mb-6 text-center">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#0F1115] text-white font-bold text-sm font-mono mb-3 shadow-sm">
              CS
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-950">Student Sign Up</h1>
            <p className="text-xs text-slate-500 mt-1">Project Submission for BS-CS 5A 5B 5C</p>
          </div>

          {/* Error Notice */}
          {error && (
            <div className="mb-5 p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Registration Form: Name, Roll, CGPA, Section, Email, Password */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ali Ahmad"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Roll Number *
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="2024-BS-CS-025"
                  required
                  className="w-full px-3 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  CGPA *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  placeholder="3.50"
                  required
                  className="w-full px-3 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Section (5th Semester) *
              </label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              >
                <option value="">Select Section</option>
                <option value="5A">Section 5A</option>
                <option value="5B">Section 5B</option>
                <option value="5C">Section 5C</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Institutional Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. student@tuf.edu.pk"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              />
              <p className="text-[11px] text-slate-500 mt-1">Must be an official @tuf.edu.pk email address</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-2.5 text-sm mt-2"
            >
              <span>{loading ? 'Creating Account...' : 'Create Student Account'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Sign In link */}
          <div className="border-t border-slate-100 mt-6 pt-4 text-center">
            <p className="text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-slate-900 underline hover:text-slate-700">
                Sign In here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentRegisterPage;
