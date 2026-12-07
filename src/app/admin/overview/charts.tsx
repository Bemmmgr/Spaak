"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, Cell, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";

// monthly sales chart
const Charts = ({
  data: { salesData },
}: {
  data: { salesData: { month: string; totalSales: number }[] };
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMounted(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  if (!mounted) return <div className="h-[350px]" />;

  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={salesData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis
          stroke="var(--muted-foreground)"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={72}
          tickFormatter={(value: number) => formatCurrency(value).replace(/[.,]00$/, "")}
        />
        <Tooltip
          cursor={{ fill: "var(--secondary)" }}
          formatter={(value) => [formatCurrency(Number(value)), "Sales"]}
          contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--card)", fontSize: 13 }}
        />
        <Bar dataKey="totalSales" radius={[6, 6, 0, 0]}>
          {/* The running month in brand red, earlier months in graphite */}
          {salesData.map((entry, index) => (
            <Cell key={entry.month} fill={index === salesData.length - 1 ? "var(--brand)" : "var(--primary)"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default Charts;
