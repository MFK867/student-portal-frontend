import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

export const DashboardLayout = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-[#0A162E] antialiased overflow-x-hidden">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8 min-w-0">
        <Outlet />
      </main>

      <footer className="py-5 px-6 border-t border-slate-200/80 text-center text-xs text-slate-500 bg-white">
        BS Computer Science 5th Semester &bull; Web Technologies Project Showcase
      </footer>
    </div>
  );
};

export default DashboardLayout;
