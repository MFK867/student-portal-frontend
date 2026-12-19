import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

export const DashboardLayout = () => {
  return (
    <div className="min-h-screen studio-grid-bg flex flex-col antialiased">
      {/* Top Navigation Bar */}
      <Navbar />

      {/* Main Single-Screen Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-7 min-w-0">
        <Outlet />
      </main>

      {/* Clean Minimalist Footer */}
      <footer className="py-5 px-6 border-t border-slate-200/80 text-center text-xs text-slate-500 bg-white/70">
        Submission Portal for BS CS 5th Semester (5A, 5B, 5C) &bull; Academic Project Repository
      </footer>
    </div>
  );
};

export default DashboardLayout;
