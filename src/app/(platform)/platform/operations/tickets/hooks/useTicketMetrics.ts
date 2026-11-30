'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ticketService } from '@/services/ticketService';
import { mapTicketErrorMessage } from '@/lib/ticketErrors';
import type {
  TicketMetricRecordDto,
  TicketMetricsParams,
  TicketMetricsResponseDto,
  TicketMetricType,
} from '@/types/models';

export function useTicketMetrics(enabled: boolean, initialParams?: TicketMetricsParams) {
  const [params, setParams] = useState<TicketMetricsParams>(initialParams ?? {});
  const [metrics, setMetrics] = useState<TicketMetricsResponseDto | null>(null);
  const [records, setRecords] = useState<TicketMetricRecordDto[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<TicketMetricType>('FIRST_RESPONSE_TIME');
  const [loading, setLoading] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(async (overrideParams?: TicketMetricsParams) => {
    const activeParams = overrideParams ?? params;
    setLoading(true);
    setError(null);
    try {
      const result = await ticketService.getMetrics({
        ...activeParams,
        metric: selectedMetric,
      });
      setMetrics(result);
    } catch (err) {
      const message = mapTicketErrorMessage(err, 'Không tải được chỉ số SLA.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [params, selectedMetric]);

  const fetchRecords = useCallback(
    async (metric: TicketMetricType, overrideParams?: TicketMetricsParams) => {
      const activeParams = overrideParams ?? params;
      setRecordsLoading(true);
      try {
        const page = await ticketService.getMetricRecords({
          ...activeParams,
          metric,
          page: 0,
          size: 20,
        });
        setRecords(page?.content ?? []);
      } catch {
        setRecords([]);
      } finally {
        setRecordsLoading(false);
      }
    },
    [params]
  );

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      void fetchMetrics();
      void fetchRecords(selectedMetric);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, fetchMetrics, fetchRecords, selectedMetric]);

  const updateFilters = useCallback((next: Partial<TicketMetricsParams>) => {
    setParams((prev) => ({ ...prev, ...next }));
  }, []);

  return {
    params,
    updateFilters,
    selectedMetric,
    setSelectedMetric,
    metrics,
    records,
    loading,
    recordsLoading,
    error,
    refetch: () => {
      fetchMetrics();
      fetchRecords(selectedMetric);
    },
  };
}
