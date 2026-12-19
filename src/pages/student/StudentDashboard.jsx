import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Edit3,
  Plus,
  Trash2,
  Download,
  ExternalLink,
  CheckCircle2,
  Clock,
  MessageSquare,
  PlayCircle,
  Image as ImageIcon,
  FileText,
  FileArchive,
  Award,
  Upload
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
  downloadProjectFile,
  resolveImageUrl
} from '../../services/api';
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

const createEmptyFundingRow = () => ({
  organization_name: '',
  application_url: '',
  screenshot_url: '',
  screenshotFile: null,
});

const getReviewBadgeClass = (status) => {
  const s = (status || 'Submitted').toLowerCase();
  if (s === 'comments') {
    return 'bg-blue-50 text-blue-700 border-blue-200';
  }
  if (s === 'in-review' || s === 'under review') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
};

export const StudentDashboard = () => {
  const { user } = useAuth();

  // My Project State
  const [project, setProject] = useState(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  // Form State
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

  // Media Uploads
  const [workingImageFile, setWorkingImageFile] = useState(null);
  const [workingImageUrl, setWorkingImageUrl] = useState('');
  const [carouselFiles, setCarouselFiles] = useState({ ...EMPTY_CAROUSEL_FILES });
  const [carouselUrls, setCarouselUrls] = useState({ ...EMPTY_CAROUSEL_URLS });

  const [documentFile, setDocumentFile] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoDuration, setVideoDuration] = useState(null);
  const [videoCheckError, setVideoCheckError] = useState('');
  const [codeFile, setCodeFile] = useState(null);

  // Dynamic Funding Entries (1 to 5; preserves existing entries!)
  const [fundings, setFundings] = useState([createEmptyFundingRow()]);

  // Categories
  const [categories, setCategories] = useState([]);

  // UI Feedback
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadInitialData = async () => {
    try {
      const [projRes, catRes] = await Promise.all([
        getMySingleProject(),
        getCategories(),
      ]);

      const myProj = projRes.data;
      setProject(myProj);
      setCategories(catRes.data || []);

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

  // Team member handlers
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

  // Funding handlers (up to 5)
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

  // Batch upload helper for 5 carousel images
  const handleBatchCarouselSelect = (e) => {
    const files = Array.from(e.target.files || []).slice(0, 5);
    if (files.length === 0) return;

    setCarouselFiles((prev) => {
      const next = { ...prev };
      files.forEach((f, idx) => {
        const key = CAROUSEL_SLOTS[idx]?.slot;
        if (key) next[key] = f;
      });
      return next;
    });
  };

  // Video duration check (Target 2-3 min; enforce min 90s so 1.5-3 min videos are accepted cleanly)
  const handleVideoSelect = (e) => {
    const file = e.target.files[0] || null;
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
        e.target.value = '';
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
      e.target.value = '';
    };

    videoEl.src = objectUrl;
  };

  // Form Submit
  const handleSubmitProject = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.project_title.trim()) {
      setError('Project title is required.');
      return;
    }
    if (!formData.short_description.trim()) {
      setError('Project abstract is required.');
      return;
    }
    if (!formData.problem_statement.trim()) {
      setError('Problem statement is required.');
      return;
    }
    if (!formData.objectives.trim()) {
      setError('Objectives are required.');
      return;
    }

    const rollRegex = /^\d{4}-[A-Za-z]{2,5}-[A-Za-z]{2,5}-\d{2,5}$/;
    for (let i = 0; i < formData.members.length; i++) {
      const m = formData.members[i];
      if (!m.student_name.trim()) {
        setError(`Team member #${i + 1} name is required.`);
        return;
      }
      if (!rollRegex.test(m.student_id_number.trim())) {
        setError(`Team member #${i + 1} roll number (${m.student_id_number}) must follow YYYY-DEGREE-MAJOR-ROLL.`);
        return;
      }
    }

    // Require 1 Project Working Picture
    if (!workingImageUrl && !workingImageFile) {
      setError('Please upload 1 Project Working Picture showing your application in action.');
      return;
    }

    // Require all 5 Carousel Images
    const missingSlides = CAROUSEL_SLOTS.filter((s) => !carouselUrls[s.slot] && !carouselFiles[s.slot]);
    if (missingSlides.length > 0) {
      setError(`Please upload all 5 Carousel Images. Missing: ${missingSlides.map((s) => s.label).join(', ')}.`);
      return;
    }

    // Video check
    if (videoCheckError) {
      setError(videoCheckError);
      return;
    }
    if (!project?.video_file && !videoFile) {
      setError('Please upload a 2–3 minute explanatory video.');
      return;
    }

    // Validate Funding Entries
    for (let i = 0; i < fundings.length; i++) {
      const f = fundings[i];
      if (!f.organization_name.trim()) {
        setError(`Funding #${i + 1}: Organization / grant name is required.`);
        return;
      }
      if (!/^https?:\/\/.+/i.test(f.application_url.trim())) {
        setError(`Funding #${i + 1}: Application link must start with http:// or https://.`);
        return;
      }
      if (!f.screenshot_url && !f.screenshotFile) {
        setError(`Funding #${i + 1}: Proof screenshot is required.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      // 1. Upload Working Picture if newly selected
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

      // 2. Upload 5 Carousel Images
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

      // 3. Upload Funding Screenshots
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
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to submit project. Please verify all inputs.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProject) {
    return (
      <div className="bento-card p-12 text-center text-xs font-mono text-slate-500">
        Loading student workspace...
      </div>
    );
  }

  const studentProfile = user?.student_profile;

  return (
    <div className="space-y-6">
      {/* Top Studio Header */}
      <div className="bento-card p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-950">
            Student Project Workspace
          </h1>
          <p className="text-xs text-slate-500">
            <span className="font-semibold text-slate-900">{user?.name}</span> &bull;{' '}
            <span className="font-mono">{studentProfile?.student_id || 'Student ID'}</span> &bull;{' '}
            Section <span className="font-semibold text-slate-900">{studentProfile?.section || '5A'}</span>
            {studentProfile?.cgpa !== null && studentProfile?.cgpa !== undefined && (
              <> &bull; CGPA <span className="font-mono font-semibold text-slate-900">{Number(studentProfile.cgpa).toFixed(2)}</span></>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/" className="btn-secondary px-3.5 py-2 text-xs">
            <Compass className="w-3.5 h-3.5 text-slate-500" />
            <span>View Public Directory</span>
          </Link>

          {project && !isEditing && !project.is_locked && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Project</span>
            </button>
          )}
        </div>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium shadow-2xs">
          {error}
        </div>
      )}
      {success && (
        <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium shadow-2xs">
          {success}
        </div>
      )}

      {/* STATE A: View Existing Project */}
      {project && !isEditing ? (
        <div className="bento-card p-6 sm:p-8 space-y-7">
          {/* Header Row with Status */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-5 gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-slate-500">
                  {project.submission_code}
                </span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-slate-600 font-medium">{project.academic_session}</span>
                <span className="text-slate-300">&bull;</span>
                <span className="bg-slate-100 px-2.5 py-0.5 rounded-full text-slate-700 font-medium">
                  {project.category?.name || 'BS CS'}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 mt-1.5">
                {project.project_title}
              </h2>
            </div>

            <div className="flex items-center gap-2.5 flex-shrink-0">
              <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border ${getReviewBadgeClass(project.review?.review_status)}`}>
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

          {/* Admin Comments Box */}
          {project.review?.teacher_comments && (
            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 p-4 sm:p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-950 uppercase tracking-wider">
                <MessageSquare className="w-4 h-4 text-blue-700" />
                <span>Admin Review Comments</span>
              </div>
              <p className="text-sm text-blue-950/90 leading-relaxed whitespace-pre-line">
                {project.review.teacher_comments}
              </p>
            </div>
          )}

          {/* Evaluation Result (50-Mark Rubric) */}
          {project.evaluation && (
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/70 pb-3">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-700" />
                  <span className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                    Final Evaluation Result
                  </span>
                </div>
                <span className="text-sm font-extrabold text-emerald-950 font-mono">
                  {project.evaluation.total_marks} / 50 Marks ({project.evaluation.percentage?.toFixed(1)}%) &bull; Grade: {project.evaluation.overall_grade}
                </span>
              </div>

              {project.evaluation.scores && project.evaluation.scores.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {project.evaluation.scores.map((sc) => (
                    <div key={sc.criteria_id} className="bg-white/90 border border-emerald-200/70 rounded-xl p-3">
                      <span className="text-[11px] font-semibold text-slate-600 block truncate">
                        {sc.criteria_name}
                      </span>
                      <span className="text-sm font-bold font-mono text-slate-950 mt-0.5 block">
                        {sc.obtained_marks} / {sc.maximum_marks}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-emerald-950/90 leading-relaxed">
                <span className="font-semibold">Evaluator Remarks:</span> {project.evaluation.overall_feedback || 'No written comments.'}
              </p>
            </div>
          )}

          {/* Visual Showcase: 5 Carousel Images & Explanatory Video */}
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
              {/* Working Project Picture (1 image) */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  Project Working Picture
                </h3>
                {project.working_image_url ? (
                  <a
                    href={resolveImageUrl(project.working_image_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border border-slate-200/90 rounded-2xl overflow-hidden bg-slate-50 h-44 hover:border-slate-300 transition-colors"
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

              {/* Explanatory Video */}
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

          {/* Abstract, Problem Statement, Objectives */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100 pt-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1">Abstract</h3>
                <p className="text-sm text-slate-800 leading-relaxed">{project.short_description}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1">Problem Statement</h3>
                <p className="text-sm text-slate-800 leading-relaxed">{project.problem_statement}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-1">Objectives</h3>
                <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">{project.objectives}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-2">Tools &amp; Technologies</h3>
                <div className="flex flex-wrap gap-1.5">
                  {project.technologies?.map((tech, idx) => (
                    <span key={idx} className="border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 rounded-lg">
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

          {/* Team Members */}
          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-2.5">Team Members (Max 3)</h3>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
              <div className="p-3.5 bg-slate-50/80 flex justify-between items-center text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{user?.name}</span>
                  <span className="text-slate-500 font-mono ml-2">({studentProfile?.student_id || 'Student ID'})</span>
                </div>
                <span className="bg-slate-900 text-white font-semibold px-2.5 py-0.5 rounded-full text-[10px]">Leader</span>
              </div>
              {(project.team_members || [])
                .filter((m) => m.member_role !== 'Leader')
                .map((member, idx) => (
                  <div key={idx} className="p-3.5 bg-white flex justify-between items-center text-xs">
                    <div>
                      <span className="font-semibold text-slate-900">{member.student_name}</span>
                      <span className="text-slate-500 font-mono ml-2">({member.student_id_number})</span>
                      {member.student_email && (
                        <span className="text-slate-400 font-mono ml-2">&bull; {member.student_email}</span>
                      )}
                    </div>
                    <span className="text-slate-500 text-[11px] font-medium">Member</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Funding Applications */}
          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-3">
              Funding Applications ({project.project_fundings?.length || 0})
            </h3>
            {project.project_fundings && project.project_fundings.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {project.project_fundings.map((f, idx) => (
                  <div key={f.id || idx} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-2 text-xs">
                    <div className="font-semibold text-slate-900">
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

          {/* Attached Files */}
          <div className="border-t border-slate-100 pt-6">
            <h3 className="text-xs font-semibold uppercase text-slate-500 tracking-wider mb-3">Submitted Deliverables</h3>
            <div className="flex flex-wrap gap-3">
              {project.srs_document_file ? (
                <button
                  type="button"
                  onClick={() => downloadProjectFile(project.srs_document_file.id, project.srs_document_file.original_filename || `${project.submission_code}_Documentation.pdf`)}
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Download Documentation</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">No Documentation attached</span>
              )}

              {project.video_file ? (
                <button
                  type="button"
                  onClick={() => downloadProjectFile(project.video_file.id, project.video_file.original_filename || `${project.submission_code}_Video.mp4`)}
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Download Explanatory Video</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">No Video attached</span>
              )}

              {project.code_archive_file ? (
                <button
                  type="button"
                  onClick={() => downloadProjectFile(project.code_archive_file.id, `${project.submission_code}_Code.zip`)}
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  <FileArchive className="w-3.5 h-3.5 text-slate-500" />
                  <span>Download Code ZIP</span>
                </button>
              ) : (
                <span className="text-xs text-slate-400 border border-dashed border-slate-200 px-3 py-2 rounded-xl">No Code ZIP attached</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* STATE B: Create / Edit Project Submission Form */
        <div className="bento-card p-6 sm:p-8">
          <div className="flex justify-between items-center border-b border-slate-100 pb-5 mb-6">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
                {project ? 'Edit Project Submission' : 'Submit Semester Project'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                BS Computer Science (5th Semester) &bull; Upload 1 working picture, 5 carousel images, 2&ndash;3 min video, documentation, source ZIP, and funding details.
              </p>
            </div>

            {project && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="btn-secondary px-3.5 py-1.5 text-xs"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitProject} className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Project Title *
              </label>
              <input
                type="text"
                value={formData.project_title}
                onChange={(e) => setFormData({ ...formData, project_title: e.target.value })}
                placeholder="e.g. Autonomous Edge AI Surveillance & Anomaly Detection"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              />
            </div>

            {/* Category & Session */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Domain Category *
                </label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Academic Session *
                </label>
                <select
                  value={formData.academic_session}
                  onChange={(e) => setFormData({ ...formData, academic_session: e.target.value })}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
                >
                  <option value="Fall 2026">Fall 2026</option>
                  <option value="Spring 2026">Spring 2026</option>
                  <option value="Fall 2025">Fall 2025</option>
                </select>
              </div>
            </div>

            {/* 1. Project Working Picture (ONLY ONE IMAGE) */}
            <div className="border border-slate-200/90 rounded-2xl p-5 bg-slate-50/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Project Working Picture (1 Image) *</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload one clear screenshot or photo showing your working project for evaluation.
                  </p>
                </div>
                <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  workingImageFile
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : workingImageUrl
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {workingImageFile ? 'New Selected' : workingImageUrl ? 'Uploaded' : 'Required'}
                </span>
              </div>

              {(workingImageFile || workingImageUrl) && (
                <div className="h-44 w-full max-w-md rounded-xl overflow-hidden border border-slate-200 bg-white">
                  <img
                    src={workingImageFile ? URL.createObjectURL(workingImageFile) : resolveImageUrl(workingImageUrl)}
                    alt="Project Working Picture preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setWorkingImageFile(e.target.files[0] || null)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50"
              />
            </div>

            {/* 2. 5 Carousel Images */}
            <div className="border border-slate-200/90 rounded-2xl p-5 bg-slate-50/60 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider">
                    5 Carousel Images (Shown on Public Directory) *
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select all 5 images at once or upload them individually for slides 1&ndash;5.
                  </p>
                </div>

                <label className="btn-secondary px-3 py-1.5 text-xs cursor-pointer flex-shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Select 5 Images at Once</span>
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleBatchCarouselSelect}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {CAROUSEL_SLOTS.map((slotDef, idx) => {
                  const existingUrl = carouselUrls[slotDef.slot];
                  const selectedFile = carouselFiles[slotDef.slot];
                  const previewSrc = selectedFile
                    ? URL.createObjectURL(selectedFile)
                    : existingUrl
                      ? resolveImageUrl(existingUrl)
                      : null;

                  return (
                    <div key={slotDef.slot} className="border border-slate-200 rounded-xl p-3 bg-white space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-slate-800">Slide {idx + 1} *</span>
                        <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${
                          selectedFile
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : existingUrl
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {selectedFile ? 'New' : existingUrl ? 'Saved' : 'Req'}
                        </span>
                      </div>

                      {previewSrc ? (
                        <div className="h-24 w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                          <img src={previewSrc} alt={`Slide ${idx + 1}`} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="h-24 w-full rounded-lg border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">
                          No Image
                        </div>
                      )}

                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => {
                          const file = e.target.files[0] || null;
                          setCarouselFiles((prev) => ({ ...prev, [slotDef.slot]: file }));
                        }}
                        className="w-full text-[10px] text-slate-600 file:mr-1.5 file:py-1 file:px-2 file:rounded-md file:border file:border-slate-200 file:text-[10px] file:bg-slate-50"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Abstract, Problem Statement, Objectives */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Abstract / Short Summary *
              </label>
              <textarea
                rows={3}
                value={formData.short_description}
                onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                placeholder="Brief 2-3 sentence overview of the project objectives and implementation."
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Problem Statement *
              </label>
              <textarea
                rows={3}
                value={formData.problem_statement}
                onChange={(e) => setFormData({ ...formData, problem_statement: e.target.value })}
                placeholder="Describe the exact problem or challenge this project addresses."
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Objectives *
              </label>
              <textarea
                rows={3}
                value={formData.objectives}
                onChange={(e) => setFormData({ ...formData, objectives: e.target.value })}
                placeholder="1. Design system architecture&#10;2. Implement core features"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tools &amp; Technologies (Comma-separated)
              </label>
              <input
                type="text"
                value={formData.custom_technologies}
                onChange={(e) => setFormData({ ...formData, custom_technologies: e.target.value })}
                placeholder="e.g. React, PHP, MySQL, Tailwind CSS, Python"
                className="w-full px-3.5 py-2.5 bg-slate-50/60 focus:bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
              />
            </div>

            {/* Team Members */}
            <div className="border border-slate-200/90 rounded-2xl p-5 bg-slate-50/60">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider">
                    Team Members (Max 3 Students Total)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Lead: <span className="font-semibold text-slate-800">{user?.name}</span> ({studentProfile?.student_id || 'Your ID'})
                  </p>
                </div>

                {formData.members.length < 2 && (
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Member</span>
                  </button>
                )}
              </div>

              {formData.members.map((member, index) => (
                <div key={index} className="border border-slate-200 rounded-xl p-3.5 bg-white mb-2.5 space-y-2 shadow-2xs">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-700">Team Member #{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(index)}
                      className="text-xs text-rose-600 hover:text-rose-700 font-medium"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">Name *</label>
                      <input
                        type="text"
                        value={member.student_name}
                        onChange={(e) => handleMemberChange(index, 'student_name', e.target.value)}
                        placeholder="Student Name"
                        required
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">Roll No (Year first) *</label>
                      <input
                        type="text"
                        value={member.student_id_number}
                        onChange={(e) => handleMemberChange(index, 'student_id_number', e.target.value)}
                        placeholder="2024-BS-CS-011"
                        required
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">Institutional Email</label>
                      <input
                        type="email"
                        value={member.student_email}
                        onChange={(e) => handleMemberChange(index, 'student_email', e.target.value)}
                        placeholder="student@tuf.edu.pk"
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Funding Applications (Name, Link, Screenshot — preserves existing, allows 1-5) */}
            <div className="border border-slate-200/90 rounded-2xl p-5 bg-slate-50/60 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider">
                    Funding Applications (Name, Link &amp; Screenshot) *
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add each funding program/grant where you applied along with its URL and proof screenshot (up to 5).
                  </p>
                </div>
                {fundings.length < 5 && (
                  <button
                    type="button"
                    onClick={handleAddFunding}
                    className="btn-secondary px-3 py-1.5 text-xs flex-shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Funding ({fundings.length}/5)</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {fundings.map((f, index) => {
                  const previewSrc = f.screenshotFile
                    ? URL.createObjectURL(f.screenshotFile)
                    : f.screenshot_url
                      ? resolveImageUrl(f.screenshot_url)
                      : null;

                  return (
                    <div key={index} className="border border-slate-200 rounded-xl p-4 bg-white space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          Funding #{index + 1} *
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            f.screenshotFile
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : f.screenshot_url
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {f.screenshotFile ? 'New Screenshot' : f.screenshot_url ? 'Screenshot Saved' : 'Screenshot Req'}
                          </span>
                          {fundings.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveFunding(index)}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded-md"
                              title="Remove funding entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Funding Name *
                          </label>
                          <input
                            type="text"
                            value={f.organization_name}
                            onChange={(e) => handleFundingChange(index, 'organization_name', e.target.value)}
                            placeholder="e.g. Ignite Tech Fund"
                            required
                            className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Application Link (URL) *
                          </label>
                          <input
                            type="url"
                            value={f.application_url}
                            onChange={(e) => handleFundingChange(index, 'application_url', e.target.value)}
                            placeholder="https://..."
                            required
                            className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Proof Screenshot *
                          </label>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => {
                              const file = e.target.files[0] || null;
                              handleFundingChange(index, 'screenshotFile', file);
                            }}
                            className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 file:mr-2 file:py-0.5 file:px-2 file:rounded file:border file:border-slate-200 file:text-[11px] file:bg-white"
                          />
                          {previewSrc && (
                            <div className="mt-2 h-16 w-full rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                              <img
                                src={previewSrc}
                                alt={`Funding #${index + 1} preview`}
                                className="w-full h-full object-contain"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Deliverables: Documentation, 2-3 Min Explanatory Video, Source Code ZIP */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-slate-200/90 rounded-2xl p-5 bg-slate-50/60">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Project Documentation (.pdf, .docx) {project?.srs_document_file ? '(Optional to replace)' : ''}
                </label>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={(e) => setDocumentFile(e.target.files[0] || null)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50"
                />
                {!documentFile && project?.srs_document_file && (
                  <p className="text-[11px] text-emerald-700 font-medium mt-1 truncate">
                    Saved: {project.srs_document_file.original_filename}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Explanatory Video (2&ndash;3 min) * {project?.video_file ? '(Optional to replace)' : ''}
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  onChange={handleVideoSelect}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50"
                />
                {videoDuration !== null && (
                  <p className="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Duration: {Math.floor(videoDuration / 60)}m {videoDuration % 60}s (target: 2&ndash;3 min)</span>
                  </p>
                )}
                {videoCheckError && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{videoCheckError}</p>
                )}
                {!videoFile && project?.video_file && (
                  <p className="text-[11px] text-emerald-700 font-medium mt-1 truncate">
                    Saved: {project.video_file.original_filename}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Source Code Archive (.zip) {project?.code_archive_file ? '(Optional to replace)' : ''}
                </label>
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => setCodeFile(e.target.files[0] || null)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-slate-50"
                />
                {!codeFile && project?.code_archive_file && (
                  <p className="text-[11px] text-emerald-700 font-medium mt-1 truncate">
                    Saved: {project.code_archive_file.original_filename}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-3 text-sm"
              >
                {submitting ? 'Uploading & Saving Project...' : (project ? 'Save Project Changes' : 'Submit Project')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
