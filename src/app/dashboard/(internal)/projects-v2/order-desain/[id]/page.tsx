'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
  Palette,
  ArrowLeft,
  Plus,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Upload,
  Download,
  Building2,
  FolderKanban,
  User as UserIcon,
  RefreshCw,
  AlertCircle,
  Paperclip,
  Check,
  Send,
  FileCheck,
  Pencil,
  X,
  ChevronsUpDown,
  Users,
  ExternalLink,
  Loader2,
  Eye,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';

import { orderDesainService } from '@/features/projects/services/order-desain-service';
import { OrderDesainItem, OrderDesainProgresItem } from '@/features/projects/services/parent-project-service';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

function validateGoogleDriveFileUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Link file hasil desain wajib diisi';
  }
  if (!/^https?:\/\/.+/i.test(trimmed)) {
    return 'Link file hasil desain harus diawali http:// atau https://';
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Format link file hasil desain tidak valid';
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com') {
    return 'Link harus berupa link file Google Drive (contoh: https://drive.google.com/file/d/.../view)';
  }

  const path = parsed.pathname;
  if (
    /^\/drive\/(?:u\/\d+\/)?folders\//i.test(path) ||
    /^\/(?:folderview|embeddedfolderview)(?:\/|$)/i.test(path)
  ) {
    return 'Tidak dapat menggunakan link folder Google Drive. Harap masukkan link file Google Drive (contoh: https://drive.google.com/file/d/.../view)';
  }

  const isFileLink = /^\/file\/(?:u\/\d+\/)?d\/[a-zA-Z0-9_-]{5,}(?:\/.*)?$/i.test(path);
  const isUcFileLink =
    /^\/uc\/?$/i.test(path) &&
    /^[a-zA-Z0-9_-]{5,}$/.test(parsed.searchParams.get('id') || '');

  if (!isFileLink && !isUcFileLink) {
    return 'Format link tidak valid. Harap masukkan link file Google Drive (contoh: https://drive.google.com/file/d/.../view)';
  }

  return null;
}

export default function OrderDesainDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const orderId = Number(params?.id);

  // Fetch Order Desain detail
  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['order-desain-detail', orderId],
    queryFn: () => orderDesainService.getOrderDesain(orderId),
    enabled: !!orderId,
  });

  // Form Upload Progres State
  const [isUploadProgresOpen, setIsUploadProgresOpen] = React.useState(false);
  const [progresTglMulai, setProgresTglMulai] = React.useState('');
  const [progresTglSelesai, setProgresTglSelesai] = React.useState('');
  const [progresFile, setProgresFile] = React.useState('');
  const [progresKeterangan, setProgresKeterangan] = React.useState('');

  // Review & Approval Progres Modal State
  const [approvalModalProgres, setApprovalModalProgres] = React.useState<OrderDesainProgresItem | null>(null);
  const [approvalDecision, setApprovalDecision] = React.useState<'revisi' | 'acc'>('acc');
  const [approvalTanggal, setApprovalTanggal] = React.useState('');
  const [approvalFile, setApprovalFile] = React.useState<File | null>(null);
  const [approvalCatatan, setApprovalCatatan] = React.useState('');

  const approvalMinDate =
    approvalModalProgres?.tanggal_selesai?.substring(0, 10) ??
    (approvalModalProgres?.created_at
      ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short' })
          .format(new Date(approvalModalProgres.created_at))
      : undefined);

  const previewLamaReview = React.useMemo(() => {
    if (!approvalModalProgres) return 0;
    if (!approvalTanggal || !approvalMinDate) {
      return approvalModalProgres.lama_hari_review ?? 0;
    }
    const startDate = new Date(`${approvalMinDate}T00:00:00Z`);
    const endDate = new Date(`${approvalTanggal}T00:00:00Z`);
    const diffDays = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }, [approvalModalProgres, approvalTanggal, approvalMinDate]);

  const handleOpenApprovalModal = (item: OrderDesainProgresItem) => {
    setApprovalModalProgres(item);
    setApprovalDecision(item.status_approval === 'revisi' ? 'revisi' : 'acc');
    const existingDate = item.tanggal_approval
      ? item.tanggal_approval.length === 10
        ? item.tanggal_approval
        : format(new Date(item.tanggal_approval), 'yyyy-MM-dd')
      : format(new Date(), 'yyyy-MM-dd');
    setApprovalTanggal(existingDate);
    setApprovalCatatan(item.catatan_approval || '');
    setApprovalFile(null);
  };

  // Upload Revisi PDF Modal State
  const [revisiModalProgres, setRevisiModalProgres] = React.useState<OrderDesainProgresItem | null>(null);
  const [revisiPdfFile, setRevisiPdfFile] = React.useState<File | null>(null);

  // Edit Progres Modal State
  const [editModalProgres, setEditModalProgres] = React.useState<OrderDesainProgresItem | null>(null);
  const [editTglMulai, setEditTglMulai] = React.useState('');
  const [editTglSelesai, setEditTglSelesai] = React.useState('');
  const [editFile, setEditFile] = React.useState('');
  const [editKeterangan, setEditKeterangan] = React.useState('');

  // Query Designers
  const { data: designers = [] } = useQuery({
    queryKey: ['order-desain-designers'],
    queryFn: () => orderDesainService.getDesigners(),
  });

  // Terima Order Modal State
  const [isTerimaModalOpen, setIsTerimaModalOpen] = React.useState(false);
  const [terimaTanggalDiterima, setTerimaTanggalDiterima] = React.useState('');
  const [terimaTargetSelesai, setTerimaTargetSelesai] = React.useState('');
  const [terimaPicDesainer, setTerimaPicDesainer] = React.useState<number[]>([]);
  const [terimaCatatanStudio, setTerimaCatatanStudio] = React.useState('');
  const [isDesignerPopoverOpen, setIsDesignerPopoverOpen] = React.useState(false);

  // Link Pendukung Modal State
  const [isLinkPendukungModalOpen, setIsLinkPendukungModalOpen] = React.useState(false);
  const [linkPendukungInput, setLinkPendukungInput] = React.useState('');

  // Mutation: Save Link Pendukung
  const saveLinkPendukungMutation = useMutation({
    mutationFn: (link: string) =>
      orderDesainService.updateLinkPendukung(orderId, link),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['parent-project'] });
      toast.success('Link pendukung berhasil disimpan');
      setIsLinkPendukungModalOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan link pendukung');
    },
  });

  const handleOpenTerimaModal = () => {
    setTerimaTanggalDiterima(
      order?.tanggal_diterima
        ? format(new Date(order.tanggal_diterima), 'yyyy-MM-dd')
        : format(new Date(), 'yyyy-MM-dd')
    );
    setTerimaTargetSelesai(
      order?.target_selesai
        ? order.target_selesai.substring(0, 10)
        : order?.target_acuan
        ? order.target_acuan.substring(0, 10)
        : ''
    );
    setTerimaPicDesainer(
      order?.pic_desainer && Array.isArray(order.pic_desainer)
        ? order.pic_desainer.map((id: any) => Number(id))
        : []
    );
    setTerimaCatatanStudio(order?.catatan_penerima || '');
    setIsTerimaModalOpen(true);
  };

  // Mutation: Terima Order
  const terimaMutation = useMutation({
    mutationFn: () =>
      orderDesainService.terimaOrder(orderId, {
        tanggal_diterima: terimaTanggalDiterima || null,
        target_selesai: terimaTargetSelesai || null,
        pic_desainer: terimaPicDesainer,
        catatan_penerima: terimaCatatanStudio.trim() || null,
      }),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['order-desain-studio-list'] });
      queryClient.invalidateQueries({ queryKey: ['order-desain-stats'] });
      queryClient.invalidateQueries({ queryKey: ['parent-project'] });
      toast.success(data?.message || 'Data approval order desain berhasil disimpan');
      setIsTerimaModalOpen(false);
      setTerimaCatatanStudio('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menerima order');
    },
  });

  // Mutation: Upload Progres Desain
  const uploadProgresMutation = useMutation({
    mutationFn: () => {
      if (!progresTglMulai) {
        throw new Error('Tanggal mulai pengerjaan wajib diisi');
      }
      if (!progresTglSelesai) {
        throw new Error('Tanggal selesai pengerjaan wajib diisi');
      }
      const trimmedLink = progresFile.trim();
      const fileLinkError = validateGoogleDriveFileUrl(trimmedLink);
      if (fileLinkError) {
        throw new Error(fileLinkError);
      }
      return orderDesainService.uploadProgres(orderId, {
        tanggal_mulai: progresTglMulai,
        tanggal_selesai: progresTglSelesai,
        upload_file: trimmedLink,
        keterangan: progresKeterangan.trim() || null,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      toast.success(data?.message || 'Progres desain berhasil disimpan');
      setIsUploadProgresOpen(false);
      setProgresTglMulai('');
      setProgresTglSelesai('');
      setProgresFile('');
      setProgresKeterangan('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal menyimpan progres desain');
    },
  });

  // Mutation: Upload File Revisi PDF
  const uploadRevisiMutation = useMutation({
    mutationFn: () => {
      if (!revisiModalProgres || !revisiPdfFile) throw new Error('File PDF revisi wajib dipilih');
      return orderDesainService.uploadRevisi(revisiModalProgres.id, revisiPdfFile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      toast.success('File revisi PDF berhasil diunggah');
      setRevisiModalProgres(null);
      setRevisiPdfFile(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal mengunggah file revisi');
    },
  });

  // Mutation: Submit Review & Approval Progres
  const submitApprovalMutation = useMutation({
    mutationFn: () => {
      if (!approvalModalProgres) throw new Error('Data progres tidak ditemukan');
      const labelTanggal = approvalDecision === 'revisi' ? 'Tanggal revisi' : 'Tanggal ACC';
      if (!approvalTanggal) {
        throw new Error(`${labelTanggal} wajib diisi`);
      }
      if (approvalMinDate && approvalTanggal < approvalMinDate) {
        throw new Error(`${labelTanggal} tidak boleh lebih awal dari tanggal selesai`);
      }
      if (approvalDecision === 'revisi' && !approvalModalProgres.file_revisi && !approvalFile) {
        throw new Error('File PDF catatan revisi wajib diunggah');
      }
      if (approvalDecision === 'acc' && !approvalModalProgres.file_acc && !approvalFile) {
        throw new Error('File bukti tanda tangan ACC wajib diunggah');
      }
      return orderDesainService.submitApproval(approvalModalProgres.id, {
        status_approval: approvalDecision,
        tanggal_approval: approvalTanggal,
        file: approvalFile,
        catatan_approval: approvalCatatan.trim() || null,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['order-desain-studio-list'] });
      toast.success(data?.message || 'Approval progres berhasil disimpan');
      setApprovalModalProgres(null);
      setApprovalTanggal('');
      setApprovalFile(null);
      setApprovalCatatan('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal menyimpan approval');
    },
  });

  // Handler: Open Edit Progres Modal
  const handleOpenEditModal = (item: OrderDesainProgresItem) => {
    setEditModalProgres(item);
    setEditTglMulai(item.tanggal_mulai ? item.tanggal_mulai.substring(0, 10) : '');
    setEditTglSelesai(item.tanggal_selesai ? item.tanggal_selesai.substring(0, 10) : '');
    setEditKeterangan(item.keterangan || '');
    setEditFile(
      item.upload_file && /^https?:\/\//i.test(item.upload_file)
        ? item.upload_file
        : ''
    );
  };

  // Mutation: Update Progres Desain
  const updateProgresMutation = useMutation({
    mutationFn: () => {
      if (!editModalProgres) throw new Error('Data progres tidak ditemukan');
      const trimmedLink = editFile.trim();
      if (trimmedLink && !/^https?:\/\/.+/i.test(trimmedLink)) {
        throw new Error('Link file hasil desain harus diawali http:// atau https://');
      }
      return orderDesainService.updateProgres(editModalProgres.id, {
        tanggal_mulai: editTglMulai || null,
        tanggal_selesai: editTglSelesai || null,
        upload_file: trimmedLink || null,
        keterangan: editKeterangan.trim() || null,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      toast.success(data?.message || 'Progres desain berhasil diperbarui');
      setEditModalProgres(null);
      setEditTglMulai('');
      setEditTglSelesai('');
      setEditFile('');
      setEditKeterangan('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal memperbarui progres desain');
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 pt-3 md:pt-4 pb-8 font-sans">
        {/* Header Skeleton */}
        <div className="flex items-start gap-3">
          <div className="h-8 w-8 rounded-lg bg-neutral-100 animate-pulse shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-64 bg-neutral-100 rounded animate-pulse" />
            <div className="h-3.5 w-96 bg-neutral-100 rounded animate-pulse" />
          </div>
        </div>

        {/* KPI Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[68px] rounded-xl border border-neutral-100 bg-white animate-pulse">
              <div className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-neutral-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-2.5 w-20 bg-neutral-100 rounded" />
                  <div className="h-5 w-14 bg-neutral-100 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Section Cards Skeleton */}
        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/30 flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-neutral-100 animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-32 bg-neutral-100 rounded animate-pulse" />
              <div className="h-2.5 w-48 bg-neutral-100 rounded animate-pulse" />
            </div>
          </div>
          <div className="p-4 space-y-3">
            <div className="h-28 rounded-xl bg-neutral-50 border border-neutral-100 animate-pulse" />
            <div className="h-36 rounded-xl bg-neutral-50 border border-neutral-100 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-2.5 font-sans">
        <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center">
          <AlertCircle className="h-6 w-6 text-red-500" />
        </div>
        <p className="text-sm font-bold text-neutral-800">Order Desain tidak ditemukan</p>
        <p className="text-xs text-neutral-500">Data yang Anda cari tidak tersedia atau telah dihapus.</p>
        <Link href="/dashboard/projects-v2/order-desain" className="mt-1">
          <Button variant="outline" size="sm" className="h-8 text-xs border-neutral-200 bg-white">
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
            Kembali ke Daftar
          </Button>
        </Link>
      </div>
    );
  }

  // Calculate Next Tahap automatically
  const historyList = order.progres || [];
  const maxTahap = historyList.length > 0 ? Math.max(...historyList.map((p) => p.tahap)) : 0;
  const nextTahap = maxTahap + 1;
  const nextNamaTahap = nextTahap === 1 ? 'Desain Pertama' : `Revisi ${nextTahap - 1}`;
  const latestProgres = historyList.length > 0
    ? historyList.reduce((latest, curr) => (curr.tahap > latest.tahap ? curr : latest))
    : undefined;
  const isAlreadyAcc =
    order.status === 'Selesai' ||
    historyList.some((p) => p.status_approval === 'acc');
  const isWaitingReview = Boolean(
    latestProgres &&
      latestProgres.status_approval !== 'revisi' &&
      latestProgres.status_approval !== 'acc'
  );
  const isAcceptanceComplete = Boolean(
    order.status === 'Diproses' &&
      order.penerima_id &&
      order.tanggal_diterima &&
      order.target_selesai &&
      Array.isArray(order.pic_desainer) &&
      order.pic_desainer.length > 0
  );
  const canCompleteAcceptance = !isAcceptanceComplete && !isAlreadyAcc &&
    (order.status === 'Pending' || order.status === 'Diproses');
  const canEditApproval = !canCompleteAcceptance && order.status !== 'Ditolak';
  const isTambahDataDisabled = !isAcceptanceComplete || isAlreadyAcc || isWaitingReview;
  const tambahDataDisabledReason = isAlreadyAcc
    ? 'Desain sudah di-ACC, tidak dapat menambah data progres baru'
    : order.status === 'Ditolak'
    ? 'Order desain sudah ditolak'
    : !isAcceptanceComplete
    ? 'Terima dan tugaskan order desain terlebih dahulu'
    : isWaitingReview
    ? `Menunggu keputusan review (Revisi / ACC) pada ${latestProgres?.nama_tahap}`
    : undefined;
  const revisionCount = Math.max(0, maxTahap - 1);
  const parentProject = order.parent_project || order.parentProject;
  const client = parentProject?.client;

  const orderStatusSummary =
    order.status === 'Selesai'
      ? { label: 'Selesai', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' }
      : order.status === 'Diproses'
      ? { label: 'Diproses', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' }
      : order.status === 'Ditolak'
      ? { label: 'Ditolak', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' }
      : { label: order.status || 'Pending', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' };

  const revisiSummary =
    revisionCount >= 3
      ? { color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' }
      : revisionCount >= 2
      ? { color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' }
      : { color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' };

  return (
    <div className="flex flex-col gap-3 pt-3 md:pt-4 pb-8 font-sans">
      {/* Compact Page Header - Dashboard Style */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push('/dashboard/projects-v2/order-desain')}
            className="h-8 w-8 rounded-lg border-neutral-200 bg-white text-neutral-600 hover:text-orange-600 hover:border-orange-200 hover:bg-orange-50/50 shadow-xs shrink-0 mt-0.5"
            title="Kembali ke Daftar Order Desain"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 leading-tight">
              {parentProject?.nama || 'Order Desain'}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 font-medium">
              <span className="bg-white border border-neutral-200 px-1.5 py-0.5 rounded text-neutral-600 text-[10px] font-bold uppercase tracking-wider shadow-sm">
                Order Desain
              </span>
              {client?.name && (
                <span className="flex items-center gap-1 text-neutral-600">
                  <Building2 className="h-3.5 w-3.5 text-neutral-400" />
                  {client.name}
                </span>
              )}
              {order.user?.name && (
                <span className="flex items-center gap-1 text-neutral-600">
                  <UserIcon className="h-3.5 w-3.5 text-neutral-400" />
                  {order.user.name}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Primary Approval Actions */}
        <div className="flex flex-wrap items-center gap-2 ml-11 sm:ml-0 shrink-0">
          {canCompleteAcceptance && (
            <Button
              size="sm"
              onClick={handleOpenTerimaModal}
              disabled={terimaMutation.isPending}
              className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm text-xs font-semibold"
            >
              <Check className="h-3.5 w-3.5 mr-1.5" />
              Terima Order Ini
            </Button>
          )}

          {canEditApproval && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleOpenTerimaModal}
              disabled={terimaMutation.isPending}
              className="h-8 border-neutral-200 bg-white text-neutral-700 hover:text-orange-600 hover:border-orange-200 hover:bg-orange-50/50 shadow-xs text-xs font-semibold"
            >
              <Pencil className="h-3.5 w-3.5 mr-1.5" />
              Edit Approval
            </Button>
          )}
        </div>
      </div>

      {/* Compact KPI Summary Strip - Dashboard StatsOverview Style */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={cn('rounded-xl border bg-white p-3 transition-all hover:shadow-sm', orderStatusSummary.border)}>
          <div className="flex items-center gap-3">
            <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center shrink-0', orderStatusSummary.bg)}>
              <Palette className={cn('h-4 w-4', orderStatusSummary.color)} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Status Order
              </p>
              <p className={cn('text-base font-bold leading-tight truncate mt-0.5', orderStatusSummary.color)}>
                {orderStatusSummary.label}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-orange-100 bg-white p-3 transition-all hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
              <Calendar className="h-4 w-4 text-orange-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Target Selesai
              </p>
              <p className="text-base font-bold leading-tight text-orange-600 truncate mt-0.5">
                {order.target_selesai
                  ? format(new Date(order.target_selesai), 'dd MMM yyyy', { locale: localeId })
                  : 'Belum diset'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-blue-100 bg-white p-3 transition-all hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <Layers className="h-4 w-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Total Progres
              </p>
              <p className="text-xl font-bold leading-tight text-blue-600">
                {historyList.length}
                <span className="text-xs font-medium text-neutral-400 ml-1">
                  {latestProgres ? latestProgres.nama_tahap : 'Tahap'}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className={cn('rounded-xl border bg-white p-3 transition-all hover:shadow-sm', revisiSummary.border)}>
          <div className="flex items-center gap-3">
            <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center shrink-0', revisiSummary.bg)}>
              <RefreshCw className={cn('h-4 w-4', revisiSummary.color)} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Jumlah Revisi
              </p>
              <p className={cn('text-xl font-bold leading-tight', revisiSummary.color)}>
                {revisionCount}
                <span className="text-xs font-medium text-neutral-400 ml-1">/ 3 Maks.</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charge Desain Notification Banner (For Studio) */}
      {revisionCount >= 2 && (
        <div
          className={cn(
            'rounded-xl border shadow-sm p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
            order.status_charge === 'sudah_diberitahu'
              ? 'border-purple-200 bg-purple-50/70'
              : 'border-amber-200 bg-amber-50/80'
          )}
        >
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                order.status_charge === 'sudah_diberitahu'
                  ? 'bg-purple-100 text-purple-600'
                  : 'bg-amber-100 text-amber-600'
              )}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h4
                className={cn(
                  'text-[13px] font-bold leading-tight',
                  order.status_charge === 'sudah_diberitahu' ? 'text-purple-900' : 'text-amber-900'
                )}
              >
                {order.status_charge === 'sudah_diberitahu'
                  ? 'Surat Pemberitahuan Charge Desain Telah Diunggah oleh Marketing'
                  : `Peringatan: Revisi Desain Telah Mencapai ${revisionCount} Kali`}
              </h4>
              <p
                className={cn(
                  'text-xs mt-0.5',
                  order.status_charge === 'sudah_diberitahu' ? 'text-purple-700' : 'text-amber-700'
                )}
              >
                {order.status_charge === 'sudah_diberitahu'
                  ? `Marketing telah mengunggah surat charge desain pada ${order.tanggal_charge_desain ? format(new Date(order.tanggal_charge_desain), 'dd MMM yyyy HH:mm', { locale: localeId }) : '-'}. Studio dapat melanjutkan pengerjaan.`
                  : 'Jika desain telah mencapai batas maksimal 3x revisi. Harap berkoordinasi dengan Marketing terkait surat charge desain ke klien.'}
              </p>
            </div>
          </div>

          {order.status_charge === 'sudah_diberitahu' && order.file_charge_desain_url && (
            <a
              href={order.file_charge_desain_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-md border border-purple-200 bg-white text-purple-700 hover:bg-purple-50 transition-colors shadow-xs shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              Lihat Surat Charge Desain
            </a>
          )}
        </div>
      )}

      {/* Section 1: Informasi Order Desain & History Progres */}
      <div className="rounded-xl border border-neutral-200 shadow-sm bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
              <Palette className="h-4 w-4 text-orange-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-800 leading-none">
                Order Desain
              </h2>
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Informasi pesanan desain, penugasan Studio, serta riwayat progres pengerjaan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs font-semibold border-orange-200 bg-orange-50/60 text-orange-700 hover:bg-orange-100 hover:text-orange-800 shadow-xs"
              onClick={() => {
                setLinkPendukungInput(order.link_pendukung || '');
                setIsLinkPendukungModalOpen(true);
              }}
            >
              <FileText className="h-3.5 w-3.5 mr-1.5" />
              {order.link_pendukung ? 'Edit Link Pendukung' : 'Input Link Pendukung'}
            </Button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Order Information Card - Matching parent-projects/[id] */}
          <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/40 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200/80 pb-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[13px] text-neutral-900 tracking-wide font-mono">
                  {order.no_order}
                </span>
                {order.jenis_order && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {order.jenis_order.includes('1') && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-orange-50 border-orange-200 text-orange-700"
                      >
                        Desain Interior
                      </Badge>
                    )}
                    {order.jenis_order.includes('2') && (
                      <Badge
                        variant="outline"
                        className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-purple-50 border-purple-200 text-purple-700"
                      >
                        Desain Furniture
                      </Badge>
                    )}
                  </div>
                )}

                <Badge
                  variant="outline"
                  className={cn(
                    'text-[10px] px-2 py-0 h-5 font-semibold shadow-none',
                    order.prioritas === '2'
                      ? 'border-red-200 text-red-700 bg-red-50'
                      : 'border-neutral-200 text-neutral-600 bg-white'
                  )}
                >
                  <span
                    className={cn(
                      'w-1.5 h-1.5 rounded-full mr-1',
                      order.prioritas === '2' ? 'bg-red-500' : 'bg-neutral-400'
                    )}
                  />
                  {order.prioritas === '2' ? 'Mendesak' : 'Biasa'}
                </Badge>

                {order.standar_baru && (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none border-teal-200 text-teal-700 bg-teal-50"
                  >
                    Standar Baru: Ya
                  </Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-0.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  Tanggal Diterima
                </p>
                <p className="font-semibold text-neutral-800 text-xs mt-1">
                  {order.tanggal_diterima
                    ? format(new Date(order.tanggal_diterima), 'dd MMMM yyyy', { locale: localeId })
                    : 'Belum diterima'}
                </p>
              </div>
            
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  PIC Desainer
                </p>
                <p className="font-semibold text-neutral-800 text-xs mt-1">
                  {order.desainer_list && order.desainer_list.length > 0 ? (
                    <span className="text-blue-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                      {order.desainer_list.map((d: any) => d.name).join(', ')}
                    </span>
                  ) : order.penerima?.name ? (
                    <span className="text-blue-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                      {order.penerima.name}
                    </span>
                  ) : (
                    <span className="text-amber-600 italic font-medium">Menunggu Penerimaan Studio</span>
                  )}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  File Acuan / Brief Klien
                </p>
                {order.file_url ? (
                  <a
                    href={order.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-orange-600 hover:text-orange-700 font-semibold mt-1 hover:underline"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    Unduh Lampiran Brief
                  </a>
                ) : (
                  <p className="text-xs text-neutral-400 italic mt-1">Tidak ada file lampiran</p>
                )}
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  Link Pendukung
                </p>
                {order.link_pendukung ? (
                  <a
                    href={
                      order.link_pendukung.startsWith('http')
                        ? order.link_pendukung
                        : `http://${order.link_pendukung}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-orange-600 hover:text-orange-700 font-semibold mt-1 hover:underline max-w-full"
                    title={order.link_pendukung}
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Buka Link Pendukung</span>
                  </a>
                ) : (
                  <p className="text-xs text-neutral-400 italic mt-1">Belum ada link pendukung</p>
                )}
              </div>
            </div>

            {order.detail_pekerjaan && (
              <div className="text-xs text-neutral-600 pt-2.5 border-t border-neutral-200/70">
                <span className="font-semibold text-neutral-800">Detail Kebutuhan Desain: </span>
                {order.detail_pekerjaan}
              </div>
            )}

            {order.catatan_pengirim && (
              <div className="text-xs text-neutral-600">
                <span className="font-semibold text-neutral-800">Catatan dari Marketing: </span>
                {order.catatan_pengirim}
              </div>
            )}

            {order.catatan_penerima && (
              <div className="text-xs text-blue-800 bg-blue-50/70 p-2.5 rounded-lg border border-blue-200">
                <span className="font-semibold">Catatan dari Studio: </span>
                {order.catatan_penerima}
              </div>
            )}
          </div>

          {/* Riwayat Progres Desain Section - Matching parent-projects/[id] */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-orange-600" />
                  History Progres Desain ({historyList.length})
                </h4>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Rekam jejak setiap progres desain dan catatan revisi PDF dari klien/marketing.
                </p>
              </div>

              {/* Button Simpan Progres (Opens Modal) */}
              <span title={tambahDataDisabledReason} className="shrink-0 self-start sm:self-auto">
                <Button
                  size="sm"
                  onClick={() => setIsUploadProgresOpen(true)}
                  disabled={isTambahDataDisabled}
                  className="h-8 bg-orange-600 hover:bg-orange-700 text-white shadow-sm text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  Tambah Data
                </Button>
              </span>
            </div>

            <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-neutral-50/60">
                    <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                      <TableHead className="w-[48px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 first:pl-4">
                        No
                      </TableHead>
                      <TableHead className="min-w-[125px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Tahap
                      </TableHead>
                      <TableHead className="min-w-[165px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Periode Pengerjaan
                      </TableHead>
                      <TableHead className="min-w-[100px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        File Desain
                      </TableHead>
                      <TableHead className="min-w-[105px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Lama Review
                      </TableHead>
                      <TableHead className="min-w-[135px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Status Approval
                      </TableHead>
                      <TableHead className="min-w-[180px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Berkas Bukti (Revisi / ACC)
                      </TableHead>
                      <TableHead className="min-w-[180px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Keterangan
                      </TableHead>
                      <TableHead className="min-w-[115px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                        Pengunggah
                      </TableHead>
                      <TableHead className="w-[80px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 last:pr-4">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyList.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={10} className="text-center py-8 text-xs text-neutral-400">
                          Belum ada history progres desain.
                        </TableCell>
                      </TableRow>
                    ) : (
                      historyList.map((item, idx) => (
                        <TableRow
                          key={item.id}
                          className="border-b border-neutral-100 hover:bg-orange-50/30 transition-colors text-xs"
                        >
                          <TableCell className="py-2.5 first:pl-4 text-center font-medium text-neutral-400">
                            {idx + 1}
                          </TableCell>

                          {/* Tahap */}
                          <TableCell className="py-2.5">
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px] px-2 py-0 h-5 font-semibold shadow-none border',
                                item.tahap === 1
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              )}
                            >
                              {item.nama_tahap}
                            </Badge>
                          </TableCell>

                          {/* Periode */}
                          <TableCell className="py-2.5 text-neutral-600 whitespace-nowrap">
                            {(() => {
                              const lamaPengerjaan =
                                item.tanggal_mulai && item.tanggal_selesai
                                  ? Math.max(
                                      0,
                                      Math.round(
                                        (new Date(`${item.tanggal_selesai.substring(0, 10)}T00:00:00Z`).getTime() -
                                          new Date(`${item.tanggal_mulai.substring(0, 10)}T00:00:00Z`).getTime()) /
                                          (1000 * 60 * 60 * 24)
                                      )
                                    )
                                  : null;

                              return (
                                <div className="space-y-0.5">
                                  <p>
                                    {item.tanggal_mulai ? format(new Date(item.tanggal_mulai), 'dd/MM/yyyy') : '-'}
                                    {' s/d '}
                                    {item.tanggal_selesai ? format(new Date(item.tanggal_selesai), 'dd/MM/yyyy') : '-'}
                                  </p>
                                  {lamaPengerjaan !== null && (
                                    <p className="text-[11px] text-neutral-500 inline-flex items-center gap-1 font-medium">
                                      <Clock className="h-3 w-3 text-neutral-400 shrink-0" />
                                      <span>{lamaPengerjaan} Hari</span>
                                    </p>
                                  )}
                                </div>
                              );
                            })()}
                          </TableCell>

                          {/* File Desain */}
                          <TableCell className="py-2.5 text-center">
                            {item.upload_file_url ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                title="Lihat File Desain"
                                asChild
                              >
                                <a
                                  href={item.upload_file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Eye className="h-4 w-4" />
                                </a>
                              </Button>
                            ) : (
                              <span className="text-neutral-400 italic">-</span>
                            )}
                          </TableCell>

                          {/* Lama Review */}
                          <TableCell className="py-2.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-neutral-100 text-neutral-700 whitespace-nowrap">
                              <Clock className="h-3 w-3 text-neutral-400" />
                              {item.lama_hari_review ?? 0} Hari
                            </span>
                          </TableCell>

                          {/* Status Approval */}
                          <TableCell className="py-2.5">
                            {item.status_approval === 'acc' ? (
                              <div className="space-y-1">
                                <Badge
                                  variant="outline"
                                  className="bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold text-[10px] px-2 py-0 h-5 shadow-none w-fit whitespace-nowrap"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full mr-1 bg-emerald-500" />
                                  ACC
                                </Badge>
                                {item.tanggal_approval && (
                                  <p className="text-[10px] text-neutral-500 flex items-center gap-1 whitespace-nowrap">
                                    <Calendar className="h-3 w-3 text-emerald-600 shrink-0" />
                                    <span>{format(new Date(item.tanggal_approval), 'dd MMM yyyy', { locale: localeId })}</span>
                                  </p>
                                )}
                              </div>
                            ) : item.status_approval === 'revisi' ? (
                              <div className="space-y-1">
                                <Badge
                                  variant="outline"
                                  className="bg-rose-50 text-rose-700 border-rose-200 font-semibold text-[10px] px-2 py-0 h-5 shadow-none w-fit whitespace-nowrap"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full mr-1 bg-rose-500" />
                                  Revisi
                                </Badge>
                                {item.tanggal_approval && (
                                  <p className="text-[10px] text-neutral-500 flex items-center gap-1 whitespace-nowrap">
                                    <Calendar className="h-3 w-3 text-rose-500 shrink-0" />
                                    <span>{format(new Date(item.tanggal_approval), 'dd MMM yyyy', { locale: localeId })}</span>
                                  </p>
                                )}
                              </div>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-amber-50 text-amber-700 border-amber-200 font-semibold text-[10px] px-2 py-0 h-5 shadow-none w-fit whitespace-nowrap"
                              >
                                <span className="w-1.5 h-1.5 rounded-full mr-1 bg-amber-500" />
                                Sedang di Review
                              </Badge>
                            )}
                          </TableCell>

                          {/* Berkas Bukti (Revisi / ACC) */}
                          <TableCell className="py-2.5">
                            <div className="space-y-1">
                              {item.status_approval === 'acc' ? (
                                item.file_acc_url ? (
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <a
                                      href={item.file_acc_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-semibold hover:underline text-xs"
                                    >
                                      <FileCheck className="h-3.5 w-3.5 text-emerald-600" />
                                      Lihat File ACC
                                    </a>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 text-[10px] px-1.5 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100"
                                      onClick={() => handleOpenApprovalModal(item)}
                                      title="Ubah Berkas / Keputusan"
                                    >
                                      Ubah
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-[11px] px-2 text-emerald-700 border-emerald-200 hover:bg-emerald-50 bg-white"
                                    onClick={() => handleOpenApprovalModal(item)}
                                  >
                                    <Upload className="h-3 w-3 mr-1" />
                                    Upload File ACC
                                  </Button>
                                )
                              ) : item.status_approval === 'revisi' ? (
                                item.file_revisi_url ? (
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <a
                                      href={item.file_revisi_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold hover:underline text-xs"
                                    >
                                      <FileText className="h-3.5 w-3.5 text-rose-600" />
                                      Lihat PDF Revisi
                                    </a>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 text-[10px] px-1.5 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100"
                                      onClick={() => handleOpenApprovalModal(item)}
                                      title="Ubah Berkas / Keputusan"
                                    >
                                      Ubah
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-[11px] px-2 text-rose-600 border-rose-200 hover:bg-rose-50 bg-white"
                                    onClick={() => handleOpenApprovalModal(item)}
                                  >
                                    <Upload className="h-3 w-3 mr-1" />
                                    Upload PDF Revisi
                                  </Button>
                                )
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-[11px] px-2.5 font-medium text-amber-700 border-amber-200 hover:bg-amber-50 bg-white"
                                  onClick={() => handleOpenApprovalModal(item)}
                                >
                                  <FileCheck className="h-3 w-3 mr-1" />
                                  Review Progres
                                </Button>
                              )}
                            </div>
                          </TableCell>

                          {/* Keterangan */}
                          <TableCell className="py-2.5 max-w-[220px] text-neutral-700 whitespace-normal">
                            <div className="space-y-1">
                              {item.keterangan ? (
                                <p className="line-clamp-2" title={item.keterangan}>
                                  {item.keterangan}
                                </p>
                              ) : (
                                <span className="text-neutral-400 italic">-</span>
                              )}
                              {item.catatan_approval && (
                                <div className="text-[11px] text-neutral-600 bg-neutral-50 p-1.5 rounded border border-neutral-200">
                                  <span className="font-semibold text-neutral-700">Catatan Review:</span>{' '}
                                  {item.catatan_approval}
                                </div>
                              )}
                            </div>
                          </TableCell>

                          {/* Pengunggah */}
                          <TableCell className="py-2.5 text-neutral-700 font-medium">
                            {item.user?.name || '-'}
                          </TableCell>

                          {/* Kolom Aksi */}
                          <TableCell className="py-2.5 last:pr-4 text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs px-2.5 text-neutral-700 border-neutral-200 bg-white hover:bg-orange-50/50 hover:text-orange-600 hover:border-orange-200 transition-colors"
                              onClick={() => handleOpenEditModal(item)}
                            >
                              <Pencil className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Form Upload Progres Desain */}
      <Dialog open={isUploadProgresOpen} onOpenChange={setIsUploadProgresOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <Upload className="h-4 w-4 text-orange-600" />
              Upload Progres Desain - {nextNamaTahap}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500">
              Inputkan progres pengerjaan desain.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Automatic Tahap Information */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700">Tahap Pengerjaan (Otomatis)</Label>
              <div className="flex items-center gap-2 p-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-sm font-semibold text-neutral-800">
                <span className="h-2 w-2 rounded-full bg-orange-600"></span>
                Tahap {nextTahap} - {nextNamaTahap}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tanggal Mulai */}
              <div className="space-y-1.5">
                <Label htmlFor="modal-tgl-mulai" className="text-xs font-semibold text-slate-700">
                  Tanggal Mulai <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="modal-tgl-mulai"
                  type="date"
                  required
                  value={progresTglMulai}
                  onChange={(e) => setProgresTglMulai(e.target.value)}
                  className="text-sm"
                />
              </div>

              {/* Tanggal Selesai */}
              <div className="space-y-1.5">
                <Label htmlFor="modal-tgl-selesai" className="text-xs font-semibold text-slate-700">
                  Tanggal Submit <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="modal-tgl-selesai"
                  type="date"
                  required
                  value={progresTglSelesai}
                  onChange={(e) => setProgresTglSelesai(e.target.value)}
                  className="text-sm"
                />
              </div>
            </div>

            {/* Link File Hasil Desain */}
            {(() => {
              const progresFileError = progresFile.trim()
                ? validateGoogleDriveFileUrl(progresFile)
                : null;
              return (
                <div className="space-y-1.5">
                  <Label htmlFor="modal-file-hasil" className="text-xs font-semibold text-slate-700">
                    Link File Hasil Desain <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="modal-file-hasil"
                    type="url"
                    required
                    placeholder="https://drive.google.com/file/d/.../view"
                    value={progresFile}
                    onChange={(e) => setProgresFile(e.target.value)}
                    aria-invalid={!!progresFileError}
                    className={cn(
                      'text-sm',
                      progresFileError && 'border-rose-500 focus-visible:ring-rose-500'
                    )}
                  />
                  {progresFileError ? (
                    <p className="text-[11px] text-rose-600 flex items-start gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{progresFileError}</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Masukkan link file Google Drive hasil desain (bukan link folder). Contoh: https://drive.google.com/file/d/.../view
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Keterangan */}
            <div className="space-y-1.5">
              <Label htmlFor="modal-progres-ket" className="text-xs font-semibold text-slate-700">
                Keterangan / Catatan Progres <span className="text-slate-400 font-normal">(Opsional)</span>
              </Label>
              <Textarea
                id="modal-progres-ket"
                rows={3}
                placeholder="Deskripsi hasil yang telah diselesaikan pada tahap ini..."
                value={progresKeterangan}
                onChange={(e) => setProgresKeterangan(e.target.value)}
                className="text-sm"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsUploadProgresOpen(false)}
              disabled={uploadProgresMutation.isPending}
            >
              Batal
            </Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-white"
              onClick={() => {
                if (!progresTglMulai) {
                  toast.error('Tanggal mulai pengerjaan wajib diisi');
                  return;
                }
                if (!progresTglSelesai) {
                  toast.error('Tanggal selesai pengerjaan wajib diisi');
                  return;
                }
                const fileLinkError = validateGoogleDriveFileUrl(progresFile);
                if (fileLinkError) {
                  toast.error(fileLinkError);
                  return;
                }
                uploadProgresMutation.mutate();
              }}
              disabled={uploadProgresMutation.isPending}
            >
              {/* <Upload className="h-4 w-4 mr-1.5" /> */}
              {uploadProgresMutation.isPending ? 'Menyimpan...' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Review & Approval Progres Desain */}
      <Dialog
        open={approvalModalProgres !== null}
        onOpenChange={(open) => {
          if (!open) {
            setApprovalModalProgres(null);
            setApprovalTanggal('');
            setApprovalFile(null);
            setApprovalCatatan('');
          }
        }}
      >
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <FileCheck className="h-4 w-4 text-orange-600" />
              Review & Approval Progres - {approvalModalProgres?.nama_tahap}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500">
              Tentukan status review progres desain ini apakah Revisi atau ACC (Disetujui).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Info Tahap & Tanggal Selesai */}
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg space-y-1 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-neutral-500">Tahap:</span>
                <span className="font-semibold text-neutral-800">{approvalModalProgres?.nama_tahap}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-500">Tanggal Selesai:</span>
                <span className="font-medium text-neutral-700">
                  {approvalModalProgres?.tanggal_selesai
                    ? format(new Date(`${approvalModalProgres.tanggal_selesai.substring(0, 10)}T00:00:00`), 'dd MMMM yyyy', { locale: localeId })
                    : approvalModalProgres?.created_at
                    ? format(new Date(approvalModalProgres.created_at), 'dd MMMM yyyy HH:mm', { locale: localeId }) + ' WIB'
                    : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-500">Lama Waktu Review:</span>
                <span className="font-semibold text-orange-600">
                  {previewLamaReview} Hari
                </span>
              </div>
            </div>

            {/* Decision selector (Radio Cards) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700">
                Keputusan Review <span className="text-rose-500">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {/* Revisi Card */}
                <div
                  onClick={() => {
                    setApprovalDecision('revisi');
                    setApprovalFile(null);
                  }}
                  className={cn(
                    "cursor-pointer p-3.5 rounded-lg border-2 transition-all flex flex-col gap-1.5",
                    approvalDecision === 'revisi'
                      ? "border-rose-500 bg-rose-50/50 shadow-sm"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-rose-700 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 text-rose-600" />
                      Revisi
                    </span>
                    <input
                      type="radio"
                      name="approvalDecision"
                      checked={approvalDecision === 'revisi'}
                      onChange={() => {}}
                      className="text-rose-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Perlu perbaikan. Wajib upload berkas PDF catatan revisi.
                  </p>
                </div>

                {/* ACC Card */}
                <div
                  onClick={() => {
                    setApprovalDecision('acc');
                    setApprovalFile(null);
                  }}
                  className={cn(
                    "cursor-pointer p-3.5 rounded-lg border-2 transition-all flex flex-col gap-1.5",
                    approvalDecision === 'acc'
                      ? "border-emerald-500 bg-emerald-50/50 shadow-sm"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ACC (Disetujui)
                    </span>
                    <input
                      type="radio"
                      name="approvalDecision"
                      checked={approvalDecision === 'acc'}
                      onChange={() => {}}
                      className="text-emerald-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Desain disetujui klien. Order otomatis menjadi Selesai.
                  </p>
                </div>
              </div>
            </div>

            {/* Tanggal Revisi / ACC */}
            <div className="space-y-1.5">
              <Label htmlFor="tanggal-approval-input" className="text-xs font-semibold text-slate-700">
                {approvalDecision === 'revisi' ? 'Tanggal Revisi' : 'Tanggal ACC'}{' '}
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="tanggal-approval-input"
                type="date"
                min={approvalMinDate}
                required
                value={approvalTanggal}
                onChange={(e) => setApprovalTanggal(e.target.value)}
                className="text-sm"
              />
              <p className="text-[11px] text-slate-400">
                {approvalDecision === 'revisi'
                  ? 'Tanggal diterimanya catatan revisi dari klien/marketing.'
                  : 'Tanggal desain disetujui (ACC) oleh klien.'}
                {approvalMinDate && (
                  <> Tidak boleh lebih awal dari tanggal selesai ({format(new Date(`${approvalMinDate}T00:00:00`), 'dd MMM yyyy', { locale: localeId })}).</>
                )}
              </p>
            </div>

            {/* Dynamic File Upload */}
            {approvalDecision === 'revisi' ? (
              <div className="space-y-1.5">
                <Label htmlFor="file-revisi-input" className="text-xs font-semibold text-slate-700">
                  Upload File PDF Catatan Revisi{' '}
                  {!approvalModalProgres?.file_revisi && <span className="text-rose-500">*</span>}
                </Label>
                {approvalModalProgres?.file_revisi_url && (
                  <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                    <span>File revisi saat ini:</span>
                    <a
                      href={approvalModalProgres.file_revisi_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-rose-600 hover:underline font-semibold inline-flex items-center gap-1"
                    >
                      <FileText className="h-3 w-3" /> Lihat PDF
                    </a>
                  </div>
                )}
                <Input
                  id="file-revisi-input"
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setApprovalFile(e.target.files?.[0] || null)}
                  className="text-xs file:text-xs"
                />
                <p className="text-[11px] text-slate-400">
                  Hanya berkas format PDF (Maks. 20MB) berisi catatan koreksi dari klien atau marketing.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="file-acc-input" className="text-xs font-semibold text-slate-700">
                  Upload Berkas Desain Tanda Tangan ACC{' '}
                  {!approvalModalProgres?.file_acc && <span className="text-rose-500">*</span>}
                </Label>
                {approvalModalProgres?.file_acc_url && (
                  <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                    <span>File ACC saat ini:</span>
                    <a
                      href={approvalModalProgres.file_acc_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 hover:underline font-semibold inline-flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" /> Unduh Berkas ACC
                    </a>
                  </div>
                )}
                <Input
                  id="file-acc-input"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setApprovalFile(e.target.files?.[0] || null)}
                  className="text-xs file:text-xs"
                />
                <p className="text-[11px] text-slate-400">
                  Berkas PDF, JPG, atau PNG yang memuat bukti tanda tangan ACC (Maks. 50MB).
                </p>
              </div>
            )}

            {/* Catatan Approval */}
            <div className="space-y-1.5">
              <Label htmlFor="catatan-approval-input" className="text-xs font-semibold text-slate-700">
                Catatan / Keterangan Approval <span className="text-slate-400 font-normal">(Opsional)</span>
              </Label>
              <Textarea
                id="catatan-approval-input"
                rows={3}
                placeholder={
                  approvalDecision === 'revisi'
                    ? 'Tuliskan poin penting revisi atau instruksi tambahan...'
                    : 'Tuliskan catatan persetujuan ACC klien...'
                }
                value={approvalCatatan}
                onChange={(e) => setApprovalCatatan(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* Alert info if ACC */}
            {approvalDecision === 'acc' && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Konfirmasi Penyelesaian:</span> Memilih status <b>ACC</b> akan secara otomatis mengubah status Order Desain ini menjadi <b className="text-emerald-900">Selesai</b>.
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setApprovalModalProgres(null);
                setApprovalTanggal('');
                setApprovalFile(null);
                setApprovalCatatan('');
              }}
              disabled={submitApprovalMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              className={cn(
                "text-white",
                approvalDecision === 'acc'
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              )}
              onClick={() => {
                const labelTanggal = approvalDecision === 'revisi' ? 'Tanggal revisi' : 'Tanggal ACC';
                if (!approvalTanggal) {
                  toast.error(`${labelTanggal} wajib diisi`);
                  return;
                }
                if (approvalMinDate && approvalTanggal < approvalMinDate) {
                  toast.error(
                    `${labelTanggal} tidak boleh lebih awal dari tanggal selesai (${format(
                      new Date(`${approvalMinDate}T00:00:00`),
                      'dd MMM yyyy',
                      { locale: localeId }
                    )})`
                  );
                  return;
                }
                if (approvalDecision === 'revisi' && !approvalModalProgres?.file_revisi && !approvalFile) {
                  toast.error('File PDF catatan revisi wajib diunggah');
                  return;
                }
                if (approvalDecision === 'acc' && !approvalModalProgres?.file_acc && !approvalFile) {
                  toast.error('File bukti tanda tangan ACC wajib diunggah');
                  return;
                }
                submitApprovalMutation.mutate();
              }}
              disabled={submitApprovalMutation.isPending}
            >
              <Check className="h-4 w-4 mr-1.5" />
              {submitApprovalMutation.isPending
                ? 'Menyimpan...'
                : approvalDecision === 'acc'
                ? 'Setujui & Selesaikan (ACC)'
                : 'Simpan Catatan Revisi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Upload File Revisi (PDF) */}
      <Dialog open={revisiModalProgres !== null} onOpenChange={(open) => !open && setRevisiModalProgres(null)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <FileText className="h-5 w-5 text-rose-600" />
              Upload File Revisi (PDF)
            </DialogTitle>
            <DialogDescription>
              Tahap: <span className="font-semibold text-slate-800">{revisiModalProgres?.nama_tahap}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            <div className="space-y-1.5">
              <Label htmlFor="pdf-revisi" className="text-xs font-semibold">
                File PDF Revisi <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="pdf-revisi"
                type="file"
                accept=".pdf"
                onChange={(e) => setRevisiPdfFile(e.target.files?.[0] || null)}
                className="text-xs file:text-xs"
              />
              <p className="text-[11px] text-slate-400">
                Hanya format PDF dengan catatan koreksi/revisi dari klien atau marketing (Maks. 15MB).
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRevisiModalProgres(null)}>
              Batal
            </Button>
            <Button
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => uploadRevisiMutation.mutate()}
              disabled={uploadRevisiMutation.isPending || !revisiPdfFile}
            >
              {uploadRevisiMutation.isPending ? 'Mengunggah...' : 'Unggah File Revisi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Edit Progres Desain */}
      <Dialog
        open={editModalProgres !== null}
        onOpenChange={(open) => {
          if (!open) setEditModalProgres(null);
        }}
      >
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <Pencil className="h-4 w-4 text-orange-600" />
              Edit Progres Desain - {editModalProgres?.nama_tahap}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500">
              Perbarui tanggal pengerjaan, file hasil desain, atau keterangan progres.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Tahap Info */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700">Tahap Pengerjaan</Label>
              <div className="flex items-center gap-2 p-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-sm font-semibold text-neutral-800">
                <span className="h-2 w-2 rounded-full bg-orange-600"></span>
                Tahap {editModalProgres?.tahap} ({editModalProgres?.nama_tahap})
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tanggal Mulai */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-tgl-mulai" className="text-xs font-semibold">Tanggal Mulai</Label>
                <Input
                  id="edit-tgl-mulai"
                  type="date"
                  value={editTglMulai}
                  onChange={(e) => setEditTglMulai(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              {/* Tanggal Selesai */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-tgl-selesai" className="text-xs font-semibold">Tanggal Submit</Label>
                <Input
                  id="edit-tgl-selesai"
                  type="date"
                  value={editTglSelesai}
                  onChange={(e) => setEditTglSelesai(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Link File Hasil Desain */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-file-desain" className="text-xs font-semibold">
                Link File Hasil Desain (Opsional)
              </Label>
              {editModalProgres?.upload_file_url && (
                <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                  <span>File saat ini:</span>
                  <a
                    href={editModalProgres.upload_file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange-600 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <Eye className="h-3.5 w-3.5" /> Lihat file yang ada
                  </a>
                </div>
              )}
              <Input
                id="edit-file-desain"
                type="url"
                placeholder="https://drive.google.com/..."
                value={editFile}
                onChange={(e) => setEditFile(e.target.value)}
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-slate-400">
                Isi tautan baru jika ingin mengganti file hasil desain sebelumnya.
              </p>
            </div>

            {/* Keterangan */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-keterangan" className="text-xs font-semibold">Keterangan / Catatan</Label>
              <Textarea
                id="edit-keterangan"
                rows={3}
                value={editKeterangan}
                onChange={(e) => setEditKeterangan(e.target.value)}
                placeholder="Tuliskan catatan progres atau link pendukung..."
                className="text-xs resize-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditModalProgres(null)}
              disabled={updateProgresMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="bg-orange-600 hover:bg-orange-700 text-white"
              onClick={() => updateProgresMutation.mutate()}
              disabled={updateProgresMutation.isPending}
            >
              <Pencil className="h-3.5 w-3.5 mr-1.5" />
              {updateProgresMutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Terima & Approval Order Desain */}
      <Dialog open={isTerimaModalOpen} onOpenChange={setIsTerimaModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              {canEditApproval ? 'Edit Approval Order Desain' : 'Terima & Approval Order Desain'}
            </DialogTitle>
            <DialogDescription>
              {canEditApproval
                ? 'Perbarui tanggal diterima, target selesai studio, PIC desainer, atau catatan dari Studio.'
                : 'Konfirmasi penerimaan order, sesuaikan target selesai dan tentukan desainer yang bertugas.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Tanggal Order Desain Diterima */}
            <div className="space-y-1.5">
              <Label htmlFor="terima-tanggal-diterima" className="text-xs font-semibold text-slate-700">
                Tanggal Order Desain Diterima <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="terima-tanggal-diterima"
                type="date"
                value={terimaTanggalDiterima}
                onChange={(e) => setTerimaTanggalDiterima(e.target.value)}
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-slate-400">
                Tanggal penerimaan order desain oleh tim Studio.
              </p>
            </div>

            {/* Target Acuan (Disabled) */}
            <div className="space-y-1.5">
              <Label htmlFor="terima-target-acuan" className="text-xs font-semibold text-slate-700">
                Target Acuan (Dari Marketing)
              </Label>
              <Input
                id="terima-target-acuan"
                type="date"
                value={order.target_acuan ? order.target_acuan.substring(0, 10) : ''}
                disabled
                className="h-9 text-xs bg-slate-100 text-slate-500 cursor-not-allowed border-slate-200"
              />
              <p className="text-[11px] text-slate-400">
                Target acuan pengerjaan yang diajukan oleh Marketing (bersifat tetap / disable).
              </p>
            </div>

            {/* Target Selesai (Editable) */}
            <div className="space-y-1.5">
              <Label htmlFor="terima-target-selesai" className="text-xs font-semibold text-slate-700">
                Target Selesai Studio <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="terima-target-selesai"
                type="date"
                value={terimaTargetSelesai}
                onChange={(e) => setTerimaTargetSelesai(e.target.value)}
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-slate-400">
                Target tanggal penyelesaian desain yang disanggupi oleh tim Studio.
              </p>
            </div>

            {/* PIC Desainer (Multiple Select Dropdown) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                PIC Desainer <span className="text-rose-500">*</span>
              </Label>
              <Popover open={isDesignerPopoverOpen} onOpenChange={setIsDesignerPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={isDesignerPopoverOpen}
                    className="w-full justify-between h-auto min-h-[38px] text-xs font-normal border-slate-200 py-1.5 px-3 bg-white hover:bg-white"
                  >
                    <div className="flex flex-wrap gap-1 items-center flex-1 text-left">
                      {terimaPicDesainer.length === 0 ? (
                        <span className="text-slate-400">Pilih satu atau lebih desainer...</span>
                      ) : (
                        terimaPicDesainer.map((id) => {
                          const des = designers.find((d: any) => d.id === id);
                          return (
                            <Badge
                              key={id}
                              variant="secondary"
                              className="bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 text-xs px-2 py-0.5 flex items-center gap-1"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTerimaPicDesainer((prev) => prev.filter((dId) => dId !== id));
                              }}
                            >
                              <span>{des?.name || `User #${id}`}</span>
                              <X className="h-3 w-3 hover:text-rose-600 cursor-pointer" />
                            </Badge>
                          );
                        })
                      )}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[380px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Cari nama desainer..." className="h-9 text-xs" />
                    <CommandList>
                      <CommandEmpty>Tidak ada user dengan role Desainer ditemukan.</CommandEmpty>
                      <CommandGroup heading="Daftar Desainer">
                        {designers.map((designer: any) => {
                          const isSelected = terimaPicDesainer.includes(designer.id);
                          return (
                            <CommandItem
                              key={designer.id}
                              value={designer.name}
                              onSelect={() => {
                                setTerimaPicDesainer((prev) =>
                                  isSelected
                                    ? prev.filter((id) => id !== designer.id)
                                    : [...prev, designer.id]
                                );
                              }}
                              className="cursor-pointer text-xs"
                            >
                              <div
                                className={cn(
                                  "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-orange-600",
                                  isSelected ? "bg-orange-600 text-white" : "opacity-50 [&_svg]:invisible"
                                )}
                              >
                                <Check className="h-3.5 w-3.5" />
                              </div>
                              <span className="font-medium text-slate-800">{designer.name}</span>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <p className="text-[11px] text-slate-400">
                Pilih desainer yang ditugaskan (dapat memilih lebih dari satu desainer).
              </p>
            </div>

            {/* Catatan dari Studio */}
            <div className="space-y-1.5">
              <Label htmlFor="terima-catatan-studio" className="text-xs font-semibold text-slate-700">
                Catatan dari Studio <span className="text-slate-400 font-normal">(Opsional)</span>
              </Label>
              <Textarea
                id="terima-catatan-studio"
                rows={3}
                placeholder="Tuliskan catatan, penyesuaian jadwal, atau informasi dari tim Studio untuk Marketing..."
                value={terimaCatatanStudio}
                onChange={(e) => setTerimaCatatanStudio(e.target.value)}
                className="text-xs resize-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsTerimaModalOpen(false)}
              disabled={terimaMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                if (!terimaTanggalDiterima) {
                  toast.error('Tanggal order desain diterima wajib diisi');
                  return;
                }
                if (!terimaTargetSelesai) {
                  toast.error('Target selesai wajib diisi');
                  return;
                }
                if (terimaPicDesainer.length === 0) {
                  toast.error('Pilih minimal satu PIC Desainer');
                  return;
                }
                terimaMutation.mutate();
              }}
              disabled={terimaMutation.isPending}
            >
              <Check className="h-4 w-4 mr-1.5" />
              {terimaMutation.isPending
                ? 'Menyimpan...'
                : canEditApproval
                ? 'Simpan Perubahan'
                : 'Terima & Tugaskan Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Link Pendukung */}
      <Dialog
        open={isLinkPendukungModalOpen}
        onOpenChange={setIsLinkPendukungModalOpen}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-700">
              <FileText className="h-5 w-5" />
              Input Link File Pendukung
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Link File Pendukung (URL)
              </Label>
              <Input
                type="url"
                placeholder="Masukkan link URL"
                value={linkPendukungInput}
                onChange={(e) => setLinkPendukungInput(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLinkPendukungModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              size="sm"
              className="bg-orange-600 hover:bg-orange-700"
              onClick={() =>
                saveLinkPendukungMutation.mutate(linkPendukungInput)
              }
              disabled={saveLinkPendukungMutation.isPending}
            >
              {saveLinkPendukungMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Simpan'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
