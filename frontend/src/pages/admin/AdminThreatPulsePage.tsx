import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Info, Radar, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CommandSectionHeader,
  DataOriginBadge,
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  fetchThreatPulse,
  markPulseReviewedApi,
  type ThreatPulseResponseDTO,
} from '@/services/adminIntel.service';

export function AdminThreatPulsePage() {
  const [pulse, setPulse] = useState<ThreatPulseResponseDTO | null>(null);
  const [severity, setSeverity] = useState('all');
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPulse = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchThreatPulse({
        severity: severity === 'all' ? undefined : severity,
        category: category === 'all' ? undefined : category,
        q: q.trim() || undefined,
      });
      setPulse(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch Threat Pulse.');
    } finally {
      setLoading(false);
    }
  }, [severity, category, q]);

  useEffect(() => {
    void loadPulse();
  }, [loadPulse]);

  const handleToggleReviewed = async (eventId: string, nextReviewed: boolean) => {
    try {
      await markPulseReviewedApi(eventId, nextReviewed);
      setPulse((prev) =>
        prev
          ? {
              ...prev,
              events: prev.events.map((ev) =>
                ev.event_id === eventId ? { ...ev, reviewed: nextReviewed } : ev
              ),
            }
          : prev
      );
      toast.success(nextReviewed ? 'Alert marked reviewed.' : 'Alert marked unreviewed.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update review state.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Threat Pulse"
      subtitle="Chronological intelligence snapshot stream across scans, community reports, and recruiter mismatches"
    >
      <div className="space-y-5">
        <CommandSectionHeader
          eyebrow="INTELLIGENCE ACTIVITY FEED"
          title="Threat Pulse Feed"
          description="Inspect newly submitted suspicious postings, payment-pattern flags, identity mismatches, and case escalations."
          onRefresh={() => void loadPulse()}
          loading={loading}
        />

        {pulse?.note && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 text-xs text-[var(--text-secondary)]">
            <Info className="h-4 w-4 text-[#FB7185] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span>{pulse.note}</span>
              <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
                (Live events: {pulse.live_count} · Demo clusters: {pulse.demo_count})
              </span>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <Card className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search events by job title, reason, or summary..."
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] pl-9 pr-3 text-xs text-[var(--text-primary)]"
            />
          </div>

          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Filter by event category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Categories</option>
            <option value="Suspicious Job Scan">Suspicious Job Scans</option>
            <option value="Community Report">Community Reports</option>
            <option value="Recruiter Identity">Recruiter Mismatches</option>
            <option value="Case Escalation">Case Escalations</option>
          </select>
        </Card>

        {/* Events Timeline */}
        <div className="space-y-3">
          {!pulse || pulse.events.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[var(--text-muted)]">
              No Threat Pulse events match the active filters.
            </Card>
          ) : (
            pulse.events.map((ev) => (
              <Card
                key={ev.event_id}
                className={`p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between transition-opacity ${
                  ev.reviewed ? 'opacity-75' : ''
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Radar className="h-4 w-4 text-[#FB7185] shrink-0" />
                    <SeverityBadge severity={ev.severity} />
                    <DataOriginBadge origin={ev.data_origin} />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {ev.category}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      · {new Date(ev.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{ev.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{ev.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant={ev.reviewed ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => void handleToggleReviewed(ev.event_id, !ev.reviewed)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{ev.reviewed ? 'Reviewed' : 'Mark Reviewed'}</span>
                  </Button>

                  {ev.reference_id && (
                    <Button asChild variant="primary" size="sm">
                      <Link
                        to={
                          ev.source_type === 'recruiter'
                            ? '/admin/recruiter-intel'
                            : `/admin/black-box/${encodeURIComponent(ev.reference_id)}`
                        }
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
