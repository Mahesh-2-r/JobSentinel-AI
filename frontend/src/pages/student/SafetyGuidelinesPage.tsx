import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  ScanSearch,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiskBadge } from '@/components/common/RiskBadge';
import { useAuth } from '@/context/AuthContext';
import { USE_MOCK } from '@/services/api';
import {
  fetchSafetyGuidelinesViaApi,
  updateSafetyChecklistViaApi,
  type SafetyChecklistItemDTO,
  type SafetyModuleDTO,
} from '@/services/platform.service';
import { fetchPublicSafetyAlertsApi, type SafetyAlertDTO } from '@/services/adminIntel.service';

const FALLBACK_MODULES: SafetyModuleDTO[] = [
  {
    id: 'mod-advance-fee',
    category: 'Financial Traps',
    severity: 'High',
    title: 'Advance Fees, Deposits & Training Charges',
    summary: 'Any request for registration fees, security deposits, kit charges, or UPI/crypto transfers before onboarding.',
    red_flag: 'Asking Rs 500-5,000 for verification kits, laptop shipping, or background check fees.',
    safe_practice: 'Legitimate companies cover onboarding costs directly and never charge applicants.',
  },
  {
    id: 'mod-messaging',
    category: 'Communication Channels',
    severity: 'High',
    title: 'Interviews Conducted Exclusively via WhatsApp or Telegram',
    summary: 'Scammers move candidates off corporate email portals into encrypted chat apps.',
    red_flag: 'Text-only chat interviews on Telegram or WhatsApp ending in instant offers.',
    safe_practice: 'Verify interview invites via official corporate email domains and career portals.',
  },
  {
    id: 'mod-identity',
    category: 'Identity Theft',
    severity: 'High',
    title: 'Early Requests for Banking, OTP, Aadhaar, PAN, or Passport',
    summary: 'Collecting financial credentials or government IDs prior to a verified formal offer contract.',
    red_flag: 'Unverified forms demanding bank account logins, OTPs, or ID scans up front.',
    safe_practice: 'Never share OTPs or banking passwords; submit statutory IDs only in verified HR portals.',
  },
  {
    id: 'mod-webmail',
    category: 'Recruiter Verification',
    severity: 'Medium',
    title: 'Free Webmail Domains Claiming Major Brand Names',
    summary: 'Recruiters emailing from gmail.com or outlook.com while claiming to represent large enterprises.',
    red_flag: 'hr.careersdesk@gmail.com sending offer letters without a matching corporate domain.',
    safe_practice: 'Confirm the role directly on the employer official /careers page.',
  },
];

const FALLBACK_CHECKLIST: SafetyChecklistItemDTO[] = [
  {
    id: 'chk-domain',
    title: 'Verified Official Company Domain',
    description: 'Confirm the recruiter email domain matches the employer official website careers page.',
  },
  {
    id: 'chk-no-fee',
    title: 'Zero Payment or Deposit Demand',
    description: 'Confirm no registration fee, training deposit, or equipment prepayment is required.',
  },
  {
    id: 'chk-channel',
    title: 'Official Interview Process',
    description: 'Ensure screening occurs via verifiable corporate email/video calls rather than chat-only apps.',
  },
  {
    id: 'chk-pii',
    title: 'Protected Personal & Banking Info',
    description: 'Do not send Aadhaar/PAN, SSN, passport, OTPs, or bank credentials before formal verification.',
  },
];

const CHECKLIST_STORAGE_KEY = 'jobsentinel_safety_checklist_v1';

export function SafetyGuidelinesPage() {
  const { session } = useAuth();
  const userId = session.userId || 'usr-job-seeker-01';

  const [modules, setModules] = useState<SafetyModuleDTO[]>(FALLBACK_MODULES);
  const [publishedAlerts, setPublishedAlerts] = useState<SafetyAlertDTO[]>([]);
  const [checklist, setChecklist] = useState<SafetyChecklistItemDTO[]>(FALLBACK_CHECKLIST);
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'High' | 'Medium'>('all');

  useEffect(() => {
    if (USE_MOCK) return;
    let active = true;
    fetchPublicSafetyAlertsApi()
      .then((list) => {
        if (active) setPublishedAlerts(list);
      })
      .catch(() => {});
    fetchSafetyGuidelinesViaApi(userId)
      .then((res) => {
        if (!active) return;
        if (res.modules?.length) setModules(res.modules);
        if (res.checklist?.length) setChecklist(res.checklist);
        if (Array.isArray(res.completed_ids)) {
          setCompletedIds(res.completed_ids);
          localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(res.completed_ids));
        }
      })
      .catch(() => {
        // Keep built-in fallback guides if backend offline
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleToggleChecklist = async (id: string) => {
    const next = completedIds.includes(id)
      ? completedIds.filter((item) => item !== id)
      : [...completedIds, id];
    setCompletedIds(next);
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota
    }
    if (!USE_MOCK) {
      try {
        await updateSafetyChecklistViaApi(userId, next);
      } catch {
        toast.error('Checklist updated locally; backend sync failed.');
      }
    }
  };

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((mod) => {
      if (severityFilter !== 'all' && mod.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        mod.title.toLowerCase().includes(q) ||
        mod.category.toLowerCase().includes(q) ||
        mod.summary.toLowerCase().includes(q)
      );
    });
  }, [modules, search, severityFilter]);

  const progressPct = checklist.length
    ? Math.round((completedIds.length / checklist.length) * 100)
    : 0;

  return (
    <DashboardLayout
      title="Safety Guidelines"
      subtitle="Interactive pre-apply verification checklist and fraud pattern reference"
    >
      <div className="space-y-6">
        {/* Interactive Pre-Apply Checklist */}
        <Card className="p-6 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--emerald)] dark:text-[#66D1B6]">
                Interactive Verification
              </p>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Pre-Apply Safety Checklist
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Complete every verification item before sharing personal documents or attending interviews.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <p className="text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                  {completedIds.length} / {checklist.length} Verified
                </p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">{progressPct}% complete</p>
              </div>
              <div className="w-28 h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--emerald)] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {checklist.map((item) => {
              const checked = completedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleChecklist(item.id)}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    checked
                      ? 'border-[var(--status-low-border)] bg-[var(--status-low-bg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-bg)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      checked ? 'text-[var(--emerald)] dark:text-[#66D1B6]' : 'text-[var(--cool-gray)]'
                    }`}
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Active Admin Safety Advisories */}
        {publishedAlerts.length > 0 && (
          <Card className="p-5 space-y-3 border-[var(--status-high-border)] bg-[var(--status-high-bg)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-[#FB7185]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Active Safety Alerts ({publishedAlerts.length})
                </h2>
              </div>
              <Badge variant="high">Advisory Bulletin</Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {publishedAlerts.slice(0, 4).map((al) => (
                <div key={al.alert_id} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--text-primary)]">{al.title}</span>
                    <Badge variant={al.severity === 'Critical' || al.severity === 'High' ? 'high' : 'medium'}>
                      {al.severity}
                    </Badge>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">{al.summary}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Filter Bar + Quick Actions */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search fraud patterns (e.g., WhatsApp, fees, Aadhaar, domain)..."
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] pl-9 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--cool-gray)] focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/22"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {(['all', 'High', 'Medium'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSeverityFilter(tier)}
                  className={`min-h-11 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    severityFilter === tier
                      ? 'border-[var(--emerald)] bg-[var(--emerald)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tier === 'all' ? 'All Tiers' : `${tier} Severity`}
                </button>
              ))}

              <Button asChild variant="primary" size="md">
                <Link to="/job-seeker/scan">
                  <ScanSearch className="w-4 h-4" />
                  Scan Posting
                </Link>
              </Button>
            </div>
          </div>
        </Card>

        {/* Fraud Pattern Guides */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredModules.map((mod) => (
            <Card key={mod.id} className="h-full p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="neutral" className="font-mono text-[10px]">
                    {mod.category}
                  </Badge>
                  <RiskBadge level={mod.severity} />
                </div>

                <h3 className="text-base font-bold text-[var(--text-primary)] leading-snug">
                  {mod.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{mod.summary}</p>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="rounded-lg border border-[var(--status-high-border)] bg-[var(--status-high-bg)] p-3 text-xs space-y-1">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[#DC2626] dark:text-[#F87171]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Red Flag Example
                  </p>
                  <p className="text-[var(--text-primary)] leading-relaxed">{mod.red_flag}</p>
                </div>

                <div className="rounded-lg border border-[var(--status-low-border)] bg-[var(--status-low-bg)] p-3 text-xs space-y-1">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[var(--emerald)] dark:text-[#66D1B6]">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Safe Verification Practice
                  </p>
                  <p className="text-[var(--text-primary)] leading-relaxed">{mod.safe_practice}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <Card className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-[var(--navy)] text-white border-white/15">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">Encountered a suspicious recruiter?</h3>
            <p className="text-xs text-slate-300">
              Submit suspicious recruiter emails or payment requests to help protect other students.
            </p>
          </div>
          <Button asChild variant="primary" className="shrink-0">
            <Link to="/job-seeker/report-scam">
              <Flag className="w-4 h-4" />
              Report a Scam
            </Link>
          </Button>
        </Card>
      </div>
    </DashboardLayout>
  );
}
