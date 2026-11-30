import axios from "axios";

export const TICKET_CONFLICT_RELOAD_MESSAGE =
  "Nội dung phiếu đã thay đổi bởi người dùng khác. Đang tải lại dữ liệu mới nhất...";

export const TICKET_ERROR_CODE_MAP: Record<string, string> = {
  "TKT-001": "Không tìm thấy phiếu hỗ trợ hoặc bạn không có quyền xem.",
  "TKT-002": "Thao tác chuyển trạng thái không hợp lệ.",
  "TKT-003": "Vui lòng nhập ghi chú kết quả xử lý (tối thiểu 10 ký tự).",
  "TKT-004": "Người được phân công phải là nhân viên kỹ thuật hoặc quản trị viên.",
  "TKT-005": "Chỉ được đính kèm tối đa 5 tệp tin mỗi lần.",
  "TKT-006": "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận ảnh (PNG, JPG, WEBP) và PDF.",
  "TKT-007": "Dung lượng mỗi tệp không được vượt quá 10MB.",
  "TKT-008": "Phiếu đã đóng hoặc bị từ chối, không thể bình luận thêm.",
  "TKT-009": "Bạn không có quyền truy cập tệp hoặc phiếu này.",
  "TKT-010": "Lý do phải có độ dài từ 10 đến 4000 ký tự.",
  "TKT-011": "Thiếu thông tin phiên bản dữ liệu (expectedVersion).",
  "TKT-012": "Lỗi hệ thống: thiếu mã kiểm tra trùng lặp (Idempotency-Key).",
  "TKT-013": "Bạn không có quyền thực hiện thao tác này trên phiếu.",
  "TKT-014": "Dữ liệu phiếu đã được cập nhật bởi thao tác khác. Vui lòng tải lại trang.",
  "TKT-015": "Trạng thái phiếu hoặc phân công đã thay đổi, vui lòng làm mới trang.",
  "TKT-016": "Đã quá thời hạn 7 ngày cho phép yêu cầu mở lại phiếu.",
  "TKT-017": "Đã có yêu cầu mở lại đang chờ xử lý cho lần đóng này.",
  "TKT-018": "Mã giao dịch bị trùng lặp với thông tin khác nhau.",
  "TKT-019": "Tệp đính kèm này đã được khóa làm minh chứng xử lý, không thể xóa.",
};

interface MessageMatcher {
  code: keyof typeof TICKET_ERROR_CODE_MAP;
  pattern: RegExp;
}

/**
 * Matches backend ErrorCode.java formatted English messages because GlobalExceptionHandler
 * returns numeric HTTP status in `code` and the formatted template in `message`.
 */
const MESSAGE_MATCHERS: MessageMatcher[] = [
  { code: "TKT-001", pattern: /ticket not found/i },
  { code: "TKT-002", pattern: /cannot move a ticket from/i },
  { code: "TKT-003", pattern: /resolution note is required/i },
  { code: "TKT-004", pattern: /is not an admin or staff member/i },
  { code: "TKT-005", pattern: /at most \d+ attachments are allowed/i },
  { code: "TKT-006", pattern: /unsupported attachment type/i },
  { code: "TKT-007", pattern: /attachment exceeds|upload payload size limit exceeded/i },
  { code: "TKT-008", pattern: /ticket is settled and takes no further comments/i },
  { code: "TKT-009", pattern: /do not have access to this ticket/i },
  { code: "TKT-010", pattern: /reason is required and must be 10-4000 characters/i },
  { code: "TKT-011", pattern: /expectedVersion is required/i },
  { code: "TKT-012", pattern: /idempotency-key header is required/i },
  { code: "TKT-013", pattern: /action is forbidden for current role or assignment/i },
  { code: "TKT-014", pattern: /ticket version conflict/i },
  { code: "TKT-015", pattern: /ticket state or assignment has changed/i },
  { code: "TKT-016", pattern: /reopen window has expired/i },
  { code: "TKT-017", pattern: /reopen request was already submitted/i },
  { code: "TKT-018", pattern: /idempotency key reused with different parameters/i },
  { code: "TKT-019", pattern: /attachment is locked as resolution\/rework\/reopen evidence/i },
];

export interface ParsedTicketError {
  httpStatus?: number;
  errorCode?: string;
  rawMessage?: string;
}

export function parseTicketError(error: unknown): ParsedTicketError {
  if (axios.isAxiosError(error)) {
    const httpStatus = error.response?.status;
    const data = error.response?.data as
      | {
          code?: string | number;
          errorCode?: string;
          message?: string;
          result?: Array<{ field?: string; message?: string }> | null;
        }
      | undefined;

    const rawMessage =
      data?.message ||
      (Array.isArray(data?.result) && data.result[0]?.message) ||
      error.message;

    // 1. Check explicit TKT-xxx code in errorCode, code, or message
    const explicitCandidates = [
      typeof data?.errorCode === "string" ? data.errorCode : "",
      typeof data?.code === "string" ? data.code : "",
      rawMessage || "",
    ];
    for (const candidate of explicitCandidates) {
      const match = candidate.match(/\b(TKT-\d{3})\b/i);
      if (match) {
        return {
          httpStatus,
          errorCode: match[1].toUpperCase(),
          rawMessage,
        };
      }
    }

    // 2. Match backend ErrorCode.java message templates
    if (rawMessage) {
      for (const matcher of MESSAGE_MATCHERS) {
        if (matcher.pattern.test(rawMessage)) {
          return {
            httpStatus,
            errorCode: matcher.code,
            rawMessage,
          };
        }
      }
    }

    return { httpStatus, rawMessage };
  }

  if (error instanceof Error) {
    const match = error.message.match(/\b(TKT-\d{3})\b/i);
    return {
      errorCode: match ? match[1].toUpperCase() : undefined,
      rawMessage: error.message,
    };
  }

  return {};
}

/**
 * Returns true when the error is an optimistic locking / stale state 409 conflict
 * (`TKT-014`, `TKT-015`, or uncategorized HTTP 409) that requires reloading ticket detail.
 */
export function isTicketConflictError(error: unknown): boolean {
  const parsed = parseTicketError(error);
  if (parsed.errorCode === "TKT-014" || parsed.errorCode === "TKT-015") {
    return true;
  }
  if (parsed.httpStatus === 409) {
    const nonVersionConflictCodes = new Set([
      "TKT-016",
      "TKT-017",
      "TKT-018",
      "TKT-019",
    ]);
    return !parsed.errorCode || !nonVersionConflictCodes.has(parsed.errorCode);
  }
  return false;
}

/**
 * Maps backend ticket error codes (TKT-001..TKT-019) and HTTP statuses (400/403/404/409/413)
 * to the exact Vietnamese display messages from Section 6 of the Phase 3 Handoff Spec.
 */
export function mapTicketErrorMessage(
  error: unknown,
  fallback = "Đã có lỗi xảy ra. Vui lòng thử lại."
): string {
  const parsed = parseTicketError(error);

  if (parsed.errorCode && TICKET_ERROR_CODE_MAP[parsed.errorCode]) {
    return TICKET_ERROR_CODE_MAP[parsed.errorCode];
  }

  switch (parsed.httpStatus) {
    case 404:
      return TICKET_ERROR_CODE_MAP["TKT-001"];
    case 403:
      return TICKET_ERROR_CODE_MAP["TKT-013"];
    case 413:
      return TICKET_ERROR_CODE_MAP["TKT-007"];
    case 409:
      return TICKET_CONFLICT_RELOAD_MESSAGE;
    case 400:
      return parsed.rawMessage || "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.";
    default:
      return parsed.rawMessage || fallback;
  }
}
