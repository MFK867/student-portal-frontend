import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronUp,
  Clock,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  FileArchive,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  MessageSquare,
  PlayCircle,
  Plus,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  getMySingleProject,
  createStudentProject,
  updateStudentProject,
  uploadSrsDocument,
  uploadProjectVideo,
  uploadSourceCode,
  uploadTitleImage,
  getCategories,
  getSubmissionDeadline,
  downloadProjectFile,
  resolveImageUrl,
} from '../../services/api';
import {
  parseDeadlineState,
  computeRemainingSeconds,
  formatTimerParts,
  formatDeadlinePkt,
} from '../../utils/deadlineTimer';
import { useAuth } from '../../context/AuthContext';
import ProjectImageGallery from '../../components/ProjectImageGallery';

const CAROUSEL_SLOTS = [
  { slot: 'slide_1', legacySlot: 'title', label: 'Carousel Image 1' },
  { slot: 'slide_2', legacySlot: 'explanatory', label: 'Carousel Image 2' },
  { slot: 'slide_3', legacySlot: 'interface', label: 'Carousel Image 3' },
  { slot: 'slide_4', legacySlot: 'results', label: 'Carousel Image 4' },
  { slot: 'slide_5', legacySlot: 'workflow', label: 'Carousel Image 5' },
];

const EMPTY_CAROUSEL_URLS = {
  slide_1: '',
  slide_2: '',
  slide_3: '',
  slide_4: '',
  slide_5: '',
};

const EMPTY_CAROUSEL_FILES = {
  slide_1: null,
  slide_2: null,
  slide_3: null,
  slide_4: null,
  slide_5: null,
};

const WORKSPACE_STEPS = [
  { id: 1, title: 'Project Info', subtitle: 'Title, domain & abstract' },
  { id: 2, title: 'Visual Gallery', subtitle: 'Working pic & 5 Carousel Images' },
  { id: 3, title: 'Video & Deliverables', subtitle: 'Demo video, docs & ZIP' },
  { id: 4, title: 'Funding', subtitle: '1–5 grant applications' },
  { id: 5, title: 'Review & Submit', subtitle: 'Final check & publish' },
];

const createEmptyFundingRow = () => ({
  organization_name: '',
  application_url: '',
  screenshot_url: '',
  screenshotFile: null,
});

const getReviewBadgeClass = (status) => {
  const s = (status || 'Submitted').toLowerCase();
  if (s === 'comments') {
    return 'bg-[#EFF6FF] text-[#1D63FF] border-[#1D63FF]/30';
  }
  if (s === 'in-review' || s === 'under review') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-slate-100 text-[#081226] border-slate-200';
};

const DropZone = ({
  accept,
  multiple = false,
  onFiles,
  title,
  hint,
  statusText,
  previewUrl,
  compact = false,
}) => {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length > 0) onFiles(files);
  };

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all ${
        compact ? 'p-4' : 'p-6'
      } ${
        dragging
          ? 'border-[#1D63FF] bg-[#EFF6FF]'
          : 'border-slate-300 bg-[#F8FAFC] hover:border-[#1D63FF]/60 hover:bg-[#EFF6FF]/40'
      }`}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length > 0) onFiles(files, e);
        }}
        className="hidden"
      />
      {previewUrl ? (
        <div className="mb-3 h-28 w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
          <img src={previewUrl} alt={title} className="h-full w-full object-contain" />
        </div>
      ) : (
        <Upload className="mb-2 h-5 w-5 text-[#1D63FF] group-hover:scale-105 transition-transform" />
      )}
      <span className="text-xs font-semibold text-[#081226]">{title}</span>
      {hint && <span className="mt-1 text-[11px] text-slate-500">{hint}</span>}
      {statusText && (
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D63FF]">
          <CheckCircle2 className="h-3 w-3" />
          <span className="truncate max-w-[230px]">{statusText}</span>
        </span>
      )}
    </label>
  );
};

export const StudentDashboard = () => {
  const { user } = useAuth();
  const shouldReduceMotion = useReducedMotion();

  const [project, setProject] = useState(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [activeStep, setActiveStep] = useState(1);

  const [formData, setFormData] = useState({
    project_title: '',
    short_description: '',
    detailed_description: '',
    problem_statement: '',
    proposed_solution: '',
    objectives: '',
    category_id: '',
    project_type: 'Semester Project',
    academic_session: 'Fall 2026',
    custom_technologies: '',
    members: [],
  });

  const [workingImageFile, setWorkingImageFile] = useState(null);
  const [workingImageUrl, setWorkingImageUrl] = useState('');
  const [carouselFiles, setCarouselFiles] = useState({ ...EMPTY_CAROUSEL_FILES });
  const [carouselUrls, setCarouselUrls] = useState({ ...EMPTY_CAROUSEL_URLS });

  const [documentFile, setDocumentFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoDuration, setVideoDuration] = useState(null);
  const [videoCheckError, setVideoCheckError] = useState('');
  const [codeFile, setCodeFile] = useState(null);

  const [fundings, setFundings] = useState([createEmptyFundingRow()]);
  const [categories, setCategories] = useState([]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deadlineState, setDeadlineState] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const loadInitialData = async () => {
    try {
      const [projRes, catRes, dlRes] = await Promise.all([
        getMySingleProject(),
        getCategories(),
        getSubmissionDeadline().catch(() => ({ data: null })),
      ]);
      const myProj = projRes.data;
      setProject(myProj);
      setCategories(catRes.data || []);

      if (dlRes?.data) {
        const parsedDl = parseDeadlineState(dlRes.data);
        setDeadlineState(parsedDl);
        setSecondsLeft(computeRemainingSeconds(parsedDl));
      }

      if (myProj) {
        setFormData({
          project_title: myProj.project_title || '',
          short_description: myProj.short_description || '',
          detailed_description: myProj.detailed_description || '',
          problem_statement: myProj.problem_statement || '',
          proposed_solution: myProj.proposed_solution || '',
          objectives: myProj.objectives || '',
          category_id: myProj.category_id || (catRes.data?.[0]?.id || ''),
          project_type: myProj.project_type || 'Semester Project',
          academic_session: myProj.academic_session || 'Fall 2026',
          custom_technologies: myProj.technologies?.map((t) => t.name).join(', ') || '',
          members: (myProj.team_members || [])
            .filter((m) => m.member_role !== 'Leader')
            .map((m) => ({
              student_name: m.student_name,
              student_id_number: m.student_id_number,
              student_email: m.student_email || '',
              member_role: 'Member',
            })),
        });

        setWorkingImageUrl(myProj.working_image_url || '');

        const loadedCarousel = { ...EMPTY_CAROUSEL_URLS };
        if (Array.isArray(myProj.project_images) && myProj.project_images.length > 0) {
          myProj.project_images.forEach((img, idx) => {
            const matchedSlot = CAROUSEL_SLOTS.find(
              (s) => s.slot === img.slot || s.legacySlot === img.slot
            );
            const targetKey = matchedSlot ? matchedSlot.slot : `slide_${idx + 1}`;
            if (Object.prototype.hasOwnProperty.call(loadedCarousel, targetKey) && img.url) {
              loadedCarousel[targetKey] = img.url;
            }
          });
        }
        if (!loadedCarousel.slide_1 && myProj.title_image_url) {
          loadedCarousel.slide_1 = myProj.title_image_url;
        }
        setCarouselUrls(loadedCarousel);

        if (Array.isArray(myProj.project_fundings) && myProj.project_fundings.length > 0) {
          setFundings(
            myProj.project_fundings.map((f) => ({
              organization_name: f.organization_name || '',
              application_url: f.application_url || '',
              screenshot_url: f.screenshot_url || '',
              screenshotFile: null,
            }))
          );
        } else {
          setFundings([createEmptyFundingRow()]);
        }
      } else if (catRes.data && catRes.data.length > 0) {
        setFormData((prev) => ({ ...prev, category_id: catRes.data[0].id }));
      }
    } catch (err) {
      console.error('Error loading student project:', err);
    } finally {
      setLoadingProject(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!deadlineState) return undefined;
    const tick = () => {
      setSecondsLeft(computeRemainingSeconds(deadlineState));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadlineState]);

  const isDeadlineClosed = Boolean(deadlineState?.isEnabled && secondsLeft <= 0);
  const timerParts = formatTimerParts(secondsLeft);

  const handleAddMember = () => {
    if (formData.members.length >= 2) {
      setError('A project team can have at most 3 students (1 student lead + up to 2 team members).');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        { student_name: '', student_id_number: '', student_email: '', member_role: 'Member' },
      ],
    }));
  };

  const handleRemoveMember = (index) => {
    setFormData((prev) => ({
      ...prev,
      members: prev.members.filter((_, i) => i !== index),
    }));
  };

  const handleMemberChange = (index, field, value) => {
    const updated = [...formData.members];
    updated[index][field] = value;
    setFormData((prev) => ({ ...prev, members: updated }));
  };

  const handleAddFunding = () => {
    if (fundings.length >= 5) {
      setError('You can add up to 5 funding applications.');
      return;
    }
    setFundings((prev) => [...prev, createEmptyFundingRow()]);
  };

  const handleRemoveFunding = (index) => {
    if (fundings.length <= 1) return;
    setFundings((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFundingChange = (index, field, value) => {
    setFundings((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleBatchCarouselFiles = (files) => {
    const slice = Array.from(files || []).slice(0, 5);
    if (slice.length === 0) return;
    setCarouselFiles((prev) => {
      const next = { ...prev };
      slice.forEach((f, idx) => {
        const key = CAROUSEL_SLOTS[idx]?.slot;
        if (key) next[key] = f;
      });
      return next;
    });
  };

  const handleVideoFile = (file, syntheticEvent = null) => {
    setVideoCheckError('');
    setVideoDuration(null);

    if (!file) {
      setVideoFile(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';

    videoEl.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      const dur = videoEl.duration;
      if (Number.isNaN(dur) || dur < 90) {
        setVideoFile(null);
        setVideoDuration(null);
        setVideoCheckError(
          `Explanatory video must be 2–3 minutes (minimum 90 seconds). Selected video is ${Math.round(dur || 0)} seconds.`
        );
        if (syntheticEvent?.target) syntheticEvent.target.value = '';
      } else {
        setVideoFile(file);
        setVideoDuration(Math.round(dur));
        setVideoCheckError('');
      }
    };

    videoEl.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setVideoFile(null);
      setVideoDuration(null);
      setVideoCheckError('Unable to read video duration. Please upload a standard MP4 or WebM video file.');
      if (syntheticEvent?.target) syntheticEvent.target.value = '';
    };

    videoEl.src = objectUrl;
  };

  const validateStep = (stepNumber) => {
    setError('');
    if (stepNumber === 1) {
      if (!formData.project_title.trim()) {
        setError('Project title is required.');
        return false;
      }
      if (!formData.short_description.trim()) {
        setError('Project abstract is required.');
        return false;
      }
      if (!formData.problem_statement.trim()) {
        setError('Problem statement is required.');
        return false;
      }
      if (!formData.objectives.trim()) {
        setError('Objectives are required.');
        return false;
      }
      const rollRegex = /^\d{4}-[A-Za-z]{2,5}-[A-Za-z]{2,5}-\d{2,5}$/;
      for (let i = 0; i < formData.members.length; i++) {
        const m = formData.members[i];
        if (!m.student_name.trim()) {
          setError(`Team member #${i + 1} name is required.`);
          return false;
        }
        if (!rollRegex.test(m.student_id_number.trim())) {
          setError(
            `Team member #${i + 1} roll number (${m.student_id_number}) must follow YYYY-DEGREE-MAJOR-ROLL.`
          );
          return false;
        }
      }
    }
    if (stepNumber === 2) {
      if (!workingImageUrl && !workingImageFile) {
        setError('Please upload 1 Project Working Picture showing your application in action.');
        return false;
      }
      const missingSlides = CAROUSEL_SLOTS.filter(
        (s) => !carouselUrls[s.slot] && !carouselFiles[s.slot]
      );
      if (missingSlides.length > 0) {
        setError(
          `Please upload all 5 Carousel Images. Missing: ${missingSlides
            .map((s) => s.label)
            .join(', ')}.`
        );
        return false;
      }
    }
    if (stepNumber === 3) {
      if (videoCheckError) {
        setError(videoCheckError);
        return false;
      }
      if (!project?.video_file && !videoFile) {
        setError('Please upload a 2–3 minute explanatory video.');
        return false;
      }
    }
    if (stepNumber === 4) {
      for (let i = 0; i < fundings.length; i++) {
        const f = fundings[i];
        if (!f.organization_name.trim()) {
          setError(`Funding #${i + 1}: Organization / grant name is required.`);
          return false;
        }
        if (!/^https?:\/\/.+/i.test(f.application_url.trim())) {
          setError(`Funding #${i + 1}: Application link must start with http:// or https://.`);
          return false;
        }
        if (!f.screenshot_url && !f.screenshotFile) {
          setError(`Funding #${i + 1}: Proof screenshot is required.`);
          return false;
        }
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prev) => Math.min(5, prev + 1));
      window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  };

  const handleSubmitProject = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (isDeadlineClosed) {
      setError('Submission deadline has passed. Uploads and project modifications are closed.');
      return;
    }

    if (!validateStep(1)) {
      setActiveStep(1);
      return;
    }
    if (!validateStep(2)) {
      setActiveStep(2);
      return;
    }
    if (!validateStep(3)) {
      setActiveStep(3);
      return;
    }
    if (!validateStep(4)) {
      setActiveStep(4);
      return;
    }

    setSubmitting(true);
    try {
      let finalWorkingImgUrl = workingImageUrl;
      if (workingImageFile) {
        try {
          const wRes = await uploadTitleImage(workingImageFile);
          finalWorkingImgUrl = wRes.data.url;
        } catch (wErr) {
          const detail = wErr.response?.data?.detail || wErr.message || 'Working picture upload failed';
          setError(`Failed to upload Project Working Picture: ${detail}`);
          setSubmitting(false);
          return;
        }
      }

      const finalCarouselUrls = { ...carouselUrls };
      for (const slotDef of CAROUSEL_SLOTS) {
        const fileObj = carouselFiles[slotDef.slot];
        if (fileObj) {
          try {
            const imgRes = await uploadTitleImage(fileObj);
            finalCarouselUrls[slotDef.slot] = imgRes.data.url;
          } catch (imgErr) {
            const detail = imgErr.response?.data?.detail || imgErr.message || 'Image upload failed';
            setError(`Failed to upload ${slotDef.label}: ${detail}`);
            setSubmitting(false);
            return;
          }
        }
      }

      const finalFundings = [];
      for (let i = 0; i < fundings.length; i++) {
        const item = fundings[i];
        let shotUrl = item.screenshot_url;
        if (item.screenshotFile) {
          try {
            const shotRes = await uploadTitleImage(item.screenshotFile);
            shotUrl = shotRes.data.url;
          } catch (shotErr) {
            const detail = shotErr.response?.data?.detail || shotErr.message || 'Screenshot upload failed';
            setError(`Failed to upload Funding #${i + 1} screenshot: ${detail}`);
            setSubmitting(false);
            return;
          }
        }
        finalFundings.push({
          organization_name: item.organization_name.trim(),
          application_url: item.application_url.trim(),
          screenshot_url: shotUrl,
        });
      }

      const projectImagesPayload = CAROUSEL_SLOTS.map((slotDef) => ({
        slot: slotDef.slot,
        label: slotDef.label,
        url: finalCarouselUrls[slotDef.slot],
      })).filter((item) => Boolean(item.url));

      const customTechList = formData.custom_technologies
        ? formData.custom_technologies.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      const payload = {
        project_title: formData.project_title.trim(),
        short_description: formData.short_description.trim(),
        detailed_description: formData.detailed_description.trim() || formData.short_description.trim(),
        problem_statement: formData.problem_statement.trim(),
        proposed_solution: formData.proposed_solution.trim() || formData.short_description.trim(),
        objectives: formData.objectives.trim(),
        category_id: parseInt(formData.category_id, 10),
        project_type: formData.project_type,
        academic_session: formData.academic_session,
        custom_technologies: customTechList,
        title_image_url: finalCarouselUrls.slide_1 || finalWorkingImgUrl || null,
        working_image_url: finalWorkingImgUrl || null,
        project_images: projectImagesPayload,
        project_fundings: finalFundings,
        members: formData.members.map((m) => ({
          student_name: m.student_name.trim(),
          student_id_number: m.student_id_number.trim().toUpperCase(),
          student_email: m.student_email.trim() || null,
          member_role: 'Member',
        })),
      };

      setWorkingImageUrl(finalWorkingImgUrl);
      setWorkingImageFile(null);
      setCarouselUrls(finalCarouselUrls);
      setCarouselFiles({ ...EMPTY_CAROUSEL_FILES });
      setFundings(finalFundings.map((f) => ({ ...f, screenshotFile: null })));

      let currentProjectId;
      if (project) {
        const res = await updateStudentProject(project.id, payload);
        currentProjectId = project.id;
        setProject(res.data);
        setIsEditing(false);
        setSuccess('Project updated successfully.');
      } else {
        const res = await createStudentProject(payload);
        currentProjectId = res.data.id;
        setProject(res.data);
        setSuccess('Project submitted successfully.');
      }

      if (documentFile && currentProjectId) {
        try {
          await uploadSrsDocument(currentProjectId, documentFile);
          setDocumentFile(null);
        } catch (docErr) {
          const detail = docErr.response?.data?.detail || docErr.message || 'Documentation upload failed';
          setError((prev) => (prev ? prev + ' ' : '') + `Note: Documentation upload failed (${detail}).`);
        }
      }

      if (videoFile && currentProjectId) {
        try {
          await uploadProjectVideo(currentProjectId, videoFile);
          setVideoFile(null);
          setVideoDuration(null);
        } catch (vidErr) {
          const detail = vidErr.response?.data?.detail || vidErr.message || 'Video upload failed';
          setError((prev) => (prev ? prev + ' ' : '') + `Note: Explanatory video upload failed (${detail}).`);
        }
      }

      if (codeFile && currentProjectId) {
        try {
          await uploadSourceCode(currentProjectId, codeFile);
          setCodeFile(null);
        } catch (codeErr) {
          const detail = codeErr.response?.data?.detail || codeErr.message || 'Source code upload failed';
          setError((prev) => (prev ? prev + ' ' : '') + `Note: Source code ZIP upload failed (${detail}).`);
        }
      }

      const refreshed = await getMySingleProject();
      setProject(refreshed.data);
      setActiveStep(1);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to submit project. Please verify all inputs.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProject) {
    return (
      <div className="surface-card p-12 text-center text-xs font-mono text-slate-500">
        Loading student workspace...
      </div>
    );
  }

  const studentProfile = user?.student_profile;
  const readySlidesCount = CAROUSEL_SLOTS.filter(
    (s) => carouselUrls[s.slot] || carouselFiles[s.slot]
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Studio Header */}
      <div className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold tracking-tight text-[#081226]">
            Student Project Workspace
          </h1>
          <p className="text-xs text-slate-500">
            <span className="font-semibold text-[#081226]">{user?.name}</span> &bull;{' '}
            <span className="font-mono">{studentProfile?.student_id || 'Student ID'}</span> &bull;{' '}
            Section <span className="font-semibold text-[#081226]">{studentProfile?.section || '5A'}</span>
            {studentProfile?.cgpa !== null && studentProfile?.cgpa !== undefined && (
              <>
                {' '}
                &bull; CGPA{' '}
                <span className="font-mono font-semibold text-[#081226]">
                  {Number(studentProfile.cgpa).toFixed(2)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/" className="btn-outline px-3.5 py-2 text-xs">
            <Compass className="w-3.5 h-3.5 text-[#1D63FF]" />
            <span>Explore Showcase</span>
          </Link>

          {project && !isEditing && !project.is_locked && !isDeadlineClosed && (
            <button
              type="button"
              onClick={() => {
                setActiveStep(1);
                setIsEditing(true);
              }}
              className="btn-electric px-4 py-2 text-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Project</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Submission Countdown Timer Banner */}
      {deadlineState && (
        <div
          className={`rounded-2xl border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
            isDeadlineClosed
              ? 'border-rose-300 bg-rose-950 text-white'
              : 'border-[#1D63FF]/30 bg-[#081226] text-white'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#93C5FD]">
              {isDeadlineClosed ? <Lock className="w-4 h-4 text-rose-300" /> : <Timer className="w-4 h-4 text-[#60A5FA]" />}
              <span>
                {!deadlineState.isEnabled
                  ? 'Submission Timer (Flexible / Open)'
                  : isDeadlineClosed
                    ? 'Submission Window Closed'
                    : 'Project Submission Countdown Timer'}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Deadline:{' '}
              <span className="font-semibold text-white">
                {formatDeadlinePkt(deadlineState.deadlineIso)}
              </span>
              {isDeadlineClosed
                ? ' — Uploading new projects, files, or edits is now locked.'
                : deadlineState.isEnabled
                  ? ' — Complete all uploads and final submit before the timer reaches zero.'
                  : ' — Deadline enforcement is currently paused by faculty.'}
            </p>
          </div>

          {deadlineState.isEnabled && (
            <div className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-2.5 flex-shrink-0 font-mono w-full sm:w-auto">
              {timerParts.days > 0 && (
                <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-center min-w-[54px]">
                  <span className="block text-lg font-extrabold leading-none text-white">
                    {String(timerParts.days).padStart(2, '0')}
                  </span>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-300 mt-1">
                    Days
                  </span>
                </div>
              )}
              {[
                { label: 'Hours', val: timerParts.hours },
                { label: 'Mins', val: timerParts.minutes },
                { label: 'Secs', val: timerParts.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className={`rounded-xl border px-3 py-2 text-center min-w-[56px] ${
                    isDeadlineClosed
                      ? 'border-rose-400/30 bg-rose-900/40'
                      : 'border-white/15 bg-white/10'
                  }`}
                >
                  <span className="block text-lg font-extrabold leading-none text-white">
                    {unit.val}
                  </span>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-300 mt-1">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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

      {/* STATE A: View Existing Project */}
      {project && !isEditing ? (
        <div className="surface-card p-6 sm:p-8 space-y-7">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-5 gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-slate-500">
                  {project.submission_code}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-slate-600 font-medium">{project.academic_session}</span>
                <span className="text-slate-300">&bull;</span>
                <span className="bg-[#EFF6FF] text-[#1D63FF] px-2.5 py-0.5 rounded-full font-semibold">
                  {project.category?.name || 'BS CS'}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#081226] mt-1.5">
                {project.project_title}
              </h2>
            </div>

            <div className="flex items-center gap-2.5 flex-shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border ${getReviewBadgeClass(
                  project.review?.review_status
                )}`}
              >
                {project.review?.review_status === 'Comments' ? (
                  <MessageSquare className="w-3.5 h-3.5" />
                ) : project.review?.review_status === 'In-Review' ? (
                  <Clock className="w-3.5 h-3.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Status: {project.review?.review_status || 'Submitted'}</span>
              </span>
            </div>
          </div>

          {/* Always-Visible Supervisor Review & Feedback Section */}
          <div className="rounded-2xl border border-[#1D63FF]/30 bg-[#EFF6FF] p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1D63FF]/15 pb-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#081226] uppercase tracking-wider">
                <MessageSquare className="w-4 h-4 text-[#1D63FF]" />
                <span>Supervisor Review &amp; Feedback</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-semibold text-slate-600">
                  Title Decision:{' '}
                  <span className="text-[#081226] font-bold">
                    {project.review?.title_status || 'Pending Approval'}
                  </span>
                </span>
                {project.review?.reviewer_name && (
                  <span className="text-slate-500">
                    &bull; Reviewer: <strong className="text-[#081226]">{project.review.reviewer_name}</strong>
                  </span>
                )}
              </div>
            </div>

            {project.review?.teacher_comments ? (
              <p className="text-sm text-[#081226] leading-relaxed whitespace-pre-line">
                {project.review.teacher_comments}
              </p>
            ) : (
              <p className="text-xs text-slate-600 italic">
                No written comments from your supervisor yet. Review comments will appear here once updated.
              </p>
            )}

            {project.review?.title_comments && (
              <div className="pt-2 border-t border-[#1D63FF]/15 text-xs text-slate-700">
                <span className="font-semibold text-[#081226]">Title Decision Remarks:</span>{' '}
                {project.review.title_comments}
              </div>
            )}
          </div>

          {project.evaluation && (
            <div className="rounded-2xl border border-[#1D63FF]/30 bg-[#081226] p-5 sm:p-6 space-y-4 text-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#60A5FA]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Final Evaluation Result
                  </span>
                </div>
                <span className="text-sm font-extrabold font-mono text-[#93C5FD]">
                  {project.evaluation.total_marks} / 50 Marks (
                  {project.evaluation.percentage?.toFixed(1)}%) &bull; Grade:{' '}
                  {project.evaluation.overall_grade}
                </span>
              </div>

              {project.evaluation.scores && project.evaluation.scores.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {project.evaluation.scores.map((sc) => (
                    <div
                      key={sc.criteria_id}
                      className="bg-white/10 border border-white/15 rounded-xl p-3 space-y-1"
                    >
                      <span className="text-[11px] font-medium text-slate-300 block truncate">
                        {sc.criteria_name}
                      </span>
                      <span className="text-sm font-bold font-mono text-white block">
                        {sc.obtained_marks} / {sc.maximum_marks}
                      </span>
                      {sc.comments && (
                        <span className="text-[11px] text-slate-300 block leading-snug">
                          {sc.comments}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-slate-200 leading-relaxed">
                <span className="font-semibold text-white">Evaluator Remarks:</span>{' '}
                {project.evaluation.overall_feedback || 'No written comments.'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-2">
              <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider">
                5 Carousel Images
              </h3>
              <ProjectImageGallery
                images={project.project_images}
                fallbackTitleUrl={project.title_image_url}
                projectTitle={project.project_title}
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  Project Working Picture
                </h3>
                {project.working_image_url ? (
                  <a
                    href={resolveImageUrl(project.working_image_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border border-slate-200/90 rounded-2xl overflow-hidden bg-slate-50 h-44 hover:border-[#1D63FF] transition-colors"
                  >
                    <img
                      src={resolveImageUrl(project.working_image_url)}
                      alt="Project Working Picture"
                      className="w-full h-full object-contain"
                    />
                  </a>
                ) : (
                  <div className="border border-dashed border-slate-200 rounded-2xl h-32 flex items-center justify-center text-xs text-slate-400">
                    No working picture uploaded
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  Explanatory Video (2&ndash;3 min)
                </h3>
                {project.video_url ? (
                  <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 aspect-video">
                    <video
                      controls
                      preload="metadata"
                      playsInline
                      className="w-full h-full object-contain"
                      src={resolveImageUrl(project.video_url)}
                    />
                  </div>
                ) : (
                  <div className="border border-dashed border-slate-200 rounded-2xl h-32 flex items-center justify-center text-xs text-slate-400">
                    No explanatory video uploaded
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 pt-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1">
                  Abstract
                </h3>
                <p className="text-sm text-slate-800 leading-relaxed">{project.short_description}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1">
                  Problem Statement
                </h3>
                <p className="text-sm text-slate-800 leading-relaxed">{project.problem_statement}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1">
                  Objectives
                </h3>
                <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {project.objectives}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-2">
                  Tools &amp; Technologies
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {project.technologies?.map((tech, idx) => (
                    <span
                      key={idx}
                      className="border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 rounded-lg"
                    >
                      {tech.name}
                    </span>
                  ))}
                  {(!project.technologies || project.technologies.length === 0) && (
                    <span className="text-xs text-slate-400 italic">None specified</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-2.5">
              Team Members (Max 3)
            </h3>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
              <div className="p-3.5 bg-slate-50/80 flex justify-between items-center text-xs">
                <div>
                  <span className="font-semibold text-[#081226]">{user?.name}</span>
                  <span className="text-slate-500 font-mono ml-2">
                    ({studentProfile?.student_id || 'Student ID'})
                  </span>
                </div>
                <span className="bg-[#081226] text-white font-semibold px-2.5 py-0.5 rounded-full text-[10px]">
                  Leader
                </span>
              </div>
              {(project.team_members || [])
                .filter((m) => m.member_role !== 'Leader')
                .map((member, idx) => (
                  <div key={idx} className="p-3.5 bg-white flex justify-between items-center text-xs">
                    <div>
                      <span className="font-semibold text-[#081226]">{member.student_name}</span>
                      <span className="text-slate-500 font-mono ml-2">
                        ({member.student_id_number})
                      </span>
                      {member.student_email && (
                        <span className="text-slate-400 font-mono ml-2">
                          &bull; {member.student_email}
                        </span>
                      )}
                    </div>
                    <span className="text-slate-500 text-[11px] font-medium">Member</span>
                  </div>
                ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-3">
              Funding Applications ({project.project_fundings?.length || 0})
            </h3>
            {project.project_fundings && project.project_fundings.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {project.project_fundings.map((f, idx) => (
                  <div
                    key={f.id || idx}
                    className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-2 text-xs"
                  >
                    <div className="font-semibold text-[#081226]">
                      {idx + 1}. {f.organization_name}
                    </div>
                    <a
                      href={f.application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#1D63FF] hover:underline max-w-full truncate font-mono"
                    >
                      <span className="truncate">{f.application_url}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                    {f.screenshot_url && (
                      <a
                        href={resolveImageUrl(f.screenshot_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-24 rounded-lg overflow-hidden border border-slate-200 bg-white"
                      >
                        <img
                          src={resolveImageUrl(f.screenshot_url)}
                          alt={`${f.organization_name} screenshot`}
                          className="w-full h-full object-contain"
                        />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-xs text-slate-400">No funding entries added yet.</span>
            )}
          </div>

          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-3">
              Submitted Deliverables
            </h3>
            <div className="flex flex-wrap gap-3">
              {project.srs_document_file ? (
                <button
                  type="button"
                  onClick={() =>
                    downloadProjectFile(
                      project.srs_document_file.id,
                      project.srs_document_file.original_filename ||
                        `${project.submission_code}_Documentation.pdf`
                    )
                  }
                  className="btn-outline px-3.5 py-2 text-xs"
                >
                  <FileText className="w-3.5 h-3.5 text-[#1D63FF]" />
                  <span>Download Documentation</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                  No Documentation attached
                </span>
              )}

              {project.video_file ? (
                <button
                  type="button"
                  onClick={() =>
                    downloadProjectFile(
                      project.video_file.id,
                      project.video_file.original_filename || `${project.submission_code}_Video.mp4`
                    )
                  }
                  className="btn-outline px-3.5 py-2 text-xs"
                >
                  <Download className="w-3.5 h-3.5 text-[#1D63FF]" />
                  <span>Download Explanatory Video</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                  No Video attached
                </span>
              )}

              {project.code_archive_file ? (
                <button
                  type="button"
                  onClick={() =>
                    downloadProjectFile(
                      project.code_archive_file.id,
                      `${project.submission_code}_Code.zip`
                    )
                  }
                  className="btn-outline px-3.5 py-2 text-xs"
                >
                  <FileArchive className="w-3.5 h-3.5 text-[#1D63FF]" />
                  <span>Download Code ZIP</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">
                  No Code ZIP attached
                </span>
              )}
            </div>
          </div>
        </div>
      ) : isDeadlineClosed ? (
        <div className="surface-card p-10 text-center space-y-3 border-rose-200 bg-rose-50/40">
          <Lock className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="text-lg font-extrabold text-[#081226]">
            Submission Deadline Passed
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            The submission window closed on{' '}
            <span className="font-semibold text-[#081226]">
              {formatDeadlinePkt(deadlineState?.deadlineIso)}
            </span>
            . New uploads and project modifications are no longer accepted.
          </p>
        </div>
      ) : (
        /* STATE B: Left Step Sidebar + Main Submission Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR: Vertical Stepper on Desktop, Scrollable Strip on Mobile */}
          <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 space-y-3">
            {/* Mobile Compact Progress + Horizontal Step Pills */}
            <div className="lg:hidden surface-card p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#081226]">
                  Step {activeStep} of {WORKSPACE_STEPS.length}
                </span>
                <span className="font-medium text-[#1D63FF]">
                  {WORKSPACE_STEPS[activeStep - 1]?.title}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#1D63FF] transition-all duration-300"
                  style={{ width: `${(activeStep / WORKSPACE_STEPS.length) * 100}%` }}
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {WORKSPACE_STEPS.map((st) => {
                  const isCurrent = activeStep === st.id;
                  const isCompleted = activeStep > st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        if (st.id < activeStep || validateStep(activeStep)) {
                          setActiveStep(st.id);
                        }
                      }}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                        isCurrent
                          ? 'border-[#1D63FF] bg-[#EFF6FF] text-[#1D63FF]'
                          : isCompleted
                            ? 'border-slate-200 bg-white text-[#081226]'
                            : 'border-slate-200 bg-[#F8FAFC] text-slate-600'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold ${
                          isCurrent
                            ? 'bg-[#1D63FF] text-white'
                            : isCompleted
                              ? 'bg-[#081226] text-white'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isCompleted ? <CheckCircle2 className="h-3 w-3" /> : st.id}
                      </span>
                      <span>{st.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop Tree-Connector Sidebar (Inspired by clean nested navigation) */}
            <div className="hidden lg:block rounded-2xl bg-[#F2F4F7] border border-slate-200/80 p-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (project) {
                    setIsEditing(false);
                    setError('');
                  } else {
                    setActiveStep(1);
                  }
                }}
                className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium text-slate-500 hover:text-[#081226] hover:bg-white/60 transition-colors"
              >
                <LayoutGrid className="w-4 h-4 text-slate-400" />
                <span>{project ? 'Project Overview' : 'Workspace'}</span>
              </button>

              <div className="pt-1">
                <div className="flex items-center justify-between px-2.5 py-2 text-sm font-semibold text-[#081226]">
                  <div className="flex items-center gap-3">
                    <Briefcase className="w-4 h-4 text-[#081226]" />
                    <span>Submission</span>
                  </div>
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                </div>

                {/* Vertical Tree Trunk + Curved L-Branches */}
                <nav className="relative mt-1 ml-4 pl-5">
                  <div className="space-y-1.5">
                    {WORKSPACE_STEPS.map((st, idx) => {
                      const isCurrent = activeStep === st.id;
                      const isCompleted = activeStep > st.id;
                      const isLast = idx === WORKSPACE_STEPS.length - 1;

                      let badge = null;
                      if (st.id === 2) badge = `${readySlidesCount}/5`;
                      else if (st.id === 4) badge = String(fundings.length);

                      return (
                        <div key={st.id} className="relative flex items-center">
                          {/* Vertical trunk segment */}
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -left-5 top-0 bottom-[-8px] w-px bg-slate-200"
                            />
                          )}
                          {/* Curved elbow connector from trunk to item */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -left-5 top-0 h-[22px] w-4 rounded-bl-xl border-b border-l border-slate-200"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              if (st.id < activeStep || validateStep(activeStep)) {
                                setActiveStep(st.id);
                              }
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition-all ${
                              isCurrent
                                ? 'bg-white text-[#081226] font-semibold shadow-[0_6px_18px_-6px_rgba(8,18,38,0.16)] border border-slate-200/70'
                                : 'text-slate-500 font-medium hover:text-[#081226] hover:bg-white/50'
                            }`}
                          >
                            <span className="truncate">{st.title}</span>

                            <span className="flex items-center gap-1.5 shrink-0">
                              {badge && (
                                <span
                                  className={`inline-flex h-5 min-w-[22px] items-center justify-center rounded-md px-1.5 text-[11px] font-semibold ${
                                    st.id === 2
                                      ? 'bg-[#DBEAFE] text-[#1D63FF]'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {badge}
                                </span>
                              )}
                              {isCompleted && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#1D63FF]" />
                              )}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </nav>
              </div>
            </div>
          </aside>

          {/* RIGHT MAIN WORKSPACE FORM */}
          <div className="lg:col-span-8 xl:col-span-9 min-w-0 surface-card p-4 sm:p-6 lg:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-5">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#081226]">
                  {project ? 'Edit Project Submission' : 'Submit Semester Project'}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Complete all five structured steps to submit or update your BS-CS 5th Semester
                  project deliverables.
                </p>
              </div>
              {project && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setError('');
                  }}
                  className="btn-outline px-3.5 py-1.5 text-xs"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitProject} className="space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={shouldReduceMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -12 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                {/* STEP 1: Project Information & Team */}
                {activeStep === 1 && (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                        Project Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.project_title}
                        onChange={(e) =>
                          setFormData({ ...formData, project_title: e.target.value })
                        }
                        placeholder="e.g. Smart Campus Attendance & Analytics System"
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                          Project Domain *
                        </label>
                        <select
                          required
                          value={formData.category_id}
                          onChange={(e) =>
                            setFormData({ ...formData, category_id: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF]"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                          Academic Session *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.academic_session}
                          onChange={(e) =>
                            setFormData({ ...formData, academic_session: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                        Project Abstract * (shown on public showcase &amp; project detail page)
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={formData.short_description}
                        onChange={(e) =>
                          setFormData({ ...formData, short_description: e.target.value })
                        }
                        placeholder="Write a clear abstract summarizing what your system solves, key features, and target users..."
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF] leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                          Problem Statement *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={formData.problem_statement}
                          onChange={(e) =>
                            setFormData({ ...formData, problem_statement: e.target.value })
                          }
                          placeholder="What specific problem does your software solve?"
                          className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                          Objectives *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={formData.objectives}
                          onChange={(e) =>
                            setFormData({ ...formData, objectives: e.target.value })
                          }
                          placeholder="List key functional objectives..."
                          className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#081226] mb-1.5">
                        Technologies (Comma separated)
                      </label>
                      <input
                        type="text"
                        value={formData.custom_technologies}
                        onChange={(e) =>
                          setFormData({ ...formData, custom_technologies: e.target.value })
                        }
                        placeholder="e.g. React, PHP, MySQL, Tailwind CSS"
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFC] focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D63FF]/15 focus:border-[#1D63FF]"
                      />
                    </div>

                    {/* Team Members */}
                    <div className="border-t border-slate-100 pt-5 space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                            Project Team Members (Max 3 Total)
                          </label>
                          <span className="text-[11px] text-slate-500">
                            Lead: {user?.name} ({studentProfile?.student_id}) &bull; Add up to 2 teammates
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddMember}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#1D63FF]" /> Add Member
                        </button>
                      </div>

                      {formData.members.map((m, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center bg-[#F8FAFC] border border-slate-200 p-3 rounded-xl"
                        >
                          <input
                            type="text"
                            required
                            placeholder="Student Name *"
                            value={m.student_name}
                            onChange={(e) =>
                              handleMemberChange(idx, 'student_name', e.target.value)
                            }
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Roll No (2024-BS-CS-001) *"
                            value={m.student_id_number}
                            onChange={(e) =>
                              handleMemberChange(idx, 'student_id_number', e.target.value)
                            }
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-white"
                          />
                          <input
                            type="email"
                            placeholder="Email (Optional)"
                            value={m.student_email}
                            onChange={(e) =>
                              handleMemberChange(idx, 'student_email', e.target.value)
                            }
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(idx)}
                            className="inline-flex items-center justify-center gap-1 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg font-medium transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 2: Visual Gallery (1 Working Pic + 5 Carousel Slides) */}
                {activeStep === 2 && (
                  <div className="space-y-6">
                    {/* 1 Working Picture */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#081226]">
                          1. Project Working Picture (Required &bull; 1 Snapshot)
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Upload one live screenshot demonstrating the working software output
                          (private to faculty evaluation &amp; student owner).
                        </p>
                      </div>

                      <DropZone
                        accept=".jpg,.jpeg,.png,.webp"
                        title="Drag & drop working picture here or browse"
                        hint="JPG, PNG or WebP screenshot"
                        previewUrl={
                          workingImageFile
                            ? URL.createObjectURL(workingImageFile)
                            : workingImageUrl
                              ? resolveImageUrl(workingImageUrl)
                              : null
                        }
                        statusText={
                          workingImageFile
                            ? workingImageFile.name
                            : workingImageUrl
                              ? 'Working picture attached'
                              : ''
                        }
                        onFiles={(files) => setWorkingImageFile(files[0] || null)}
                      />
                    </div>

                    {/* 5 Carousel Images */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-[#081226]">
                            2. Showcase Carousel Images (Required &bull; {readySlidesCount}/5 Ready)
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Drop up to 5 images at once or assign each showcase slot individually.
                          </p>
                        </div>

                        <label className="btn-electric px-3.5 py-2 text-xs cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Quick Select 5 Images</span>
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            multiple
                            onChange={(e) => handleBatchCarouselFiles(e.target.files)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                        {CAROUSEL_SLOTS.map((slotDef) => {
                          const fileObj = carouselFiles[slotDef.slot];
                          const savedUrl = carouselUrls[slotDef.slot];
                          const previewSrc = fileObj
                            ? URL.createObjectURL(fileObj)
                            : savedUrl
                              ? resolveImageUrl(savedUrl)
                              : null;

                          return (
                            <DropZone
                              key={slotDef.slot}
                              compact
                              accept=".jpg,.jpeg,.png,.webp"
                              title={slotDef.label}
                              hint="Drop or click"
                              previewUrl={previewSrc}
                              statusText={
                                fileObj ? fileObj.name : savedUrl ? 'Uploaded' : ''
                              }
                              onFiles={(files) =>
                                setCarouselFiles((prev) => ({
                                  ...prev,
                                  [slotDef.slot]: files[0] || null,
                                }))
                              }
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: Video & Deliverables */}
                {activeStep === 3 && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#081226]">
                            Explanatory Video Demonstration * (2&ndash;3 Minutes)
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            MP4 or WebM video walkthrough (minimum 90 seconds required).
                          </p>
                        </div>
                        {(project?.video_file || videoFile) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D63FF]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Video Ready</span>
                          </span>
                        )}
                      </div>

                      <DropZone
                        accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
                        title="Drag & drop explanatory video or click to browse"
                        hint="Duration verified automatically on upload (min. 90s)"
                        statusText={
                          videoFile
                            ? `${videoFile.name} (${videoDuration}s)`
                            : project?.video_file
                              ? `Attached: ${project.video_file.original_filename}`
                              : ''
                        }
                        onFiles={(files, ev) => handleVideoFile(files[0] || null, ev)}
                      />

                      {videoCheckError && (
                        <p className="text-xs font-semibold text-rose-600">{videoCheckError}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                        <h3 className="text-sm font-bold text-[#081226]">
                          Project Documentation (.pdf / .docx)
                        </h3>
                        <DropZone
                          compact
                          accept=".pdf,.doc,.docx"
                          title="Drop Project Documentation"
                          hint="PDF, DOC, or DOCX report"
                          statusText={
                            documentFile
                              ? documentFile.name
                              : project?.srs_document_file
                                ? `Uploaded: ${project.srs_document_file.original_filename}`
                                : ''
                          }
                          onFiles={(files) => setDocumentFile(files[0] || null)}
                        />
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                        <h3 className="text-sm font-bold text-[#081226]">
                          Source Code Archive (.zip)
                        </h3>
                        <DropZone
                          compact
                          accept=".zip,.rar,.7z"
                          title="Drop Source Code ZIP"
                          hint="ZIP, RAR, or 7Z source archive"
                          statusText={
                            codeFile
                              ? codeFile.name
                              : project?.code_archive_file
                                ? `Uploaded: ${project.code_archive_file.original_filename}`
                                : ''
                          }
                          onFiles={(files) => setCodeFile(files[0] || null)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: Funding Applications */}
                {activeStep === 4 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#081226]">
                          Funding Applications (1&ndash;5 Entries) *
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Provide organization name, application link, and proof screenshot for each
                          funding application submitted.
                        </p>
                      </div>

                      {fundings.length < 5 && (
                        <button
                          type="button"
                          onClick={handleAddFunding}
                          className="btn-outline px-3 py-1.5 text-xs"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#1D63FF]" />
                          <span>Add Funding ({fundings.length}/5)</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-3">
                      {fundings.map((f, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                        >
                          <div className="md:col-span-4">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Funding #{idx + 1} Organization *
                            </label>
                            <input
                              type="text"
                              required
                              value={f.organization_name}
                              onChange={(e) =>
                                handleFundingChange(idx, 'organization_name', e.target.value)
                              }
                              placeholder="e.g. IGNITE / NIC / HEC"
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                            />
                          </div>

                          <div className="md:col-span-4">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Application Link (https://...) *
                            </label>
                            <input
                              type="url"
                              required
                              value={f.application_url}
                              onChange={(e) =>
                                handleFundingChange(idx, 'application_url', e.target.value)
                              }
                              placeholder="https://..."
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-white"
                            />
                          </div>

                          <div className="md:col-span-3">
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Proof Screenshot *
                            </label>
                            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 hover:border-[#1D63FF]">
                              <span className="truncate">
                                {f.screenshotFile
                                  ? f.screenshotFile.name
                                  : f.screenshot_url
                                    ? 'Screenshot saved'
                                    : 'Choose image...'}
                              </span>
                              <Upload className="h-3.5 w-3.5 shrink-0 text-[#1D63FF] ml-2" />
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={(e) =>
                                  handleFundingChange(
                                    idx,
                                    'screenshotFile',
                                    e.target.files?.[0] || null
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="md:col-span-1 flex justify-end pt-4 md:pt-0">
                            {fundings.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveFunding(idx)}
                                title="Remove funding entry"
                                className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 5: Final Submission Review */}
                {activeStep === 5 && (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-[#1D63FF]/30 bg-[#081226] p-6 text-white space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-4">
                        <div>
                          <h3 className="text-base font-bold text-white">Final Submission Review</h3>
                          <p className="text-xs text-slate-300 mt-0.5">
                            Verify every required deliverable before publishing your project.
                          </p>
                        </div>
                        <span className="font-mono text-xs text-[#93C5FD]">
                          Section {studentProfile?.section || '5A'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                          <div className="text-slate-400 text-[11px]">Project Title</div>
                          <div className="font-semibold text-white truncate mt-1">
                            {formData.project_title || 'Missing title'}
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                          <div className="text-slate-400 text-[11px]">Visual Gallery</div>
                          <div className="font-semibold text-white mt-1">
                            {workingImageUrl || workingImageFile ? 'Working Pic' : 'No Working Pic'} &bull;{' '}
                            {readySlidesCount}/5 Carousel Images
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                          <div className="text-slate-400 text-[11px]">Video &amp; Deliverables</div>
                          <div className="font-semibold text-white mt-1">
                            {videoFile || project?.video_file ? 'Video Ready' : 'Missing Video'}
                            {documentFile || project?.srs_document_file ? ' • Docs' : ''}
                            {codeFile || project?.code_archive_file ? ' • ZIP' : ''}
                          </div>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                          <div className="text-slate-400 text-[11px]">Funding Applications</div>
                          <div className="font-semibold text-white mt-1">
                            {fundings.length} Application{fundings.length > 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
                      <h4 className="font-bold text-[#081226] uppercase tracking-wider text-[11px]">
                        Included Funding Entries Summary
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {fundings.map((f, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 space-y-1"
                          >
                            <div className="font-semibold text-[#081226] truncate">
                              {idx + 1}. {f.organization_name}
                            </div>
                            <div className="font-mono text-[11px] text-[#1D63FF] truncate">
                              {f.application_url}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {f.screenshotFile
                                ? `Proof: ${f.screenshotFile.name}`
                                : f.screenshot_url
                                  ? 'Proof screenshot ready'
                                  : 'Missing screenshot'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Step Navigation Footer */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-5">
              {activeStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => Math.max(1, prev - 1))}
                  className="btn-outline w-full sm:w-auto px-5 py-2.5 text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Previous Step</span>
                </button>
              ) : (
                <div />
              )}

              {activeStep < 5 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="btn-electric w-full sm:w-auto px-6 py-2.5 text-xs"
                >
                  <span>Continue to {WORKSPACE_STEPS[activeStep]?.title}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-electric w-full sm:w-auto px-7 py-3 text-sm"
                >
                  <span>
                    {submitting
                      ? 'Uploading & Saving Submission...'
                      : project
                        ? 'Save & Update Project'
                        : 'Submit Semester Project'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
