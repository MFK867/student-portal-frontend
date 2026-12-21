import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  FileArchive,
  PlayCircle,
  ExternalLink,
  Image as ImageIcon,
  MessageSquare,
  CheckCircle2,
  Clock,
  Timer,
} from 'lucide-react';
import {
  getTeacherSubmissions,
  getTeacherSubmissionDetail,
  getEvaluationCriteria,
  decideProjectTitle,
  updateProjectReviewStatus,
  evaluateProject,
  getSubmissionDeadline,
  updateSubmissionDeadline,
  downloadProjectFile,
  resolveImageUrl
} from '../../services/api';
import {
  parseDeadlineState,
  computeRemainingSeconds,
  formatTimerParts,
  formatDeadlinePkt,
  toPktDatetimeLocal,
} from '../../utils/deadlineTimer';
import { useAuth } from '../../context/AuthContext';
import ProjectImageGallery from '../../components/ProjectImageGallery';

const normalizeSec = (sec) => {
  const s = (sec || '5A').toString().trim().toUpperCase();
  if (s === 'A' || s === '5A') return '5A';
  if (s === 'B' || s === '5B') return '5B';
  if (s === 'C' || s === '5C') return '5C';
  return s;
};

const getReviewBadgeClass = (status, isSelected = false) => {
  const s = (status || 'Submitted').toLowerCase();
  if (isSelected) return 'border-slate-700 bg-slate-800 text-slate-200';
  if (s === 'comments') return 'border-blue-200 bg-blue-50 text-blue-700';
  if (s === 'in-review' || s === 'under review') return 'border-amber-200 bg-amber-50 text-amber-700';
  return 'border-slate-200 bg-slate-100 text-slate-700';
};

export const TeacherDashboard = () => {
  const { user } = useAuth();

  // Submissions list
  const [submissions, setSubmissions] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL', 'PENDING', 'GRADED'
  const [sectionFilter, setSectionFilter] = useState('ALL'); // 'ALL', '5A', '5B', '5C'

  // Selected Submission & Criteria
  const [selectedId, setSelectedId] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [criteria, setCriteria] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Review Status & Comments State (Submitted, In-Review, Comments)
  const [reviewStatus, setReviewStatus] = useState('Submitted');
  const [reviewComments, setReviewComments] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Title Decision State
  const [titleDecision, setTitleDecision] = useState('Approved');
  const [titleReason, setTitleReason] = useState('');
  const [savingTitle, setSavingTitle] = useState(false);

  // 50-Mark Grading Rubric State
  const [scores, setScores] = useState({});
  const [scoreComments, setScoreComments] = useState({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [savingEval, setSavingEval] = useState(false);

  // UI Feedback & Lightbox
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewLightbox, setPreviewLightbox] = useState(null);

  // Per-Section Submission Deadline Timer Control
  const [sectionDeadlines, setSectionDeadlines] = useState({});
  const [deadlineSection, setDeadlineSection] = useState('5C');
  const [deadlineState, setDeadlineState] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [deadlineInput, setDeadlineInput] = useState('');
  const [deadlineEnabled, setDeadlineEnabled] = useState(true);
  const [savingDeadline, setSavingDeadline] = useState(false);

  const applySectionDeadline = (sectionsMap, targetSec, fallbackData = null) => {
    const raw = sectionsMap?.[targetSec] || fallbackData;
    if (!raw) return;
    const parsed = parseDeadlineState(raw);
    setDeadlineState(parsed);
    setSecondsLeft(computeRemainingSeconds(parsed));
    setDeadlineInput(toPktDatetimeLocal(raw.deadline_iso));
    setDeadlineEnabled(Boolean(raw.is_enabled));
  };

  const loadSubmissions = async (autoSelectId = null) => {
    try {
      const [subsRes, critRes, dlRes] = await Promise.all([
        getTeacherSubmissions(),
        getEvaluationCriteria(),
        getSubmissionDeadline().catch(() => ({ data: null })),
      ]);
      const list = subsRes.data || [];
      setSubmissions(list);
      setCriteria(critRes.data || []);

      if (dlRes?.data) {
        const map = dlRes.data.sections || {};
        setSectionDeadlines(map);
        applySectionDeadline(map, deadlineSection, dlRes.data);
      }

      if (list.length > 0) {
        const targetId = autoSelectId || selectedId || list[0].id;
        setSelectedId(targetId);
        loadSubmissionDetail(targetId, critRes.data || []);
      } else {
        setSelectedId(null);
        setSelectedSubmission(null);
      }
    } catch (err) {
      console.error('Failed to load teacher submissions:', err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  useEffect(() => {
    if (!deadlineState) return undefined;
    const tick = () => setSecondsLeft(computeRemainingSeconds(deadlineState));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadlineState]);

  const handleSelectDeadlineSection = (sec) => {
    setDeadlineSection(sec);
    applySectionDeadline(sectionDeadlines, sec);
  };

  const handleSaveDeadline = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!deadlineInput) {
      setError('Please choose a valid deadline date and time.');
      return;
    }
    setSavingDeadline(true);
    try {
      const res = await updateSubmissionDeadline({
        section: deadlineSection,
        deadline_iso: `${deadlineInput}:00+05:00`,
        is_enabled: deadlineEnabled,
      });
      const map = res.data.sections || {};
      setSectionDeadlines(map);
      applySectionDeadline(map, deadlineSection, res.data);
      setSuccess(`Section ${deadlineSection} deadline updated (${formatDeadlinePkt(res.data.deadline_iso)}).`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update submission deadline.');
    } finally {
      setSavingDeadline(false);
    }
  };

  const loadSubmissionDetail = async (id, critList = criteria) => {
    setLoadingDetail(true);
    setError('');
    setSuccess('');
    try {
      const res = await getTeacherSubmissionDetail(id);
      const sub = res.data;
      setSelectedSubmission(sub);

      // Preload Review Status & Comments
      setReviewStatus(sub.review?.review_status || 'Submitted');
      setReviewComments(sub.review?.teacher_comments || '');

      // Preload Title Decision
      setTitleDecision(sub.review?.title_status || 'Approved');
      setTitleReason('');

      // Preload 50-mark evaluation scores
      const activeCriteria = critList.length > 0 ? critList : criteria;
      const scoreObj = {};
      const commentObj = {};
      activeCriteria.forEach((c) => {
        scoreObj[c.id] = 0;
      });

      if (sub.evaluation) {
        setOverallFeedback(sub.evaluation.overall_feedback || '');
        sub.evaluation.scores?.forEach((s) => {
          if (Object.prototype.hasOwnProperty.call(scoreObj, s.criteria_id)) {
            scoreObj[s.criteria_id] = s.obtained_marks;
            commentObj[s.criteria_id] = s.comments || '';
          }
        });
      } else {
        setOverallFeedback('');
      }
      setScores(scoreObj);
      setScoreComments(commentObj);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load submission details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSelectSubmission = (id) => {
    setSelectedId(id);
    loadSubmissionDetail(id);
  };

  // Real-time 50-mark calculation
  const totalScore = criteria.reduce((sum, c) => sum + (parseFloat(scores[c.id]) || 0), 0);
  const maxScore = criteria.reduce((sum, c) => sum + (parseFloat(c.maximum_marks) || 0), 0);
  const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;

  const calculateGrade = (pct) => {
    if (pct >= 85) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 75) return 'B+';
    if (pct >= 70) return 'B';
    if (pct >= 65) return 'C+';
    if (pct >= 60) return 'C';
    if (pct >= 50) return 'D';
    return 'F';
  };

  // Save Project Review Status & Admin Comments
  const handleSaveReviewStatus = async () => {
    if (!selectedId) return;
    setSavingStatus(true);
    setError('');
    setSuccess('');
    try {
      await updateProjectReviewStatus(selectedId, {
        review_status: reviewStatus,
        comments: reviewComments.trim(),
      });
      setSuccess(`Project status updated to '${reviewStatus}' with comments saved.`);
      loadSubmissions(selectedId);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update review status.');
    } finally {
      setSavingStatus(false);
    }
  };

  // Save Title Decision
  const handleSaveTitleDecision = async () => {
    if (!selectedId) return;
    setSavingTitle(true);
    setError('');
    setSuccess('');
    try {
      await decideProjectTitle(selectedId, {
        decision: titleDecision,
        reason: titleReason.trim() || 'Title reviewed by administrator.',
      });
      setSuccess(`Title marked as '${titleDecision}'. Student notified.`);
      loadSubmissions(selectedId);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save title decision.');
    } finally {
      setSavingTitle(false);
    }
  };

  // Save / Publish 50-Mark Evaluation (Evaluator feedback is optional)
  const handleSaveEvaluation = async (publish = false) => {
    if (!selectedId) return;

    for (const c of criteria) {
      const val = parseFloat(scores[c.id]) || 0;
      if (val < 0 || val > parseFloat(c.maximum_marks)) {
        setError(`Score for "${c.name}" must be between 0 and ${c.maximum_marks}.`);
        return;
      }
    }

    setSavingEval(true);
    setError('');
    setSuccess('');

    const scoreList = criteria.map((c) => ({
      criteria_id: c.id,
      obtained_marks: parseFloat(scores[c.id]) || 0,
      comments: scoreComments[c.id] || null,
    }));

    try {
      await evaluateProject(selectedId, {
        scores: scoreList,
        overall_feedback: overallFeedback.trim(),
        publish: publish,
      });
      setSuccess(
        publish
          ? `Final marks (${totalScore}/${maxScore}) and grade published to student.`
          : 'Evaluation draft saved.'
      );
      loadSubmissions(selectedId);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save evaluation.');
    } finally {
      setSavingEval(false);
    }
  };

  const filteredSubmissions = submissions
    .filter((sub) => {
      const q = searchQuery.toLowerCase();
      const sec = normalizeSec(sub.student_profile?.section);
      const matchesSearch =
        sub.project_title.toLowerCase().includes(q) ||
        sub.student_owner?.name?.toLowerCase().includes(q) ||
        sub.student_profile?.student_id?.toLowerCase().includes(q) ||
        sub.submission_code.toLowerCase().includes(q) ||
        sec.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (sectionFilter !== 'ALL' && sec !== sectionFilter) return false;
      if (statusFilter === 'PENDING') return !sub.evaluation;
      if (statusFilter === 'GRADED') return !!sub.evaluation;
      return true;
    })
    .sort((a, b) => {
      const cmp = normalizeSec(a.student_profile?.section).localeCompare(
        normalizeSec(b.student_profile?.section)
      );
      return cmp !== 0 ? cmp : b.id - a.id;
    });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#081226]">
            Admin Evaluation Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Evaluator: <span className="font-semibold text-[#081226]">{user?.name}</span> &bull; BS CS 5th Semester (50-Mark Rubric)
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="border border-slate-200 px-3 py-1.5 rounded-xl bg-slate-50 text-[#081226] font-semibold">
            Total: {submissions.length}
          </span>
          <span className="border border-amber-200 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 font-semibold">
            Pending: {submissions.filter((s) => !s.evaluation).length}
          </span>
          <span className="border border-[#1D63FF]/30 px-3 py-1.5 rounded-xl bg-[#EFF6FF] text-[#1D63FF] font-semibold">
            Graded: {submissions.filter((s) => !!s.evaluation).length}
          </span>
        </div>
      </div>

      {/* Admin Submission Deadline Timer Control */}
      <form
        onSubmit={handleSaveDeadline}
        className="surface-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#081226]">
            <Timer className="w-4 h-4 text-[#1D63FF]" />
            <span>Submission Deadline Timer Option</span>
            {deadlineState && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                  !deadlineState.isEnabled
                    ? 'border-slate-200 bg-slate-100 text-slate-600'
                    : secondsLeft <= 0
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-[#1D63FF]/30 bg-[#EFF6FF] text-[#1D63FF]'
                }`}
              >
                {!deadlineState.isEnabled
                  ? 'Timer Disabled'
                  : secondsLeft <= 0
                    ? 'Closed (Uploads Locked)'
                    : `${formatTimerParts(secondsLeft).formatted} left`}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Section <span className="font-bold text-[#081226]">{deadlineSection}</span> PKT Deadline:{' '}
            <span className="font-semibold text-[#081226]">
              {deadlineState ? formatDeadlinePkt(deadlineState.deadlineIso) : 'Loading...'}
            </span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
            {['5A', '5B', '5C'].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectDeadlineSection(sec)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  deadlineSection === sec
                    ? 'bg-[#081226] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#081226]'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <input
            type="datetime-local"
            value={deadlineInput}
            onChange={(e) => setDeadlineInput(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 border border-slate-200 rounded-xl text-xs bg-[#F8FAFC] focus:bg-white focus:border-[#1D63FF] focus:outline-none font-mono"
          />

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={deadlineEnabled}
              onChange={(e) => setDeadlineEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1D63FF]"
            />
            <span>Enforce Lock</span>
          </label>

          <button
            type="submit"
            disabled={savingDeadline}
            className="btn-electric w-full sm:w-auto px-4 py-2 text-xs"
          >
            {savingDeadline ? 'Saving...' : 'Update Timer'}
          </button>
        </div>
      </form>

      {/* Global Alerts */}
      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium shadow-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-4 rounded-2xl border border-[#1D63FF]/30 bg-[#EFF6FF] text-[#081226] text-xs font-medium shadow-sm">
          {success}
        </div>
      )}

      {/* Master-Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Submissions List */}
        <div className="lg:col-span-5 surface-card p-5 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Submissions ({filteredSubmissions.length})
            </h2>
          </div>

          {/* Search & Filters */}
          <div className="space-y-2.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, roll no, title, or section..."
              className="w-full px-3.5 py-2 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
            />

            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs">
              {['ALL', 'PENDING', 'GRADED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`flex-1 py-1.5 rounded-lg font-medium text-center transition-all ${
                    statusFilter === st
                      ? 'bg-white text-[#081226] shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {st === 'ALL' ? `All (${submissions.length})` : st === 'PENDING' ? 'Pending' : 'Graded'}
                </button>
              ))}
            </div>

            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            >
              <option value="ALL">All Sections (5A, 5B, 5C)</option>
              <option value="5A">Section 5A</option>
              <option value="5B">Section 5B</option>
              <option value="5C">Section 5C</option>
            </select>
          </div>

          {/* Submissions Cards */}
          {loadingList ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading submissions...</div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50">
              No project submissions found.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
              {filteredSubmissions.map((sub) => {
                const isSelected = sub.id === selectedId;
                const sec = normalizeSec(sub.student_profile?.section);
                const revStatus = sub.review?.review_status || 'Submitted';

                return (
                  <div
                    key={sub.id}
                    onClick={() => handleSelectSubmission(sub.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#081226] bg-[#081226] text-white shadow-sm'
                        : 'border-slate-200 bg-white hover:border-[#1D63FF]/50 hover:bg-[#F8FAFC] text-[#081226]'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[11px] font-mono font-medium ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          {sub.submission_code}
                        </span>
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          isSelected ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {sec}
                        </span>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getReviewBadgeClass(revStatus, isSelected)}`}>
                          {revStatus}
                        </span>
                      </div>

                      <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 ${
                        isSelected
                          ? 'border-slate-700 bg-slate-800 text-slate-200'
                          : sub.evaluation
                            ? 'border-[#1D63FF]/30 bg-[#EFF6FF] text-[#1D63FF]'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}>
                        {sub.evaluation ? `${sub.evaluation.total_marks}/50` : 'Pending'}
                      </span>
                    </div>

                    <h3 className={`text-xs font-bold mt-2 line-clamp-1 ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                      {sub.project_title}
                    </h3>

                    <div className="flex justify-between items-center mt-2 text-[11px]">
                      <span className={isSelected ? 'text-slate-200 font-medium' : 'text-slate-700 font-medium'}>
                        {sub.student_owner?.name}
                      </span>
                      <span className={`font-mono ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                        {sub.student_profile?.student_id || 'Roll No'}
                        {sub.student_profile?.cgpa !== null && sub.student_profile?.cgpa !== undefined
                          ? ` • ${Number(sub.student_profile.cgpa).toFixed(2)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Submission Dossier, Status, Files, Funding, & 50-Mark Rubric */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedSubmission ? (
            <div className="surface-card p-12 text-center text-sm text-slate-500">
              Select a project submission from the left panel to review and grade.
            </div>
          ) : loadingDetail ? (
            <div className="surface-card p-12 text-center text-sm text-slate-500">
              Loading submission details...
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. Submission Overview Card */}
              <div className="surface-card p-6 space-y-5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-2">
                  <div>
                    <span className="text-xs font-mono font-medium text-slate-500">
                      {selectedSubmission.submission_code} &bull; {selectedSubmission.academic_session}
                    </span>
                    <h2 className="text-lg font-extrabold tracking-tight text-slate-950 mt-0.5">
                      {selectedSubmission.project_title}
                    </h2>
                  </div>

                  <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${getReviewBadgeClass(selectedSubmission.review?.review_status)}`}>
                    Status: {selectedSubmission.review?.review_status || 'Submitted'}
                  </span>
                </div>

                {/* Student Lead Metadata (Name, Roll, CGPA, Section) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50/80 border border-slate-200/80 rounded-xl p-4">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Student Lead</span>
                    <span className="font-semibold text-slate-950 text-sm mt-0.5 block">{selectedSubmission.student_owner?.name}</span>
                    <span className="text-slate-600 font-mono text-xs">{selectedSubmission.student_profile?.student_id}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Section &amp; CGPA</span>
                    <span className="text-slate-900 font-semibold text-xs mt-0.5 block">
                      BS CS 5th Sem &bull; Section {normalizeSec(selectedSubmission.student_profile?.section)}
                    </span>
                    <span className="text-slate-600 font-mono text-xs">
                      CGPA: {selectedSubmission.student_profile?.cgpa !== null && selectedSubmission.student_profile?.cgpa !== undefined
                        ? Number(selectedSubmission.student_profile.cgpa).toFixed(2)
                        : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] font-bold tracking-wider block">Category</span>
                    <span className="text-slate-900 font-semibold text-xs mt-0.5 block">{selectedSubmission.category?.name || 'General'}</span>
                  </div>
                </div>

                {/* 5 Carousel Images */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">5 Carousel Images</h4>
                  <ProjectImageGallery
                    images={selectedSubmission.project_images}
                    fallbackTitleUrl={selectedSubmission.title_image_url}
                    projectTitle={selectedSubmission.project_title}
                  />
                </div>

                {/* Working Project Picture (1 Image) & Explanatory Video */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-200/90 rounded-2xl p-3.5 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-slate-600" />
                        <span>Project Working Picture</span>
                      </span>
                    </div>
                    {selectedSubmission.working_image_url ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewLightbox({
                            title: 'Project Working Picture',
                            url: resolveImageUrl(selectedSubmission.working_image_url),
                          })
                        }
                        className="w-full h-44 rounded-xl overflow-hidden border border-slate-200 bg-white hover:border-slate-400 transition-colors"
                      >
                        <img
                          src={resolveImageUrl(selectedSubmission.working_image_url)}
                          alt="Working Project Picture"
                          className="w-full h-full object-contain"
                        />
                      </button>
                    ) : (
                      <div className="h-44 rounded-xl border border-dashed border-slate-200 bg-white flex items-center justify-center text-xs text-slate-400">
                        No working picture uploaded
                      </div>
                    )}
                  </div>

                  <div className="border border-slate-200/90 rounded-2xl p-3.5 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <PlayCircle className="w-3.5 h-3.5 text-slate-600" />
                        <span>Explanatory Video (2&ndash;3 min)</span>
                      </span>
                    </div>
                    {selectedSubmission.video_url ? (
                      <div className="h-44 rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
                        <video
                          controls
                          preload="metadata"
                          playsInline
                          className="w-full h-full object-contain"
                          src={resolveImageUrl(selectedSubmission.video_url)}
                        />
                      </div>
                    ) : (
                      <div className="h-44 rounded-xl border border-dashed border-slate-200 bg-white flex items-center justify-center text-xs text-slate-400">
                        No explanatory video uploaded
                      </div>
                    )}
                  </div>
                </div>

                {/* Team Members */}
                {selectedSubmission.team_members && selectedSubmission.team_members.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-1.5">Team Members</h4>
                    <div className="text-xs space-y-1 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      {selectedSubmission.team_members.map((m, idx) => (
                        <div key={idx} className="flex justify-between py-0.5">
                          <span className="text-slate-800 font-medium">
                            {m.student_name} <span className="font-mono text-slate-500">({m.student_id_number})</span>
                          </span>
                          <span className="text-slate-500 font-medium">{m.member_role}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Abstract & Objectives */}
                <div className="space-y-3">
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-1">Abstract</h4>
                    <p className="text-sm text-slate-800 leading-relaxed">{selectedSubmission.short_description}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-1">Objectives</h4>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed font-mono bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      {selectedSubmission.objectives}
                    </p>
                  </div>
                </div>

                {/* Funding Applications (Names, Links & Proof Screenshots) */}
                <div className="border-t border-slate-100 pt-4">
                  <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2.5">
                    Funding Applications ({selectedSubmission.project_fundings?.length || 0})
                  </h4>
                  {selectedSubmission.project_fundings && selectedSubmission.project_fundings.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedSubmission.project_fundings.map((f, idx) => (
                        <div key={f.id || idx} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-2 text-xs">
                          <div className="font-bold text-slate-900">
                            {idx + 1}. {f.organization_name}
                          </div>
                          <a
                            href={f.application_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:underline max-w-full truncate font-mono"
                          >
                            <span className="truncate">{f.application_url}</span>
                            <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          </a>
                          {f.screenshot_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewLightbox({
                                  title: f.organization_name,
                                  url: resolveImageUrl(f.screenshot_url),
                                  link: f.application_url,
                                })
                              }
                              className="w-full h-24 rounded-lg overflow-hidden border border-slate-200 bg-white hover:border-slate-400 transition-colors"
                              title="Click to inspect screenshot"
                            >
                              <img
                                src={resolveImageUrl(f.screenshot_url)}
                                alt={`${f.organization_name} proof`}
                                className="w-full h-full object-contain"
                              />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="inline-block text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                      No funding applications submitted
                    </span>
                  )}
                </div>

                {/* Download Deliverables */}
                <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-2.5">
                  {selectedSubmission.srs_document_file ? (
                    <button
                      type="button"
                      onClick={() =>
                        downloadProjectFile(
                          selectedSubmission.srs_document_file.id,
                          selectedSubmission.srs_document_file.original_filename || `${selectedSubmission.submission_code}_Documentation.pdf`
                        )
                      }
                      className="btn-outline px-3.5 py-2 text-xs"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#1D63FF]" />
                      <span>Download Documentation</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                      No Documentation
                    </span>
                  )}

                  {selectedSubmission.video_file ? (
                    <button
                      type="button"
                      onClick={() =>
                        downloadProjectFile(
                          selectedSubmission.video_file.id,
                          selectedSubmission.video_file.original_filename || `${selectedSubmission.submission_code}_Video.mp4`
                        )
                      }
                      className="btn-outline px-3.5 py-2 text-xs"
                    >
                      <Download className="w-3.5 h-3.5 text-[#1D63FF]" />
                      <span>Download Explanatory Video</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                      No Video
                    </span>
                  )}

                  {selectedSubmission.code_archive_file ? (
                    <button
                      type="button"
                      onClick={() =>
                        downloadProjectFile(
                          selectedSubmission.code_archive_file.id,
                          `${selectedSubmission.submission_code}_Code.zip`
                        )
                      }
                      className="btn-outline px-3.5 py-2 text-xs"
                    >
                      <FileArchive className="w-3.5 h-3.5 text-[#1D63FF]" />
                      <span>Download Code Archive (.zip)</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                      No Code ZIP
                    </span>
                  )}
                </div>
              </div>

              {/* 2. Project Review Status & Admin Comments */}
              <div className="surface-card p-6 space-y-4">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-950">
                    Review Status &amp; Comments
                  </h3>
                  <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${getReviewBadgeClass(reviewStatus)}`}>
                    {reviewStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'Submitted', icon: CheckCircle2 },
                    { id: 'In-Review', icon: Clock },
                    { id: 'Changes Required', icon: MessageSquare },
                    { id: 'Comments', icon: MessageSquare },
                  ].map((st) => {
                    const Icon = st.icon;
                    const active = reviewStatus === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setReviewStatus(st.id)}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl border transition-all ${
                          active
                            ? 'bg-[#081226] text-white border-[#081226] shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{st.id}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">
                  Choosing <span className="font-semibold text-[#081226]">Changes Required</span> unlocks the project so the student can edit and re-upload even after the deadline.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Comments for Student
                  </label>
                  <textarea
                    rows={3}
                    value={reviewComments}
                    onChange={(e) => setReviewComments(e.target.value)}
                    placeholder="Write status notes, requested improvements, or review comments visible to the student..."
                    className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 leading-relaxed"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveReviewStatus}
                  disabled={savingStatus}
                  className="btn-electric px-4 py-2 text-xs"
                >
                  {savingStatus ? 'Updating...' : 'Save Status & Comments'}
                </button>
              </div>

              {/* 3. Title Decision Box */}
              <div className="surface-card p-6 space-y-3.5">
                <div className="border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-[#081226]">Project Title Decision</h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {['Approved', 'Revision Required', 'Rejected'].map((dec) => (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => setTitleDecision(dec)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                        titleDecision === dec
                          ? 'bg-[#081226] text-white border-[#081226] shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {dec}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={titleReason}
                  onChange={(e) => setTitleReason(e.target.value)}
                  placeholder="Decision remarks for title..."
                  className="w-full px-3.5 py-2 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />

                <button
                  type="button"
                  onClick={handleSaveTitleDecision}
                  disabled={savingTitle}
                  className="btn-outline px-4 py-2 text-xs font-semibold"
                >
                  {savingTitle ? 'Saving...' : 'Save Title Decision'}
                </button>
              </div>

              {/* 4. 50-Mark Rubric Evaluation Box */}
              <div className="surface-card p-6 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-3.5 gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-[#081226]">
                      50-Mark Rubric Evaluation
                    </h3>
                    <span className="text-xs text-slate-500 mt-0.5 block">
                      5 Carousel &bull; 5 AI Video &bull; 5 Documentation &bull; 10 Funding &bull; 25 Project (5 UI, 10 Mapping, 10 Completion)
                    </span>
                  </div>

                  <div className="bg-[#081226] text-white px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex-shrink-0">
                    {totalScore} / {maxScore} &bull; {calculateGrade(percentage)} ({percentage.toFixed(1)}%)
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                  {criteria.map((c) => (
                    <div key={c.id} className="p-3.5 bg-white grid grid-cols-1 sm:grid-cols-12 gap-3 items-center text-xs">
                      <div className="sm:col-span-5">
                        <span className="font-semibold text-slate-900 block">{c.name}</span>
                        <span className="text-[11px] text-slate-500">Max: {c.maximum_marks} marks</span>
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={c.maximum_marks}
                          value={scores[c.id] ?? 0}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setScores({
                              ...scores,
                              [c.id]: Number.isNaN(val) ? 0 : Math.min(c.maximum_marks, Math.max(0, val)),
                            });
                          }}
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono font-semibold text-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={scoreComments[c.id] || ''}
                          onChange={(e) => setScoreComments({ ...scoreComments, [c.id]: e.target.value })}
                          placeholder="Criteria remarks"
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Written Evaluator Feedback (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={overallFeedback}
                    onChange={(e) => setOverallFeedback(e.target.value)}
                    placeholder="Optional overall remarks (only shown to student if written)..."
                    className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 leading-relaxed"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSaveEvaluation(false)}
                    disabled={savingEval}
                    className="btn-outline flex-1 py-2.5 text-xs font-semibold"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveEvaluation(true)}
                    disabled={savingEval}
                    className="btn-electric flex-1 py-2.5 text-xs"
                  >
                    {savingEval ? 'Publishing...' : 'Submit & Publish Final Grade'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Working Picture or Funding Screenshots */}
      {previewLightbox && (
        <div
          className="fixed inset-0 z-50 bg-[#050B18]/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewLightbox(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-[#081226] truncate">{previewLightbox.title}</h4>
                {previewLightbox.link && (
                  <a
                    href={previewLightbox.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#1D63FF] hover:underline font-mono truncate block"
                  >
                    {previewLightbox.link}
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewLightbox(null)}
                className="btn-outline px-3 py-1 text-xs flex-shrink-0"
              >
                Close
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center h-[68vh]">
              <img
                src={previewLightbox.url}
                alt={previewLightbox.title}
                className="max-w-full max-h-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
