"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ticketService } from "../services/ticketService";
import { mapTicketErrorMessage } from "@/lib/ticketErrors";
import type { TicketSummary, TicketStatus, CreateTicketPayload } from "../types/ticket";

export function useTickets(status?: TicketStatus) {
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ticketService.getMyTickets(status);
      setTickets(result);
    } catch (err) {
      const message = mapTicketErrorMessage(err, "Không tải được danh sách yêu cầu");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTickets();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchTickets]);

  const createTicket = useCallback(
    async (payload: CreateTicketPayload, files: File[]) => {
      try {
        const result = await ticketService.createTicket(payload, files);
        toast.success(`Đã tạo phiếu hỗ trợ ${result.code} thành công.`);
        await fetchTickets();
        return result;
      } catch (err) {
        const message = mapTicketErrorMessage(err, "Tạo phiếu hỗ trợ thất bại.");
        toast.error(message);
        throw new Error(message);
      }
    },
    [fetchTickets]
  );

  return { tickets, loading, error, refetch: fetchTickets, createTicket };
}
