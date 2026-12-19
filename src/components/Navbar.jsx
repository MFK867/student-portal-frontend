import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar = ({ onOpenMenu }) => {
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
    <header className="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-[#D5DBE0]">
      <div className="px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Sidebar Toggle + Clean Text Header (NO Box Logo) */}
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              className="lg:hidden p-2 rounded-xl border border-[#D5DBE0] bg-white text-[#121212]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <Link to="/" className="min-w-0">
            <span className="font-display text-sm font-bold tracking-tight text-[#121212] block leading-tight truncate">
              Project Submission Portal
            </span>
            <span className="text-[11px] text-[#536471] font-medium block truncate">
              BS-CS 5th Semester &bull; 5A, 5B, 5C
            </span>
          </Link>
        </div>

        {/* Right: Directory Link, User Info, Sign Out */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link to="/" className="btn-secondary px-3 py-1.5 text-xs">
            <Compass className="w-3.5 h-3.5 text-[#536471]" />
            <span className="hidden sm:inline">Public Directory</span>
            <span className="sm:hidden">Directory</span>
          </Link>

          <div className="flex items-center space-x-2.5 pl-2 border-l border-[#D5DBE0]">
            <div className="w-8 h-8 rounded-full bg-[#EFF3F4] text-[#121212] flex items-center justify-center text-xs font-bold font-mono border border-[#D5DBE0]">
              {getInitials(user?.name)}
            </div>
            <div className="text-right hidden md:block">
              <span className="text-xs font-semibold text-[#121212] block leading-tight">
                {user?.name}
              </span>
              <span className="text-[11px] text-[#536471] font-mono block">
                {roleLabel}
              </span>
            </div>
          </div>

          <button onClick={logout} className="btn-secondary px-3 py-1.5 text-xs">
            <LogOut className="w-3.5 h-3.5 text-[#536471]" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
