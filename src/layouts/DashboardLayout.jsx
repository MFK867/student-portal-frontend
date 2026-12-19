import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Compass, LayoutDashboard, LogOut, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export const DashboardLayout = () => {
  const { user, isStudent, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const workspacePath = isStudent ? '/student/dashboard' : '/teacher/dashboard';
  const workspaceLabel = isStudent ? 'My Project Workspace' : 'Admin Evaluation Desk';

  return (
    <div className="min-h-screen bg-[#EFF3F4] flex text-[#121212] antialiased">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#121212]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Persistent Left Sidebar (Hyperfolio / BoardaFolio Shell, NO Box Logo) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-screen w-64 bg-white border-r border-[#D5DBE0] flex flex-col justify-between transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#D5DBE0]">
            <Link to="/" onClick={() => setMobileOpen(false)} className="space-y-1.5 block">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#121212] block leading-none">
                Project Portal
              </span>
              <span className="text-[11px] font-medium text-[#536471] block">
                BS Computer Science &bull; 5th Sem
              </span>
              <span className="status-pill-green mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#039754]" />
                <span>{isStudent ? 'Student Workspace' : 'Admin Evaluator'}</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 text-[#536471] hover:text-[#121212] rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1.5">
            <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#536471] block mb-2">
              Navigation
            </span>
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[#536471] hover:text-[#121212] hover:bg-[#EFF3F4] transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Public Directory</span>
            </Link>
            <Link
              to={workspacePath}
              onClick={() => setMobileOpen(false)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                location.pathname.startsWith(isStudent ? '/student' : '/teacher')
                  ? 'bg-[#121212] text-white shadow-sm'
                  : 'text-[#536471] hover:text-[#121212] hover:bg-[#EFF3F4]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{workspaceLabel}</span>
            </Link>
          </nav>
        </div>

        <div className="p-4 border-t border-[#D5DBE0] bg-[#F8FAFB] space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-white border border-[#D5DBE0]">
            <span className="text-[10px] font-mono uppercase text-[#536471] block">Active Account</span>
            <span className="text-xs font-bold text-[#121212] block truncate mt-0.5">{user?.name}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full btn-secondary py-2 text-xs font-semibold"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onOpenMenu={() => setMobileOpen(true)} />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-7 min-w-0">
          <Outlet />
        </main>

        <footer className="py-5 px-6 border-t border-[#D5DBE0] text-center text-xs text-[#536471] bg-white">
          Submission Portal for BS CS 5th Semester (5A, 5B, 5C)
        </footer>
      </div>
    </div>
  );
};

export default DashboardLayout;
