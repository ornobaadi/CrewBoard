"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

type ChartDataPoint = {
  name: string;
  value: number;
  color: string;
};

type TasksProgressChartProps = {
  totalTasks: number;
  data: ChartDataPoint[];
};

export function TasksProgressChart({ totalTasks, data }: TasksProgressChartProps) {
  return (
    <div className="relative flex flex-col justify-between h-full">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Tasks progress</h3>
      </div>

      <div className="relative flex items-center justify-center h-[180px] w-full mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="90%"
              startAngle={180}
              endAngle={0}
              innerRadius={70}
              outerRadius={95}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-center">
          <p className="text-[11px] text-muted-foreground font-medium">Total task</p>
          <p className="text-3xl font-extrabold text-foreground tracking-tight">{totalTasks}</p>
        </div>
      </div>

      {/* Custom Legend */}
      <div className="mt-4 grid grid-cols-2 gap-y-2 gap-x-4 border-t pt-4">
        {data.map((item, idx) => {
          // Calculate percentages
          const sum = data.reduce((acc, curr) => acc + curr.value, 0);
          const percent = sum > 0 ? Math.round((item.value / sum) * 100) : 0;

          return (
            <div key={idx} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-muted-foreground font-medium">{item.name}</span>
              </div>
              <span className="font-semibold text-foreground">{percent}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
