import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const StudentRegisterPage = () => {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 shadow-sm rounded-xl p-8">
        {/* Header */}
        <div className="border-b border-slate-100 pb-5 mb-6 text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-slate-900 text-white font-bold text-sm font-mono mb-3">
            PP
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Student Registration</h1>
          <p className="text-xs text-slate-500 mt-1">Semester Project Submission for 5A 5B 5C (BS CS)</p>
        </div>

        {/* Error Notice */}
        {error && (
          <div className="mb-5 p-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ali Ahmad"
              required
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Student Roll Number
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="2024-BS-CS-025"
                required
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Class Section (5th Sem) *
              </label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
              >
                <option value="">Select Section</option>
                <option value="5A">Section 5A</option>
                <option value="5B">Section 5B</option>
                <option value="5C">Section 5C</option>
              </select>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 -mt-2">Roll No Format: YYYY-DEGREE-MAJOR-ROLL (BS CS 5th Semester)</p>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Institutional Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. student@tuf.edu.pk"
              required
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
            />
            <p className="text-[11px] text-slate-500 mt-1">Must be an official @tuf.edu.pk email address</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-400 text-sm font-medium rounded-lg shadow-sm transition-colors mt-2"
          >
            {loading ? 'Creating Account...' : 'Register Student Account'}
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
  );
};

export default StudentRegisterPage;
