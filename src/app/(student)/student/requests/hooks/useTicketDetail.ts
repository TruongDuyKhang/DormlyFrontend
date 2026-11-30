"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ticketService } from "../services/ticketService";
import {
  isTicketConflictError,
  mapTicketErrorMessage,
  TICKET_CONFLICT_RELOAD_MESSAGE,
} from "@/lib/ticketErrors";
import type { TicketDetail, CreateCommentPayload } from "../types/ticket";

interface UseTicketDetailOptions {
  onTicketMutated?: () => void;
}

export function useTicketDetail(
  ticketId: string | null,
  options?: UseTicketDetailOptions
) {
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onTicketMutated = options?.onTicketMutated;

  const fetchDetail = useCallback(async () => {
    if (!ticketId) {
      setTicket(null);
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await ticketService.getMyTicketDetail(ticketId);
      setTicket(result);
      return result;
    } catch (err) {
      const message = mapTicketErrorMessage(err, "Không tải được chi tiết phiếu hỗ trợ.");
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDetail();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchDetail]);

  const handleCommandError = useCallback(
    async (err: unknown, fallback: string) => {
      if (isTicketConflictError(err)) {
        toast.warning(TICKET_CONFLICT_RELOAD_MESSAGE);
        await fetchDetail();
        onTicketMutated?.();
        throw new Error(TICKET_CONFLICT_RELOAD_MESSAGE);
      }
      const message = mapTicketErrorMessage(err, fallback);
      toast.error(message);
      throw new Error(message);
    },
    [fetchDetail, onTicketMutated]
  );

  const addComment = useCallback(
    async (payload: CreateCommentPayload, files: File[]) => {
      if (!ticketId) return;
      try {
        const result = await ticketService.addComment(ticketId, payload, files);
        toast.success("Đã gửi bình luận.");
        await fetchDetail();
        return result;
      } catch (err) {
        const message = mapTicketErrorMessage(err, "Gửi bình luận thất bại.");
        toast.error(message);
        throw new Error(message);
      }
    },
    [ticketId, fetchDetail]
  );

  const confirmTicket = useCallback(async () => {
    if (!ticketId || !ticket) return;
    setActionLoading(true);
    try {
      const updated = await ticketService.confirmTicket(ticketId, {
        expectedVersion: ticket.version,
      });
      setTicket(updated);
      toast.success("Đã xác nhận hoàn thành và đóng phiếu hỗ trợ.");
      onTicketMutated?.();
      return updated;
    } catch (err) {
      return handleCommandError(err, "Không thể xác nhận hoàn thành phiếu.");
    } finally {
      setActionLoading(false);
    }
  }, [ticketId, ticket, onTicketMutated, handleCommandError]);

  const requestRework = useCallback(
    async (reason: string, files: File[] = []) => {
      if (!ticketId || !ticket) return;
      setActionLoading(true);
      try {
        const updated = await ticketService.requestRework(
          ticketId,
          {
            expectedVersion: ticket.version,
            reason,
          },
          files
        );
        setTicket(updated);
        toast.success("Đã gửi yêu cầu làm lại. Nhân viên kỹ thuật sẽ tiếp nhận xử lý.");
        onTicketMutated?.();
        return updated;
      } catch (err) {
        return handleCommandError(err, "Không thể gửi yêu cầu làm lại.");
      } finally {
        setActionLoading(false);
      }
    },
    [ticketId, ticket, onTicketMutated, handleCommandError]
  );

  const submitReopenRequest = useCallback(
    async (reason: string, files: File[] = []) => {
      if (!ticketId || !ticket) return;
      setActionLoading(true);
      try {
        const updated = await ticketService.submitReopenRequest(
          ticketId,
          {
            expectedVersion: ticket.version,
            reason,
          },
          files
        );
        setTicket(updated);
        toast.success("Đã gửi yêu cầu mở lại phiếu. Đang chờ Ban quản lý xét duyệt.");
        onTicketMutated?.();
        return updated;
      } catch (err) {
        return handleCommandError(err, "Không thể gửi yêu cầu mở lại phiếu.");
      } finally {
        setActionLoading(false);
      }
    },
    [ticketId, ticket, onTicketMutated, handleCommandError]
  );

  return {
    ticket,
    loading,
    actionLoading,
    error,
    refetch: fetchDetail,
    addComment,
    confirmTicket,
    requestRework,
    submitReopenRequest,
  };
}
