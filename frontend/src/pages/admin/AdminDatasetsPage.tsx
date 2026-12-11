import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Database,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { TextField } from '@/components/forms/FormFields';
import { USE_MOCK } from '@/services/api';
import {
  createAdminDatasetViaApi,
  deleteAdminDatasetViaApi,
  fetchAdminDatasetsViaApi,
  type DatasetRecordDTO,
} from '@/services/platform.service';

export function AdminDatasetsPage() {
  const [datasets, setDatasets] = useState<DatasetRecordDTO[]>([]);
  const [canonicalColumns, setCanonicalColumns] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(!USE_MOCK);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DatasetRecordDTO | null>(null);

  const [name, setName] = useState('');
  const [source, setSource] = useState('Custom CSV Upload');
  const [description, setDescription] = useState('');
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [content, setContent] = useState(
    'title,company_profile,description,fraudulent\nFrontend Intern,Established product SaaS team,Build React components with mentorship,0\nInstant WFH Data Entry,Confidential,Pay Rs 999 verification deposit via UPI today,1\n'
  );
  const [submitting, setSubmitting] = useState(false);

  const loadDatasets = useCallback(async () => {
    if (USE_MOCK) return;
    setLoading(true);
    try {
      const data = await fetchAdminDatasetsViaApi();
      setDatasets(data.datasets);
      setCanonicalColumns(data.canonical_columns);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to fetch datasets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDatasets();
  }, [loadDatasets]);

  const totalRows = datasets.reduce((sum, d) => sum + d.row_count, 0);
  const totalFraudRows = datasets.reduce((sum, d) => sum + d.fraudulent_count, 0);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!name.trim()) {
      setName(file.name.replace(/\.(csv|json)$/i, ''));
    }
    setFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setContent(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Please enter a dataset name.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createAdminDatasetViaApi({
        name: name.trim(),
        source: source.trim() || 'Custom Upload',
        description: description.trim(),
        format,
        content,
      });
      setDatasets((prev) => [created, ...prev]);
      setUploadOpen(false);
      setName('');
      setDescription('');
      toast.success(`Dataset "${created.name}" registered (${created.row_count} rows).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Dataset validation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteAdminDatasetViaApi(target.id);
      setDatasets((prev) => prev.filter((d) => d.id !== target.id));
      toast.success(`Deleted dataset "${target.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete dataset.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Dataset Management"
      subtitle="Inspect canonical EMSCAD schema columns and upload labeled training/evaluation CSV or JSON sets"
    >
      <div className="space-y-6">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-3">
          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Registered Datasets
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--emerald-soft)] text-[var(--emerald)] dark:text-[#66D1B6]">
                <Database className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {datasets.length}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Labeled Rows Parsed
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--navy)]/10 text-[var(--text-primary)] dark:bg-white/10">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {totalRows}
            </p>
          </Card>

          <Card className="p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Fraud-Labeled Samples
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--status-high-bg)] text-[#DC2626] dark:text-[#F87171]">
                <Upload className="w-4 h-4" />
              </div>
            </div>
            <p className="font-display text-[32px] font-bold leading-none text-[var(--text-primary)] tabular-nums">
              {totalFraudRows}
            </p>
          </Card>
        </div>

        {/* Action Strip */}
        <Card className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">Dataset Registry</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Upload CSV or JSON samples with a <code className="font-mono">fraudulent</code> (0/1) column for validation.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="outline" size="md" onClick={loadDatasets} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button type="button" variant="primary" size="md" onClick={() => setUploadOpen(true)}>
              <Plus className="w-4 h-4" />
              Upload Dataset
            </Button>
          </div>
        </Card>

        {/* Dataset Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {datasets.map((ds) => (
            <Card key={ds.id} className="p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={ds.is_builtin ? 'neutral' : 'primary'}>
                        {ds.is_builtin ? 'Schema Reference' : ds.source}
                      </Badge>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">{ds.id}</span>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-2">{ds.name}</h3>
                  </div>
                  {!ds.is_builtin && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete dataset ${ds.name}`}
                      onClick={() => setDeleteTarget(ds)}
                      className="text-[#DC2626] hover:bg-[var(--status-high-bg)] shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {ds.description}
                </p>

                <div className="grid grid-cols-3 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 text-center text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Rows</p>
                    <p className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
                      {ds.row_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Genuine</p>
                    <p className="font-mono font-bold text-[var(--emerald)] dark:text-[#66D1B6] tabular-nums">
                      {ds.genuine_count}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Fraud</p>
                    <p className="font-mono font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums">
                      {ds.fraudulent_count}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                {ds.columns.slice(0, 8).map((col) => (
                  <span
                    key={col}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                  >
                    {col}
                  </span>
                ))}
                {ds.columns.length > 8 && (
                  <span className="font-mono text-[10px] text-[var(--text-muted)] self-center">
                    +{ds.columns.length - 8} more
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Canonical Column Reference */}
        {Object.keys(canonicalColumns).length > 0 && (
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Expected Preprocessing Feature Schema
            </h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(canonicalColumns).map(([col, dtype]) => (
                <div
                  key={col}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 py-1.5 font-mono text-xs"
                >
                  <span className="font-semibold text-[var(--text-primary)]">{col}</span>
                  <span className="text-[var(--emerald)] dark:text-[#66D1B6]">{dtype}</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Upload Dataset Modal */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Register or Upload Dataset</DialogTitle>
            <DialogDescription>
              Upload a CSV or JSON file (or edit sample rows below) to parse and register labeled job samples.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="ds-name"
                label="Dataset Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Campus Scam Batch 2026"
              />
              <TextField
                id="ds-source"
                label="Source Label"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Custom CSV Upload"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-bg)] p-3.5 text-xs">
              <span className="text-[var(--text-secondary)]">Load from local .csv or .json file:</span>
              <input type="file" accept=".csv,.json" onChange={handleFileSelect} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ds-content" className="block text-xs font-semibold text-[var(--text-primary)]">
                Raw {format.toUpperCase()} Content
              </label>
              <textarea
                id="ds-content"
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-3 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                <Upload className="w-4 h-4" />
                {submitting ? 'Parsing...' : 'Register Dataset'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete custom dataset?"
        description={deleteTarget ? `Remove "${deleteTarget.name}" from dataset registry?` : ''}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </DashboardLayout>
  );
}
