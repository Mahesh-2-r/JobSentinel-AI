import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bookmark, Download, ExternalLink, ScanSearch, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { RiskBadge } from '@/components/common/RiskBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives';
import { downloadAnalysisReport } from '@/features/analyze/services/analysisService';
import { useApp } from '@/app/providers/AppProvider';

function resolveValidHttpUrl(input = {}) {
  const candidate = (input.applicationUrl || input.companyWebsite || '').trim();
  if (!candidate) return '';
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? candidate : '';
  } catch {
    return '';
  }
}

export function SavedPage() {
  const { savedAnalyses, toggleSaveOpportunity } = useApp();
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [removeTarget, setRemoveTarget] = useState(null);
  const navigate = useNavigate();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedAnalyses.filter((item) => {
      const matchesSearch =
        !q ||
        item.input.jobTitle.toLowerCase().includes(q) ||
        item.input.companyName.toLowerCase().includes(q);
      const matchesRisk =
        riskFilter === 'all' ||
        (riskFilter === 'high' && item.riskScore >= 61) ||
        (riskFilter === 'medium' && item.riskScore >= 31 && item.riskScore < 61) ||
        (riskFilter === 'low' && item.riskScore < 31);
      return matchesSearch && matchesRisk;
    });
  }, [savedAnalyses, search, riskFilter]);

  return (
    <DashboardLayout
      title="Saved Jobs"
      subtitle="Bookmarked job and internship opportunities isolated to your account"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground font-semibold font-mono">{savedAnalyses.length}</span>{' '}
            saved {savedAnalyses.length === 1 ? 'job' : 'jobs'}
          </p>
          <Button
            asChild
            size="sm"
            className="rounded-md bg-[var(--cta-bg)] hover:bg-[var(--cta-hover)] text-[var(--cta-text)] font-semibold"
          >
            <Link to="/analyze">
              <ScanSearch className="w-4 h-4" />
              Check Another Job
            </Link>
          </Button>
        </div>

        {savedAnalyses.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved jobs..."
                className="w-full h-9 pl-9 pr-3 rounded-md bg-card border border-[var(--border-strong)] text-sm text-foreground placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>

            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              aria-label="Filter saved jobs by risk level"
              className="h-9 px-3 rounded-md bg-card border border-[var(--border-strong)] text-xs text-muted-foreground focus:outline-none focus:border-[var(--brand-primary)] w-fit"
            >
              <option value="all">All Risk Levels</option>
              <option value="high">High Risk (61–100)</option>
              <option value="medium">Medium Risk (31–60)</option>
              <option value="low">Low Risk (0–30)</option>
            </select>
          </div>
        )}

        {savedAnalyses.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved jobs yet"
            description="Save any analysed job or internship from Scan History, Overview, or Results to keep it pinned here."
            actionLabel="Browse Scan History"
            onAction={() => navigate('/history')}
            secondaryAction={
              <Button
                asChild
                variant="outline"
                className="rounded-md border-[var(--border-strong)] bg-transparent text-foreground hover:bg-secondary"
              >
                <Link to="/analyze">Check a Job</Link>
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching saved jobs"
            description="Try clearing your search or switching the risk filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setRiskFilter('all');
            }}
          />
        ) : (
          <StaggerGroup className="border border-border rounded-lg bg-card shadow-[var(--shadow-card)] divide-y divide-border">
            {filtered.map((item) => {
              const originalUrl = resolveValidHttpUrl(item.input);
              return (
                <StaggerItem
                  key={item.id}
                  className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-secondary/65 transition-colors"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-3">
                      <motion.span layoutId={`risk-badge-${item.id}`} className="inline-flex">
                        <RiskBadge score={item.riskScore} level={item.riskLevel} />
                      </motion.span>
                      <span className="font-mono text-xs text-foreground">
                        {item.riskScore}
                        <span className="text-muted-foreground">/100</span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.input.companyName} · {item.input.jobType}
                      </span>
                    </div>

                    <div>
                      <Link
                        to={`/results/${item.id}`}
                        className="text-base font-display font-semibold text-foreground hover:text-[var(--brand-primary)] transition-colors"
                      >
                        <motion.span layoutId={`job-title-${item.id}`} className="inline-block">
                          {item.input.jobTitle}
                        </motion.span>
                      </Link>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-1">
                      {item.explainableReasons?.[0]}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {originalUrl && (
                      <a
                        href={originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border bg-background hover:border-[var(--brand-primary)]/45 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <span>Original Job URL</span>
                        <ExternalLink className="w-3 h-3 text-[var(--brand-primary)]" />
                      </a>
                    )}

                    <Link
                      to={`/results/${item.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] hover:underline"
                    >
                      <span>Open Details</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        downloadAnalysisReport(item);
                        toast.success('Report downloaded.');
                      }}
                      title="Download report"
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(item)}
                      title="Remove from saved"
                      className="p-1.5 rounded-md text-muted-foreground hover:text-[var(--risk-high)] hover:bg-[var(--risk-high-bg)] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => removeTarget && toggleSaveOpportunity(removeTarget.id)}
        title="Remove Saved Job"
        message={
          removeTarget
            ? `Remove "${removeTarget.input.jobTitle}" from Saved Jobs? (It stays in Scan History.)`
            : ''
        }
        confirmLabel="Remove"
      />
    </DashboardLayout>
  );
}
