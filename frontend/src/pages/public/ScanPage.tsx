import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
} from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  Globe,
  Info,
  Loader2,
  Mail,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  ServerCrash,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/watermelon/accordion';
import { TextField } from '@/components/forms/FormFields';
import { ScanningOverlay } from '@/components/scanner/ScanningOverlay';
import { WorkspaceAreasPanel } from '@/components/scanner/WorkspaceAreasPanel';
import { useAnalysisContext } from '@/context/AnalysisContext';
import { useAuth } from '@/context/AuthContext';
import {
  analyzeJobOpportunity,
  fetchAnalysisResultById,
  getSampleJobPresets,
} from '@/services/job.service';
import {
  type ApiErrorCategory,
  ApiRequestError,
  type BackendHealthDTO,
  checkBackendHealthViaApi,
  extractJobFromTextViaApi,
  extractJobFromUrlViaApi,
  USE_MOCK,
} from '@/services/api';
import type { AnalysisResult } from '@/types/analysis.types';
import type {
  CommunicationChannelOption,
  FeeQuestionAnswer,
  GuaranteedEmploymentOption,
  IdentityDocQuestionAnswer,
  InterviewConductedOption,
  JobDraftPayload,
  JobDraftRecord,
  JobScanInput,
  SalaryPeriodOption,
  SubmissionMode,
  TextExtractResponse,
  UrlExtractResponse,
  WorkModeOption,
} from '@/types/job.types';

function createEmptyForm(): JobScanInput {
  return {
    jobTitle: '',
    companyName: '',
    jobDescription: '',
    jobUrl: '',
    recruiterName: '',
    recruiterEmail: '',
    recruiterPhone: '',
    companyWebsite: '',
    salaryOffered: '',
    askedForFee: 'unknown',
    identityDocsRequested: 'unknown',
    communicationChannel: 'unknown',
    interviewConducted: 'unknown',
    guaranteedEmployment: 'unknown',
    submissionMode: 'paste',
    industry: '',
    location: '',
    workMode: '',
    employmentType: '',
    salaryPeriod: '',
    workingHoursPerWeek: '',
    experienceRequired: '',
    requiredSkills: '',
    educationRequired: '',
    companySize: '',
    benefits: '',
  };
}

function getGuestDraftKey(userId: string | null): string {
  return userId
    ? `jobsentinel_temp_draft_fallback_${userId}`
    : 'jobsentinel_guest_draft_v1';
}

function toDraftPayload(
  form: JobScanInput,
  mode: SubmissionMode,
  extractedFields: Set<keyof JobScanInput>,
  rescanTargetId: string | null
): JobDraftPayload {
  const hoursNum =
    form.workingHoursPerWeek !== undefined &&
    form.workingHoursPerWeek !== '' &&
    Number.isFinite(Number(form.workingHoursPerWeek)) &&
    Number(form.workingHoursPerWeek) >= 1
      ? Number(form.workingHoursPerWeek)
      : null;

  return {
    submission_mode: mode,
    job_title: form.jobTitle || '',
    company_name: form.companyName || '',
    job_description: form.jobDescription || '',
    job_url: form.jobUrl || '',
    location: form.location || '',
    employment_type: form.employmentType || '',
    salary_offered: form.salaryOffered || '',
    salary_period: form.salaryPeriod || '',
    working_hours_per_week: hoursNum,
    recruiter_name: form.recruiterName || '',
    recruiter_email: form.recruiterEmail || '',
    recruiter_phone: form.recruiterPhone || '',
    company_website: form.companyWebsite || '',
    industry: form.industry || '',
    work_mode: form.workMode || '',
    experience_required: form.experienceRequired || '',
    required_skills: form.requiredSkills || '',
    education_required: form.educationRequired || '',
    asked_for_fee: form.askedForFee || 'unknown',
    identity_docs_requested: form.identityDocsRequested || 'unknown',
    communication_channel: form.communicationChannel || 'unknown',
    interview_conducted: form.interviewConducted || 'unknown',
    guaranteed_employment: form.guaranteedEmployment || 'unknown',
    extracted_fields: Array.from(extractedFields),
    source_analysis_id: rescanTargetId,
  };
}

function draftRecordToForm(draft: Partial<JobDraftPayload>): JobScanInput {
  return {
    ...createEmptyForm(),
    submissionMode: draft.submission_mode === 'url' ? 'url' : 'paste',
    jobTitle: draft.job_title || '',
    companyName: draft.company_name || '',
    jobDescription: draft.job_description || '',
    jobUrl: draft.job_url || '',
    location: draft.location || '',
    employmentType: draft.employment_type || '',
    salaryOffered: draft.salary_offered || '',
    salaryPeriod: (draft.salary_period || '') as SalaryPeriodOption,
    workingHoursPerWeek:
      typeof draft.working_hours_per_week === 'number'
        ? draft.working_hours_per_week
        : '',
    recruiterName: draft.recruiter_name || '',
    recruiterEmail: draft.recruiter_email || '',
    recruiterPhone: draft.recruiter_phone || '',
    companyWebsite: draft.company_website || '',
    industry: draft.industry || '',
    workMode: (draft.work_mode || '') as WorkModeOption,
    experienceRequired: draft.experience_required || '',
    requiredSkills: draft.required_skills || '',
    educationRequired: draft.education_required || '',
    askedForFee: (draft.asked_for_fee || 'unknown') as FeeQuestionAnswer,
    identityDocsRequested: (draft.identity_docs_requested ||
      'unknown') as IdentityDocQuestionAnswer,
    communicationChannel: (draft.communication_channel ||
      'unknown') as CommunicationChannelOption,
    interviewConducted: (draft.interview_conducted ||
      'unknown') as InterviewConductedOption,
    guaranteedEmployment: (draft.guaranteed_employment ||
      'unknown') as GuaranteedEmploymentOption,
  };
}

function hasDraftMeaningfulContent(form: JobScanInput): boolean {
  return Boolean(
    form.jobTitle.trim() ||
      form.companyName.trim() ||
      form.jobDescription.trim() ||
      form.jobUrl?.trim() ||
      form.recruiterEmail?.trim() ||
      form.salaryOffered?.trim()
  );
}

function isValidHttpOrDomain(value?: string): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return true;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

function ExtractedIndicator({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#0F766E]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0F766E] dark:bg-[#0F766E]/20 dark:text-[#2DD4BF]">
      <Sparkles className="w-2.5 h-2.5" />
      Extracted from description
    </span>
  );
}

export function ScanPage({ variant = 'public' }: { variant?: 'public' | 'job_seeker' }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReduced = useReducedMotion();
  const { session } = useAuth();
  const {
    scans,
    drafts,
    isAuthenticatedWorkspace,
    recordScan,
    deleteScan,
    toggleSaveResult,
    isResultSaved,
    getScanById,
    saveDraft,
    removeDraft,
    savedIds,
  } = useAnalysisContext();

  const authUserId =
    session.isAuthenticated && session.userId ? session.userId : null;
  const presets = useMemo(() => getSampleJobPresets(), []);

  const [submissionMode, setSubmissionMode] = useState<SubmissionMode>('paste');
  const [form, setForm] = useState<JobScanInput>(createEmptyForm);
  const [extractedFields, setExtractedFields] = useState<Set<keyof JobScanInput>>(
    () => new Set()
  );
  const [errors, setErrors] = useState<Partial<Record<keyof JobScanInput, string>>>(
    {}
  );
  const [submitError, setSubmitError] = useState('');
  const [submitErrorCategory, setSubmitErrorCategory] =
    useState<ApiErrorCategory | null>(null);
  const [healthState, setHealthState] = useState<{
    checking: boolean;
    reachable: boolean;
    data: BackendHealthDTO | null;
    errorMessage: string;
  }>({
    checking: true,
    reachable: false,
    data: null,
    errorMessage: '',
  });

  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<
    'idle' | 'saving' | 'saved' | 'local'
  >('idle');
  const [lastSavedTime, setLastSavedTime] = useState('');
  const [restoredDraftBanner, setRestoredDraftBanner] = useState(false);

  const [rescanTargetId, setRescanTargetId] = useState<string | null>(null);
  const [rescanBannerTitle, setRescanBannerTitle] = useState('');
  const [rescanningItemId, setRescanningItemId] = useState<string | null>(null);

  const [isExtractingText, setIsExtractingText] = useState(false);
  const [extractionNote, setExtractionNote] = useState('');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [urlResult, setUrlResult] = useState<UrlExtractResponse | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);

  const submittingLockRef = useRef(false);
  const manuallyEditedFieldsRef = useRef<Set<keyof JobScanInput>>(new Set());
  const userTouchedFormRef = useRef(false);
  const initialDraftRestoredRef = useRef(false);
  const autoSaveTimerRef = useRef<number | null>(null);
  const lastSavedSignatureRef = useRef('');
  const activeDraftIdRef = useRef<string | null>(null);
  const autoExtractTimerRef = useRef<number | null>(null);
  const lastAutoExtractedTextRef = useRef('');

  const runHealthCheck = useCallback(async () => {
    setHealthState((prev) => ({ ...prev, checking: true }));
    const res = await checkBackendHealthViaApi();
    if (res.reachable) {
      setHealthState({
        checking: false,
        reachable: true,
        data: res.data,
        errorMessage: '',
      });
    } else {
      setHealthState({
        checking: false,
        reachable: false,
        data: null,
        errorMessage: res.error.message,
      });
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  useEffect(() => {
    activeDraftIdRef.current = activeDraftId;
  }, [activeDraftId]);

  const applyExtractionToForm = useCallback(
    (ext: TextExtractResponse, overwriteExisting = false) => {
      const nextExtracted = new Set<keyof JobScanInput>();
      setForm((prev) => {
        const next = { ...prev };
        const shouldSet = (
          key: keyof JobScanInput,
          val: string | number | null | undefined
        ): boolean => {
          if (val === undefined || val === null) return false;
          if (typeof val === 'string' && !val.trim()) return false;
          if (manuallyEditedFieldsRef.current.has(key) && !overwriteExisting) {
            return false;
          }
          const cur = prev[key];
          if (!overwriteExisting && cur !== undefined && cur !== '' && cur !== 'unknown') {
            return false;
          }
          return true;
        };

        if (shouldSet('jobTitle', ext.job_title)) {
          next.jobTitle = ext.job_title!;
          nextExtracted.add('jobTitle');
        }
        if (shouldSet('companyName', ext.company_name)) {
          next.companyName = ext.company_name!;
          nextExtracted.add('companyName');
        }
        if (shouldSet('salaryOffered', ext.salary_offered)) {
          next.salaryOffered = ext.salary_offered!;
          nextExtracted.add('salaryOffered');
        }
        if (shouldSet('salaryPeriod', ext.salary_period)) {
          next.salaryPeriod = (ext.salary_period || '') as SalaryPeriodOption;
          nextExtracted.add('salaryPeriod');
        }
        if (shouldSet('location', ext.location)) {
          next.location = ext.location!;
          nextExtracted.add('location');
        }
        if (shouldSet('workMode', ext.work_mode)) {
          next.workMode = (ext.work_mode || '') as WorkModeOption;
          nextExtracted.add('workMode');
        }
        if (shouldSet('employmentType', ext.employment_type)) {
          next.employmentType = ext.employment_type!;
          nextExtracted.add('employmentType');
        }
        if (shouldSet('recruiterName', ext.recruiter_name)) {
          next.recruiterName = ext.recruiter_name!;
          nextExtracted.add('recruiterName');
        }
        if (shouldSet('recruiterEmail', ext.recruiter_email)) {
          next.recruiterEmail = ext.recruiter_email!;
          nextExtracted.add('recruiterEmail');
        }
        if (shouldSet('recruiterPhone', ext.recruiter_phone)) {
          next.recruiterPhone = ext.recruiter_phone!;
          nextExtracted.add('recruiterPhone');
        }
        if (shouldSet('companyWebsite', ext.company_website)) {
          next.companyWebsite = ext.company_website!;
          nextExtracted.add('companyWebsite');
        }
        if (shouldSet('jobUrl', ext.job_url)) {
          next.jobUrl = ext.job_url!;
          nextExtracted.add('jobUrl');
        }
        if (shouldSet('experienceRequired', ext.experience_required)) {
          next.experienceRequired = ext.experience_required!;
          nextExtracted.add('experienceRequired');
        }
        if (shouldSet('educationRequired', ext.education_required)) {
          next.educationRequired = ext.education_required!;
          nextExtracted.add('educationRequired');
        }
        if (
          ext.required_skills &&
          ext.required_skills.length > 0 &&
          shouldSet('requiredSkills', ext.required_skills.join(', '))
        ) {
          next.requiredSkills = ext.required_skills.join(', ');
          nextExtracted.add('requiredSkills');
        }
        if (
          typeof ext.working_hours_per_week === 'number' &&
          !manuallyEditedFieldsRef.current.has('workingHoursPerWeek') &&
          (overwriteExisting || !prev.workingHoursPerWeek)
        ) {
          next.workingHoursPerWeek = ext.working_hours_per_week;
          nextExtracted.add('workingHoursPerWeek');
        }
        if (
          ext.asked_for_fee_hint === 'yes' &&
          !manuallyEditedFieldsRef.current.has('askedForFee') &&
          prev.askedForFee === 'unknown'
        ) {
          next.askedForFee = 'yes';
          nextExtracted.add('askedForFee');
        }
        if (
          ext.identity_docs_hint === 'yes' &&
          !manuallyEditedFieldsRef.current.has('identityDocsRequested') &&
          prev.identityDocsRequested === 'unknown'
        ) {
          next.identityDocsRequested = 'yes';
          nextExtracted.add('identityDocsRequested');
        }
        if (
          ext.communication_channel_hint &&
          !manuallyEditedFieldsRef.current.has('communicationChannel') &&
          (!prev.communicationChannel || prev.communicationChannel === 'unknown')
        ) {
          next.communicationChannel =
            ext.communication_channel_hint as CommunicationChannelOption;
          nextExtracted.add('communicationChannel');
        }
        if (
          ext.interview_conducted_hint &&
          !manuallyEditedFieldsRef.current.has('interviewConducted') &&
          prev.interviewConducted === 'unknown'
        ) {
          next.interviewConducted =
            ext.interview_conducted_hint as InterviewConductedOption;
          nextExtracted.add('interviewConducted');
        }
        if (
          ext.guaranteed_employment_hint === 'yes' &&
          !manuallyEditedFieldsRef.current.has('guaranteedEmployment') &&
          prev.guaranteedEmployment === 'unknown'
        ) {
          next.guaranteedEmployment = 'yes';
          nextExtracted.add('guaranteedEmployment');
        }
        return next;
      });

      if (nextExtracted.size > 0) {
        setExtractedFields((prev) => new Set([...prev, ...nextExtracted]));
      }
      setExtractionNote(ext.inference_note);
    },
    []
  );

  const runTextExtraction = useCallback(
    async (rawText: string, explicitTrigger = false) => {
      const trimmed = rawText.trim();
      if (trimmed.length < 20 || USE_MOCK) return;
      lastAutoExtractedTextRef.current = trimmed;
      setIsExtractingText(true);
      try {
        const extracted = await extractJobFromTextViaApi(trimmed);
        applyExtractionToForm(extracted, false);
        if (explicitTrigger) {
          if (extracted.extracted_fields.length > 0) {
            toast.success(
              `Extracted ${extracted.extracted_fields.length} detail(s) for review.`
            );
          } else {
            toast('No structured fields detected — you can fill optional fields manually.');
          }
        }
      } catch {
        if (explicitTrigger) {
          toast.error('Could not extract metadata from description.');
        }
      } finally {
        setIsExtractingText(false);
      }
    },
    [applyExtractionToForm]
  );

  // Restore draft / rescan from query parameters or latest backend draft
  const rescanParam = searchParams.get('rescan');
  const draftParam = searchParams.get('draft');

  useEffect(() => {
    if (!rescanParam) return;
    let active = true;

    const loadRescan = async () => {
      const localScan = getScanById(rescanParam);
      let resolved: AnalysisResult | null = localScan;
      if (
        !resolved ||
        (!resolved.input.jobDescription && !resolved.submittedInput?.jobDescription)
      ) {
        try {
          resolved = await fetchAnalysisResultById(rescanParam);
        } catch {
          resolved = localScan;
        }
      }
      if (!active || !resolved) return;

      const sourceFields = {
        ...createEmptyForm(),
        ...resolved.input,
        ...(resolved.submittedInput || {}),
      };
      manuallyEditedFieldsRef.current = new Set();
      userTouchedFormRef.current = true;
      initialDraftRestoredRef.current = true;
      setSubmissionMode(sourceFields.submissionMode === 'url' ? 'url' : 'paste');
      setForm(sourceFields);
      setActiveDraftId(null);
      setRescanTargetId(resolved.id);
      setRescanBannerTitle(resolved.input.jobTitle);
      setExtractedFields(new Set());
      setErrors({});
      setSubmitError('');
      setDraftStatus('idle');
    };

    loadRescan();
    return () => {
      active = false;
    };
  }, [rescanParam, getScanById]);

  const loadDraftIntoForm = useCallback((draft: JobDraftRecord, showBanner = true) => {
    const converted = draftRecordToForm(draft);
    const mode = draft.submission_mode === 'url' ? 'url' : 'paste';
    setSubmissionMode(mode);
    setForm(converted);
    setActiveDraftId(draft.draft_id);
    setRescanTargetId(draft.source_analysis_id || null);
    setRescanBannerTitle('');
    setExtractedFields(
      new Set((draft.extracted_fields || []) as Array<keyof JobScanInput>)
    );
    manuallyEditedFieldsRef.current = new Set();
    setDraftStatus('saved');
    setRestoredDraftBanner(showBanner);
    const sig = JSON.stringify(
      toDraftPayload(converted, mode, new Set(), draft.source_analysis_id || null)
    );
    lastSavedSignatureRef.current = sig;
  }, []);

  useEffect(() => {
    if (rescanParam) return;
    if (draftParam) {
      const target = drafts.find((d) => d.draft_id === draftParam);
      if (target) {
        initialDraftRestoredRef.current = true;
        loadDraftIntoForm(target, true);
        return;
      }
    }

    if (initialDraftRestoredRef.current || userTouchedFormRef.current) return;

    if (isAuthenticatedWorkspace && drafts.length > 0) {
      initialDraftRestoredRef.current = true;
      loadDraftIntoForm(drafts[0], true);
      return;
    }

    if (!isAuthenticatedWorkspace) {
      try {
        const raw = localStorage.getItem(getGuestDraftKey(authUserId));
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<JobDraftPayload>;
          const restored = draftRecordToForm(parsed);
          if (hasDraftMeaningfulContent(restored)) {
            initialDraftRestoredRef.current = true;
            setSubmissionMode(parsed.submission_mode === 'url' ? 'url' : 'paste');
            setForm(restored);
            setDraftStatus('local');
            setRestoredDraftBanner(true);
          }
        }
      } catch {
        // Ignore guest recovery parse failures
      }
    }
  }, [
    rescanParam,
    draftParam,
    drafts,
    isAuthenticatedWorkspace,
    authUserId,
    loadDraftIntoForm,
  ]);

  // Debounced automatic draft persistence
  const persistDraftNow = useCallback(
    async (
      currentForm: JobScanInput,
      mode: SubmissionMode,
      extracted: Set<keyof JobScanInput>
    ) => {
      if (!hasDraftMeaningfulContent(currentForm)) return;
      if (rescanTargetId) return;

      const payload = toDraftPayload(currentForm, mode, extracted, null);
      const signature = JSON.stringify(payload);
      if (signature === lastSavedSignatureRef.current) return;

      setDraftStatus('saving');

      try {
        localStorage.setItem(getGuestDraftKey(authUserId), JSON.stringify(payload));
      } catch {
        // Ignore local fallback errors
      }

      if (isAuthenticatedWorkspace && !USE_MOCK) {
        try {
          const saved = await saveDraft(activeDraftIdRef.current, payload);
          if (saved) {
            setActiveDraftId(saved.draft_id);
            activeDraftIdRef.current = saved.draft_id;
            lastSavedSignatureRef.current = signature;
            setDraftStatus('saved');
            setLastSavedTime(
              new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            );
            return;
          }
        } catch {
          // Graceful fallback to local draft indicator when offline
        }
      }

      lastSavedSignatureRef.current = signature;
      setDraftStatus('local');
      setLastSavedTime(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    },
    [authUserId, isAuthenticatedWorkspace, rescanTargetId, saveDraft]
  );

  useEffect(() => {
    if (!userTouchedFormRef.current) return;
    if (!hasDraftMeaningfulContent(form) || rescanTargetId) return;

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = window.setTimeout(() => {
      persistDraftNow(form, submissionMode, extractedFields);
    }, 850);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [form, submissionMode, extractedFields, rescanTargetId, persistDraftNow]);

  // Auto-extract metadata after short debounce when description text changes significantly
  useEffect(() => {
    if (!userTouchedFormRef.current || rescanTargetId) return;
    const trimmed = form.jobDescription.trim();
    if (trimmed.length < 60 || trimmed === lastAutoExtractedTextRef.current) return;

    if (autoExtractTimerRef.current) {
      window.clearTimeout(autoExtractTimerRef.current);
    }
    autoExtractTimerRef.current = window.setTimeout(() => {
      runTextExtraction(trimmed, false);
    }, 650);

    return () => {
      if (autoExtractTimerRef.current) {
        window.clearTimeout(autoExtractTimerRef.current);
      }
    };
  }, [form.jobDescription, rescanTargetId, runTextExtraction]);

  const updateField = <K extends keyof JobScanInput>(
    field: K,
    value: JobScanInput[K]
  ) => {
    userTouchedFormRef.current = true;
    manuallyEditedFieldsRef.current.add(field);
    setExtractedFields((prev) => {
      if (!prev.has(field)) return prev;
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
    setForm((prev) => ({ ...prev, [field]: value }));
    if (submitError) setSubmitError('');
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleDescriptionPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData?.getData('text') || '';
    if (pasted.trim().length >= 30) {
      window.setTimeout(() => {
        setForm((latest) => {
          runTextExtraction(latest.jobDescription);
          return latest;
        });
      }, 120);
    }
  };

  const handleFetchUrl = async () => {
    const candidate = (form.jobUrl || '').trim();
    if (!candidate || !isValidHttpOrDomain(candidate)) {
      setErrors((prev) => ({
        ...prev,
        jobUrl: 'Enter a valid public https:// job posting URL.',
      }));
      return;
    }
    setIsFetchingUrl(true);
    setUrlResult(null);
    setSubmitError('');

    try {
      const response = await extractJobFromUrlViaApi(candidate);
      setUrlResult(response);
      if (response.success) {
        userTouchedFormRef.current = true;
        if (response.raw_text) {
          setForm((prev) => ({
            ...prev,
            submissionMode: 'url',
            jobUrl: response.source_url || candidate,
            jobDescription: response.raw_text || prev.jobDescription,
          }));
        }
        if (response.extracted) {
          applyExtractionToForm(response.extracted, false);
        }
        toast.success('Retrieved public posting details. Review extracted fields below.');
      } else {
        toast.error(response.message);
      }
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : 'Could not retrieve details from that URL.';
      setUrlResult({
        success: false,
        status: 'unreachable',
        source_url: candidate,
        message: msg,
      });
      toast.error(msg);
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleSelectSample = (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;
    userTouchedFormRef.current = true;
    manuallyEditedFieldsRef.current = new Set();
    setSubmissionMode('paste');
    setForm({
      ...createEmptyForm(),
      ...preset.data,
      submissionMode: 'paste',
    });
    setExtractedFields(new Set());
    setUrlResult(null);
    setRescanTargetId(null);
    setRescanBannerTitle('');
    setRestoredDraftBanner(false);
    setErrors({});
    setSubmitError('');
    toast.success(`Loaded sample: ${preset.badgeText}`);
  };

  const handleStartFresh = () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    setForm(createEmptyForm());
    setSubmissionMode('paste');
    setActiveDraftId(null);
    activeDraftIdRef.current = null;
    setRescanTargetId(null);
    setRescanBannerTitle('');
    setExtractedFields(new Set());
    manuallyEditedFieldsRef.current = new Set();
    userTouchedFormRef.current = false;
    setRestoredDraftBanner(false);
    setExtractionNote('');
    setUrlResult(null);
    setErrors({});
    setSubmitError('');
    setDraftStatus('idle');
    lastSavedSignatureRef.current = '';
    lastAutoExtractedTextRef.current = '';
    try {
      localStorage.removeItem(getGuestDraftKey(authUserId));
    } catch {
      // Ignore
    }
    if (searchParams.has('rescan') || searchParams.has('draft')) {
      setSearchParams({}, { replace: true });
    }
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof JobScanInput, string>> = {};
    if (form.jobTitle.trim().length < 2) {
      next.jobTitle = 'Please enter a valid job title (at least 2 characters).';
    }
    if (form.jobDescription.trim().length < 10) {
      next.jobDescription =
        'Please paste the complete job description (at least 10 characters) for AI and pattern inspection.';
    }
    if (
      form.recruiterEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.recruiterEmail.trim())
    ) {
      next.recruiterEmail = 'Enter a valid email address or leave blank.';
    }
    if (!isValidHttpOrDomain(form.jobUrl)) {
      next.jobUrl = 'Enter a valid http(s) URL (for example, https://company.com/jobs/1).';
    }
    if (!isValidHttpOrDomain(form.companyWebsite)) {
      next.companyWebsite =
        'Enter a valid http(s) domain or URL (for example, https://company.com).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingLockRef.current) return;
    if (!validate()) {
      toast.error('Please review the highlighted fields before analysing.');
      return;
    }

    submittingLockRef.current = true;
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }
    setSubmitError('');
    setIsScanning(true);
    setScanStage(0);

    try {
      const submissionInput: JobScanInput = {
        ...form,
        submissionMode,
        parentAnalysisId: rescanTargetId || undefined,
        sourceDraftId: activeDraftId || undefined,
      };

      const result = await analyzeJobOpportunity(
        submissionInput,
        setScanStage,
        rescanTargetId
      );
      recordScan(result);

      if (activeDraftIdRef.current && isAuthenticatedWorkspace && !USE_MOCK) {
        await removeDraft(activeDraftIdRef.current).catch(() => {});
        setActiveDraftId(null);
      }
      try {
        localStorage.removeItem(getGuestDraftKey(authUserId));
      } catch {
        // Ignore
      }

      toast.success(
        rescanTargetId
          ? 'Re-scan complete. Created a new analysis preserving the original record.'
          : 'Analysis complete.'
      );
      const targetPath =
        variant === 'job_seeker'
          ? `/job-seeker/analysis/${result.id}`
          : `/analysis/${result.id}`;
      navigate(targetPath);
    } catch (err) {
      setIsScanning(false);
      if (err instanceof ApiRequestError) {
        setSubmitError(err.message);
        setSubmitErrorCategory(err.errorCategory);
        toast.error(err.message);
      } else {
        const msg = 'Unexpected backend failure while running verification. Please try again.';
        setSubmitError(msg);
        setSubmitErrorCategory('unexpected_backend_error');
        toast.error(msg);
      }
    } finally {
      submittingLockRef.current = false;
    }
  };

  const resolveFullInputForScan = async (
    scan: AnalysisResult
  ): Promise<JobScanInput | null> => {
    let resolved = scan;
    if (
      !resolved.input.jobDescription &&
      !resolved.submittedInput?.jobDescription &&
      !USE_MOCK
    ) {
      try {
        const fetched = await fetchAnalysisResultById(scan.id);
        if (fetched) resolved = fetched;
      } catch {
        // Keep available data
      }
    }
    const merged: JobScanInput = {
      ...createEmptyForm(),
      ...resolved.input,
      ...(resolved.submittedInput || {}),
    };
    return merged;
  };

  const handleEditRescan = async (scan: AnalysisResult) => {
    const merged = await resolveFullInputForScan(scan);
    if (!merged) return;
    userTouchedFormRef.current = true;
    manuallyEditedFieldsRef.current = new Set();
    setSubmissionMode(merged.submissionMode === 'url' ? 'url' : 'paste');
    setForm(merged);
    setActiveDraftId(null);
    setRescanTargetId(scan.id);
    setRescanBannerTitle(merged.jobTitle);
    setExtractedFields(new Set());
    setRestoredDraftBanner(false);
    setErrors({});
    setSubmitError('');
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    toast('Loaded previous opportunity into form for editing and re-scan.');
  };

  const handleScanAgain = async (scan: AnalysisResult) => {
    if (submittingLockRef.current || rescanningItemId) return;
    const merged = await resolveFullInputForScan(scan);
    if (!merged || merged.jobDescription.trim().length < 10) {
      await handleEditRescan(scan);
      toast('Add the full job description to run a fresh re-scan.');
      return;
    }

    submittingLockRef.current = true;
    setRescanningItemId(scan.id);
    setIsScanning(true);
    setScanStage(0);
    try {
      const nextResult = await analyzeJobOpportunity(merged, setScanStage, scan.id);
      recordScan(nextResult);
      toast.success('Scan Again completed. Original scan history preserved.');
      navigate(
        variant === 'job_seeker'
          ? `/job-seeker/analysis/${nextResult.id}`
          : `/analysis/${nextResult.id}`
      );
    } catch (err) {
      setIsScanning(false);
      toast.error(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to re-scan this job right now.'
      );
    } finally {
      submittingLockRef.current = false;
      setRescanningItemId(null);
    }
  };

  const content = (
    <div
      className={
        variant === 'job_seeker'
          ? 'space-y-8'
          : 'site-container py-10 sm:py-14 space-y-10'
      }
    >
      {/* Clean Page Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/20 bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB] dark:bg-[#1E3A8A]/25 dark:text-[#60A5FA]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Recruitment Verification Intake
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Submit a Job for Verification
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Add a job opportunity to check its authenticity before you apply.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Auto-Save Status Indicator */}
          {draftStatus !== 'idle' && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              {draftStatus === 'saving' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                  Saving...
                </>
              ) : draftStatus === 'saved' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E]" />
                  Draft saved{lastSavedTime ? ` (${lastSavedTime})` : ''}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#64748B]" />
                  Local draft recovery
                </>
              )}
            </span>
          )}

          {/* Compact Sample Action */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                Try a sample job
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel>Populate Form with a Sample</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {presets.map((preset) => (
                <DropdownMenuItem
                  key={preset.id}
                  onSelect={() => handleSelectSample(preset.id)}
                  className="flex flex-col items-start gap-0.5 py-2"
                >
                  <span className="font-semibold text-[var(--text-primary)]">
                    {preset.badgeText}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                    {preset.data.jobTitle}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {(hasDraftMeaningfulContent(form) || rescanTargetId || activeDraftId) && (
            <Button type="button" variant="ghost" size="sm" onClick={handleStartFresh}>
              <RotateCcw className="w-3.5 h-3.5" />
              Start Fresh
            </Button>
          )}
        </div>
      </div>

      {/* Live FastAPI & Adaption ML Status Strip (Never reports ML ready just because API is up) */}
      {!USE_MOCK && !healthState.checking && !healthState.reachable && (
        <div
          role="alert"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B] dark:bg-[#7F1D1D]/20 dark:text-[#FCA5A5]"
        >
          <div className="flex items-start gap-2.5">
            <ServerCrash className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">FastAPI Backend Unavailable</p>
              <p>{healthState.errorMessage}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={runHealthCheck}
            className="shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Connection
          </Button>
        </div>
      )}

      {!USE_MOCK && healthState.reachable && healthState.data && !healthState.data.model_ready && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E] dark:bg-[#78350F]/20 dark:text-[#FDE68A]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>FastAPI Connected</strong> ({healthState.data.database.mode} store) —{' '}
              <strong>Adaption ML Model Not Loaded</strong> ({healthState.data.ml_model.model_status}):{' '}
              {healthState.data.readiness_note}
            </span>
          </div>
        </div>
      )}

      {!USE_MOCK && healthState.reachable && healthState.data?.model_ready && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0F766E]/25 bg-[#F0FDFA] px-4 py-2 text-xs text-[#0F766E] dark:bg-[#0F766E]/15 dark:text-[#5EEAD4]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            FastAPI Backend Online &amp; {healthState.data.ml_model.model_name} Ready
          </span>
          <span className="font-mono text-[11px] opacity-80">
            DB: {healthState.data.database.mode}
          </span>
        </div>
      )}

      {/* Main Responsive Two-Column Submission Area */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Clean Job-Posting-Style Submission Form */}
        <motion.form
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 space-y-6"
        >
          {/* Context Banners (Draft Restored or Re-scan Active) */}
          {rescanTargetId && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2563EB]/30 bg-[#EFF6FF] px-4 py-3 text-xs text-[#1E3A8A] dark:bg-[#1E3A8A]/20 dark:text-[#BFDBFE]">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-[#2563EB]" />
                <span>
                  Editing <strong>{rescanBannerTitle || 'previous opportunity'}</strong> for re-scan.
                  Submitting <strong>Analyse Job</strong> creates a new record while preserving the original analysis.
                </span>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={handleStartFresh}>
                Cancel Re-scan
              </Button>
            </div>
          )}

          {restoredDraftBanner && !rescanTargetId && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0F766E]/25 bg-[#F0FDFA] px-4 py-2.5 text-xs text-[#0F766E] dark:bg-[#0F766E]/15 dark:text-[#5EEAD4]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Resumed your latest incomplete draft. Continue editing or start a new submission.</span>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={handleStartFresh}>
                Start New
              </Button>
            </div>
          )}

          <Card className="p-5 sm:p-7 space-y-6 bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-xs">
            {/* Two Submission Modes via Watermelon Tabs */}
            <Tabs
              value={submissionMode}
              onValueChange={(v) => setSubmissionMode(v as SubmissionMode)}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <TabsList>
                  <TabsTrigger value="paste">
                    <FileText className="w-4 h-4" />
                    Paste Job Post
                  </TabsTrigger>
                  <TabsTrigger value="url">
                    <Globe className="w-4 h-4" />
                    Job URL
                  </TabsTrigger>
                </TabsList>

                <span className="text-xs text-[var(--text-muted)]">
                  Fields marked <span className="text-[#DC2626] font-semibold">*</span> are required
                </span>
              </div>

              <TabsContent value="url" className="mt-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <TextField
                        id="url-mode-input"
                        type="url"
                        label="Public Job Posting URL"
                        placeholder="https://company.com/careers/software-intern"
                        value={form.jobUrl || ''}
                        onChange={(e) => updateField('jobUrl', e.target.value)}
                        error={errors.jobUrl}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={isFetchingUrl}
                      onClick={handleFetchUrl}
                      className="sm:mb-0.5 shrink-0"
                    >
                      {isFetchingUrl ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Fetching...
                        </>
                      ) : (
                        <>
                          <Globe className="w-4 h-4" />
                          Retrieve Details
                        </>
                      )}
                    </Button>
                  </div>

                  {urlResult && !urlResult.success && (
                    <div className="rounded-lg border border-[#D97706]/30 bg-[#FFFBEB] p-3 text-xs text-[#92400E] dark:bg-[#78350F]/20 dark:text-[#FDE68A] space-y-2">
                      <p className="font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        Could not automatically extract posting ({urlResult.status.replace(/_/g, ' ')})
                      </p>
                      <p>{urlResult.message}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSubmissionMode('paste')}
                      >
                        Switch to Paste Job Post
                      </Button>
                    </div>
                  )}

                  {urlResult && urlResult.success && (
                    <div className="rounded-lg border border-[#0F766E]/30 bg-[#F0FDFA] p-3 text-xs text-[#0F766E] dark:bg-[#0F766E]/15 dark:text-[#5EEAD4] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{urlResult.message}</span>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="paste" className="mt-2">
                <p className="text-xs text-[var(--text-muted)]">
                  Paste a full job description below — key fields like company, salary, location, and recruiter contact are automatically detected for you to review.
                </p>
              </TabsContent>
            </Tabs>

            {/* Primary Required Fields */}
            <div className="space-y-5">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="job-title"
                    className="text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Job Title <span className="text-[#DC2626]">*</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('jobTitle')} />
                </div>
                <input
                  id="job-title"
                  type="text"
                  placeholder="e.g., Junior Backend Developer or Data Science Intern"
                  value={form.jobTitle}
                  onChange={(e) => updateField('jobTitle', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
                {errors.jobTitle && (
                  <p className="text-xs font-medium text-[#DC2626]">{errors.jobTitle}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="job-description"
                    className="text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Complete Job Description <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isExtractingText || form.jobDescription.trim().length < 20}
                      onClick={() => runTextExtraction(form.jobDescription, true)}
                      className="h-7 px-2 text-[11px] text-[#0F766E] hover:bg-[#0F766E]/10"
                    >
                      {isExtractingText ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Wand2 className="w-3 h-3" />
                      )}
                      Auto-fill from Description
                    </Button>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {form.jobDescription.length} chars
                    </span>
                  </div>
                </div>
                <textarea
                  id="job-description"
                  rows={7}
                  value={form.jobDescription}
                  onPaste={handleDescriptionPaste}
                  onChange={(e) => updateField('jobDescription', e.target.value)}
                  aria-invalid={Boolean(errors.jobDescription)}
                  placeholder="Paste the complete job responsibilities, compensation details, screening steps, and contact instructions..."
                  className={`w-full rounded-lg border bg-[var(--surface-card)] p-3.5 text-base sm:text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] transition-[border-color,box-shadow,background-color] duration-200 focus:outline-none focus:ring-2 ${
                    errors.jobDescription
                      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                      : 'border-[var(--border-strong)] focus:border-[#2563EB] focus:ring-[#2563EB]/20'
                  }`}
                />
                {errors.jobDescription && (
                  <p className="text-xs font-medium text-[#DC2626]">{errors.jobDescription}</p>
                )}
              </div>

              {extractionNote && extractedFields.size > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-[#0F766E]/25 bg-[#F0FDFA] px-3.5 py-2.5 text-xs text-[#0F766E] dark:bg-[#0F766E]/15 dark:text-[#5EEAD4]">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{extractionNote}</span>
                </div>
              )}
            </div>

            {/* Clean Optional Job Posting Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="company-name" className="text-xs font-semibold text-[var(--text-primary)]">
                    Company Name <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('companyName')} />
                </div>
                <input
                  id="company-name"
                  type="text"
                  placeholder="e.g., Acme Cloud Systems"
                  value={form.companyName}
                  onChange={(e) => updateField('companyName', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              {submissionMode === 'paste' && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="job-url" className="text-xs font-semibold text-[var(--text-primary)]">
                      Job URL <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                    </label>
                    <ExtractedIndicator show={extractedFields.has('jobUrl')} />
                  </div>
                  <input
                    id="job-url"
                    type="url"
                    placeholder="https://careers.company.com/jobs/123"
                    value={form.jobUrl || ''}
                    onChange={(e) => updateField('jobUrl', e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                  {errors.jobUrl && (
                    <p className="text-xs font-medium text-[#DC2626]">{errors.jobUrl}</p>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="job-location" className="text-xs font-semibold text-[var(--text-primary)]">
                    Location <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('location')} />
                </div>
                <input
                  id="job-location"
                  type="text"
                  placeholder="e.g., Bengaluru / Remote"
                  value={form.location || ''}
                  onChange={(e) => updateField('location', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="employment-type" className="text-xs font-semibold text-[var(--text-primary)]">
                    Employment Type <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('employmentType')} />
                </div>
                <input
                  id="employment-type"
                  list="employment-type-options"
                  placeholder="Full-time, Internship, Contract..."
                  value={form.employmentType || ''}
                  onChange={(e) => updateField('employmentType', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
                <datalist id="employment-type-options">
                  <option value="Full-time" />
                  <option value="Internship" />
                  <option value="Part-time" />
                  <option value="Contract" />
                  <option value="Freelance" />
                </datalist>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="salary-offered" className="text-xs font-semibold text-[var(--text-primary)]">
                    Salary / Stipend <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('salaryOffered')} />
                </div>
                <input
                  id="salary-offered"
                  type="text"
                  placeholder="e.g., ₹30,000 / month or $85,000 / year"
                  value={form.salaryOffered || ''}
                  onChange={(e) => updateField('salaryOffered', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="recruiter-name" className="text-xs font-semibold text-[var(--text-primary)]">
                    Recruiter Name <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('recruiterName')} />
                </div>
                <input
                  id="recruiter-name"
                  type="text"
                  placeholder="e.g., Riya Sharma"
                  value={form.recruiterName || ''}
                  onChange={(e) => updateField('recruiterName', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="recruiter-email" className="text-xs font-semibold text-[var(--text-primary)]">
                    Recruiter Email <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('recruiterEmail')} />
                </div>
                <input
                  id="recruiter-email"
                  type="email"
                  placeholder="e.g., talent@company.com"
                  value={form.recruiterEmail || ''}
                  onChange={(e) => updateField('recruiterEmail', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
                {errors.recruiterEmail && (
                  <p className="text-xs font-medium text-[#DC2626]">{errors.recruiterEmail}</p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="recruiter-phone" className="text-xs font-semibold text-[var(--text-primary)]">
                    Recruiter Phone Number <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
                  </label>
                  <ExtractedIndicator show={extractedFields.has('recruiterPhone')} />
                </div>
                <input
                  id="recruiter-phone"
                  type="tel"
                  placeholder="e.g., +91-98XXXXXXXX"
                  value={form.recruiterPhone || ''}
                  onChange={(e) => updateField('recruiterPhone', e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
            </div>

            {/* Collapsible Additional Recruitment Information */}
            <Accordion type="single" collapsible className="bg-[var(--surface-bg)]">
              <AccordionItem value="additional-info" className="px-4 sm:px-5">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    <span>Additional Recruitment Information</span>
                    <Badge variant="neutral" className="text-[10px] font-medium">
                      Optional
                    </Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-5 pt-2">
                  <p className="text-xs text-[var(--text-muted)]">
                    Answer only what you already observed — leaving any question as Unknown never triggers a penalty.
                  </p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="asked-for-fee" className="text-xs font-semibold text-[var(--text-primary)]">
                          Was a fee requested?
                        </label>
                        <ExtractedIndicator show={extractedFields.has('askedForFee')} />
                      </div>
                      <select
                        id="asked-for-fee"
                        value={form.askedForFee}
                        onChange={(e) =>
                          updateField('askedForFee', e.target.value as FeeQuestionAnswer)
                        }
                        className="min-h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="unknown">Unknown / Not mentioned</option>
                        <option value="no">No — no fee requested</option>
                        <option value="yes">Yes — upfront/registration/kit fee requested</option>
                        <option value="unsure">Unsure / unclear wording</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="id-docs-requested" className="text-xs font-semibold text-[var(--text-primary)]">
                          Were identity documents requested?
                        </label>
                        <ExtractedIndicator show={extractedFields.has('identityDocsRequested')} />
                      </div>
                      <select
                        id="id-docs-requested"
                        value={form.identityDocsRequested || 'unknown'}
                        onChange={(e) =>
                          updateField(
                            'identityDocsRequested',
                            e.target.value as IdentityDocQuestionAnswer
                          )
                        }
                        className="min-h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="unknown">Unknown / Not mentioned</option>
                        <option value="no">No — not requested early</option>
                        <option value="yes">Yes — Aadhaar / PAN / Bank passbook / OTP requested</option>
                        <option value="unsure">Unsure</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="comm-channel" className="text-xs font-semibold text-[var(--text-primary)]">
                          What communication channel was used?
                        </label>
                        <ExtractedIndicator show={extractedFields.has('communicationChannel')} />
                      </div>
                      <select
                        id="comm-channel"
                        value={form.communicationChannel || 'unknown'}
                        onChange={(e) =>
                          updateField(
                            'communicationChannel',
                            e.target.value as CommunicationChannelOption
                          )
                        }
                        className="min-h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="unknown">Unknown / Not observed yet</option>
                        <option value="official_portal_email">Official Careers Portal / Email</option>
                        <option value="company_email">Direct Email Conversation</option>
                        <option value="phone_call">Scheduled Phone / Video Call</option>
                        <option value="whatsapp">WhatsApp Only</option>
                        <option value="telegram">Telegram / Signal</option>
                        <option value="other">Other Channel</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="interview-conducted" className="text-xs font-semibold text-[var(--text-primary)]">
                          Was an interview conducted?
                        </label>
                        <ExtractedIndicator show={extractedFields.has('interviewConducted')} />
                      </div>
                      <select
                        id="interview-conducted"
                        value={form.interviewConducted || 'unknown'}
                        onChange={(e) =>
                          updateField(
                            'interviewConducted',
                            e.target.value as InterviewConductedOption
                          )
                        }
                        className="min-h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="unknown">Unknown / Have not applied yet</option>
                        <option value="yes">Yes — real screening/technical interview</option>
                        <option value="not_yet">Not yet — interview scheduled</option>
                        <option value="no_interview">No interview — direct instant offer</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="guaranteed-job" className="text-xs font-semibold text-[var(--text-primary)]">
                          Were you promised guaranteed employment?
                        </label>
                        <ExtractedIndicator show={extractedFields.has('guaranteedEmployment')} />
                      </div>
                      <select
                        id="guaranteed-job"
                        value={form.guaranteedEmployment || 'unknown'}
                        onChange={(e) =>
                          updateField(
                            'guaranteedEmployment',
                            e.target.value as GuaranteedEmploymentOption
                          )
                        }
                        className="min-h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="unknown">Unknown / Not claimed</option>
                        <option value="no">No — normal competitive selection</option>
                        <option value="yes">Yes — 100% job guarantee promised upfront</option>
                      </select>
                    </div>
                  </div>

                  {/* Supporting Salary & Domain Context */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-3 border-t border-[var(--border-subtle)]">
                    <TextField
                      id="company-website"
                      label="Company Website"
                      optional
                      placeholder="https://company.com"
                      value={form.companyWebsite || ''}
                      onChange={(e) => updateField('companyWebsite', e.target.value)}
                      error={errors.companyWebsite}
                    />
                    <div className="space-y-1.5">
                      <label htmlFor="work-mode" className="text-xs font-semibold text-[var(--text-primary)]">
                        Work Mode
                      </label>
                      <select
                        id="work-mode"
                        value={form.workMode || ''}
                        onChange={(e) => updateField('workMode', e.target.value as WorkModeOption)}
                        className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="">Unspecified</option>
                        <option value="remote">Remote</option>
                        <option value="hybrid">Hybrid</option>
                        <option value="on-site">On-site</option>
                      </select>
                    </div>
                    <TextField
                      id="experience-required"
                      label="Experience Required"
                      optional
                      placeholder="e.g., 0-2 years"
                      value={form.experienceRequired || ''}
                      onChange={(e) => updateField('experienceRequired', e.target.value)}
                    />
                    <TextField
                      id="working-hours"
                      type="number"
                      min={1}
                      max={120}
                      label="Working Hours / Week"
                      optional
                      placeholder="40"
                      value={form.workingHoursPerWeek === undefined ? '' : String(form.workingHoursPerWeek)}
                      onChange={(e) =>
                        updateField(
                          'workingHoursPerWeek',
                          e.target.value === '' ? '' : Number(e.target.value)
                        )
                      }
                    />
                    <div className="space-y-1.5">
                      <label htmlFor="salary-period" className="text-xs font-semibold text-[var(--text-primary)]">
                        Salary Period
                      </label>
                      <select
                        id="salary-period"
                        value={form.salaryPeriod || ''}
                        onChange={(e) =>
                          updateField('salaryPeriod', e.target.value as SalaryPeriodOption)
                        }
                        className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-primary)]"
                      >
                        <option value="">Auto-detect / Unspecified</option>
                        <option value="hourly">Hourly</option>
                        <option value="daily">Daily</option>
                        <option value="monthly">Monthly</option>
                        <option value="annually">Annually</option>
                      </select>
                    </div>
                    <TextField
                      id="required-skills"
                      label="Skills Mentioned"
                      optional
                      placeholder="Python, React, SQL"
                      value={form.requiredSkills || ''}
                      onChange={(e) => updateField('requiredSkills', e.target.value)}
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B] dark:bg-[#7F1D1D]/20 dark:text-[#FCA5A5]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold uppercase tracking-wider">
                    {submitErrorCategory === 'backend_unavailable'
                      ? 'Backend Unavailable'
                      : submitErrorCategory === 'invalid_input'
                        ? 'Invalid Input'
                        : submitErrorCategory === 'model_unavailable'
                          ? 'Adaption ML Model Unavailable'
                          : submitErrorCategory === 'analysis_timeout'
                            ? 'Analysis Timeout'
                            : submitErrorCategory === 'api_error'
                              ? 'Request Error'
                              : 'Unexpected Backend Failure'}
                  </p>
                  <p className="font-medium">{submitError}</p>
                </div>
              </div>
            )}

            {/* Primary CTA Row */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--border-subtle)] pt-5">
              <p className="text-xs text-[var(--text-muted)]">
                Never store passwords or sensitive ID files here. Analysis combines Adaption ML inference, Salary Reality Check, Trust Graph, and Evidence checks.
              </p>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isScanning}
                className="w-full sm:w-auto shrink-0"
              >
                <ScanSearch className="w-4 h-4" />
                Analyse Job
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        </motion.form>

        {/* Right: Clean Intelligence Summary & Saved Draft Shortcut (No oversized sample panel) */}
        <aside className="lg:col-span-4 space-y-5">
          <Card className="p-5 sm:p-6 bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                What JobSentinel AI Inspects
              </h2>
              <Badge variant="primary" className="text-[10px]">
                4 Engines
              </Badge>
            </div>
            <ul className="space-y-3 text-xs text-[var(--text-secondary)]">
              <li className="flex items-start gap-2.5">
                <ScanSearch className="w-4 h-4 shrink-0 text-[#2563EB] mt-0.5" />
                <span>
                  <strong className="text-[var(--text-primary)]">Adaption ML Model:</strong> Evaluates overall linguistic and structural risk patterns cleanly separated from rules.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 shrink-0 text-[#0F766E] mt-0.5" />
                <span>
                  <strong className="text-[var(--text-primary)]">Salary Reality Check:</strong> Compares stated pay and hours against documented role benchmarks.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 shrink-0 text-[#2563EB] mt-0.5" />
                <span>
                  <strong className="text-[var(--text-primary)]">Recruitment Trust Graph:</strong> Checks company, email domain, URL, and community reports without fabricating verifications.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#0F766E] mt-0.5" />
                <span>
                  <strong className="text-[var(--text-primary)]">Scam Evidence Breakdown:</strong> Surfaces exact matched phrases across 7 fraud categories with actionable precautions.
                </span>
              </li>
            </ul>
          </Card>

          <Card className="p-5 bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Draft Auto-Save
              </h2>
              <Badge variant={isAuthenticatedWorkspace ? 'low' : 'neutral'} className="text-[10px]">
                {isAuthenticatedWorkspace ? 'Account Synced' : 'Guest Mode'}
              </Badge>
            </div>
            {isAuthenticatedWorkspace ? (
              drafts.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    You have <strong>{drafts.length}</strong> saved incomplete draft{drafts.length === 1 ? '' : 's'} linked strictly to your account.
                  </p>
                  {drafts.slice(0, 2).map((d) => (
                    <button
                      key={d.draft_id}
                      type="button"
                      onClick={() => loadDraftIntoForm(d, false)}
                      className="w-full text-left rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-2 text-xs hover:border-[#2563EB] transition-colors cursor-pointer"
                    >
                      <p className="font-semibold text-[var(--text-primary)] truncate">
                        {d.job_title || 'Untitled Job Draft'}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {d.company_name || 'No company entered'} · Click to resume
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  Start typing in any field and your incomplete submission will automatically save to your Job Seeker account.
                </p>
              )
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-[var(--text-secondary)]">
                  Public scanning saves temporary drafts only inside your current browser. Sign in to keep drafts across sessions.
                </p>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link to="/login">Sign In to Save Drafts</Link>
                </Button>
              </div>
            )}
          </Card>
        </aside>
      </div>

      {/* Three Separate User Areas & Previously Scanned Jobs */}
      <WorkspaceAreasPanel
        variant={variant}
        isAuthenticatedWorkspace={isAuthenticatedWorkspace}
        activeDraftId={activeDraftId}
        drafts={drafts}
        scans={scans}
        savedIds={savedIds}
        isResultSaved={isResultSaved}
        isRescanningId={rescanningItemId}
        onResumeDraft={(draft) => {
          loadDraftIntoForm(draft, true);
          window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
        }}
        onDeleteDraft={async (draftId) => {
          await removeDraft(draftId);
          if (activeDraftId === draftId) {
            setActiveDraftId(null);
            activeDraftIdRef.current = null;
          }
          toast.success('Deleted saved draft.');
        }}
        onScanAgain={handleScanAgain}
        onEditRescan={handleEditRescan}
        onToggleSave={(scan) => {
          const savedNow = toggleSaveResult(scan.id);
          toast.success(
            savedNow
              ? `Saved "${scan.input.jobTitle}" to Saved Opportunities.`
              : `Removed "${scan.input.jobTitle}" from Saved Opportunities.`
          );
        }}
        onDeleteScan={(scan) => {
          deleteScan(scan.id);
          toast.success(`Deleted scan "${scan.input.jobTitle}".`);
        }}
      />

      <ScanningOverlay
        isOpen={isScanning}
        stageIndex={scanStage}
        jobTitle={form.jobTitle}
      />
    </div>
  );

  if (variant === 'job_seeker') {
    return (
      <DashboardLayout
        title="Scan a Job"
        subtitle="Submit a job opportunity to check its authenticity, salary reality, recruiter trust, and scam evidence"
      >
        {content}
      </DashboardLayout>
    );
  }

  return <PublicLayout>{content}</PublicLayout>;
}
