import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Dna, GitCompare, Info } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CommandSectionHeader,
  DataOriginBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  compareDnaItemsApi,
  fetchDnaClustersApi,
  type DataOrigin,
  type DnaComparisonResponseDTO,
  type DnaMatchDTO,
} from '@/services/adminIntel.service';

export function AdminScamDnaPage() {
  const [items, setItems] = useState<
    Array<{ id: string; title: string; company: string; risk_score: number; data_origin: DataOrigin }>
  >([]);
  const [matches, setMatches] = useState<DnaMatchDTO[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparison, setComparison] = useState<DnaComparisonResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  const loadDna = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchDnaClustersApi();
      setItems(res.items);
      setMatches(res.matches);
      setDisclaimer(res.disclaimer);
      if (res.items.length >= 2 && selectedIds.length === 0) {
        setSelectedIds([res.items[0].id, res.items[1].id]);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load Scam DNA Laboratory.');
    } finally {
      setLoading(false);
    }
  }, [selectedIds.length]);

  useEffect(() => {
    void loadDna();
  }, [loadDna]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        toast.info('Select up to 4 postings for side-by-side DNA comparison.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleRunCompare = async () => {
    if (selectedIds.length < 2) {
      toast.error('Select at least 2 job postings to compare.');
      return;
    }
    setComparing(true);
    try {
      const res = await compareDnaItemsApi(selectedIds);
      setComparison(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setComparing(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Scam DNA Laboratory"
      subtitle="Suspicious-pattern matching across job wording, payment phrases, and shared recruiter contact traits"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="PATTERN & TEMPLATE SIMILARITY"
          title="Scam DNA Matching & Side-by-Side Comparison"
          description="Detects repeated solicitation phrases, common links, and shared recruiter details across postings."
          onRefresh={() => void loadDna()}
          loading={loading}
        />

        {disclaimer && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FCD34D]">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{disclaimer}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Select Listings to Compare */}
          <Card className="lg:col-span-5 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <div className="flex items-center gap-2">
                <GitCompare className="h-4 w-4 text-[#FB7185]" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Select Listings ({selectedIds.length}/4)
                </h3>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={selectedIds.length < 2 || comparing}
                onClick={() => void handleRunCompare()}
              >
                {comparing ? 'Comparing...' : 'Compare Selected'}
              </Button>
            </div>

            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {items.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#E11D48] bg-[#BE123C]/15'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-bg)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <DataOriginBadge origin={item.data_origin} />
                        <Badge variant="neutral" className="font-mono text-[10px]">
                          {item.risk_score}%
                        </Badge>
                      </div>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-[var(--text-muted)]">
                      {item.company} · {item.id}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Right: Detected Similarity Pairs */}
          <Card className="lg:col-span-7 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <Dna className="h-4 w-4 text-[#FB7185]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Detected Similarity Pairs
              </h3>
            </div>

            {matches.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No overlapping DNA clusters above threshold yet. Submit more postings or compare two listings manually.
              </p>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {matches.map((m) => (
                  <div
                    key={m.pair_id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {m.source_title} ↔ {m.target_title}
                      </div>
                      <div className="flex items-center gap-2">
                        <DataOriginBadge origin={m.data_origin} />
                        <Badge variant="high" className="font-mono">
                          {m.similarity_score}% Match
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {m.matching_characteristics.slice(0, 5).map((ch) => (
                        <Badge key={ch} variant="neutral" className="text-[10px]">
                          {ch}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {m.supporting_evidence.join(' · ')}
                    </p>
                    {m.related_case_id && (
                      <Link
                        to={`/admin/black-box/${encodeURIComponent(m.related_case_id)}`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#FB7185] hover:underline"
                      >
                        Inspect Case {m.related_case_id}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Comparison Output */}
        {comparison && (
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Side-by-Side Comparison Results
              </h3>
              <span className="font-mono text-[11px] text-[#FCD34D]">
                Shared Traits: {comparison.shared_phrases.join(', ') || 'Minimal overlap'}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {comparison.items.map((it) => (
                <div
                  key={it.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[var(--text-primary)]">{it.title}</span>
                    <Badge variant={it.risk_score >= 65 ? 'high' : 'medium'} className="font-mono">
                      Risk {it.risk_score}/100
                    </Badge>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {it.company} · {it.recruiter_email || 'No email'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">{it.description_excerpt}</p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
