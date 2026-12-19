import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  ChevronDown,
  Code2,
  Compass,
  FolderGit2,
  Layers,
  LayoutDashboard,
  LogOut,
  Search,
  Sparkles,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';
import { getCategories, getShowcaseProjects } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ProjectImageGallery from '../../components/ProjectImageGallery';

const SECTIONS = ['All', '5A', '5B', '5C'];

export default function HomeDirectoryPage() {
  const { user, isStudent, logout } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const heroRef = useRef(null);

  const initialSection = searchParams.get('section');
  const [selectedSection, setSelectedSection] = useState(
    ['5A', '5B', '5C'].includes(initialSection) ? initialSection : 'All'
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [allProjects, setAllProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mouse spotlight / subtle parallax state
  const [mousePos, setMousePos] = useState({ x: 50, y: 35, offsetX: 0, offsetY: 0 });

  useEffect(() => {
    const paramSec = searchParams.get('section');
    if (['5A', '5B', '5C'].includes(paramSec)) {
      setSelectedSection(paramSec);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      setLoading(true);
      setError('');
      try {
        const [projRes, catRes] = await Promise.all([
          getShowcaseProjects(),
          getCategories().catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        setAllProjects(Array.isArray(projRes.data) ? projRes.data : []);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.detail || 'Unable to load submitted showcase projects.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroMouseMove = (e) => {
    if (shouldReduceMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const offsetX = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
    const offsetY = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
    setMousePos({ x: xPct, y: yPct, offsetX, offsetY });
  };

  const handleSectionSelect = (sec) => {
    setSelectedSection(sec);
    if (sec === 'All') {
      searchParams.delete('section');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ section: sec }, { replace: true });
    }
  };

  const scrollToExplore = (sec = null) => {
    if (sec) handleSectionSelect(sec);
    const el = document.getElementById('explore-projects');
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  };

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProjects.filter((proj) => {
      if (selectedSection !== 'All') {
        const projSec = (proj.student_profile?.section || '').toUpperCase();
        if (projSec !== selectedSection) return false;
      }
      if (selectedCategoryId) {
        if (String(proj.category_id || proj.category?.id || '') !== String(selectedCategoryId)) {
          return false;
        }
      }
      if (q) {
        const title = (proj.project_title || '').toLowerCase();
        const desc = (proj.short_description || '').toLowerCase();
        const owner = (proj.student_owner?.name || '').toLowerCase();
        const domain = (proj.category?.name || '').toLowerCase();
        const techNames = (proj.technologies || []).map((t) => t.name.toLowerCase()).join(' ');
        if (
          !title.includes(q) &&
          !desc.includes(q) &&
          !owner.includes(q) &&
          !domain.includes(q) &&
          !techNames.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [allProjects, selectedSection, selectedCategoryId, searchQuery]);

  // Real computed statistics (zero fake numbers)
  const activeDomainCount = useMemo(() => {
    const usedIds = new Set(
      allProjects.map((p) => p.category_id || p.category?.id).filter(Boolean)
    );
    if (usedIds.size > 0) return usedIds.size;
    return categories.length;
  }, [allProjects, categories]);

  const stats = [
    {
      icon: FolderGit2,
      value: loading ? '—' : String(allProjects.length).padStart(2, '0'),
      label: 'Submitted Projects',
    },
    {
      icon: Users,
      value: '03',
      label: 'Sections (5A, 5B, 5C)',
    },
    {
      icon: Code2,
      value: String(activeDomainCount).padStart(2, '0'),
      label: activeDomainCount === 1 ? 'Project Domain' : 'Project Domains',
    },
    {
      icon: Award,
      value: '50',
      label: 'Rubric Evaluation Marks',
    },
  ];

  const featuredPreview = allProjects[0] || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Unified Seamless Midnight Navy Navbar + Hero */}
      <div
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden bg-gradient-to-b from-[#081226] via-[#071022] to-[#050B18] text-white"
      >
        {/* Interactive Grid spanning cleanly from y=0 */}
        <div className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-85" />

        {/* Fancy Opening Light Sweep across grid */}
        {!shouldReduceMotion && (
          <motion.div
            initial={{ x: '-60%', opacity: 0 }}
            animate={{ x: '160%', opacity: [0, 0.45, 0] }}
            transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#1D63FF]/20 to-transparent"
          />
        )}

        {/* Mouse Spotlight */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(640px circle at ${mousePos.x}% ${mousePos.y}%, rgba(29, 99, 255, 0.24), transparent 65%)`,
          }}
        />

        {/* Ambient Breathing Orbs */}
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : { scale: [1, 1.18, 1], opacity: [0.35, 0.65, 0.35] }
          }
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#1D63FF]/20 blur-3xl"
        />
        <motion.div
          animate={
            shouldReduceMotion
              ? undefined
              : { scale: [1, 1.14, 1], opacity: [0.25, 0.5, 0.25] }
          }
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#38BDF8]/15 blur-3xl"
        />

        {/* Transparent Seamless Header (Same Canvas Color, Zero Border Seam) */}
        <motion.header
          initial={shouldReduceMotion ? false : { opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 h-16"
        >
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="text-sm sm:text-base font-bold tracking-tight text-white hover:text-[#60A5FA] transition-colors shrink-0"
            >
              Project Submission Portal
            </Link>

            <div className="flex items-center gap-2.5 shrink-0">
              {user ? (
                <>
                  <Link
                    to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D63FF] px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#1552D9] transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>{isStudent ? 'My Workspace' : 'Evaluation Desk'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    title="Sign out"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D63FF] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#1552D9] transition-colors"
                >
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </motion.header>

        {/* Hero Section Body */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-8 lg:pb-28 lg:pt-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Hero Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-2 rounded-full border border-[#1D63FF]/35 bg-[#1D63FF]/15 px-3.5 py-1.5 text-xs font-medium text-[#BFDBFE]"
              >
                <span>BS Computer Science &bull; 5th Semester</span>
              </motion.div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.45rem] lg:leading-[1.08]">
                {['Where', 'Ideas', 'Become'].map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, y: 24, filter: 'blur(6px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      duration: 0.55,
                      delay: 0.08 + idx * 0.09,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="inline-block mr-3"
                  >
                    {word}
                  </motion.span>
                ))}
                <motion.span
                  initial={
                    shouldReduceMotion
                      ? false
                      : { opacity: 0, y: 26, filter: 'blur(8px)', scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 }}
                  transition={{
                    duration: 0.65,
                    delay: 0.36,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="inline-block bg-gradient-to-r from-[#60A5FA] via-[#38BDF8] to-[#1D63FF] bg-clip-text text-transparent"
                >
                  Innovation.
                </motion.span>
              </h1>

              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
              >
                A curated academic showcase of Web Technologies applications built by BS Computer
                Science 5th Semester students across Sections 5A, 5B, and 5C — complete with five
                Carousel Images, abstracts, and video walkthroughs.
              </motion.p>

              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  onClick={() => scrollToExplore()}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#081226] shadow-lg shadow-black/25 hover:bg-slate-100 transition-colors"
                >
                  <span>Explore Projects</span>
                  <ArrowRight className="h-4 w-4 text-[#1D63FF]" />
                </motion.button>
                <motion.div
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -1 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                >
                  <Link
                    to={user ? (isStudent ? '/student/dashboard' : '/teacher/dashboard') : '/register'}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    <Sparkles className="h-4 w-4 text-[#60A5FA]" />
                    <span>{user ? 'Open Workspace' : 'Submit Your Project'}</span>
                  </Link>
                </motion.div>
              </motion.div>
            </div>

            {/* Hero Right Floating Interactive Interface Previews */}
            <div className="lg:col-span-6 relative">
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 85,
                  damping: 16,
                  delay: 0.22,
                }}
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        transform: `translate3d(${mousePos.offsetX * 0.45}px, ${
                          mousePos.offsetY * 0.45
                        }px, 0)`,
                        transition: 'transform 180ms ease-out',
                      }
                }
                className="relative mx-auto max-w-lg lg:max-w-none"
              >
                {/* Slow Orbiting Geometric Frame */}
                <motion.div
                  animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                  className="pointer-events-none absolute -top-7 right-6 h-24 w-24 rounded-2xl border border-[#1D63FF]/35 bg-[#1D63FF]/10"
                />

                {/* Levitating Showcase Frame */}
                <motion.div
                  animate={shouldReduceMotion ? undefined : { y: [0, -8, 0] }}
                  transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative rounded-2xl border border-white/15 bg-[#0E1D3D]/85 p-3 shadow-2xl shadow-[#1D63FF]/15 backdrop-blur-md"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5 px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-500/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-500/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1D63FF] animate-pulse" />
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      BS-CS &bull; Web Technologies Showcase
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-12 gap-3">
                    <div className="col-span-7 rounded-xl border border-white/10 bg-[#081226] p-4 flex flex-col justify-between min-h-[175px]">
                      <div className="space-y-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#1D63FF]/20 px-2 py-0.5 text-[10px] font-semibold text-[#93C5FD]">
                          5 Carousel Images + Video
                        </span>
                        <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
                          {featuredPreview
                            ? featuredPreview.project_title
                            : 'Full-Stack Web Engineering Showcase'}
                        </h3>
                        <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed">
                          {featuredPreview
                            ? featuredPreview.short_description
                            : 'Structured project documentation, five Carousel Images, demo walkthrough videos, and faculty 50-mark evaluation.'}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-white/10">
                        <span>
                          {featuredPreview
                            ? `Section ${featuredPreview.student_profile?.section || '5A'}`
                            : 'Sections 5A • 5B • 5C'}
                        </span>
                        <span className="font-mono text-[#60A5FA]">
                          {featuredPreview ? 'Live' : 'Open'}
                        </span>
                      </div>
                    </div>

                    <div className="col-span-5 flex flex-col gap-3">
                      <div className="flex-1 rounded-xl border border-white/10 bg-[#081226]/90 p-3.5 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <Compass className="h-4 w-4 text-[#38BDF8]" />
                          <span className="font-mono text-[10px] text-slate-400">SEM 05</span>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">Interactive Cards</div>
                          <div className="text-[11px] text-slate-400">5 Carousel Images per entry</div>
                        </div>
                      </div>
                      <div className="flex-1 rounded-xl border border-[#1D63FF]/35 bg-[#1D63FF]/15 p-3.5 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <Video className="h-4 w-4 text-[#93C5FD]" />
                          <span className="font-mono text-[10px] text-[#BFDBFE]">DEMO</span>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">Video Walkthrough</div>
                          <div className="text-[11px] text-slate-300">2–3 min runtime check</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>
      </div>

      {/* Real Project Statistics Bar */}
      <section className="relative z-10 -mt-8 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="surface-card grid grid-cols-2 divide-y sm:divide-y-0 sm:grid-cols-4 sm:divide-x divide-slate-200/80 shadow-lg shadow-slate-900/5"
        >
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.38 + idx * 0.08 }}
                className="flex items-center gap-3.5 px-5 py-4 sm:py-5"
              >
            return (
              <div className="flex items-center gap-3.5 px-5 py-4 sm:py-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D63FF]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xl font-extrabold tracking-tight text-[#081226]">
                    {item.value}
                  </div>
                  <div className="truncate text-xs font-medium text-slate-500">{item.label}</div>
                </div>
              </div>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Explore Projects Gallery */}
      <main id="explore-projects" className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Heading + Search + Compact Section & Domain Dropdowns */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#081226] sm:text-3xl">
              Explore Projects
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse BS Computer Science 5th Semester projects submitted across Sections 5A, 5B,
              and 5C.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, student or tech..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-[#1D63FF] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Section Dropdown */}
            <div className="relative sm:w-44">
              <select
                aria-label="Filter by section"
                value={selectedSection}
                onChange={(e) => handleSectionSelect(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-9 text-sm font-medium text-[#081226] shadow-sm focus:border-[#1D63FF] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
              >
                {SECTIONS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec === 'All' ? 'All Sections' : `Section ${sec}`}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            {/* Domain Dropdown */}
            {categories.length > 0 && (
              <div className="relative sm:w-52">
                <select
                  aria-label="Filter by project domain"
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-9 text-sm font-medium text-[#081226] shadow-sm focus:border-[#1D63FF] focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15"
                >
                  <option value="">All Domains</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            )}
          </div>
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="surface-card overflow-hidden p-4 space-y-4">
                <div className="aspect-[16/10] w-full rounded-xl bg-slate-200 animate-pulse" />
                <div className="h-5 w-3/4 rounded bg-slate-200 animate-pulse" />
                <div className="h-4 w-full rounded bg-slate-100 animate-pulse" />
                <div className="h-8 w-full rounded-lg bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 surface-card p-8 text-center">
            <p className="text-sm font-medium text-rose-600">{error}</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-8 surface-card p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D63FF]">
              <FolderGit2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#081226]">
              {allProjects.length === 0
                ? 'No Projects Submitted Yet'
                : 'No Projects Match Current Filters'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              {allProjects.length === 0
                ? 'Student submissions for BS Computer Science 5th Semester will appear here as soon as teams upload their showcase work.'
                : 'Try clearing the search query or switching to All Sections and All Domains.'}
            </p>
            {allProjects.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  handleSectionSelect('All');
                  setSelectedCategoryId('');
                  setSearchQuery('');
                }}
                className="btn-outline mt-5"
              >
                Reset All Filters
              </button>
            ) : (
              <Link to={user ? '/student/dashboard' : '/register'} className="btn-electric mt-5 inline-flex">
                <span>{user ? 'Go to Workspace' : 'Submit First Project'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project, index) => {
              const section = project.student_profile?.section || '5A';
              const domainName = project.category?.name || 'Web Technologies';
              const ownerName = project.student_owner?.name || 'BS-CS Student';
              const teamCount = Number(project.team_members_count) || 0;

              return (
                <motion.article
                  key={project.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
                  className="surface-card-hover group flex flex-col overflow-hidden p-4"
                >
                  {/* Large 5-Image Carousel */}
                  <ProjectImageGallery
                    images={project.project_images || []}
                    fallbackTitleUrl={project.title_image_url}
                    projectTitle={project.project_title}
                    compact
                    showThumbnails={false}
                    aspectClass="aspect-[16/10]"
                  />

                  {/* Card Body */}
                  <div className="mt-4 flex flex-1 flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D63FF]">
                          <Layers className="h-3 w-3" />
                          {domainName}
                        </span>
                        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#081226]">
                          {section}
                        </span>
                      </div>

                      <Link to={`/projects/${project.id}`} className="block">
                        <h3 className="text-base font-bold tracking-tight text-[#081226] group-hover:text-[#1D63FF] transition-colors line-clamp-1">
                          {project.project_title}
                        </h3>
                      </Link>

                      <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                        {project.short_description}
                      </p>
                    </div>

                    {/* Footer Row */}
                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                          <User className="h-3.5 w-3.5" />
                        </div>
                        <span className="truncate text-xs font-medium text-slate-700">
                          {ownerName}
                          {teamCount > 0 ? ` +${teamCount}` : ''}
                        </span>
                      </div>

                      <Link
                        to={`/projects/${project.id}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#081226] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D63FF] transition-colors"
                      >
                        <span>View Project</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4 py-6 sm:px-6 lg:px-8 text-xs text-slate-500">
          <div className="font-medium text-slate-700">
            Project Submission Portal &bull; BS-CS 5th Semester (5A, 5B, 5C)
          </div>
          <span>Web Technologies Course Showcase</span>
        </div>
      </footer>
    </div>
  );
}
