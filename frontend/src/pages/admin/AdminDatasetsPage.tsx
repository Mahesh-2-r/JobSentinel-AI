import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeDollarSign,
  Database,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { TextField } from '@/components/forms/FormFields';
import { CommandSectionHeader } from '@/components/admin/AdminCommandPrimitives';
import {
  addSalaryBenchmarkApi,
  deleteSalaryBenchmarkApi,
  fetchSalaryAnomaliesApi,
  fetchSalaryBenchmarksApi,
  type SalaryBenchmarkEntryDTO,
} from '@/services/adminIntel.service';
import {
  createAdminDatasetViaApi,
  deleteAdminDatasetViaApi,
  fetchAdminDatasetsViaApi,
  type DatasetRecordDTO,
} from '@/services/platform.service';

export function AdminDatasetsPage() {
  const [benchmarks, setBenchmarks] = useState<SalaryBenchmarkEntryDTO[]>([]);
  const [anomalies, setAnomalies] = useState<
    Array<{
      analysis_id: string;
      job_title: string;
      company_name: string;
      advertised_salary: string;
      status: string;
      benchmark_median?: number;
      benchmark_currency?: string;
      location: string;
      experience_level: string;
      associated_flags: string[];
    }>
  >([]);
  const [anomalyNote, setAnomalyNote] = useState('');
  const [datasets, setDatasets] = useState<DatasetRecordDTO[]>([]);
  const [canonicalColumns, setCanonicalColumns] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [bmOpen, setBmOpen] = useState(false);
  const [roleCategory, setRoleCategory] = useState('');
  const [bmLocation, setBmLocation] = useState('India');
  const [bmExp, setBmExp] = useState('fresher');
  const [minExp, setMinExp] = useState('15000');
  const [medExp, setMedExp] = useState('25000');
  const [maxExp, setMaxExp] = useState('40000');
  const [upperExp, setUpperExp] = useState('55000');
  const [bmSource, setBmSource] = useState('Verified Placement Survey');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DatasetRecordDTO | null>(null);
  const [name, setName] = useState('');
  const [source, setSource] = useState('Custom CSV Upload');
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [content, setContent] = useState(
    'title,company_profile,description,fraudulent\nFrontend Intern,Established product SaaS team,Build React components with mentorship,0\nInstant WFH Data Entry,Confidential,Pay Rs 999 verification deposit via UPI today,1\n'
  );
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bmList, anomRes, dsRes] = await Promise.all([
        fetchSalaryBenchmarksApi(),
        fetchSalaryAnomaliesApi(),
        fetchAdminDatasetsViaApi(),
      ]);
      setBenchmarks(bmList);
      setAnomalies(anomRes.anomalies || []);
      setAnomalyNote(anomRes.policy_note || '');
      setDatasets(dsRes.datasets);
      setCanonicalColumns(dsRes.canonical_columns);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load Salary Intelligence.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAddBenchmark = async (e: FormEvent) => {
    e.preventDefault();
    if (roleCategory.trim().length < 2) {
      toast.error('Enter role category.');
      return;
    }
    try {
      const created = await addSalaryBenchmarkApi({
        role_category: roleCategory.trim(),
        location: bmLocation.trim() || 'India',
        currency: 'INR',
        period: 'monthly',
        experience_level: bmExp,
        min_expected: Number(minExp),
        median_expected: Number(medExp),
        max_expected: Number(maxExp),
        upper_plausible: Number(upperExp),
        source_name: bmSource.trim() || 'Admin Benchmark',
      });
      setBenchmarks((prev) => [created, ...prev]);
      setBmOpen(false);
      setRoleCategory('');
      toast.success(`Added salary benchmark for ${created.role_category}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid benchmark values.');
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!name.trim()) setName(file.name.replace(/\.(csv|json)$/i, ''));
    setFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setContent(reader.result);
    };
    reader.readAsText(file);
  };

  const handleCreateDataset = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Enter dataset name.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createAdminDatasetViaApi({
        name: name.trim(),
        source: source.trim() || 'Custom Upload',
        description: 'Uploaded via Salary & Benchmark Intelligence workspace.',
        format,
        content,
      });
      setDatasets((prev) => [created, ...prev]);
      setUploadOpen(false);
      setName('');
      toast.success(`Dataset "${created.name}" registered (${created.row_count} rows).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Dataset validation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDataset = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteAdminDatasetViaApi(target.id);
      setDatasets((prev) => prev.filter((d) => d.id !== target.id));
      toast.success(`Deleted "${target.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete dataset.');
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Salary Intelligence"
      subtitle="Compensation benchmark curation, Salary Anomaly Radar, and CSV dataset governance"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="COMPENSATION BENCHMARK & ANOMALY RADAR"
          title="Salary Benchmarks & Dataset Registry"
          description="Audit market compensation ranges, flag outdated benchmark collections, inspect salary anomalies, and upload CSV/JSON datasets."
          onRefresh={() => void loadAll()}
          loading={loading}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setBmOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Benchmark</span>
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={() => setUploadOpen(true)}>
                <Upload className="h-3.5 w-3.5" />
                <span>Upload CSV / JSON</span>
              </Button>
            </div>
          }
        />

        <Tabs defaultValue="benchmarks" className="space-y-4">
          <TabsList>
            <TabsTrigger value="benchmarks">Salary Benchmarks ({benchmarks.length})</TabsTrigger>
            <TabsTrigger value="radar">Salary Anomaly Radar ({anomalies.length})</TabsTrigger>
            <TabsTrigger value="datasets">Training Datasets ({datasets.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="benchmarks">
            <Card className="p-4 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    <th className="py-2 pr-3">Category & Role</th>
                    <th className="py-2 pr-3">Location / Exp</th>
                    <th className="py-2 pr-3">Range (Min–Max / Upper)</th>
                    <th className="py-2 pr-3">Source & Updated</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {benchmarks.map((bm) => (
                    <tr key={bm.benchmark_id}>
                      <td className="py-2.5 pr-3 font-bold text-[var(--text-primary)]">
                        {bm.role_category}
                      </td>
                      <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                        {bm.location} · {bm.experience_level}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {bm.currency} {bm.min_expected.toLocaleString()}–{bm.max_expected.toLocaleString()} (Med {bm.median_expected.toLocaleString()} / {bm.period})
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="text-[var(--text-secondary)]">{bm.source_name}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {bm.collection_date}
                          </span>
                          {bm.is_outdated && <Badge variant="medium">Outdated</Badge>}
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        {bm.benchmark_id.startsWith('BM-CST-') ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              void deleteSalaryBenchmarkApi(bm.benchmark_id).then(() => {
                                setBenchmarks((p) => p.filter((x) => x.benchmark_id !== bm.benchmark_id));
                                toast.success('Custom benchmark removed.');
                              });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" />
                          </Button>
                        ) : (
                          <Badge variant="neutral">Built-in</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </TabsContent>

          <TabsContent value="radar">
            <Card className="p-5 space-y-4">
              {anomalyNote && (
                <div className="flex items-start gap-2 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#FCD34D]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{anomalyNote}</span>
                </div>
              )}
              {anomalies.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                  No compensation anomalies surfaced from scanned postings yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {anomalies.map((a) => (
                    <div
                      key={a.analysis_id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[var(--text-primary)]">{a.job_title}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Advertised: <strong>{a.advertised_salary}</strong> vs Median{' '}
                          {a.benchmark_currency} {a.benchmark_median} ({a.location})
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="high">{a.status}</Badge>
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/admin/black-box/${encodeURIComponent(a.analysis_id)}`}>
                            Black Box <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="datasets">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {datasets.map((ds) => (
                  <Card key={ds.id} className="p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Database className="h-4 w-4 text-[#FB7185]" />
                          <Badge variant={ds.is_builtin ? 'neutral' : 'primary'}>{ds.source}</Badge>
                        </div>
                        <h3 className="mt-2 font-bold text-sm text-[var(--text-primary)]">{ds.name}</h3>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">{ds.description}</p>
                      </div>
                      {!ds.is_builtin && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(ds)}
                          aria-label={`Delete dataset ${ds.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5 text-center font-mono text-xs">
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] block">Rows</span>
                        <strong>{ds.row_count}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] block">Genuine</span>
                        <strong className="text-[#10B981]">{ds.genuine_count}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] block">Fraud</span>
                        <strong className="text-[#FB7185]">{ds.fraudulent_count}</strong>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {Object.keys(canonicalColumns).length > 0 && (
                <Card className="p-4 space-y-2">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Canonical Preprocessing Columns
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(canonicalColumns).map(([k, v]) => (
                      <Badge key={k} variant="neutral" className="font-mono text-[10px]">
                        {k}: {v}
                      </Badge>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Benchmark Dialog */}
      <Dialog open={bmOpen} onOpenChange={setBmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BadgeDollarSign className="h-4 w-4 text-[#FB7185]" />
              Add Salary Benchmark
            </DialogTitle>
            <DialogDescription>
              Register a traceable market benchmark range for Salary Reality Check evaluation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddBenchmark} className="space-y-3">
            <input
              type="text"
              required
              value={roleCategory}
              onChange={(e) => setRoleCategory(e.target.value)}
              placeholder="Role category (e.g. Cybersecurity Intern) *"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={bmLocation}
                onChange={(e) => setBmLocation(e.target.value)}
                placeholder="Location"
                className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={bmExp}
                onChange={(e) => setBmExp(e.target.value)}
                placeholder="Experience tier"
                className="h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              <input type="number" value={minExp} onChange={(e) => setMinExp(e.target.value)} placeholder="Min" className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 text-xs text-[var(--text-primary)]" />
              <input type="number" value={medExp} onChange={(e) => setMedExp(e.target.value)} placeholder="Med" className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 text-xs text-[var(--text-primary)]" />
              <input type="number" value={maxExp} onChange={(e) => setMaxExp(e.target.value)} placeholder="Max" className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 text-xs text-[var(--text-primary)]" />
              <input type="number" value={upperExp} onChange={(e) => setUpperExp(e.target.value)} placeholder="Upper" className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2 text-xs text-[var(--text-primary)]" />
            </div>
            <input
              type="text"
              value={bmSource}
              onChange={(e) => setBmSource(e.target.value)}
              placeholder="Source attribution"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-3 text-xs text-[var(--text-primary)]"
            />
            <Button type="submit" variant="primary" size="md" className="w-full">
              Save Benchmark
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload Dataset Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Register or Upload Dataset</DialogTitle>
            <DialogDescription>
              Upload a CSV or JSON file to validate labeled rows.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateDataset} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField id="ds-name" label="Dataset Name" required value={name} onChange={(e) => setName(e.target.value)} />
              <TextField id="ds-source" label="Source Label" value={source} onChange={(e) => setSource(e.target.value)} />
            </div>
            <input type="file" accept=".csv,.json" onChange={handleFileSelect} className="text-xs" />
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3 font-mono text-xs text-[var(--text-primary)]"
            />
            <Button type="submit" variant="primary" disabled={submitting} className="w-full">
              {submitting ? 'Parsing...' : 'Register Dataset'}
            </Button>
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
        onConfirm={handleDeleteDataset}
      />
    </DashboardLayout>
  );
}
