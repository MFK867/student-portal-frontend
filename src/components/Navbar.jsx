import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, LogOut, GraduationCap } from 'lucide-react';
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
    <header className="sticky top-0 z-30 w-full bg-[#081226] border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Single Platform Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-[#1D63FF] flex items-center justify-center text-white shadow-[0_4px_14px_rgba(29,99,255,0.45)] group-hover:scale-105 transition-transform">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-bold tracking-tight text-white block">
              Campus.
            </span>
            <span className="text-[11px] text-slate-400 block">
              Project Portal
            </span>
          </div>
        </Link>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Explore Projects</span>
          </Link>

          <div className="flex items-center gap-2.5 pl-2 border-l border-white/10">
            <div className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center text-xs font-bold font-mono border border-white/15">
              {getInitials(user?.name)}
            </div>
            <div className="text-right hidden md:block">
              <span className="text-xs font-semibold text-white block leading-tight">
                {user?.name}
              </span>
              <span className="text-[11px] text-slate-400 font-mono block">
                {roleLabel}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
