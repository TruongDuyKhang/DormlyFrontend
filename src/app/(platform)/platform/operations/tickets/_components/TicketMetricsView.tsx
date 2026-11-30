// app/(platform)/platform/operations/tickets/_components/TicketMetricsView.tsx
'use client';

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  formatDurationMinutes,
  formatPercentRate,
  formatTicketDateTime,
} from '@/lib/ticketUtils';
import type {
  TicketCategory,
  TicketMetricRecordDto,
  TicketMetricsParams,
  TicketMetricsResponseDto,
  TicketMetricType,
  TicketPriority,
} from '@/types/models';

interface TicketMetricsViewProps {
  params: TicketMetricsParams;
  onUpdateFilters: (next: Partial<TicketMetricsParams>) => void;
  selectedMetric: TicketMetricType;
  onSelectMetric: (metric: TicketMetricType) => void;
  metrics: TicketMetricsResponseDto | null;
  records: TicketMetricRecordDto[];
  loading: boolean;
  recordsLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onTicketClick: (ticketId: string) => void;
}

const METRIC_OPTIONS: { value: TicketMetricType; label: string; description: string }[] = [
  {
    value: 'FIRST_RESPONSE_TIME',
    label: 'Thời gian phản hồi đầu',
    description: 'Trung vị từ lúc tạo phiếu đến phản hồi đầu tiên',
  },
  {
    value: 'RESOLUTION_TIME',
    label: 'Thời gian xử lý',
    description: 'Trung vị thời gian hoàn tất xử lý phiếu',
  },
  {
    value: 'BREACH_RATE',
    label: 'Tỷ lệ vi phạm SLA',
    description: 'Phần trăm phiếu vượt hạn phản hồi / xử lý',
  },
  {
    value: 'REWORK_RATE',
    label: 'Tỷ lệ làm lại',
    description: 'Tỷ lệ phiếu sinh viên yêu cầu làm lại',
  },
  {
    value: 'REOPEN_RATE',
    label: 'Tỷ lệ mở lại',
    description: 'Tỷ lệ phiếu đã đóng phát sinh yêu cầu mở lại',
  },
  {
    value: 'AUTO_CLOSE_RATE',
    label: 'Tỷ lệ tự động đóng',
    description: 'Tỷ lệ phiếu tự đóng sau 72h chờ xác nhận',
  },
];

const CATEGORY_OPTIONS: { value: '' | TicketCategory; label: string }[] = [
  { value: '', label: 'Tất cả danh mục' },
  { value: 'MAINTENANCE', label: 'Bảo trì' },
  { value: 'FACILITY', label: 'Cơ sở vật chất' },
  { value: 'ROOMMATE', label: 'Bạn cùng phòng' },
  { value: 'SECURITY', label: 'An ninh' },
  { value: 'BILLING', label: 'Hóa đơn' },
  { value: 'OTHER', label: 'Khác' },
];

const PRIORITY_OPTIONS: { value: '' | TicketPriority; label: string }[] = [
  { value: '', label: 'Tất cả ưu tiên' },
  { value: 'URGENT', label: 'Khẩn cấp' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'LOW', label: 'Thấp' },
];

const CYCLE_TYPE_OPTIONS = [
  { value: '', label: 'Mọi chu kỳ' },
  { value: 'INITIAL', label: 'Chu kỳ đầu (Initial)' },
  { value: 'REWORK', label: 'Chu kỳ làm lại (Rework)' },
  { value: 'REOPEN', label: 'Chu kỳ mở lại (Reopen)' },
];

function toDateInputValue(iso?: string): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function toIsoBoundary(dateStr: string, endOfDay: boolean): string | undefined {
  if (!dateStr) return undefined;
  return endOfDay
    ? new Date(`${dateStr}T23:59:59+07:00`).toISOString()
    : new Date(`${dateStr}T00:00:00+07:00`).toISOString();
}

export function TicketMetricsView({
  params,
  onUpdateFilters,
  selectedMetric,
  onSelectMetric,
  metrics,
  records,
  loading,
  recordsLoading,
  error,
  onRefresh,
  onTicketClick,
}: TicketMetricsViewProps) {
  const autoCloseRate =
    metrics?.closure && metrics.closure.totalClosures > 0
      ? metrics.closure.autoClosedCount / metrics.closure.totalClosures
      : null;

  const isDurationMetric =
    selectedMetric === 'FIRST_RESPONSE_TIME' || selectedMetric === 'RESOLUTION_TIME';

  return (
    <div className="space-y-5">
      {/* Header & Filter Strip */}
      <div className="rounded-2xl border border-white/55 bg-white/45 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Chỉ số SLA & Hiệu suất vận hành phiếu hỗ trợ
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              {metrics?.asOf
                ? `Cập nhật tính đến ${formatTicketDateTime(metrics.asOf)} (UTC+7)`
                : 'Theo dõi thời gian phản hồi, xử lý, tỷ lệ làm lại, mở lại và tuân thủ SLA.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300/80 bg-white/80 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-white transition disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Cập nhật số liệu
          </button>
        </div>

        {/* Metric Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {METRIC_OPTIONS.map((opt) => {
            const active = selectedMetric === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectMetric(opt.value)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-[#2f2a24] bg-[#2f2a24] text-white shadow-xs'
                    : 'border-stone-300/70 bg-white/70 text-stone-700 hover:bg-white'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Query Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-stone-200/60">
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">
              Từ ngày
            </label>
            <input
              type="date"
              value={toDateInputValue(params.from)}
              onChange={(e) =>
                onUpdateFilters({ from: toIsoBoundary(e.target.value, false) })
              }
              className="w-full rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1.5 text-xs text-stone-800 focus:border-[#9d7443] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">
              Đến ngày
            </label>
            <input
              type="date"
              value={toDateInputValue(params.to)}
              onChange={(e) =>
                onUpdateFilters({ to: toIsoBoundary(e.target.value, true) })
              }
              className="w-full rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1.5 text-xs text-stone-800 focus:border-[#9d7443] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">
              Danh mục
            </label>
            <select
              value={params.category ?? ''}
              onChange={(e) =>
                onUpdateFilters({
                  category: (e.target.value || undefined) as TicketCategory | undefined,
                })
              }
              className="w-full rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1.5 text-xs text-stone-800 focus:border-[#9d7443] focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">
              Mức ưu tiên
            </label>
            <select
              value={params.priority ?? ''}
              onChange={(e) =>
                onUpdateFilters({
                  priority: (e.target.value || undefined) as TicketPriority | undefined,
                })
              }
              className="w-full rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1.5 text-xs text-stone-800 focus:border-[#9d7443] focus:outline-none"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">
              Loại chu kỳ
            </label>
            <select
              value={params.cycleType ?? ''}
              onChange={(e) =>
                onUpdateFilters({ cycleType: e.target.value || undefined })
              }
              className="w-full rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1.5 text-xs text-stone-800 focus:border-[#9d7443] focus:outline-none"
            >
              {CYCLE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && !metrics ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
          <div className="h-44 rounded-2xl bg-white/45" />
          <div className="h-44 rounded-2xl bg-white/45" />
          <div className="h-44 rounded-2xl bg-white/45" />
        </div>
      ) : metrics ? (
        <>
          {/* Asymmetric Row 1: SLA Health (2fr) + Response & Resolution Durations */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr_1fr] gap-4">
            <div className="rounded-2xl border border-white/60 bg-white/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#9d7443]" />
                  <h3 className="text-sm font-semibold text-stone-900">
                    Tuân thủ SLA tổng thể
                  </h3>
                </div>
                <span className="font-mono text-xs text-stone-500">
                  {metrics.ticketSla?.eligibleTicketCount ?? 0} phiếu xét SLA
                </span>
              </div>
              <div className="flex items-baseline gap-3">
                <p className="text-4xl font-semibold tracking-tight text-stone-950 font-mono">
                  {formatPercentRate(metrics.ticketSla?.breachRate)}
                </p>
                <span className="text-xs text-stone-500">tỷ lệ vi phạm SLA</span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-stone-200/70">
                <div>
                  <p className="text-[11px] text-stone-500">Vi phạm phản hồi</p>
                  <p className="text-base font-semibold font-mono text-stone-900">
                    {formatPercentRate(metrics.responseSla?.breachRate)}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {metrics.responseSla?.breachedCount ?? 0} /{' '}
                    {metrics.responseSla?.eligibleCount ?? 0} phiếu
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-500">Vi phạm xử lý</p>
                  <p className="text-base font-semibold font-mono text-stone-900">
                    {formatPercentRate(metrics.resolutionSla?.breachRate)}
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {metrics.resolutionSla?.breachedCount ?? 0} /{' '}
                    {metrics.resolutionSla?.eligibleCount ?? 0} chu kỳ
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/55 p-5 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-sky-700" />
                <h3 className="text-sm font-semibold text-stone-900">
                  Phản hồi đầu tiên
                </h3>
              </div>
              <div className="my-3">
                <p className="text-3xl font-semibold tracking-tight text-stone-950 font-mono">
                  {formatDurationMinutes(metrics.firstResponse?.medianMinutes)}
                </p>
                <p className="text-xs text-stone-500 mt-1">Thời gian trung vị</p>
              </div>
              <div className="flex items-center justify-between text-xs text-stone-500 pt-3 border-t border-stone-200/70">
                <span>Đã phản hồi: {metrics.firstResponse?.respondedCount ?? 0}</span>
                <span>Chưa: {metrics.firstResponse?.unrespondedCount ?? 0}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/55 p-5 flex flex-col justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-stone-900">
                  Thời gian xử lý
                </h3>
              </div>
              <div className="my-3">
                <p className="text-3xl font-semibold tracking-tight text-stone-950 font-mono">
                  {formatDurationMinutes(metrics.firstResolution?.medianMinutes)}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  Trung vị lần xử lý đầu ({metrics.firstResolution?.sampleCount ?? 0} mẫu)
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-stone-500 pt-3 border-t border-stone-200/70">
                <span>
                  Lần cuối:{' '}
                  <strong className="text-stone-800 font-mono">
                    {formatDurationMinutes(metrics.latestResolution?.medianMinutes)}
                  </strong>
                </span>
                <span>{metrics.latestResolution?.sampleCount ?? 0} mẫu</span>
              </div>
            </div>
          </div>

          {/* Asymmetric Row 2: Rework/Reopen Quality + Closure/Auto-Close + Backlog */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_1.3fr] gap-4">
            <div className="rounded-2xl border border-white/60 bg-white/55 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-amber-700" />
                <h3 className="text-sm font-semibold text-stone-900">
                  Làm lại & Mở lại
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/70 p-3 border border-white/60">
                  <p className="text-[11px] text-stone-500">Tỷ lệ làm lại</p>
                  <p className="text-2xl font-semibold font-mono text-stone-950 mt-0.5">
                    {formatPercentRate(metrics.rework?.reworkRate)}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {metrics.rework?.reworkEventCount ?? 0} lần yêu cầu
                  </p>
                </div>
                <div className="rounded-xl bg-white/70 p-3 border border-white/60">
                  <p className="text-[11px] text-stone-500">Tỷ lệ mở lại</p>
                  <p className="text-2xl font-semibold font-mono text-stone-950 mt-0.5">
                    {formatPercentRate(metrics.closedReopen?.reopenRate)}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    {metrics.closedReopen?.pendingCount ?? 0} đang chờ duyệt
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/55 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-sm font-semibold text-stone-900">
                    Đóng phiếu & Tự động đóng
                  </h3>
                </div>
                <span className="font-mono text-xs text-stone-500">
                  {metrics.closure?.totalClosures ?? 0} lượt đóng
                </span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <p className="text-3xl font-semibold font-mono text-stone-950">
                  {formatPercentRate(autoCloseRate)}
                </p>
                <span className="text-xs text-stone-500">tỷ lệ tự đóng (72h)</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-200/70 text-center">
                <div>
                  <p className="text-sm font-semibold font-mono text-stone-900">
                    {metrics.closure?.studentConfirmedCount ?? 0}
                  </p>
                  <p className="text-[11px] text-stone-500">SV xác nhận</p>
                </div>
                <div>
                  <p className="text-sm font-semibold font-mono text-stone-900">
                    {metrics.closure?.autoClosedCount ?? 0}
                  </p>
                  <p className="text-[11px] text-stone-500">Tự đóng</p>
                </div>
                <div>
                  <p className="text-sm font-semibold font-mono text-stone-900">
                    {metrics.closure?.adminClosedCount ?? 0}
                  </p>
                  <p className="text-[11px] text-stone-500">Admin đóng</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/60 bg-white/55 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-stone-700" />
                <h3 className="text-sm font-semibold text-stone-900">
                  Tồn đọng hiện tại (Backlog)
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-white/70 p-2.5 border border-white/60">
                  <p className="text-[11px] text-stone-500">Mở mới</p>
                  <p className="text-lg font-semibold font-mono text-stone-900">
                    {metrics.backlog?.openCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-white/70 p-2.5 border border-white/60">
                  <p className="text-[11px] text-stone-500">Đang xử lý</p>
                  <p className="text-lg font-semibold font-mono text-stone-900">
                    {metrics.backlog?.inProgressCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-white/70 p-2.5 border border-white/60">
                  <p className="text-[11px] text-stone-500">Chưa gán</p>
                  <p className="text-lg font-semibold font-mono text-amber-800">
                    {metrics.backlog?.unassignedCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-white/70 p-2.5 border border-white/60">
                  <p className="text-[11px] text-stone-500">Chờ SV xác nhận</p>
                  <p className="text-lg font-semibold font-mono text-emerald-800">
                    {metrics.backlog?.resolvedAwaitingConfirmationCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-white/70 p-2.5 border border-white/60 col-span-1 sm:col-span-2">
                  <p className="text-[11px] text-stone-500">Chờ Admin duyệt mở lại</p>
                  <p className="text-lg font-semibold font-mono text-amber-900">
                    {metrics.backlog?.closedAwaitingReviewCount ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}

      {/* Drill-down Metric Records Table */}
      <div className="rounded-2xl border border-white/60 bg-white/55 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-stone-200/70">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Chi tiết bản ghi —{' '}
              {METRIC_OPTIONS.find((m) => m.value === selectedMetric)?.label}
            </h3>
            <p className="text-xs text-stone-500">
              {METRIC_OPTIONS.find((m) => m.value === selectedMetric)?.description}
            </p>
          </div>
          {recordsLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang tải bản ghi...
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          {records.length === 0 && !recordsLoading ? (
            <div className="px-5 py-10 text-center text-sm text-stone-400">
              Chưa có bản ghi chi tiết cho bộ lọc hiện tại.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200/70 bg-stone-100/60 text-stone-500">
                  <th className="px-4 py-2.5 font-semibold">Mã phiếu</th>
                  <th className="px-4 py-2.5 font-semibold">Tạo lúc</th>
                  <th className="px-4 py-2.5 font-semibold">Phản hồi / Xử lý</th>
                  <th className="px-4 py-2.5 font-semibold">Hạn SLA chuẩn</th>
                  <th className="px-4 py-2.5 font-semibold">Giá trị đo</th>
                  <th className="px-4 py-2.5 font-semibold">Đánh giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {records.map((rec, index) => (
                  <tr
                    key={`${rec.ticketId}-${rec.cycleId ?? rec.closureId ?? index}`}
                    className="hover:bg-white/60 transition"
                  >
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => onTicketClick(rec.ticketId)}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#9d7443] hover:underline"
                      >
                        {rec.ticketCode || rec.ticketId.slice(0, 8)}
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-stone-600">
                      {formatTicketDateTime(rec.createdAt || rec.openedAt)}
                    </td>
                    <td className="px-4 py-2.5 text-stone-600">
                      {formatTicketDateTime(rec.resolvedAt || rec.respondedAt || rec.closedAt)}
                    </td>
                    <td className="px-4 py-2.5 text-stone-600">
                      {formatTicketDateTime(rec.baselineDueAt)}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-stone-900">
                      {rec.calculatedValue === null || rec.calculatedValue === undefined
                        ? '—'
                        : isDurationMetric
                        ? formatDurationMinutes(rec.calculatedValue)
                        : rec.calculatedValue}
                    </td>
                    <td className="px-4 py-2.5">
                      {!rec.included ? (
                        <span className="inline-flex rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          {rec.exclusionReason || 'Loại trừ'}
                        </span>
                      ) : rec.breached ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                          <AlertTriangle className="h-3 w-3" />
                          Vi phạm SLA
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Đạt chuẩn
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
