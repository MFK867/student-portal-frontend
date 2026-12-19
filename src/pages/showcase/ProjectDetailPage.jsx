import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Layers,
  User,
  Users,
  Video,
  Code2,
  Calendar,
  Images,
  Lock,
  ShieldCheck,
  LayoutDashboard,
} from 'lucide-react';
import { getShowcaseProjectDetail, resolveImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ProjectImageGallery from '../../components/ProjectImageGallery';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isStudent, isTeacher, isAdmin } = useAuth();
  const shouldReduceMotion = useReducedMotion();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getShowcaseProjectDetail(id);
        if (active) {
          setProject(res.data || null);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.detail || 'Project could not be found or is unavailable.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const videoSrc = project?.video_file?.id
    ? resolveImageUrl(`/files/view-video/${project.video_file.id}`)
    : project?.video_url
      ? resolveImageUrl(project.video_url)
      : null;

  const section = project?.student_profile?.section || '5A';
  const studentName = project?.student_owner?.name || 'BS-CS Student Team';
  const categoryName = project?.category?.name || 'Web Technologies';
  const technologies = Array.isArray(project?.technologies) ? project.technologies : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Sleek Horizontal Public Navigation */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#081226]/95 backdrop-blur-md text-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D63FF] text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-[15px] font-bold tracking-tight text-white">Campus.</span>
              <span className="block text-[11px] font-medium text-slate-400">Project Portal</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
            >
              Explore Projects
            </Link>
            {['5A', '5B', '5C'].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => navigate(`/?section=${sec}`)}
                className="rounded-lg px-3 py-2 text-[13px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                Section {sec}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D63FF] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#1552D9] transition-colors"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>{isStudent ? 'My Workspace' : 'Evaluation Desk'}</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg border border-white/15 px-3.5 py-2 text-[13px] font-medium text-slate-100 hover:bg-white/10 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D63FF] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#1552D9] transition-colors"
                >
                  <span>Submit Project</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
            <div className="h-5 w-40 rounded bg-slate-200 animate-pulse" />
            <div className="h-10 w-2/3 rounded-lg bg-slate-200 animate-pulse" />
            <div className="aspect-[16/9] w-full rounded-2xl bg-slate-200 animate-pulse" />
          </div>
        ) : error || !project ? (
          <div className="mx-auto max-w-3xl px-4 py-20 text-center">
            <div className="surface-card p-10">
              <h1 className="text-xl font-bold text-[#081226]">Project Not Found</h1>
              <p className="mt-2 text-sm text-slate-600">
                {error || 'The requested project showcase entry is not available.'}
              </p>
              <Link to="/" className="btn-electric mt-6 inline-flex">
                <ArrowLeft className="h-4 w-4" /> Back to Showcase Directory
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Deep Navy Showcase Header */}
            <section className="relative overflow-hidden bg-[#081226] text-white border-b border-slate-800">
              <div className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
              <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 sm:py-12">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Explore Projects</span>
                </Link>

                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
                >
                  <div className="space-y-4 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1D63FF]/40 bg-[#1D63FF]/15 px-3 py-1 text-xs font-semibold text-[#93C5FD]">
                        <Layers className="h-3.5 w-3.5" />
                        {categoryName}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                        Section {section}
                      </span>
                      {project.academic_session && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                          <Calendar className="h-3 w-3" />
                          {project.academic_session}
                        </span>
                      )}
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl leading-tight">
                      {project.project_title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-5 text-sm text-slate-300">
                      <span className="inline-flex items-center gap-2">
                        <User className="h-4 w-4 text-[#60A5FA]" />
                        <span className="font-medium text-white">{studentName}</span>
                      </span>
                      {Number(project.team_members_count) > 0 && (
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Users className="h-4 w-4 text-[#60A5FA]" />
                          +{project.team_members_count} Team Member
                          {Number(project.team_members_count) > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {(isTeacher || isAdmin || isStudent) && (
                    <div className="shrink-0">
                      <Link
                        to={isStudent ? '/student/dashboard' : '/teacher/dashboard'}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#1D63FF] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#1552D9] transition-colors"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>
                          {isStudent ? 'Manage My Submission' : 'Open in Evaluation Desk'}
                        </span>
                      </Link>
                    </div>
                  )}
                </motion.div>
              </div>
            </section>

            {/* Detail Grid */}
            <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 sm:py-10">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Column: Visual Carousel & Video Demo */}
                <div className="lg:col-span-8 space-y-8">
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.05 }}
                    className="surface-card p-4 sm:p-6"
                  >
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D63FF]">
                          <Images className="h-4 w-4" />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-[#081226]">
                            Project Showcase Gallery
                          </h2>
                          <p className="text-xs text-slate-500">
                            Interactive screenshots across interface and workflow views
                          </p>
                        </div>
                      </div>
                    </div>

                    <ProjectImageGallery
                      images={project.project_images || []}
                      fallbackTitleUrl={project.title_image_url}
                      projectTitle={project.project_title}
                      showThumbnails
                    />
                  </motion.div>

                  {/* Explanatory Video Demonstration */}
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.1 }}
                    className="surface-card p-4 sm:p-6"
                  >
                    <div className="mb-4 flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D63FF]">
                        <Video className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-[#081226]">
                          Video Demonstration
                        </h2>
                        <p className="text-xs text-slate-500">
                          2–3 minute student walkthrough of live features and execution
                        </p>
                      </div>
                    </div>

                    {videoSrc ? (
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#050B18]">
                        <video
                          controls
                          preload="metadata"
                          src={videoSrc}
                          className="w-full max-h-[480px] aspect-video bg-black"
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
                        <Video className="mx-auto h-8 w-8 text-slate-400" />
                        <p className="mt-2 text-sm font-medium text-slate-600">
                          Explanatory video demonstration has not been attached yet.
                        </p>
                      </div>
                    )}
                  </motion.div>
                </div>

                {/* Right Column: Abstract, Tech Stack & Privacy Notice */}
                <div className="lg:col-span-4 space-y-6">
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.08 }}
                    className="surface-card p-6 space-y-4"
                  >
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                      Project Abstract
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                      {project.short_description || 'No abstract provided for this showcase project.'}
                    </p>
                  </motion.div>

                  {technologies.length > 0 && (
                    <div className="surface-card p-6 space-y-3">
                      <div className="flex items-center gap-2">
                        <Code2 className="h-4 w-4 text-[#1D63FF]" />
                        <h3 className="text-sm font-bold text-[#081226]">Tech Stack</h3>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {technologies.map((tech) => (
                          <span
                            key={tech.id || tech.name}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {tech.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Privacy & Access Boundary Card */}
                  <div className="surface-card p-6 space-y-3 bg-slate-50/80">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-slate-600" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Academic Access Scope
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Public visitors can inspect the project abstract, five-image showcase gallery,
                      and walkthrough video. Documentation, source code archives, working snapshots,
                      and funding proofs remain restricted to faculty evaluators and project owners.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-6 sm:px-6 lg:px-8 text-xs text-slate-500">
          <span>BS Computer Science — 5th Semester Showcase (Sections 5A, 5B, 5C)</span>
          <span>Web Technologies Academic Archive</span>
        </div>
      </footer>
    </div>
  );
}
