import { useEffect, useMemo, useState } from 'react';
import { Globe, MapPin, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CommandSectionHeader,
  DataOriginBadge,
  SeverityBadge,
} from '@/components/admin/AdminCommandPrimitives';
import { fetchAdminJobsViaApi } from '@/services/platform.service';

interface RegionalCluster {
  region: string;
  liveScans: number;
  demoSignals: number;
  primaryPattern: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  notes: string;
  origin: 'live' | 'demo_seed';
}

const DEMO_REGIONAL_BASELINES: RegionalCluster[] = [
  {
    region: 'Bengaluru / Karnataka',
    liveScans: 0,
    demoSignals: 4,
    primaryPattern: 'Fake Backend/Frontend Internship Security Deposit',
    severity: 'High',
    notes: 'High volume of tech internship offers; monitor webmail impersonation.',
    origin: 'demo_seed',
  },
  {
    region: 'Delhi NCR / Noida',
    liveScans: 0,
    demoSignals: 5,
    primaryPattern: 'Upfront UPI Training Kit & KYC Data Harvest',
    severity: 'Critical',
    notes: 'Campus placement waves requesting Aadhaar/PAN scans pre-offer.',
    origin: 'demo_seed',
  },
  {
    region: 'Mumbai / Pune',
    liveScans: 0,
    demoSignals: 3,
    primaryPattern: 'Off-Platform WhatsApp Onboarding Redirects',
    severity: 'High',
    notes: 'Finance/KYC clerical claims routing applicants to bit.ly forms.',
    origin: 'demo_seed',
  },
  {
    region: 'Hyderabad / Telangana',
    liveScans: 0,
    demoSignals: 2,
    primaryPattern: 'Unrealistic Hourly Part-Time Payouts',
    severity: 'Medium',
    notes: 'Guaranteed weekly payout promises paired with low qualification bar.',
    origin: 'demo_seed',
  },
  {
    region: 'Remote / Cross-Border',
    liveScans: 0,
    demoSignals: 6,
    primaryPattern: 'Crypto / Gift-Card Equipment Prepayment',
    severity: 'Critical',
    notes: 'Global remote data-entry traps avoiding video interviews.',
    origin: 'demo_seed',
  },
];

export function AdminThreatMapPage() {
  const [liveLocations, setLiveLocations] = useState<Record<string, number>>({});
  const [selectedRegion, setSelectedRegion] = useState<string>('Bengaluru / Karnataka');
  const [loading, setLoading] = useState(true);

  const loadLocations = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminJobsViaApi({ limit: 100 });
      const counts: Record<string, number> = {};
      for (const item of res.items) {
        const loc = String(item.submitted_input?.location || '').toLowerCase();
        const key = loc.includes('bengaluru') || loc.includes('bangalore')
          ? 'Bengaluru / Karnataka'
          : loc.includes('delhi') || loc.includes('noida') || loc.includes('gurgaon')
            ? 'Delhi NCR / Noida'
            : loc.includes('mumbai') || loc.includes('pune')
              ? 'Mumbai / Pune'
              : loc.includes('hyderabad')
                ? 'Hyderabad / Telangana'
                : 'Remote / Cross-Border';
        counts[key] = (counts[key] ?? 0) + 1;
      }
      setLiveLocations(counts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLocations();
  }, []);

  const clusters = useMemo(
    () =>
      DEMO_REGIONAL_BASELINES.map((base) => {
        const live = liveLocations[base.region] ?? 0;
        return {
          ...base,
          liveScans: live,
          totalCombined: live + base.demoSignals,
          origin: (live > 0 ? 'live' : 'demo_seed') as 'live' | 'demo_seed',
        };
      }),
    [liveLocations]
  );

  const active = clusters.find((c) => c.region === selectedRegion) ?? clusters[0];

  return (
    <DashboardLayout
      role="admin"
      title="Threat Intelligence Map"
      subtitle="Geographic & remote-sector fraud concentration across Indian campus hubs and remote channels"
    >
      <div className="space-y-6">
        <CommandSectionHeader
          eyebrow="REGIONAL TELEMETRY"
          title="Geographic Threat Distribution"
          description="Combines live location tags extracted from scanned job postings with explicitly labelled DEMO DATA regional intelligence baselines."
          onRefresh={() => void loadLocations()}
          loading={loading}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Interactive Hub List */}
          <Card className="lg:col-span-5 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#FB7185]" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Monitored Threat Corridors
                </h3>
              </div>
              <Badge variant="medium" className="font-mono text-[10px]">
                Live + DEMO Baselines
              </Badge>
            </div>

            <div className="space-y-2.5">
              {clusters.map((hub) => {
                const isSelected = hub.region === active.region;
                return (
                  <button
                    key={hub.region}
                    type="button"
                    onClick={() => setSelectedRegion(hub.region)}
                    className={`w-full text-left rounded-lg border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#E11D48] bg-[#BE123C]/15'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-bg)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                        <MapPin className="h-3.5 w-3.5 text-[#FB7185]" />
                        {hub.region}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <DataOriginBadge origin={hub.origin} />
                        <SeverityBadge severity={hub.severity} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] truncate">
                      {hub.primaryPattern}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                      Live Scans: {hub.liveScans} · Demo Baseline Clusters: {hub.demoSignals}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Chart & Selected Hub Inspector */}
          <div className="lg:col-span-7 space-y-5">
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Regional Signal Intensity (Live vs. Demo Baseline)
              </h3>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={clusters} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="region" stroke="var(--text-muted)" fontSize={10} />
                    <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface-card)',
                        borderColor: 'var(--border-strong)',
                        borderRadius: 8,
                        color: 'var(--text-primary)',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="liveScans" name="Live Scans" stackId="a" fill="var(--status-low)" />
                    <Bar dataKey="demoSignals" name="Demo Baseline" stackId="a" fill="var(--emerald)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#FB7185]" />
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    Corridor Focus: {active.region}
                  </h3>
                </div>
                <SeverityBadge severity={active.severity} />
              </div>
              <p className="text-xs font-semibold text-[#FB7185]">
                Primary Modus Operandi: {active.primaryPattern}
              </p>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{active.notes}</p>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
