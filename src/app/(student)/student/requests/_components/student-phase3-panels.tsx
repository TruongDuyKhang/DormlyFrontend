"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Paperclip,
  RotateCcw,
  ShieldAlert,
  Upload,
  X,
  XCircle,
  Loader2,
} from "lucide-react";
import {
  formatTicketDateTime,
  getRemainingHours,
  isPastTimestamp,
  TICKET_ACCEPT_ATTRIBUTE,
  TICKET_MAX_FILES,
  TICKET_NOTE_MAX_LENGTH,
  TICKET_NOTE_MIN_LENGTH,
  validateTicketFiles,
  validateTicketNote,
} from "@/lib/ticketUtils";
import type { TicketDetail } from "../types/ticket";

interface ResolvedConfirmationBannerProps {
  ticket: TicketDetail;
  canConfirm: boolean;
  canRequestRework: boolean;
  isSubmitting: boolean;
  onConfirm: () => Promise<void>;
  onOpenRework: () => void;
}

export function ResolvedConfirmationBanner({
  ticket,
  canConfirm,
  canRequestRework,
  isSubmitting,
  onConfirm,
  onOpenRework,
}: ResolvedConfirmationBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const remainingHours = getRemainingHours(ticket.confirmationDueAt, nowMs);
  const show48hWarning =
    (ticket.confirmationRemindedAt &&
      isPastTimestamp(ticket.confirmationRemindedAt, nowMs)) ||
    (Boolean(ticket.confirmationDueAt) &&
      remainingHours > 0 &&
      remainingHours <= 24);

  return (
    <div className="space-y-3">
      {show48hWarning && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50/90 p-4 text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-sm leading-relaxed font-medium">
            Nhắc nhở: Phiếu hỗ trợ của bạn đã được giải quyết hơn 48 giờ. Vui lòng
            xác nhận trước khi hệ thống tự động đóng sau 24 giờ nữa.
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white to-stone-50 p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="flex-1 space-y-2">
            <h3 className="text-base font-semibold text-stone-900">
              Đã xử lý — chờ bạn xác nhận
            </h3>
            <p className="text-sm leading-relaxed text-stone-600">
              Ban quản lý đã hoàn tất công việc. Vui lòng kiểm tra thực tế và xác
              nhận hoàn thành, hoặc yêu cầu làm lại nếu sự cố chưa được khắc phục
              triệt để.
            </p>

            {ticket.resolutionNote && (
              <div className="rounded-xl border border-emerald-100 bg-white/80 px-3.5 py-2.5 text-sm text-stone-700">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Ghi chú kết quả xử lý:
                </span>
                <p className="mt-1 leading-relaxed">{ticket.resolutionNote}</p>
              </div>
            )}

            {ticket.confirmationDueAt && (
              <div className="inline-flex items-center gap-2 rounded-lg bg-stone-100/90 px-3 py-1.5 text-xs font-medium text-stone-700">
                <Clock className="h-3.5 w-3.5 text-emerald-700" />
                <span>
                  Hệ thống sẽ tự động đóng phiếu sau:{" "}
                  <strong className="font-semibold text-stone-900">
                    {remainingHours} giờ
                  </strong>{" "}
                  (trước {formatTicketDateTime(ticket.confirmationDueAt)})
                </span>
              </div>
            )}

            {(canConfirm || canRequestRework) && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {canConfirm && (
                  <button
                    type="button"
                    onClick={onConfirm}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Xác nhận hoàn thành
                  </button>
                )}

                {canRequestRework && (
                  <button
                    type="button"
                    onClick={onOpenRework}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Chưa hài lòng / Yêu cầu làm lại
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface StudentReasonDialogProps {
  mode: "rework" | "reopen" | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (reason: string, files: File[]) => Promise<void>;
}

export function StudentReasonDialog(props: StudentReasonDialogProps) {
  if (!props.mode) return null;
  return <StudentReasonDialogContent key={props.mode} {...props} mode={props.mode} />;
}

function StudentReasonDialogContent({
  mode,
  isSubmitting,
  onClose,
  onSubmit,
}: Omit<StudentReasonDialogProps, "mode"> & { mode: "rework" | "reopen" }) {
  const [reason, setReason] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    previewUrlsRef.current = previewUrls;
  }, [previewUrls]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const isRework = mode === "rework";
  const title = isRework
    ? "Yêu cầu làm lại"
    : "Gửi yêu cầu mở lại phiếu";
  const subtitle = isRework
    ? "Phiếu sẽ được chuyển ngay về trạng thái Đang xử lý để nhân viên kỹ thuật khắc phục lại."
    : "Yêu cầu mở lại sẽ được gửi tới Ban quản lý xét duyệt trong cửa sổ 7 ngày kể từ khi đóng phiếu.";
  const placeholder = isRework
    ? "Mô tả chi tiết điểm chưa được khắc phục triệt để (tối thiểu 10 ký tự)..."
    : "Mô tả chi tiết tình trạng sự cố tái phát sau khi đóng phiếu (tối thiểu 10 ký tự)...";

  const trimmedLen = reason.trim().length;
  const isLengthValid =
    trimmedLen >= TICKET_NOTE_MIN_LENGTH && trimmedLen <= TICKET_NOTE_MAX_LENGTH;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (incoming.length === 0) return;

    const validationError = validateTicketFiles(incoming, files.length);
    if (validationError) {
      setFormError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFormError(null);
    setFiles((prev) => [...prev, ...incoming]);
    setPreviewUrls((prev) => [
      ...prev,
      ...incoming.map((f) => URL.createObjectURL(f)),
    ]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveFile = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const noteError = validateTicketNote(reason);
    if (noteError) {
      setFormError(noteError);
      return;
    }
    setFormError(null);
    try {
      await onSubmit(reason.trim(), files);
      onClose();
    } catch {
      // Toast already handled by hook
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-stone-200 bg-stone-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                isRework
                  ? "bg-amber-100 text-amber-700"
                  : "bg-stone-200 text-stone-800"
              }`}
            >
              {isRework ? (
                <RotateCcw className="h-4 w-4" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
            </div>
            <div>
              <h3 className="text-base font-semibold text-stone-900">{title}</h3>
              <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="student-reason-input"
                className="text-sm font-medium text-stone-800"
              >
                Lý do chi tiết <span className="text-red-500">*</span>
              </label>
              <span
                className={`text-xs ${
                  trimmedLen > 0 && !isLengthValid
                    ? "text-red-600 font-medium"
                    : "text-stone-400"
                }`}
              >
                {trimmedLen}/{TICKET_NOTE_MAX_LENGTH} ký tự (tối thiểu{" "}
                {TICKET_NOTE_MIN_LENGTH})
              </span>
            </div>
            <textarea
              id="student-reason-input"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder={placeholder}
              rows={4}
              maxLength={TICKET_NOTE_MAX_LENGTH}
              className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50/50 p-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#9d7443] focus:bg-white focus:outline-none"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-stone-800">
                Hình ảnh / Tài liệu minh chứng (tùy chọn)
              </label>
              <span className="text-xs text-stone-400">
                Tối đa {TICKET_MAX_FILES} tệp (PNG, JPG, WEBP, PDF ≤ 10MB)
              </span>
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 px-4 py-3 text-sm font-medium text-stone-600 transition hover:border-[#9d7443] hover:bg-stone-50">
              <Upload className="h-4 w-4 text-stone-500" />
              <span>Chọn tệp đính kèm ({files.length}/{TICKET_MAX_FILES})</span>
              <input
                ref={fileInputRef}
                type="file"
                accept={TICKET_ACCEPT_ATTRIBUTE}
                multiple
                onChange={handleFileChange}
                disabled={files.length >= TICKET_MAX_FILES}
                className="hidden"
              />
            </label>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="relative group flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 p-1.5 pr-6"
                  >
                    {file.type.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewUrls[idx]}
                        alt={file.name}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded bg-stone-200 text-stone-600">
                        <Paperclip className="h-4 w-4" />
                      </div>
                    )}
                    <div className="max-w-[140px]">
                      <p className="truncate text-xs font-medium text-stone-700">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-stone-400">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(idx)}
                      className="absolute right-1 top-1 rounded-full text-stone-400 hover:text-red-600 transition"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isLengthValid}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                isRework
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-[#2f2a24] hover:bg-[#40382f]"
              }`}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isRework ? "Gửi yêu cầu làm lại" : "Gửi yêu cầu mở lại"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
