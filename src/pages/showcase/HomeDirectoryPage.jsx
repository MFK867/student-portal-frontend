import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Layers,
  LayoutDashboard,
  LogOut,
  Search,
  User,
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

  const handleSectionSelect = (sec) => {
    setSelectedSection(sec);
    if (sec === 'All') {
      searchParams.delete('section');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ section: sec }, { replace: true });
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-x-hidden">
      {/* Sleek Single Top Header */}
      <motion.header
        initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-40 border-b border-white/10 bg-[#081226]/95 backdrop-blur-md text-white"
      >
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="min-w-0 group">
            <span className="block text-sm sm:text-base font-bold tracking-tight text-white group-hover:text-[#60A5FA] transition-colors">
              Projects for BS-CS 5A 5B 5C
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Start Exploring Projects
            </span>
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

      {/* Explore Projects Gallery */}
      <main id="explore-projects" className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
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
            <h3 className="text-lg font-bold text-[#081226]">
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
