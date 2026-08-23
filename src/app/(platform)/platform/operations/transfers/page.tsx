// app/(platform)/platform/operations/transfers/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeftRight, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  RefreshCw, 
  Loader2, 
  Home,
  User,
  DoorClosed,
  Wand2,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { transferRequestService } from '@/services/transferRequestService';
import { roomAssignmentService } from '@/services/roomAssignmentService';
import { buildingService } from '@/services/buildingService';
import { userService } from '@/services/userService';
import type { TransferRequestResponseDto, UserResponseDto, BuildingNodeResponseDto } from '@/types/models';
import { toast } from 'sonner';

export default function AdminTransfersPage() {
  const [requests, setRequests] = useState<TransferRequestResponseDto[]>([]);
  const [users, setUsers] = useState<UserResponseDto[]>([]);
  const [rooms, setRooms] = useState<BuildingNodeResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [manualModalReq, setManualModalReq] = useState<TransferRequestResponseDto | null>(null);
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [confirmAutoReq, setConfirmAutoReq] = useState<TransferRequestResponseDto | null>(null);
  
  const [targetRoomNodeId, setTargetRoomNodeId] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [transfersRes, usersRes, nodesRes] = await Promise.allSettled([
        transferRequestService.listAll(),
        userService.list(),
        buildingService.listNodes(),
      ]);

      const loadedRequests = transfersRes.status === 'fulfilled' && transfersRes.value && Array.isArray(transfersRes.value) ? transfersRes.value : [];
      const loadedUsers = usersRes.status === 'fulfilled' && usersRes.value && Array.isArray(usersRes.value) ? usersRes.value : [];
      const allNodes = nodesRes.status === 'fulfilled' && nodesRes.value && Array.isArray(nodesRes.value) ? nodesRes.value : [];

      setRequests(loadedRequests);
      setUsers(loadedUsers);

      // Filter leaf rooms (rooms with maxCapacity)
      const leafRooms = allNodes.filter((n) => n.maxCapacity && n.maxCapacity > 0);
      setRooms(leafRooms);
      if (leafRooms.length > 0) {
        setTargetRoomNodeId(leafRooms[0].id);
      }
    } catch (e) {
      console.error('Failed to load transfers:', e);
      toast.error('Không thể tải danh sách yêu cầu chuyển phòng');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Manual Assign
  const handleApproveAndAssignManual = async (req: TransferRequestResponseDto) => {
    if (!targetRoomNodeId) {
      toast.error('Vui lòng chọn phòng cần xếp!');
      return;
    }
    const targetRoom = rooms.find(r => r.id === targetRoomNodeId);
    setIsProcessing(true);
    try {
      await transferRequestService.updateStatus(req.id, {
        status: 'APPROVED' as any,
        toRoomId: targetRoomNodeId,
        adminNotes: `Duyệt thủ công phòng ${targetRoom?.name || targetRoomNodeId}`,
      } as any);

      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'APPROVED' as any, toRoomId: targetRoomNodeId } : r))
      );
      toast.success(`Đã duyệt và gán thủ công sinh viên vào phòng ${targetRoom?.name || 'mới'}!`);
      setManualModalReq(null);
    } catch (e: any) {
      console.error('Failed to approve transfer:', e);
      toast.error(e?.response?.data?.message || 'Lỗi khi gán phòng thủ công!');
    } finally {
      setIsProcessing(false);
    }
  };

  // Auto Assign
  const handleAutoAssign = async (req: TransferRequestResponseDto) => {
    // Find first room with capacity
    const availableRoom = rooms.find(r => (r.maxCapacity || 4) > (r.currentOccupancy || 0));
    const selectedRoomId = req.toRoomId || availableRoom?.id || rooms[0]?.id;
    const selectedRoom = rooms.find(r => r.id === selectedRoomId);

    if (!selectedRoomId) {
      toast.error('Không tìm thấy phòng trống thích hợp để tự động xếp!');
      setConfirmAutoReq(null);
      return;
    }

    setIsProcessing(true);
    try {
      await transferRequestService.updateStatus(req.id, {
        status: 'APPROVED' as any,
        toRoomId: selectedRoomId,
        adminNotes: 'Hệ thống tự động xếp phòng trống thích hợp',
      } as any);

      setRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'APPROVED' as any, toRoomId: selectedRoomId } : r))
      );
      toast.success(`Tự động xếp phòng thành công! Sinh viên được gán vào phòng ${selectedRoom?.name || selectedRoomId}.`);
      setConfirmAutoReq(null);
    } catch (e: any) {
      console.error('Failed to auto assign transfer:', e);
      toast.error(e?.response?.data?.message || 'Tự động xếp phòng thất bại!');
    } finally {
      setIsProcessing(false);
    }
  };

  // Reject
  const handleReject = async (id: string) => {
    setIsProcessing(true);
    try {
      await transferRequestService.updateStatus(id, {
        status: 'REJECTED' as any,
        adminNotes: 'Yêu cầu không đủ điều kiện chuyển phòng',
      });
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'REJECTED' as any } : r))
      );
      toast.success('Đã từ chối yêu cầu chuyển phòng!');
      setConfirmRejectId(null);
    } catch (e: any) {
      console.error('Failed to reject transfer:', e);
      toast.error(e?.response?.data?.message || 'Từ chối yêu cầu thất bại!');
    } finally {
      setIsProcessing(false);
    }
  };

  const userMap = new Map(users.map((u) => [u.id, u]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const filtered = requests.filter((req) => {
    if (filterStatus !== 'ALL' && req.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const u = userMap.get((req as any).userId);
      return (
        req.reason?.toLowerCase().includes(q) ||
        u?.fullName?.toLowerCase().includes(q) ||
        u?.email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-[calc(100dvh-8rem)] overflow-hidden rounded-[2rem] border border-white/55 bg-[#ebe4d8] text-[#26231f] shadow-[0_30px_80px_-55px_rgba(38,35,31,0.72)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(255,255,255,0.9),transparent_28%),radial-gradient(circle_at_58%_42%,rgba(194,160,107,0.3),transparent_24%),radial-gradient(circle_at_88%_18%,rgba(87,75,59,0.2),transparent_26%),linear-gradient(135deg,rgba(255,255,255,0.54),rgba(150,137,116,0.24))]" />

      <div className="relative p-4 sm:p-6 2xl:p-7">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/34 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.22em] text-stone-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-xl">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Room Management
            </div>
            <h1 className="text-3xl font-semibold leading-[1.02] tracking-tight text-[#28241f] md:text-5xl">
              Room Transfer Requests
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Quản lý nguyện vọng đổi phòng của sinh viên và phân bổ phòng ở phù hợp.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 rounded-xl border border-white/60 bg-white/40 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-white/60 transition shadow-sm"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              Sync API
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/35 p-4 backdrop-blur-sm shadow-sm">
          <div className="flex items-center gap-2">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={cn(
                  'rounded-xl px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition',
                  filterStatus === status
                    ? 'bg-[#c3a26c] text-white shadow-sm'
                    : 'bg-white/40 text-stone-600 hover:bg-white/70'
                )}
              >
                {status} ({requests.filter((r) => status === 'ALL' || r.status === status).length})
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search resident, reason..."
              className="w-full rounded-xl border border-white/60 bg-white/40 pl-9 pr-4 py-2 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#c3a26c]/30"
            />
          </div>
        </div>

        {/* Requests List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20 text-stone-500 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#c3a26c]" />
            <span>Loading transfer requests from API...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center text-stone-500 bg-white/20">
            <ArrowLeftRight className="mx-auto h-8 w-8 text-stone-400 mb-2" />
            <p className="text-sm font-medium">No transfer requests found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => {
              const u = userMap.get((req as any).userId);
              const isPending = req.status === 'PENDING';
              const preferredRoom = req.toRoomId ? roomMap.get(req.toRoomId)?.name || req.toRoomId : null;

              return (
                <div
                  key={req.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/60 bg-white/40 p-4 backdrop-blur-sm shadow-sm hover:border-[#c3a26c]/60 transition"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#c3a26c]/10 text-[#c3a26c]">
                      <ArrowLeftRight className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-stone-800 text-base">
                          {u?.fullName || 'Resident Applicant'}
                        </span>
                        <span
                          className={cn(
                            'px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider',
                            req.status === 'APPROVED' && 'bg-emerald-100 text-emerald-800',
                            req.status === 'REJECTED' && 'bg-rose-100 text-rose-800',
                            req.status === 'PENDING' && 'bg-amber-100 text-amber-800'
                          )}
                        >
                          {req.status}
                        </span>
                      </div>
                      
                      {/* Preferred Room display */}
                      <div className="flex items-center gap-2 text-xs font-medium text-[#c3a26c]">
                        <Home className="h-3.5 w-3.5" />
                        <span>Nguyện vọng phòng: <strong className="text-stone-900">{preferredRoom ? `Phòng ${preferredRoom}` : 'Tự chọn phòng phù hợp'}</strong></span>
                      </div>

                      <p className="text-xs text-stone-600 max-w-xl">
                        Lý do: <span className="text-stone-800 font-medium">{req.reason || 'Không ghi rõ lý do'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {isPending && (
                      <>
                        {/* Auto Assign Button */}
                        <button
                          onClick={() => setConfirmAutoReq(req)}
                          className="flex items-center gap-1.5 rounded-xl border border-[#c3a26c] bg-[#c3a26c]/15 px-3 py-2 text-xs font-semibold text-[#8b6935] hover:bg-[#c3a26c]/25 transition"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          Auto Assign
                        </button>

                        {/* Manual Assign Button */}
                        <button
                          onClick={() => setManualModalReq(req)}
                          className="flex items-center gap-1.5 rounded-xl bg-[#c3a26c] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b08f5a] shadow-sm transition"
                        >
                          <DoorClosed className="h-3.5 w-3.5" />
                          Manual Assign
                        </button>

                        {/* Reject Button */}
                        <button
                          onClick={() => setConfirmRejectId(req.id)}
                          className="flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Assign Room Modal */}
      {manualModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="border-b pb-3">
              <h3 className="font-bold text-lg text-stone-800">Manual Assign Room</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Chọn phòng cụ thể để xếp cho sinh viên.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Chọn Phòng Mục Tiêu</label>
                <select
                  value={targetRoomNodeId}
                  onChange={(e) => setTargetRoomNodeId(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-2.5 text-sm focus:border-[#c3a26c] focus:outline-none"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      Phòng {r.name} (Chỗ trống: {(r.maxCapacity || 4) - (r.currentOccupancy || 0)} / {r.maxCapacity || 4})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setManualModalReq(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                Hủy
              </button>
              <button
                onClick={() => handleApproveAndAssignManual(manualModalReq)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Xác nhận gán phòng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto Assign Confirm Modal */}
      {confirmAutoReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b pb-3 text-stone-800">
              <Wand2 className="h-6 w-6 text-[#c3a26c]" />
              <div>
                <h3 className="font-bold text-lg">Xác nhận Auto Assign</h3>
                <p className="text-xs text-stone-500">Tự động chọn phòng phù hợp nhất</p>
              </div>
            </div>

            <p className="text-sm text-stone-600">
              Hệ thống sẽ tự động tìm phòng phù hợp còn chỗ trống và xếp sinh viên vào. Bạn có chắc chắn muốn tiến hành?
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setConfirmAutoReq(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                Hủy
              </button>
              <button
                onClick={() => handleAutoAssign(confirmAutoReq)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-[#c3a26c] px-5 py-2 text-sm font-semibold text-white hover:bg-[#b08f5a] shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                Xác nhận Auto Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reject Modal */}
      {confirmRejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b pb-3 text-rose-600">
              <AlertCircle className="h-6 w-6" />
              <div>
                <h3 className="font-bold text-lg text-stone-800">Từ chối chuyển phòng</h3>
                <p className="text-xs text-stone-500">Xác nhận từ chối yêu cầu</p>
              </div>
            </div>

            <p className="text-sm text-stone-600">
              Bạn có chắc chắn muốn từ chối yêu cầu chuyển phòng này không?
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setConfirmRejectId(null)}
                className="rounded-xl border px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
              >
                Hủy
              </button>
              <button
                onClick={() => handleReject(confirmRejectId)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 shadow-sm"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

