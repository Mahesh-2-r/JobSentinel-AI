import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function WeeklyActivityChart({ data }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(143, 159, 166, 0.12)" vertical={false} />
          <XAxis
            dataKey="day"
            stroke="#8F9FA6"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#8F9FA6"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0E1318',
              borderColor: 'rgba(46, 242, 184, 0.25)',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#F2F6F5',
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={28}
            wrapperStyle={{ fontSize: '11px', color: '#8F9FA6' }}
          />
          <Line
            type="monotone"
            dataKey="analyses"
            name="Opportunities Scanned"
            stroke="#2EF2B8"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#2EF2B8', strokeWidth: 0 }}
            activeDot={{ r: 5.5, fill: '#C8FF3D' }}
          />
          <Line
            type="monotone"
            dataKey="flagged"
            name="Flagged (Med/High)"
            stroke="#FF4D6A"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: 3, fill: '#FF4D6A', strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
