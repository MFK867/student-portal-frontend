import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar = () => {
  const { logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 w-full bg-[#081226] border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="text-sm sm:text-base font-bold tracking-tight text-white hover:text-[#60A5FA] transition-colors">
          Project Submission Portal
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors"
          >
            <Compass className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Explore Projects</span>
          </Link>

          <button
            type="button"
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
