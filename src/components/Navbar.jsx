import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar = () => {
  const { user, isStudent, logout } = useAuth();

  const studentProfile = user?.student_profile;
  const teacherProfile = user?.teacher_profile;

  const roleLabel = isStudent
    ? `${studentProfile?.student_id || 'Student'} • ${studentProfile?.section || '5A'}${studentProfile?.cgpa ? ` • CGPA ${Number(studentProfile.cgpa).toFixed(2)}` : ''}`
    : (user?.role === 'admin' ? 'Administrator' : (teacherProfile?.designation || 'Faculty Evaluator'));

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
          className="flex items-center space-x-3 group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#0F1115] text-white flex items-center justify-center font-bold text-xs font-mono shadow-sm group-hover:scale-105 transition-transform">
            CS
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-slate-950 block leading-tight">
              Project Submission Portal
            </span>
            <span className="text-[11px] text-slate-500 font-medium block">
              BS-CS 5th Semester &bull; 5A, 5B, 5C
            </span>
          </div>
        </Link>

        {/* Actions & User Info */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            to="/"
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Compass className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Public Directory</span>
            <span className="sm:hidden">Directory</span>
          </Link>

          <div className="flex items-center space-x-2.5 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center text-xs font-bold font-mono border border-slate-200/90">
              {getInitials(user?.name)}
            </div>
            <div className="text-right hidden md:block">
              <span className="text-xs font-semibold text-slate-900 block leading-tight">
                {user?.name}
              </span>
              <span className="text-[11px] text-slate-500 font-mono block">
                {roleLabel}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
