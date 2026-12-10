import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { RISK_COLORS } from '../../models/opportunity';

const COLORS = [
  { name: 'Low Risk', color: RISK_COLORS.LOW },
  { name: 'Medium Risk', color: RISK_COLORS.MEDIUM },
  { name: 'High Risk', color: RISK_COLORS.HIGH },
];

export function RiskDistributionChart({ stats }) {
  const data = [
    { name: 'Low Risk', value: stats.low, color: RISK_COLORS.LOW },
    { name: 'Medium Risk', value: stats.medium, color: RISK_COLORS.MEDIUM },
    { name: 'High Risk', value: stats.high, color: RISK_COLORS.HIGH },
  ];

  const hasData = stats.total > 0;

  return (
    <div className="flex flex-col h-full">
      <div className="h-56 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={hasData ? data : [{ name: 'No Data', value: 1, color: '#1A232C' }]}
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={82}
              paddingAngle={hasData ? 4 : 0}
              dataKey="value"
              stroke="none"
            >
              {(hasData ? data : [{ color: '#1A232C' }]).map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={entry.color} />
              ))}
            </Pie>
            {hasData && (
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0E1318',
                  borderColor: 'rgba(46, 242, 184, 0.25)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F2F6F5',
                }}
                itemStyle={{ color: '#F2F6F5' }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-display font-bold text-[#F2F6F5]">{stats.total}</span>
          <span className="text-[11px] text-[#8F9FA6]">Analysed</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#8F9FA6]/14">
        {COLORS.map((item) => {
          const val =
            item.name === 'Low Risk'
              ? stats.low
              : item.name === 'Medium Risk'
              ? stats.medium
              : stats.high;
          return (
            <div key={item.name} className="text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#8F9FA6]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name.replace(' Risk', '')}
              </div>
              <p className="text-sm font-semibold text-[#F2F6F5] mt-0.5 font-mono">{val}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
