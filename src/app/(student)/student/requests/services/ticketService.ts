import { ticketService as coreTicketService } from "@/services/ticketService";
import type {
  TicketSummary,
  TicketDetail,
  TicketStatus,
  TicketComment,
  CreateTicketPayload,
  CreateCommentPayload,
  ConfirmTicketPayload,
  ReworkTicketPayload,
  ReopenTicketPayload,
} from "../types/ticket";

export const ticketService = {
  async createTicket(
    payload: CreateTicketPayload,
    files?: File[]
  ): Promise<TicketDetail> {
    const result = await coreTicketService.createTicket(payload, files);
    return result as unknown as TicketDetail;
  },

  async getMyTickets(status?: TicketStatus): Promise<TicketSummary[]> {
    const result = await coreTicketService.getMyTickets(status);
    return result as unknown as TicketSummary[];
  },

  async getMyTicketDetail(ticketId: string): Promise<TicketDetail> {
    const result = await coreTicketService.getMyTicketDetail(ticketId);
    return result as unknown as TicketDetail;
  },

  async addComment(
    ticketId: string,
    payload: CreateCommentPayload,
    files?: File[]
  ): Promise<TicketComment> {
    const result = await coreTicketService.addComment(ticketId, payload, files);
    return result as unknown as TicketComment;
  },

  async confirmTicket(
    ticketId: string,
    payload: ConfirmTicketPayload,
    idempotencyKey?: string
  ): Promise<TicketDetail> {
    const result = await coreTicketService.confirmTicket(
      ticketId,
      payload,
      idempotencyKey
    );
    return result as unknown as TicketDetail;
  },

  async requestRework(
    ticketId: string,
    payload: ReworkTicketPayload,
    files?: File[],
    idempotencyKey?: string
  ): Promise<TicketDetail> {
    const result = await coreTicketService.requestRework(
      ticketId,
      payload,
      files,
      idempotencyKey
    );
    return result as unknown as TicketDetail;
  },

  async submitReopenRequest(
    ticketId: string,
    payload: ReopenTicketPayload,
    files?: File[],
    idempotencyKey?: string
  ): Promise<TicketDetail> {
    const result = await coreTicketService.submitReopenRequest(
      ticketId,
      payload,
      files,
      idempotencyKey
    );
    return result as unknown as TicketDetail;
  },

  attachmentUrl(url: string): string {
    return coreTicketService.getAttachmentUrl(url);
  },
};
