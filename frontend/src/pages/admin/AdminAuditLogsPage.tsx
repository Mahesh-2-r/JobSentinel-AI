import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, ScrollText, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CommandSectionHeader,
  downloadTextFile,
} from '@/components/admin/AdminCommandPrimitives';
import { fetchAuditLogsApi, type AuditLogDTO } from '@/services/adminIntel.service';

const PAGE_SIZE = 10;

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAuditLogsApi({ q: q.trim() || undefined, limit: 200 });
      setLogs(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch audit logs.');
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE));
  const paged = useMemo(
    () => logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [logs, page]
  );

  const handleExportCsv = () => {
    const header = 'log_id,timestamp,actor_name,action,target_type,target_id,previous_value,updated_value';
    const rows = logs.map((l) =>
      [
        l.log_id,
        l.timestamp,
        `"${l.actor_name}"`,
        l.action,
        l.target_type,
        l.target_id,
        `"${(l.previous_value || '').replace(/"/g, '""')}"`,
        `"${(l.updated_value || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    downloadTextFile('jobsentinel-audit-logs.csv', [header, ...rows].join('\n'), 'text/csv');
    toast.success(`Exported ${logs.length} immutable audit records.`);
  };

  return (
    <DashboardLayout
      role="admin"
      title="Audit Logs"
      subtitle="Immutable administrative audit trail recording actor, action, target record, and state diffs"
    >
      <div className="space-y-5">
        <CommandSectionHeader
          eyebrow="TAMPER-RESISTANT TRACEABILITY"
          title="Administrative Action Ledger"
          description="Audit logs are append-only on the server with no edit or deletion endpoints."
          onRefresh={() => void loadLogs()}
          loading={loading}
          actions={
            <Button type="button" variant="primary" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </Button>
          }
        />

        <Card className="p-4 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor, action, or target record..."
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] pl-9 pr-3 text-xs text-[var(--text-primary)]"
            />
          </div>
          <Badge variant="neutral" className="font-mono">
            {logs.length} Entries
          </Badge>
        </Card>

        <Card className="p-4 overflow-x-auto space-y-3">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2 pr-3">Change / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {paged.map((l) => (
                <tr key={l.log_id}>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                    {new Date(l.timestamp).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                    {l.actor_name}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge variant="high" className="font-mono text-[10px]">
                      {l.action}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--text-secondary)]">
                    {l.target_type}: {l.target_id}
                  </td>
                  <td className="py-2.5 pr-3 text-[11px] text-[var(--text-secondary)]">
                    {l.previous_value ? `${l.previous_value} → ` : ''}
                    {l.updated_value || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ScrollText className="h-3.5 w-3.5 text-[#FB7185]" />
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
