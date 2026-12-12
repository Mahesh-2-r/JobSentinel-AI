import { useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  Globe,
  HelpCircle,
  Landmark,
  Link2,
  Mail,
  Network,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/watermelon/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type {
  RecruiterCheckStatus,
  RecruiterVerificationItem,
  RecruitmentTrustGraphResult,
  TrustEntityType,
  TrustGraphNode,
  TrustVerificationState,
} from '@/types/analysis.types';

interface RecruitmentTrustGraphSectionProps {
  trustGraph?: RecruitmentTrustGraphResult | null;
}

const STATE_STYLE_MAP: Record<
  TrustVerificationState,
  {
    color: string;
    bg: string;
    border: string;
    badgeVariant: 'low' | 'primary' | 'medium' | 'high' | 'neutral';
    label: string;
  }
> = {
  verified: {
    color: '#0F766E',
    bg: 'rgba(15, 118, 110, 0.12)',
    border: '#0F766E',
    badgeVariant: 'low',
    label: 'Verified',
  },
  consistent: {
    color: '#2563EB',
    bg: 'rgba(37, 99, 235, 0.12)',
    border: '#2563EB',
    badgeVariant: 'primary',
    label: 'Consistent',
  },
  inconsistent: {
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.12)',
    border: '#D97706',
    badgeVariant: 'medium',
    label: 'Inconsistent',
  },
  unverified: {
    color: '#64748B',
    bg: 'rgba(100, 116, 139, 0.12)',
    border: '#94A3B8',
    badgeVariant: 'neutral',
    label: 'Unverified',
  },
  suspicious: {
    color: '#DC2626',
    bg: 'rgba(220, 38, 38, 0.12)',
    border: '#DC2626',
    badgeVariant: 'high',
    label: 'Suspicious',
  },
};

function getCheckStatusMeta(status: RecruiterCheckStatus): {
  variant: 'low' | 'primary' | 'neutral' | 'high' | 'medium';
  icon: typeof CheckCircle2;
  iconClass: string;
} {
  switch (status) {
    case 'Verified':
      return {
        variant: 'low',
        icon: ShieldCheck,
        iconClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
      };
    case 'Consistent':
      return {
        variant: 'primary',
        icon: CheckCircle2,
        iconClass: 'text-[#2563EB] dark:text-[#60A5FA]',
      };
    case 'Suspicious':
      return {
        variant: 'high',
        icon: ShieldAlert,
        iconClass: 'text-[#DC2626] dark:text-[#F87171]',
      };
    case 'Not checked':
      return {
        variant: 'neutral',
        icon: HelpCircle,
        iconClass: 'text-slate-500 dark:text-slate-400',
      };
    default:
      return {
        variant: 'neutral',
        icon: HelpCircle,
        iconClass: 'text-slate-600 dark:text-slate-300',
      };
  }
}

function getItemLeadingIcon(key: RecruiterVerificationItem['key']) {
  switch (key) {
    case 'company_identity':
      return Building2;
    case 'recruiter_email':
      return Mail;
    case 'company_website':
      return Globe;
    case 'contact_consistency':
      return Link2;
  }
}

function deriveFallbackVerificationItems(
  graph: RecruitmentTrustGraphResult
): RecruiterVerificationItem[] {
  const companyNode = graph.nodes.find((n) => n.entity_type === 'company');
  const emailNode = graph.nodes.find((n) => n.entity_type === 'recruiter_email');
  const websiteNode = graph.nodes.find((n) => n.entity_type === 'company_website');
  const mapNodeStatus = (s?: TrustVerificationState): RecruiterCheckStatus => {
    if (s === 'verified') return 'Verified';
    if (s === 'consistent') return 'Consistent';
    if (s === 'suspicious' || s === 'inconsistent') return 'Suspicious';
    return 'Unverified';
  };
  return [
    {
      key: 'company_identity',
      label: 'Company identity',
      value: companyNode?.value ?? null,
      status: companyNode ? mapNodeStatus(companyNode.status) : 'Not checked',
      explanation:
        companyNode?.evidence ||
        'Company registration could not be independently confirmed.',
      source_name: companyNode?.source_name ?? 'Submitted Job Posting',
      verified_at: companyNode?.retrieved_at ?? null,
    },
    {
      key: 'recruiter_email',
      label: 'Recruiter email',
      value: emailNode?.value ?? null,
      status: emailNode ? mapNodeStatus(emailNode.status) : 'Not checked',
      explanation:
        emailNode?.evidence || 'No recruiter email address was supplied.',
      source_name: emailNode?.source_name ?? 'Email Check',
      verified_at: emailNode?.retrieved_at ?? null,
    },
    {
      key: 'company_website',
      label: 'Company website',
      value: websiteNode?.value ?? null,
      status: websiteNode ? mapNodeStatus(websiteNode.status) : 'Not checked',
      explanation:
        websiteNode?.evidence || 'No official company website was supplied.',
      source_name: websiteNode?.source_name ?? 'Submitted Job Posting',
      verified_at: websiteNode?.retrieved_at ?? null,
    },
    {
      key: 'contact_consistency',
      label: 'Contact and communication consistency',
      value: null,
      status:
        graph.suspicious_count > 0 || graph.inconsistent_count > 0
          ? 'Suspicious'
          : graph.consistent_count > 0 || graph.verified_count > 0
          ? 'Consistent'
          : 'Unverified',
      explanation: graph.summary,
      source_name: 'Domain & Channel Consistency Check',
      verified_at: null,
    },
  ];
}

function EntityIcon({ type }: { type: TrustEntityType }) {
  switch (type) {
    case 'company':
      return <Building2 className="h-4 w-4 shrink-0" />;
    case 'company_website':
      return <Globe className="h-4 w-4 shrink-0" />;
    case 'website_domain':
      return <Network className="h-4 w-4 shrink-0" />;
    case 'recruiter':
      return <User className="h-4 w-4 shrink-0" />;
    case 'recruiter_email':
      return <Mail className="h-4 w-4 shrink-0" />;
    case 'phone_number':
      return <Phone className="h-4 w-4 shrink-0" />;
    case 'public_professional_profile':
      return <UserCheck className="h-4 w-4 shrink-0" />;
    case 'company_registration_record':
      return <Landmark className="h-4 w-4 shrink-0" />;
    case 'public_fraud_report':
      return <ShieldAlert className="h-4 w-4 shrink-0" />;
    default:
      return <FileText className="h-4 w-4 shrink-0" />;
  }
}

type TrustFlowNodeData = {
  entity: TrustGraphNode;
  selected: boolean;
};

type TrustFlowNode = Node<TrustFlowNodeData, 'trustEntity'>;

function TrustEntityFlowNode({ data }: NodeProps<TrustFlowNode>) {
  const { entity, selected } = data;
  const theme = STATE_STYLE_MAP[entity.status] ?? STATE_STYLE_MAP.unverified;

  return (
    <div
      className="min-w-[185px] max-w-[220px] rounded-xl border-2 bg-[var(--surface-card)] px-3 py-2.5 shadow-sm transition-shadow cursor-pointer"
      style={{
        borderColor: selected ? '#2563EB' : theme.border,
        boxShadow: selected ? '0 0 0 3px rgba(37, 99, 235, 0.22)' : undefined,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !bg-[#64748B] !border-white"
      />
      <div className="flex items-start justify-between gap-2">
        <div
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0"
          style={{ backgroundColor: theme.bg, color: theme.color }}
        >
          <EntityIcon type={entity.entity_type} />
        </div>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
          style={{ backgroundColor: theme.bg, color: theme.color }}
        >
          {theme.label}
        </span>
      </div>
      <p className="mt-2 truncate text-xs font-bold text-[var(--text-primary)]">
        {entity.label}
      </p>
      <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">
        {entity.entity_type.replace(/_/g, ' ')}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !bg-[#64748B] !border-white"
      />
    </div>
  );
}

const NODE_TYPES = { trustEntity: TrustEntityFlowNode };

function computeNodePositions(nodes: TrustGraphNode[]): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {};
  let fraudOffset = 0;

  for (const node of nodes) {
    if (node.entity_type === 'job_posting') {
      pos[node.id] = { x: 40, y: 120 };
    } else if (node.entity_type === 'company') {
      pos[node.id] = { x: 340, y: 120 };
    } else if (node.entity_type === 'company_website') {
      pos[node.id] = { x: 640, y: 30 };
    } else if (node.entity_type === 'website_domain' && node.id === 'node_website_domain') {
      pos[node.id] = { x: 920, y: 30 };
    } else if (node.entity_type === 'website_domain') {
      pos[node.id] = { x: 340, y: 15 };
    } else if (node.entity_type === 'recruiter') {
      pos[node.id] = { x: 40, y: 270 };
    } else if (node.entity_type === 'recruiter_email') {
      pos[node.id] = { x: 340, y: 270 };
    } else if (node.entity_type === 'public_professional_profile') {
      pos[node.id] = { x: 640, y: 270 };
    } else if (node.entity_type === 'phone_number') {
      pos[node.id] = { x: 40, y: 15 };
    } else if (node.entity_type === 'public_fraud_report') {
      pos[node.id] = { x: 640, y: 155 + fraudOffset * 115 };
      fraudOffset += 1;
    } else {
      pos[node.id] = { x: 640, y: 360 };
    }
  }
  return pos;
}

export function RecruitmentTrustGraphSection({
  trustGraph,
}: RecruitmentTrustGraphSectionProps) {
  const prefersReduced = useReducedMotion();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [dialogNode, setDialogNode] = useState<TrustGraphNode | null>(null);

  const selectedEntity = useMemo(() => {
    if (!trustGraph || trustGraph.nodes.length === 0) return null;
    return (
      trustGraph.nodes.find((n) => n.id === selectedNodeId) ??
      trustGraph.nodes.find((n) => n.entity_type === 'recruiter_email') ??
      trustGraph.nodes[0]
    );
  }, [trustGraph, selectedNodeId]);

  const { flowNodes, flowEdges } = useMemo(() => {
    if (!trustGraph) {
      return { flowNodes: [] as TrustFlowNode[], flowEdges: [] as Edge[] };
    }
    const positions = computeNodePositions(trustGraph.nodes);

    const nodes: TrustFlowNode[] = trustGraph.nodes.map((entity, idx) => ({
      id: entity.id,
      type: 'trustEntity',
      position: positions[entity.id] ?? { x: (idx % 3) * 280, y: Math.floor(idx / 3) * 140 },
      data: {
        entity,
        selected: selectedEntity?.id === entity.id,
      },
    }));

    const edges: Edge[] = trustGraph.edges.map((edge) => {
      const styleMeta = STATE_STYLE_MAP[edge.status] ?? STATE_STYLE_MAP.unverified;
      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        type: 'smoothstep',
        animated: !prefersReduced && edge.status === 'suspicious',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: styleMeta.color,
        },
        style: {
          stroke: styleMeta.color,
          strokeWidth: edge.status === 'suspicious' || edge.status === 'inconsistent' ? 2.4 : 1.8,
          strokeDasharray:
            edge.status === 'unverified' || edge.status === 'inconsistent' ? '5 4' : undefined,
        },
        labelStyle: {
          fill: '#475569',
          fontSize: 10,
          fontWeight: 600,
        },
        labelBgStyle: {
          fill: '#FFFFFF',
          fillOpacity: 0.92,
        },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 6,
      };
    });

    return { flowNodes: nodes, flowEdges: edges };
  }, [trustGraph, selectedEntity?.id, prefersReduced]);

  if (!trustGraph) {
    return (
      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Recruitment Trust Check
          </h2>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Recruiter verification data is not available for this archived scan record. Re-scan to
          check company identity, email domain, and contact consistency.
        </p>
      </Card>
    );
  }

  const verificationItems =
    trustGraph.verification_items && trustGraph.verification_items.length > 0
      ? trustGraph.verification_items
      : deriveFallbackVerificationItems(trustGraph);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
      className="space-y-5"
    >
      {/* Simple Default Recruiter Verification Card */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#2563EB] shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Recruitment Trust Check
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Can I establish who is recruiting me?
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--text-secondary)] max-w-md">
            Checks employer identity, email domain, website, and contact consistency without treating missing or personal details alone as proof of fraud.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {verificationItems.map((item) => {
            const statusMeta = getCheckStatusMeta(item.status);
            const StatusIcon = statusMeta.icon;
            const LeadingIcon = getItemLeadingIcon(item.key);
            return (
              <div
                key={item.key}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[#2563EB] shrink-0">
                      <LeadingIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {item.label}
                      </p>
                      {item.value && (
                        <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                          {item.value}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={statusMeta.variant} className="shrink-0">
                    <StatusIcon className="h-3 w-3" />
                    {item.status}
                  </Badge>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.explanation}
                </p>

                {item.source_name && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Source: {item.source_name}
                    {item.verified_at
                      ? ` · Checked ${new Date(item.verified_at).toLocaleDateString()}`
                      : ''}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Optional Advanced Verification Details Accordion (Contains Interactive Trust Graph) */}
      <Accordion type="single" collapsible>
        <AccordionItem value="advanced-trust-graph">
          <AccordionTrigger>
            <span className="inline-flex items-center gap-2">
              <Network className="h-4 w-4 text-[#2563EB] shrink-0" />
              Advanced verification details (interactive trust graph & verification log)
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span>{trustGraph.summary}</span>
              <div className="flex flex-wrap items-center gap-2">
                {(['verified', 'consistent', 'inconsistent', 'unverified', 'suspicious'] as const).map(
                  (state) => {
                    const meta = STATE_STYLE_MAP[state];
                    return (
                      <span
                        key={state}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 text-[10px] font-semibold"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        {meta.label}
                      </span>
                    );
                  }
                )}
              </div>
            </div>

            <div className="h-[340px] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
              <ReactFlow
                nodes={flowNodes}
                edges={flowEdges}
                nodeTypes={NODE_TYPES}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.55}
                maxZoom={1.5}
                onNodeClick={(_, node) => {
                  const entity = (node.data as TrustFlowNodeData).entity;
                  setSelectedNodeId(entity.id);
                  setDialogNode(entity);
                }}
              >
                <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#CBD5E1" />
                <Controls showInteractive={false} />
              </ReactFlow>
            </div>

            <p className="text-[11px] text-[var(--text-muted)]">
              Click any entity node in the graph to inspect the recorded evidence and verification timestamp.
            </p>

            {/* Entity Relationships */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Entity Relationships ({trustGraph.edges.length})
              </p>
              <div className="space-y-2">
                {trustGraph.edges.map((edge) => {
                  const meta = STATE_STYLE_MAP[edge.status] ?? STATE_STYLE_MAP.unverified;
                  const srcNode = trustGraph.nodes.find((n) => n.id === edge.source);
                  const tgtNode = trustGraph.nodes.find((n) => n.id === edge.target);
                  return (
                    <div
                      key={edge.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-[var(--text-primary)] break-words">
                          {srcNode?.label || edge.source} →{' '}
                          <span className="text-[#2563EB] dark:text-[#60A5FA]">{edge.label}</span> →{' '}
                          {tgtNode?.label || edge.target}
                        </p>
                        <p className="text-[var(--text-secondary)]">{edge.evidence}</p>
                      </div>
                      <Badge variant={meta.badgeVariant} className="self-start sm:self-center">
                        {meta.label}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* External Verification Checks Log */}
            {trustGraph.verification_checks.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Verification Log
                </p>
                <div className="space-y-2">
                  {trustGraph.verification_checks.map((chk, idx) => (
                    <div
                      key={`${chk.source_name}-${idx}`}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {chk.source_name}
                        </span>
                        <Badge variant="neutral" className="text-[10px]">
                          {chk.verification_status.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      {chk.notes && (
                        <p className="mt-1 text-[var(--text-secondary)]">{chk.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Node Provenance Dialog */}
      <Dialog open={Boolean(dialogNode)} onOpenChange={(open) => !open && setDialogNode(null)}>
        <DialogContent className="sm:max-w-lg">
          {dialogNode && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <EntityIcon type={dialogNode.entity_type} />
                  <span>{dialogNode.label}</span>
                </DialogTitle>
                <DialogDescription>
                  Entity type: {dialogNode.entity_type.replace(/_/g, ' ')} · Status:{' '}
                  {STATE_STYLE_MAP[dialogNode.status].label}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-sm">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 space-y-1.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Evidence Summary
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    {dialogNode.evidence}
                  </p>
                </div>

                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--text-muted)]">Source</dt>
                    <dd className="font-semibold text-[var(--text-primary)] text-right">
                      {dialogNode.source_name}
                    </dd>
                  </div>
                  {dialogNode.value && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Observed Value</dt>
                      <dd className="font-mono text-[var(--text-primary)] text-right break-all">
                        {dialogNode.value}
                      </dd>
                    </div>
                  )}
                  {dialogNode.retrieved_at && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--text-muted)]">Evaluated At</dt>
                      <dd className="font-mono text-[var(--text-primary)] text-right">
                        {new Date(dialogNode.retrieved_at).toLocaleString()}
                      </dd>
                    </div>
                  )}
                </dl>

                {dialogNode.status === 'verified' ? (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#0F766E]">
                    <CheckCircle2 className="h-4 w-4" /> Technical check corroborated this record.
                  </p>
                ) : dialogNode.status === 'suspicious' || dialogNode.status === 'inconsistent' ? (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#DC2626]">
                    <AlertTriangle className="h-4 w-4" /> Caution advised before sharing data.
                  </p>
                ) : (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <HelpCircle className="h-4 w-4" /> Independent employer check still required.
                  </p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
