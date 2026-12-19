import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  PlayCircle,
  Sparkles,
  LogOut,
  LayoutDashboard,
  Layers,
  FolderKanban,
  Menu,
  X
} from 'lucide-react';
import { getShowcaseProjects, resolveImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ProjectImageGallery from '../../components/ProjectImageGallery';

const SECTIONS = [
  { id: '', label: 'All Projects' },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    <div className="min-h-screen bg-[#EFF3F4] flex text-[#121212]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#121212]/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Persistent App-Style Left Sidebar (Hyperfolio & BoardaFolio Style, NO Box Logo) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-30 h-screen w-64 bg-white border-r border-[#D5DBE0] flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Pure Text Brand Header (No Box Logo) */}
          <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#D5DBE0]">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="space-y-1.5 block">
              <span className="font-display text-lg font-extrabold tracking-tight text-[#121212] block leading-none">
                Project Portal
              </span>
              <span className="text-[11px] font-medium text-[#536471] block">
                BS Computer Science &bull; 5th Sem
              </span>
              <span className="status-pill-green mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#039754]" />
                <span>BS-CS 5A &bull; 5B &bull; 5C</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-[#536471] hover:text-[#121212] rounded-lg"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Directory Navigation */}
          <div className="space-y-1.5">
            <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#536471] block mb-2">
              Project Directory
            </span>
            {SECTIONS.map((sec) => {
              const active = selectedSection === sec.id;
              return (
                <button
                  key={sec.id || 'all'}
                  type="button"
                  onClick={() => {
                    setSelectedSection(sec.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-all ${
                    active
                      ? 'bg-[#121212] text-white font-semibold shadow-sm'
                      : 'text-[#536471] hover:text-[#121212] hover:bg-[#EFF3F4] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <FolderKanban className="w-3.5 h-3.5" />
                    <span>{sec.label}</span>
                  </span>
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-[#039754]" />}
                </button>
              );
            })}
          </div>

          {/* Workspace Shortcut if logged in */}
          {user && (
            <div className="space-y-1.5 pt-2 border-t border-[#D5DBE0]">
              <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#536471] block mb-2">
                Workspace
              </span>
              <Link
                to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#121212] bg-[#EFF3F4] hover:bg-[#E2E8EB] transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{isStudent ? 'My Project Workspace' : 'Admin Evaluation Desk'}</span>
              </Link>
            </div>
          )}
        </div>

        {/* Bottom Sidebar Info */}
        <div className="p-4 border-t border-[#D5DBE0] bg-[#F8FAFB] space-y-3">
          {user ? (
            <>
              <div className="px-3 py-2.5 rounded-xl bg-white border border-[#D5DBE0]">
                <span className="text-[10px] font-mono uppercase text-[#536471] block">Signed in as</span>
                <span className="text-xs font-bold text-[#121212] block truncate mt-0.5">{user.name}</span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full btn-secondary py-2 text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <div className="px-3 py-2.5 rounded-xl bg-white border border-[#D5DBE0] text-[11px] text-[#536471] leading-relaxed">
              Public showcase of BS Computer Science 5th Semester projects. Sign up to submit yours.
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Sticky Header Bar with Login & Signup on Top Right */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#D5DBE0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#D5DBE0] bg-white text-[#121212]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#121212] truncate block">
                {selectedSection ? `Section ${selectedSection} Projects` : 'Public Project Directory'}
              </span>
              <span className="text-[11px] text-[#536471] hidden sm:block">
                Submission Portal for BS CS 5th Semester
              </span>
            </div>
          </div>

          {/* Top-Right Sign In & Sign Up */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {user ? (
              <>
                <Link
                  to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>{isStudent ? 'My Workspace' : 'Evaluation Desk'}</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary px-4 py-2 text-xs font-semibold">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary px-4 py-2 text-xs">
                  <span>Sign Up</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
          {/* Hero / Greeting Bento Block */}
          <section className="bento-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="status-pill-green">
                <span className="w-1.5 h-1.5 rounded-full bg-[#039754] animate-pulse" />
                <span>BS Computer Science &bull; 5th Semester Showcase</span>
              </span>
              <span className="text-[11px] font-mono text-[#536471] bg-[#EFF3F4] px-3 py-1 rounded-full border border-[#D5DBE0]">
                Sections 5A &bull; 5B &bull; 5C
              </span>
            </div>

            <div className="space-y-2.5 max-w-3xl">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121212] leading-[1.12]">
                Submission Portal for BS CS 5th Semester
              </h1>
              <p className="text-sm text-[#536471] leading-relaxed">
                Explore semester software projects built by 5th semester BS Computer Science students across Sections 5A, 5B, and 5C—featuring project abstracts, 5-image visual carousels, and explanatory video walkthroughs.
              </p>
            </div>

            {/* Search & Inline Section Filter */}
            <div className="pt-2 flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#536471] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by title or abstract..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#EFF3F4]/60 focus:bg-white border border-[#D5DBE0] rounded-xl text-sm text-[#121212] placeholder:text-[#536471]/70 focus:outline-none focus:ring-2 focus:ring-[#121212]/10 focus:border-[#121212]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-[#EFF3F4] p-1 rounded-xl border border-[#D5DBE0]">
                {SECTIONS.map((sec) => {
                  const active = selectedSection === sec.id;
                  return (
                    <button
                      key={sec.id || 'all-pill'}
                      type="button"
                      onClick={() => setSelectedSection(sec.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white text-[#121212] shadow-2xs border border-[#D5DBE0]'
                          : 'text-[#536471] hover:text-[#121212]'
                      }`}
                    >
                      {sec.id ? sec.id : 'All'}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Feed Count Bar */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#536471]">
              <Layers className="w-3.5 h-3.5" />
              <span>
                Showing <strong className="text-[#121212] font-semibold">{projects.length}</strong>{' '}
                {projects.length === 1 ? 'project' : 'projects'}
              </span>
            </div>
          </div>

          {/* Public Projects Feed: ONLY Title, Abstract, 5 Carousel Images, Explanatory Video */}
          {loading ? (
            <div className="space-y-5">
              {[1, 2].map((n) => (
                <div key={n} className="bento-card p-6 sm:p-8 space-y-4 animate-pulse">
                  <div className="h-6 bg-[#EFF3F4] rounded-lg w-2/3" />
                  <div className="h-4 bg-[#EFF3F4] rounded-lg w-full" />
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
                    <div className="lg:col-span-7 h-72 bg-[#EFF3F4] rounded-xl" />
                    <div className="lg:col-span-5 h-72 bg-[#EFF3F4] rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="bento-card p-14 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EFF3F4] border border-[#D5DBE0] flex items-center justify-center mx-auto text-[#536471]">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#121212]">No projects published yet</h3>
              <p className="text-xs text-[#536471] max-w-md mx-auto leading-relaxed">
                Submitted BS Computer Science 5th Semester projects will appear here automatically. Students can sign up or sign in from the top right to submit their project.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {projects.map((p) => {
                const resolvedVideoUrl = p.video_url ? resolveImageUrl(p.video_url) : null;

                return (
                  <article key={p.id} className="bento-card-hover p-6 sm:p-7 space-y-5">
                    {/* Title + Abstract ONLY */}
                    <div className="space-y-2 border-b border-[#EFF3F4] pb-4">
                      <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#121212] leading-snug">
                        {p.project_title}
                      </h2>
                      <p className="text-sm text-[#536471] leading-relaxed">
                        {p.short_description}
                      </p>
                    </div>

                    {/* Media Row: 5 Carousel Images & Explanatory Video */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                      <div className="lg:col-span-7">
                        {(p.project_images && p.project_images.length > 0) || p.title_image_url ? (
                          <ProjectImageGallery
                            images={p.project_images}
                            fallbackTitleUrl={p.title_image_url}
                            projectTitle={p.project_title}
                          />
                        ) : (
                          <div className="border border-dashed border-[#D5DBE0] rounded-2xl bg-[#EFF3F4]/50 h-64 flex items-center justify-center text-xs text-[#536471]">
                            No carousel images uploaded yet
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-5">
                        <div className="border border-[#D5DBE0] rounded-2xl bg-[#F8FAFB] p-3.5 space-y-3">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <PlayCircle className="w-4 h-4 text-[#121212]" />
                              <span className="font-semibold text-[#121212]">Explanatory Video</span>
                            </div>
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#D5DBE0] text-[#536471]">
                              2&ndash;3 min
                            </span>
                          </div>

                          {resolvedVideoUrl ? (
                            <div className="rounded-xl overflow-hidden bg-[#121212] border border-[#D5DBE0] aspect-video flex items-center justify-center">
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
                            <div className="rounded-xl border border-dashed border-[#D5DBE0] bg-white aspect-video flex flex-col items-center justify-center gap-2 text-center p-4">
                              <PlayCircle className="w-7 h-7 text-[#CCD4D9]" />
                              <span className="text-xs text-[#536471] font-medium">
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
        </main>

        {/* Clean Footer */}
        <footer className="py-5 px-6 border-t border-[#D5DBE0] bg-white text-center text-xs text-[#536471]">
          Submission Portal for BS CS 5th Semester (5A, 5B, 5C)
        </footer>
      </div>
    </div>
  );
};

export default HomeDirectoryPage;
