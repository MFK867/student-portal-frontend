import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, PlayCircle, Sparkles, LogOut, LayoutDashboard, Layers } from 'lucide-react';
import { getShowcaseProjects, resolveImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ProjectImageGallery from '../../components/ProjectImageGallery';

const SECTIONS = [
  { id: '', label: 'All Sections' },
  { id: '5A', label: 'Section 5A' },
  { id: '5B', label: 'Section 5B' },
  { id: '5C', label: 'Section 5C' },
];

export const HomeDirectoryPage = () => {
  const { user, isStudent, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  useEffect(() => {
    let active = true;
    const fetchProjects = async () => {
      setLoading(true);
      try {
        const params = { sort: 'section_asc' };
        if (searchQuery.trim()) params.search = searchQuery.trim();
        if (selectedSection) params.section = selectedSection;
        const res = await getShowcaseProjects(params);
        if (active) {
          setProjects(res.data || []);
        }
      } catch (err) {
        console.error('Failed to load project directory:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchProjects, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedSection]);

  return (
    <div className="min-h-screen studio-grid-bg flex flex-col">
      {/* Top Glassmorphic Header */}
      <header className="sticky top-0 z-40 w-full bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-[#0F1115] text-white flex items-center justify-center font-bold text-xs font-mono shadow-sm group-hover:scale-105 transition-transform">
              CS
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-950 block leading-tight">
                Project Submission Portal
              </span>
              <span className="text-[11px] font-medium text-slate-500 block">
                BS-CS 5th Semester &bull; 5A, 5B, 5C
              </span>
            </div>
          </Link>

          {/* Top-Right Auth / Workspace Actions */}
          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
                  className="btn-primary px-3.5 py-2 text-xs"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>{isStudent ? 'My Workspace' : 'Admin Desk'}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn-secondary px-4 py-2 text-xs font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn-primary px-4 py-2 text-xs"
                >
                  <span>Sign Up</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Editorial Hero Section */}
        <section className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-2xs text-[11px] font-mono font-medium text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>BS Computer Science &bull; 5th Semester Showcase</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.12]">
            Submission Portal for BS CS 5th Semester
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Official project showcase and submission repository for BS Computer Science 5th semester students across Sections 5A, 5B, and 5C. Browse live project abstracts, 5-slide visual carousels, and 2&ndash;3 minute explanatory walkthrough videos.
          </p>
        </section>

        {/* Bento Filter & Search Toolbar */}
        <section className="bento-card p-3 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by title or abstract..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
            {SECTIONS.map((sec) => {
              const active = selectedSection === sec.id;
              return (
                <button
                  key={sec.id || 'all'}
                  type="button"
                  onClick={() => setSelectedSection(sec.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs border border-slate-200/60'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Projects Showcase Grid (Title, Abstract, 5 Carousel Images, Explanatory Video ONLY) */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Layers className="w-4 h-4 text-slate-400" />
              <span>
                Showing <strong className="text-slate-900 font-semibold">{projects.length}</strong>{' '}
                {projects.length === 1 ? 'project' : 'projects'}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6">
              {[1, 2].map((n) => (
                <div key={n} className="bento-card p-6 sm:p-8 space-y-4 animate-pulse">
                  <div className="h-6 bg-slate-200/80 rounded-lg w-2/3" />
                  <div className="h-4 bg-slate-100 rounded-lg w-full" />
                  <div className="h-4 bg-slate-100 rounded-lg w-4/5" />
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
                    <div className="lg:col-span-7 h-72 bg-slate-100 rounded-xl" />
                    <div className="lg:col-span-5 h-72 bg-slate-100 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="bento-card p-14 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">No projects published yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Submitted BS Computer Science 5th semester projects will appear here automatically. Sign up or sign in from the top right to submit your project.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {projects.map((p) => {
                const resolvedVideoUrl = p.video_url ? resolveImageUrl(p.video_url) : null;

                return (
                  <article
                    key={p.id}
                    className="bento-card-hover p-6 sm:p-8 space-y-6"
                  >
                    {/* Title + Abstract */}
                    <div className="space-y-2.5 border-b border-slate-100 pb-5">
                      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 leading-snug">
                        {p.project_title}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {p.short_description}
                      </p>
                    </div>

                    {/* Media Row: 5 Carousel Images + Explanatory Video */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left: 5 Carousel Images */}
                      <div className="lg:col-span-7">
                        {(p.project_images && p.project_images.length > 0) || p.title_image_url ? (
                          <ProjectImageGallery
                            images={p.project_images}
                            fallbackTitleUrl={p.title_image_url}
                            projectTitle={p.project_title}
                          />
                        ) : (
                          <div className="border border-dashed border-slate-200 rounded-2xl bg-slate-50/70 h-72 flex items-center justify-center text-xs text-slate-400">
                            No carousel images uploaded yet
                          </div>
                        )}
                      </div>

                      {/* Right: 2-3 Min Explanatory Video */}
                      <div className="lg:col-span-5">
                        <div className="border border-slate-200/90 rounded-2xl bg-slate-50/70 p-3 sm:p-4 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <PlayCircle className="w-4 h-4 text-slate-700" />
                              <span className="font-semibold text-slate-900">Explanatory Video</span>
                            </div>
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500">
                              2&ndash;3 min
                            </span>
                          </div>

                          {resolvedVideoUrl ? (
                            <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200 shadow-xs aspect-video flex items-center justify-center">
                              <video
                                controls
                                preload="metadata"
                                playsInline
                                className="w-full h-full object-contain"
                                src={resolvedVideoUrl}
                              >
                                Your browser does not support video playback.
                              </video>
                            </div>
                          ) : (
                            <div className="rounded-xl border border-dashed border-slate-200 bg-white aspect-video flex flex-col items-center justify-center gap-2 text-center p-4">
                              <PlayCircle className="w-7 h-7 text-slate-300" />
                              <span className="text-xs text-slate-400 font-medium">
                                Explanatory video not uploaded yet
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Clean Editorial Footer */}
      <footer className="py-6 px-6 border-t border-slate-200/80 bg-white/70 text-center text-xs text-slate-500">
        Submission Portal for BS CS 5th Semester (5A, 5B, 5C) &bull; Academic Project Repository
      </footer>
    </div>
  );
};

export default HomeDirectoryPage;
