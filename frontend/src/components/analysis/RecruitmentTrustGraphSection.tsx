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
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Landmark,
  Mail,
  Network,
  Phone,
  ShieldAlert,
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
import { Button } from '@/components/ui/button';
import type {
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
          <Network className="h-5 w-5 text-[#2563EB]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Section C — Recruitment Trust Graph
          </h2>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          Graph relationship data is not available for this archived scan record. Re-scan to
          build the interactive entity trust graph.
        </p>
      </Card>
    );
  }

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReduced ? { duration: 0 } : { duration: 0.25 }}
      className="space-y-6"
    >
      <Card className="p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/15 dark:text-[#60A5FA]">
                <Network className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Recruitment Trust Graph
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Interactive consistency graph of job posting, employer, email, website, and report entities. Click any node to inspect evidence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {trustGraph.verified_count > 0 && (
              <Badge variant="low">{trustGraph.verified_count} Verified</Badge>
            )}
            {trustGraph.consistent_count > 0 && (
              <Badge variant="primary">{trustGraph.consistent_count} Consistent</Badge>
            )}
            {trustGraph.inconsistent_count > 0 && (
              <Badge variant="medium">{trustGraph.inconsistent_count} Inconsistent</Badge>
            )}
            {trustGraph.suspicious_count > 0 && (
              <Badge variant="high">{trustGraph.suspicious_count} Suspicious</Badge>
            )}
            <Badge variant="neutral">{trustGraph.unverified_count} Unverified</Badge>
          </div>
        </div>

        {/* Summary Note */}
        <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          {trustGraph.summary}
        </p>

        {/* Compact Legend */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Legend:
          </span>
          {(Object.keys(STATE_STYLE_MAP) as TrustVerificationState[]).map((key) => (
            <span key={key} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATE_STYLE_MAP[key].color }}
              />
              {STATE_STYLE_MAP[key].label}
            </span>
          ))}
        </div>

        {/* Interactive Graph Canvas + Node Evidence Inspector */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 h-[380px] sm:h-[430px] rounded-xl border border-[var(--border-subtle)] bg-[#F8FAFC] dark:bg-[#081C2D] overflow-hidden">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              fitView
              fitViewOptions={{ padding: 0.22 }}
              minZoom={0.45}
              maxZoom={1.6}
              nodesDraggable={false}
              nodesConnectable={false}
              onNodeClick={(_event, node) => {
                setSelectedNodeId(node.id);
              }}
              proOptions={{ hideAttribution: true }}
            >
              <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#94A3B8" />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>

          {/* Selected Node Inspector */}
          <div className="lg:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 flex flex-col justify-between gap-4">
            {selectedEntity ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: STATE_STYLE_MAP[selectedEntity.status].bg,
                        color: STATE_STYLE_MAP[selectedEntity.status].color,
                      }}
                    >
                      <EntityIcon type={selectedEntity.entity_type} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {selectedEntity.label}
                      </p>
                      <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        {selectedEntity.entity_type.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  <Badge variant={STATE_STYLE_MAP[selectedEntity.status].badgeVariant}>
                    {STATE_STYLE_MAP[selectedEntity.status].label}
                  </Badge>
                </div>

                {selectedEntity.value && (
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] break-all">
                    {selectedEntity.value}
                  </div>
                )}

                <div className="space-y-1">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Observed Evidence
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {selectedEntity.evidence}
                  </p>
                </div>

                <div className="space-y-1 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                  <p className="text-[var(--text-muted)]">
                    Source:{' '}
                    <span className="font-medium text-[var(--text-primary)]">
                      {selectedEntity.source_name}
                    </span>
                  </p>
                  {selectedEntity.source_url && (
                    <a
                      href={selectedEntity.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                    >
                      Inspect reference URL <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Select any entity node in the graph to inspect its verification details.
              </p>
            )}

            {selectedEntity && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDialogNode(selectedEntity)}
                className="w-full"
              >
                Open Full Node Details
              </Button>
            )}
          </div>
        </div>

        {/* Verification Checks & Accessible Entity Accordion */}
        <Accordion type="multiple" className="w-full">
          <AccordionItem value="verification-checks">
            <AccordionTrigger className="text-xs sm:text-sm">
              External &amp; Internal Verification Checks ({trustGraph.verification_checks.length})
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2.5">
                {trustGraph.verification_checks.map((chk, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {chk.source_name}
                      </p>
                      {chk.notes && (
                        <p className="text-[var(--text-secondary)]">{chk.notes}</p>
                      )}
                      <p className="font-mono text-[10px] text-[var(--text-muted)]">
                        Freshness: {chk.freshness}
                      </p>
                    </div>
                    <Badge
                      variant={
                        chk.verification_status === 'verified' || chk.verification_status === 'consistent'
                          ? 'low'
                          : chk.verification_status === 'corroborated' || chk.verification_status === 'inconsistent'
                          ? 'high'
                          : 'neutral'
                      }
                      className="self-start sm:self-center font-mono text-[10px]"
                    >
                      {chk.verification_status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="accessible-relationships">
            <AccordionTrigger className="text-xs sm:text-sm">
              Entity Relationships Table ({trustGraph.edges.length} connections)
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2">
                {trustGraph.edges.map((edge) => {
                  const meta = STATE_STYLE_MAP[edge.status] ?? STATE_STYLE_MAP.unverified;
                  const srcNode = trustGraph.nodes.find((n) => n.id === edge.source);
                  const tgtNode = trustGraph.nodes.find((n) => n.id === edge.target);
                  return (
                    <div
                      key={edge.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs"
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
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>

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

