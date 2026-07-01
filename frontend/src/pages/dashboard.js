import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { analyticsAPI } from "../utils/api";
import { 
  Users, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  Zap 
} from "lucide-react";

// Dynamically import Recharts to avoid server-side rendering hydration issues
import dynamic from "next/dynamic";
const AreaChart = dynamic(() => import("recharts").then(mod => mod.AreaChart), { ssr: false });
const Area = dynamic(() => import("recharts").then(mod => mod.Area), { ssr: false });
const BarChart = dynamic(() => import("recharts").then(mod => mod.BarChart), { ssr: false });
const Bar = dynamic(() => import("recharts").then(mod => mod.Bar), { ssr: false });
const XAxis = dynamic(() => import("recharts").then(mod => mod.XAxis), { ssr: false });
const YAxis = dynamic(() => import("recharts").then(mod => mod.YAxis), { ssr: false });
const Tooltip = dynamic(() => import("recharts").then(mod => mod.Tooltip), { ssr: false });
const ResponsiveContainer = dynamic(() => import("recharts").then(mod => mod.ResponsiveContainer), { ssr: false });
const PieChart = dynamic(() => import("recharts").then(mod => mod.PieChart), { ssr: false });
const Pie = dynamic(() => import("recharts").then(mod => mod.Pie), { ssr: false });
const Cell = dynamic(() => import("recharts").then(mod => mod.Cell), { ssr: false });

const COLORS = ["#38bdf8", "#818cf8", "#34d399", "#f43f5e"];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    analyticsAPI.getDashboardStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <Layout>
        <div className="flex h-96 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-400 border-t-transparent"></div>
        </div>
      </Layout>
    );
  }

  // Pre-format modality and prediction distribution for recharts
  const modalityData = Object.entries(stats.modality_distribution).map(([key, val]) => ({
    name: key.toUpperCase(),
    value: val
  }));

  const predictionData = Object.entries(stats.prediction_distribution).map(([key, val]) => ({
    name: key,
    value: val
  }));

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Section */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">Medical Imaging Dashboard</h1>
          <p className="text-slate-400 mt-1">Real-time deep learning analytics and active scan workloads.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Total Patients */}
          <div className="glass-card p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Patients</span>
              <h3 className="text-3xl font-extrabold text-slate-100 mt-2">{stats.summary.total_patients}</h3>
            </div>
            <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/20 text-sky-400">
              <Users className="h-6 w-6" />
            </div>
          </div>

          {/* Card 2: Total Scans */}
          <div className="glass-card p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Scans</span>
              <h3 className="text-3xl font-extrabold text-slate-100 mt-2">{stats.summary.total_scans}</h3>
            </div>
            <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400">
              <Activity className="h-6 w-6" />
            </div>
          </div>

          {/* Card 3: Avg Confidence */}
          <div className="glass-card p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Avg Confidence</span>
              <h3 className="text-3xl font-extrabold text-slate-100 mt-2">{(stats.summary.average_confidence * 100).toFixed(1)}%</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>

          {/* Card 4: Failed Scans */}
          <div className="glass-card p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Failed Scans</span>
              <h3 className="text-3xl font-extrabold text-rose-400 mt-2">{stats.summary.failed_scans}</h3>
            </div>
            <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20 text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Charts Section */}
        {mounted && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Area Chart: 7 Days Scan Volume */}
            <div className="glass-panel p-6 rounded-2xl lg:col-span-2">
              <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-sky-400" />
                Scan Evaluation Volumes (Last 7 Days)
              </h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.scan_volume_7days}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="#475569" fontSize={12} />
                    <YAxis stroke="#475569" fontSize={12} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "rgba(255,255,255,0.08)", borderRadius: "12px" }} />
                    <Area type="monotone" dataKey="count" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#colorCount)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Modality Pie Chart */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-lg font-semibold text-slate-200 mb-6">Modality Distribution</h3>
              <div className="h-[300px] flex flex-col justify-between">
                {modalityData.length > 0 ? (
                  <>
                    <div className="h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={modalityData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {modalityData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "rgba(255,255,255,0.08)", borderRadius: "12px" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {/* Legend */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {modalityData.map((item, idx) => (
                        <div key={item.name} className="flex items-center gap-2 text-slate-400">
                          <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                          <span className="truncate">{item.name}: {item.value}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-500 text-sm">
                    No scan data recorded yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Model Drift & Monitor Panel */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-200">MLOps Monitoring & Model Drift</h3>
                <p className="text-slate-400 text-sm mt-0.5">Automated drift detection using Kolmogorov-Smirnov statistical tests.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-2 rounded-xl text-sm font-semibold self-start sm:self-auto">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Model Health Normal</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-6 border-t border-brand-border text-sm">
            <div>
              <span className="text-slate-400 block mb-1">Baseline Accuracy</span>
              <span className="text-lg font-bold text-slate-200">{(stats.drift_metrics.baseline_accuracy * 100).toFixed(2)}%</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">Production Accuracy (Real-time)</span>
              <span className="text-lg font-bold text-slate-200">{(stats.drift_metrics.current_accuracy * 100).toFixed(2)}%</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">Statistical P-Value (KS Test)</span>
              <span className="text-lg font-bold text-sky-400">{stats.drift_metrics.p_value} <span className="text-xs text-slate-400 font-normal">(Limit: &gt; 0.05)</span></span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
