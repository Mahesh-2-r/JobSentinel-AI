import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  CommandSectionHeader,
  DataOriginBadge,
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  addCaseNoteApi,
  createCaseApi,
  fetchCasesApi,
  updateCaseApi,
  type CaseSeverity,
  type CaseStatus,
  type InvestigationCaseDTO,
} from '@/services/adminIntel.service';

const CASE_STATUSES: CaseStatus[] = [
  'New',
  'Under investigation',
  'Awaiting evidence',
  'Confirmed fraudulent',
  'Confirmed legitimate',
  'Inconclusive',
  'Closed',
];

const PAGE_SIZE = 6;

export function AdminCaseManagementPage() {
  const [cases, setCases] = useState<InvestigationCaseDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'risk'>('updated');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSeverity, setNewSeverity] = useState<CaseSeverity>('High');
  const [newAssignee, setNewAssignee] = useState('Security Operations Lead');
  const [newNote, setNewNote] = useState('');

  const loadCases = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchCasesApi({
        status_filter: statusFilter === 'all' ? undefined : statusFilter,
        severity: severityFilter === 'all' ? undefined : severityFilter,
        q: search.trim() || undefined,
      });
      setCases(list);
      if (list.length > 0 && !selectedId) setSelectedId(list[0].case_id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch cases.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter, search, selectedId]);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  const sorted = useMemo(() => {
    const arr = [...cases];
    if (sortBy === 'risk') return arr.sort((a, b) => b.risk_score - a.risk_score);
    return arr.sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [cases, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const active = cases.find((c) => c.case_id === selectedId) ?? paged[0] ?? null;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2 || newCompany.trim().length < 2) {
      toast.error('Enter job title and company name.');
      return;
    }
    try {
      const created = await createCaseApi({
        job_title: newTitle.trim(),
        company_name: newCompany.trim(),
        recruiter_email: newEmail.trim() || undefined,
        severity: newSeverity,
        risk_score: newSeverity === 'Critical' ? 88 : newSeverity === 'High' ? 72 : 45,
        assigned_investigator: newAssignee.trim() || 'Security Operations Lead',
        initial_note: newNote.trim() || undefined,
      });
      setCases((prev) => [created, ...prev]);
      setSelectedId(created.case_id);
      setCreateOpen(false);
      setNewTitle('');
      setNewCompany('');
      setNewEmail('');
      setNewNote('');
      toast.success(`Opened ${created.case_id}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create case.');
    }
  };

  const handleUpdateStatus = async (nextStatus: CaseStatus) => {
    if (!active) return;
    try {
      const updated = await updateCaseApi(active.case_id, { status: nextStatus });
      setCases((prev) => prev.map((c) => (c.case_id === updated.case_id ? updated : c)));
      toast.success(`Case status updated to ${nextStatus}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update case.');
    }
  };

  const handleAddNote = async () => {
    if (!active || noteInput.trim().length < 2) return;
    try {
      const updated = await addCaseNoteApi(active.case_id, noteInput.trim());
      setCases((prev) => prev.map((c) => (c.case_id === updated.case_id ? updated : c)));
      setNoteInput('');
      toast.success('Investigator note added.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to add note.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Case Management"
      subtitle="Track fraud investigations, assign analysts, attach evidence, and record verified decisions"
    >
      <div className="space-y-5">
        <CommandSectionHeader
          eyebrow="INVESTIGATION DESK"
          title="Investigation Case Queue"
          description="Create, triage, filter, and adjudicate fraud investigation case files linked to job postings."
          onRefresh={() => void loadCases()}
          loading={loading}
          actions={
            <Button type="button" variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>New Investigation</span>
            </Button>
          }
        />

        {/* Controls */}
        <Card className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search case ID, title, company, or investigator..."
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] pl-9 pr-3 text-xs text-[var(--text-primary)]"
            />
          </div>

          <select
            aria-label="Filter case status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Statuses</option>
            {CASE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter case severity"
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Sort cases"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'risk')}
            className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="updated">Sort: Recently Updated</option>
            <option value="risk">Sort: Highest Risk Score</option>
          </select>
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Case List */}
          <Card className="lg:col-span-6 p-4 space-y-3">
            {paged.map((c) => (
              <button
                key={c.case_id}
                type="button"
                onClick={() => setSelectedId(c.case_id)}
                className={`w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  c.case_id === active?.case_id
                    ? 'border-[#E11D48] bg-[#BE123C]/15'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-bg)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#FB7185]">
                        {c.case_id}
                      </span>
                      <DataOriginBadge origin={c.data_origin} />
                    </div>
                    <p className="mt-1 text-xs font-bold text-[var(--text-primary)] truncate">
                      {c.job_title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {c.company_name} · Assignee: {c.assigned_investigator}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <SeverityBadge severity={c.severity} />
                    <Badge variant="neutral" className="text-[10px]">
                      {c.status}
                    </Badge>
                  </div>
                </div>
              </button>
            ))}

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Card>

          {/* Active Case Workspace */}
          <Card className="lg:col-span-6 p-5 space-y-4">
            {!active ? (
              <p className="text-xs text-[var(--text-muted)]">Select an investigation case.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#FB7185]">
                      {active.case_id}
                    </span>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {active.job_title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {active.company_name} · Risk {active.risk_score}/100
                    </p>
                  </div>
                  <Button asChild variant="primary" size="sm">
                    <Link to={`/admin/black-box/${encodeURIComponent(active.analysis_id || active.case_id)}`}>
                      <span>Open in Black Box</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Adjudication Status
                  </label>
                  <select
                    value={active.status}
                    onChange={(e) => void handleUpdateStatus(e.target.value as CaseStatus)}
                    className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    {CASE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Notes ({active.notes.length})
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add investigator note..."
                      className="h-9 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={() => void handleAddNote()}>
                      Add Note
                    </Button>
                  </div>
                  <div className="space-y-1.5 max-h-[150px] overflow-y-auto">
                    {active.notes.map((n) => (
                      <div
                        key={n.note_id}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5 text-xs"
                      >
                        <p className="text-[var(--text-primary)]">{n.content}</p>
                        <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                          {n.author} · {new Date(n.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-[#FB7185]" />
              Open Investigation Case
            </DialogTitle>
            <DialogDescription>
              Create a tracked fraud investigation dossier inside Case Management.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Job title *"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              required
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Company name *"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Recruiter email (optional)"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as CaseSeverity)}
                className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <input
                type="text"
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
                placeholder="Assigned investigator"
                className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
              />
            </div>
            <textarea
              rows={3}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Initial triage summary..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-xs text-[var(--text-primary)]"
            />
            <Button type="submit" variant="primary" size="md" className="w-full">
              Create Investigation Case
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
