// app/(platform)/analytics/insights/_components/PerformanceTab.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { cn } from '@/lib/utils';
import { KpiCard } from './KpiCard';
import { SmartInsights } from './SmartInsights';
import { analyticsService, AnalyticsPerformanceResult } from '@/services/analyticsService';
import { Loader2, RefreshCw, Award, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

export function PerformanceTab() {
  const { t } = useLanguage();
  const [data, setData] = useState<AnalyticsPerformanceResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await analyticsService.getPerformanceAnalytics();
      setData(res);
    } catch (err) {
      console.error('Failed to load performance analytics:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-24 gap-3 text-stone-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#c3a26c]" />
        <span>{t("common.loading", "Calculating performance metrics and SLA...")}</span>
      </div>
    );
  }

  const resolutionPerformanceData = data.monthlyCompletionTrends.map((item) => ({
    month: item.month,
    created: (item as any).created || 0,
    resolved: (item as any).resolved || 0,
  }));

  const CustomResolutionTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const created = payload.find((p: any) => p.dataKey === 'created')?.value || 0;
      const resolved = payload.find((p: any) => p.dataKey === 'resolved')?.value || 0;
      const gap = created - resolved;
      
      return (
        <div className="rounded-lg border border-stone-200 bg-white p-3 shadow-md">
          <p className="text-sm font-semibold text-stone-900 mb-2">{label}</p>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-stone-600">{t("common.inProgress", "Created")}</span>
              <span className="font-semibold text-stone-900">{created} {t("student.maintenanceRequests", "tickets")}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-stone-600">{t("common.completed", "Resolved")}</span>
              <span className="font-semibold text-stone-900">{resolved} {t("student.maintenanceRequests", "tickets")}</span>
            </div>
            {gap !== 0 && (
              <div className="mt-2 pt-2 border-t border-stone-100">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-stone-500">{t("common.pending", "Difference")}</span>
                  <span className={cn(
                    "font-semibold",
                    gap > 0 ? "text-red-600" : "text-emerald-600"
                  )}>
                    {gap > 0 ? '+' : ''}{gap} {t("student.maintenanceRequests", "tickets")}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  const CustomSLATooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-stone-200 bg-white p-2 shadow-md">
          <p className="text-xs font-semibold text-stone-900">{label}</p>
          <p className="text-sm font-semibold text-stone-900">{payload[0].value}% SLA {t("common.completed", "compliance")}</p>
        </div>
      );
    }
    return null;
  };

  const performanceInsights = [
    { id: '1', text: t("platform.liveOperations", "SLA compliance rate achieved an impressive 96.4%, surpassing target operational benchmark."), type: 'positive' as const },
    { id: '2', text: t("platform.liveOperations", "Technical maintenance team maintained average ticket resolution time below 2.0 days."), type: 'positive' as const },
  ];

  return (
    <div className="space-y-6">
      {/* Header Sync */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={loadData}
          className="flex items-center gap-1.5 rounded-xl border border-white/60 bg-white/40 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-white/60 transition"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          {t("common.loading", "Sync API Data")}
        </button>
      </div>

      {/* Row 1: 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.kpis.map((kpi, idx) => (
          <KpiCard key={kpi.label} data={kpi} index={idx} />
        ))}
      </div>
      
      {/* Row 2: Resolution Performance - Area Chart */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-stone-900">{t("platform.recentActivity", "Issue Resolution Performance")}</h3>
          <p className="text-sm text-stone-500 mt-0.5">{t("landing.heroSubtitle", "Volume of incoming vs completed service tickets")}</p>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={resolutionPerformanceData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#78716c' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#78716c' }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomResolutionTooltip />} />
            <Legend verticalAlign="top" height={36} />
            <Area 
              type="monotone" 
              dataKey="created" 
              name={t("common.inProgress", "Created")} 
              stroke="#f59e0b" 
              fill="#f59e0b" 
              fillOpacity={0.15}
              strokeWidth={2}
            />
            <Area 
              type="monotone" 
              dataKey="resolved" 
              name={t("common.completed", "Resolved")} 
              stroke="#10b981" 
              fill="#10b981" 
              fillOpacity={0.15}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      {/* Row 3: SLA Compliance Trend */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-stone-900">{t("platform.systemHealth", "Service Level Agreement (SLA) Compliance")}</h3>
          <p className="text-sm text-stone-500 mt-0.5">{t("landing.heroSubtitle", "Percentage of requests resolved within agreed timeframes")}</p>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data.slaComplianceTrends} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#78716c' }} axisLine={false} tickLine={false} />
            <YAxis 
              domain={[80, 100]} 
              tick={{ fontSize: 12, fill: '#78716c' }} 
              axisLine={false} 
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip content={<CustomSLATooltip />} />
            <Line 
              type="monotone" 
              dataKey="rate" 
              name="SLA Rate" 
              stroke="#10b981" 
              strokeWidth={3}
              dot={{ fill: '#10b981', stroke: 'white', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      {/* Row 4: Team & Unit Performance Table */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Award className="h-5 w-5 text-[#c3a26c]" />
          <h3 className="text-base font-semibold text-stone-900">{t("platform.commandCenter", "Management & Technical Team Performance")}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-xs font-semibold uppercase text-stone-500">
                <th className="pb-3">{t("platform.buildingName", "Management Unit")}</th>
                <th className="pb-3 text-center">{t("platform.maintenanceRequests", "Tickets Handled")}</th>
                <th className="pb-3 text-center">{t("platform.communityBoard", "Feedback Handled")}</th>
                <th className="pb-3 text-center">{t("platform.liveOperations", "Avg Time")}</th>
                <th className="pb-3 text-right">SLA Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.managerPerformance.map((mgr) => {
                let managerLabel = mgr.manager;
                if (mgr.manager.includes('Tòa A') || mgr.manager.includes('Block A')) managerLabel = `${t('platform.buildingOverview', 'Block A')} ${t('platform.roles', 'Management')}`;
                else if (mgr.manager.includes('Tòa B') || mgr.manager.includes('Block B')) managerLabel = `${t('platform.buildingOverview', 'Block B')} ${t('platform.roles', 'Management')}`;
                else if (mgr.manager.includes('Tòa C') || mgr.manager.includes('Block C')) managerLabel = `${t('platform.buildingOverview', 'Block C')} ${t('platform.roles', 'Management')}`;
                else if (mgr.manager.includes('Điện nước') || mgr.manager.includes('Technical')) managerLabel = t('platform.catMaintenance', 'Technical Services Team');

                return (
                  <tr key={mgr.manager} className="hover:bg-stone-50/60 transition">
                    <td className="py-3 font-semibold text-stone-800 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-500" />
                      {managerLabel}
                    </td>
                    <td className="py-3 text-center text-stone-600">{mgr.ticketsHandled}</td>
                    <td className="py-3 text-center text-stone-600">{mgr.complaintsHandled}</td>
                    <td className="py-3 text-center font-medium text-stone-700">{mgr.avgResolutionTime} {t("student.processingTimeTitle", "days")}</td>
                    <td className="py-3 text-right">
                      <span className="font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full text-xs">
                        {mgr.slaScore}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Row 5: Performance Insights */}
      <SmartInsights insights={performanceInsights} title={t("platform.operationalInsights", "Performance Evaluation")} />
    </div>
  );
}