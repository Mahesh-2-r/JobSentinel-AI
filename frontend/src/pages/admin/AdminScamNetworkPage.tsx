import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowUpRight, Info, Network } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/context/ThemeContext';
import {
  CommandSectionHeader,
  DataOriginBadge,
} from '@/components/admin/AdminCommandPrimitives';
import {
  fetchScamNetworkApi,
  updateNetworkEdgeApi,
  type NetworkEdgeDTO,
  type NetworkNodeDTO,
  type ScamNetworkResponseDTO,
} from '@/services/adminIntel.service';

export function AdminScamNetworkPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [network, setNetwork] = useState<ScamNetworkResponseDTO | null>(null);
  const [relFilter, setRelFilter] = useState<string>('all');
  const [selectedNode, setSelectedNode] = useState<NetworkNodeDTO | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<NetworkEdgeDTO | null>(null);
  const [edgeStatus, setEdgeStatus] = useState<'confirmed' | 'suspected' | 'unverified'>('unverified');
  const [edgeNotes, setEdgeNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingEdge, setSavingEdge] = useState(false);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchScamNetworkApi(relFilter === 'all' ? undefined : relFilter);
      setNetwork(res);
      if (res.nodes.length > 0 && !selectedNode) {
        setSelectedNode(res.nodes[0]);
      }
      if (res.edges.length > 0 && !selectedEdge) {
        setSelectedEdge(res.edges[0]);
        setEdgeStatus(res.edges[0].verification_status);
        setEdgeNotes(res.edges[0].notes);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load Scam Network Explorer.');
    } finally {
      setLoading(false);
    }
  }, [relFilter, selectedEdge, selectedNode]);

  useEffect(() => {
    void loadGraph();
  }, [loadGraph]);

  const { flowNodes, flowEdges } = useMemo(() => {
    if (!network) return { flowNodes: [] as Node[], flowEdges: [] as Edge[] };

    const cols: Record<string, number> = {
      job_posting: 0,
      company_name: 1,
      recruiter_email: 2,
      website_domain: 3,
      application_link: 3,
      payment_indicator: 4,
    };
    const rowCounts: Record<number, number> = {};

    const nodes: Node[] = network.nodes.map((n) => {
      const col = cols[n.node_type] ?? 2;
      const row = rowCounts[col] ?? 0;
      rowCounts[col] = row + 1;
      const borderColor =
        n.risk_level === 'High'
          ? '#FB7185'
          : n.risk_level === 'Medium'
            ? '#F59E0B'
            : '#10B981';
      return {
        id: n.id,
        position: { x: col * 290 + 24, y: row * 128 + 28 },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: `${n.label}\n[${n.node_type.replace(/_/g, ' ')}]`,
        },
        style: {
          background: isDark ? '#160B10' : '#FFFFFF',
          color: isDark ? '#F8F4F6' : '#1F0B12',
          border: `1.5px solid ${borderColor}`,
          borderRadius: 10,
          padding: '8px 10px',
          fontSize: 11,
          width: 210,
          whiteSpace: 'pre-line',
        },
      };
    });

    const edges: Edge[] = network.edges.map((e) => {
      const color =
        e.verification_status === 'confirmed'
          ? isDark
            ? '#FB7185'
            : '#BE123C'
          : e.verification_status === 'suspected'
            ? isDark
              ? '#F59E0B'
              : '#D97706'
            : isDark
              ? '#8E7B84'
              : '#7C5C68';
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: `${e.relationship_type.replace(/_/g, ' ')} (${e.verification_status})`,
        animated: e.verification_status === 'suspected',
        markerEnd: { type: MarkerType.ArrowClosed, color },
        style: { stroke: color, strokeWidth: 1.8 },
        labelStyle: { fill: isDark ? '#C4B4BC' : '#583B46', fontSize: 10 },
        labelBgStyle: { fill: isDark ? '#130B10' : '#FFFFFF', fillOpacity: 0.92 },
      };
    });

    return { flowNodes: nodes, flowEdges: edges };
  }, [network, isDark]);

  const handleSaveEdge = async () => {
    if (!selectedEdge) return;
    setSavingEdge(true);
    try {
      await updateNetworkEdgeApi(selectedEdge.id, {
        verification_status: edgeStatus,
        notes: edgeNotes,
      });
      toast.success(`Edge updated to "${edgeStatus}".`);
      void loadGraph();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save edge verification.');
    } finally {
      setSavingEdge(false);
    }
  };

  return (
    <DashboardLayout
      role="admin"
      title="Scam Network Explorer"
      subtitle="Interactive entity relationship graph mapping overlapping emails, domains, companies, and payment flags"
    >
      <div className="space-y-5">
        <CommandSectionHeader
          eyebrow="ENTITY CORRELATION GRAPH"
          title="Relationship & Cluster Explorer"
          description="Click any node or connecting edge to inspect linked postings, add investigator notes, and confirm or flag relationships."
          onRefresh={() => void loadGraph()}
          loading={loading}
          actions={
            <select
              aria-label="Filter graph by relationship type"
              value={relFilter}
              onChange={(e) => setRelFilter(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 text-xs text-[var(--text-primary)]"
            >
              <option value="all">All Relationship Types</option>
              <option value="claimed_company">Claimed Company</option>
              <option value="recruiter_contact">Recruiter Email</option>
              <option value="email_domain">Email Domain</option>
              <option value="application_domain">Application Domain</option>
              <option value="payment_demand">Payment Demand</option>
            </select>
          }
        />

        {network?.disclaimer && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-2.5 text-xs text-[#FCD34D]">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{network.disclaimer}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Graph Canvas */}
          <Card className="lg:col-span-8 p-2 overflow-hidden">
            <div className="h-[440px] sm:h-[500px] w-full rounded-lg bg-[var(--surface-subtle)] dark:bg-[#090407]">
              {flowNodes.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                  {loading ? 'Loading entity relationship graph...' : 'No correlated entities match the current filter.'}
                </div>
              ) : (
                <ReactFlow
                  key={`${relFilter}-${flowNodes.length}-${flowEdges.length}-${theme}`}
                  nodes={flowNodes}
                  edges={flowEdges}
                  style={{ backgroundColor: isDark ? '#090407' : '#F6EFF2' }}
                  fitView
                  fitViewOptions={{ padding: 0.2 }}
                  minZoom={0.35}
                  maxZoom={1.6}
                  proOptions={{ hideAttribution: true }}
                  onNodeClick={(_evt, node) => {
                    const found = network?.nodes.find((n) => n.id === node.id) || null;
                    setSelectedNode(found);
                  }}
                  onEdgeClick={(_evt, edge) => {
                    const found = network?.edges.find((e) => e.id === edge.id) || null;
                    setSelectedEdge(found);
                    if (found) {
                      setEdgeStatus(found.verification_status);
                      setEdgeNotes(found.notes);
                    }
                  }}
                >
                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={18}
                    size={1}
                    bgColor={isDark ? '#090407' : '#F6EFF2'}
                    color={isDark ? 'rgba(220,38,69,0.28)' : 'rgba(159,18,57,0.22)'}
                  />
                  <Controls />
                </ReactFlow>
              )}
            </div>
          </Card>

          {/* Right Inspector: Node & Edge Controls */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2">
                  <Network className="h-4 w-4 text-[#FB7185]" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Selected Node Inspector
                  </h3>
                </div>
                {selectedNode && <DataOriginBadge origin={selectedNode.data_origin} />}
              </div>

              {!selectedNode ? (
                <p className="text-xs text-[var(--text-muted)]">
                  Click any node inside the graph to inspect connected postings and entity metadata.
                </p>
              ) : (
                <div className="space-y-2.5 text-xs">
                  <Badge variant={selectedNode.risk_level === 'High' ? 'high' : selectedNode.risk_level === 'Medium' ? 'medium' : 'low'}>
                    {selectedNode.node_type.replace(/_/g, ' ')} · {selectedNode.risk_level} Risk
                  </Badge>
                  <p className="font-bold text-sm text-[var(--text-primary)]">
                    {selectedNode.label}
                  </p>
                  {selectedNode.sublabel && (
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      {selectedNode.sublabel}
                    </p>
                  )}
                  {selectedNode.reference_id && (
                    <Button asChild variant="primary" size="sm" className="w-full">
                      <Link to={`/admin/black-box/${encodeURIComponent(selectedNode.reference_id)}`}>
                        <span>Open Black Box Case File</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </Card>

            <Card className="p-4 space-y-3">
              <div className="border-b border-[var(--border-subtle)] pb-2.5">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Relationship Link Verification
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Click an edge line or select below to annotate status
                </p>
              </div>

              {network && network.edges.length > 0 && (
                <select
                  aria-label="Select relationship edge"
                  value={selectedEdge?.id || ''}
                  onChange={(e) => {
                    const found = network.edges.find((ed) => ed.id === e.target.value) || null;
                    setSelectedEdge(found);
                    if (found) {
                      setEdgeStatus(found.verification_status);
                      setEdgeNotes(found.notes);
                    }
                  }}
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  {network.edges.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.relationship_type}: {ed.source.split('::')[1]} → {ed.target.split('::')[1]}
                    </option>
                  ))}
                </select>
              )}

              {selectedEdge && (
                <div className="space-y-3">
                  <select
                    aria-label="Edge verification status"
                    value={edgeStatus}
                    onChange={(e) =>
                      setEdgeStatus(e.target.value as 'confirmed' | 'suspected' | 'unverified')
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] px-2.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value="unverified">Unverified</option>
                    <option value="suspected">Suspected</option>
                    <option value="confirmed">Confirmed</option>
                  </select>

                  <textarea
                    rows={3}
                    value={edgeNotes}
                    onChange={(e) => setEdgeNotes(e.target.value)}
                    placeholder="Add investigator note about this link..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-bg)] p-2.5 text-xs text-[var(--text-primary)]"
                  />

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={savingEdge}
                    onClick={() => void handleSaveEdge()}
                  >
                    Save Relationship Status
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
