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
} from 'lucide-react';
import { toast } from 'sonner';

import { orderDesainService } from '@/features/projects/services/order-desain-service';
import { OrderDesainItem, OrderDesainProgresItem } from '@/features/projects/services/parent-project-service';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  const [progresFile, setProgresFile] = React.useState<File | null>(null);
  const [progresKeterangan, setProgresKeterangan] = React.useState('');

  // Upload Revisi PDF Modal State
  const [revisiModalProgres, setRevisiModalProgres] = React.useState<OrderDesainProgresItem | null>(null);
  const [revisiPdfFile, setRevisiPdfFile] = React.useState<File | null>(null);

  // Edit Progres Modal State
  const [editModalProgres, setEditModalProgres] = React.useState<OrderDesainProgresItem | null>(null);
  const [editTglMulai, setEditTglMulai] = React.useState('');
  const [editTglSelesai, setEditTglSelesai] = React.useState('');
  const [editFile, setEditFile] = React.useState<File | null>(null);
  const [editKeterangan, setEditKeterangan] = React.useState('');

  // Query Designers
  const { data: designers = [] } = useQuery({
    queryKey: ['order-desain-designers'],
    queryFn: () => orderDesainService.getDesigners(),
  });

  // Terima Order Modal State
  const [isTerimaModalOpen, setIsTerimaModalOpen] = React.useState(false);
  const [terimaTargetSelesai, setTerimaTargetSelesai] = React.useState('');
  const [terimaPicDesainer, setTerimaPicDesainer] = React.useState<number[]>([]);
  const [isDesignerPopoverOpen, setIsDesignerPopoverOpen] = React.useState(false);

  const handleOpenTerimaModal = () => {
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
    setIsTerimaModalOpen(true);
  };

  // Mutation: Terima Order
  const terimaMutation = useMutation({
    mutationFn: () =>
      orderDesainService.terimaOrder(orderId, {
        target_selesai: terimaTargetSelesai || null,
        pic_desainer: terimaPicDesainer,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      queryClient.invalidateQueries({ queryKey: ['order-desain-studio-list'] });
      toast.success('Order desain berhasil diterima dan ditugaskan');
      setIsTerimaModalOpen(false);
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
      if (!progresFile) {
        throw new Error('File hasil desain wajib diunggah');
      }
      return orderDesainService.uploadProgres(orderId, {
        tanggal_mulai: progresTglMulai,
        tanggal_selesai: progresTglSelesai,
        upload_file: progresFile,
        keterangan: progresKeterangan.trim() || null,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      toast.success(data?.message || 'Progres desain berhasil disimpan');
      setIsUploadProgresOpen(false);
      setProgresTglMulai('');
      setProgresTglSelesai('');
      setProgresFile(null);
      setProgresKeterangan('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan progres desain');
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

  // Handler: Open Edit Progres Modal
  const handleOpenEditModal = (item: OrderDesainProgresItem) => {
    setEditModalProgres(item);
    setEditTglMulai(item.tanggal_mulai ? item.tanggal_mulai.substring(0, 10) : '');
    setEditTglSelesai(item.tanggal_selesai ? item.tanggal_selesai.substring(0, 10) : '');
    setEditKeterangan(item.keterangan || '');
    setEditFile(null);
  };

  // Mutation: Update Progres Desain
  const updateProgresMutation = useMutation({
    mutationFn: () => {
      if (!editModalProgres) throw new Error('Data progres tidak ditemukan');
      return orderDesainService.updateProgres(editModalProgres.id, {
        tanggal_mulai: editTglMulai || null,
        tanggal_selesai: editTglSelesai || null,
        upload_file: editFile,
        keterangan: editKeterangan.trim() || null,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail', orderId] });
      toast.success(data?.message || 'Progres desain berhasil diperbarui');
      setEditModalProgres(null);
      setEditTglMulai('');
      setEditTglSelesai('');
      setEditFile(null);
      setEditKeterangan('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal memperbarui progres desain');
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-500">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Memuat detail Order Desain...</p>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-500">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <p className="text-base font-semibold text-slate-800">Order Desain tidak ditemukan</p>
        <Link href="/dashboard/projects-v2/order-desain">
          <Button variant="outline" size="sm">Kembali ke Daftar</Button>
        </Link>
      </div>
    );
  }

  // Calculate Next Tahap automatically
  const historyList = order.progres || [];
  const maxTahap = historyList.length > 0 ? Math.max(...historyList.map((p) => p.tahap)) : 0;
  const nextTahap = maxTahap + 1;
  const nextNamaTahap = nextTahap === 1 ? 'Desain Pertama' : `Revisi ${nextTahap - 1}`;
  const isChargeEligible = order.is_charge_eligible || nextTahap >= 4;
  const parentProject = order.parent_project || order.parentProject;
  const client = parentProject?.client;

  return (
    <div className="space-y-6 pb-12">
      {/* Header Info (No enclosed Card, matching parent-projects/5 style) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
        <div className="flex items-start gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/dashboard/projects-v2/order-desain')}
            className="rounded-full hover:bg-neutral-100 mt-0.5 shrink-0"
            title="Kembali ke Daftar Order Desain"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                {parentProject?.nama || 'Order Desain'}
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                {order.no_order}
              </span>
            </div>
            <p className="text-xs text-muted-foreground italic">Order Desain Detail (Studio View)</p>

            {/* Metadata Row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
              {client?.name && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                  <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  <span>{client.name}</span>
                </span>
              )}

              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <Calendar className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                <span>
                  Order: {order.tanggal_order
                    ? format(new Date(order.tanggal_order), 'dd MMMM yyyy', { locale: localeId })
                    : order.created_at
                    ? format(new Date(order.created_at), 'dd MMMM yyyy', { locale: localeId })
                    : '-'}
                </span>
              </span>

              {order.target_acuan && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                  <Clock className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  <span>
                    Target Acuan: {format(new Date(order.target_acuan), 'dd MMMM yyyy', { locale: localeId })}
                  </span>
                </span>
              )}

              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <Clock className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                <span>
                  Target Selesai: {order.target_selesai
                    ? format(new Date(order.target_selesai), 'dd MMMM yyyy', { locale: localeId })
                    : 'Tidak ditentukan'}
                </span>
              </span>

              {order.user?.name && (
                <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                  <UserIcon className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                  <span>Marketing: {order.user.name}</span>
                </span>
              )}

              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <CheckCircle2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                <span>
                  PIC Desainer:{' '}
                  {order.desainer_list && order.desainer_list.length > 0 ? (
                    <strong className="text-emerald-700 font-medium">
                      {order.desainer_list.map((d: any) => d.name).join(', ')}
                    </strong>
                  ) : order.penerima?.name ? (
                    <strong className="text-emerald-700 font-medium">{order.penerima.name}</strong>
                  ) : (
                    <em className="text-amber-600 font-normal">Belum Diterima</em>
                  )}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Badges & Actions */}
        <div className="flex flex-wrap items-center gap-2 ml-12 lg:ml-0 shrink-0">
          {order.jenis_order && (
            <>
              {order.jenis_order.includes('1') && (
                <Badge
                  variant="outline"
                  className="text-xs font-semibold bg-indigo-50/60 border-indigo-200 text-indigo-700"
                >
                  Desain Interior
                </Badge>
              )}
              {order.jenis_order.includes('2') && (
                <Badge
                  variant="outline"
                  className="text-xs font-semibold bg-purple-50/60 border-purple-200 text-purple-700"
                >
                  Desain Furniture
                </Badge>
              )}
            </>
          )}

          <Badge
            className={cn(
              'text-xs font-semibold',
              order.status === 'Selesai'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : order.status === 'Diproses'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            )}
          >
            {order.status}
          </Badge>

          <Badge
            variant="outline"
            className={cn(
              'text-xs font-semibold',
              order.prioritas === '2'
                ? 'border-rose-300 text-rose-700 bg-rose-50'
                : 'border-slate-300 text-slate-600 bg-white'
            )}
          >
            {order.prioritas === '2' ? 'Mendesak' : 'Biasa'}
          </Badge>

          {order.standar_baru && (
            <Badge
              variant="outline"
              className="text-xs font-semibold border-teal-300 text-teal-700 bg-teal-50"
            >
              Standar Baru
            </Badge>
          )}

          {/* Action: Terima Order (if Pending) */}
          {order.status === 'Pending' && !order.penerima_id && (
            <Button
              size="sm"
              onClick={handleOpenTerimaModal}
              disabled={terimaMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm text-xs h-8 ml-1"
            >
              <Check className="h-4 w-4 mr-1.5" />
              Terima Order Ini
            </Button>
          )}
        </div>
      </div>

      {/* Detail, Catatan & File Brief Banners */}
      {(order.detail_pekerjaan || order.catatan_pengirim || order.file_url) && (
        <div className="space-y-2.5">
          {order.detail_pekerjaan && (
            <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-800">Detail Kebutuhan Desain: </span>
              {order.detail_pekerjaan}
            </div>
          )}

          {order.catatan_pengirim && (
            <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-800">Catatan dari Marketing: </span>
              {order.catatan_pengirim}
            </div>
          )}

          {order.file_url && (
            <div className="flex items-center justify-between p-3 bg-indigo-50/50 rounded-lg border border-indigo-100 text-xs">
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-indigo-600 shrink-0" />
                <span className="text-slate-700 font-medium">Dokumen Acuan / Brief Klien</span>
              </div>
              <a
                href={order.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:text-indigo-800 font-semibold hover:underline inline-flex items-center gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh Lampiran Brief
              </a>
            </div>
          )}
        </div>
      )}

      {/* Charge Desain Notification Banner (For Studio) */}
      {isChargeEligible && (
        <Card className={cn(
          "border shadow-sm",
          order.status_charge === 'sudah_diberitahu'
            ? "border-purple-200 bg-purple-50/70"
            : "border-amber-300 bg-amber-50/80"
        )}>
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className={cn(
                "h-5 w-5 mt-0.5 shrink-0",
                order.status_charge === 'sudah_diberitahu' ? "text-purple-600" : "text-amber-600"
              )} />
              <div>
                <h4 className={cn(
                  "text-sm font-bold",
                  order.status_charge === 'sudah_diberitahu' ? "text-purple-900" : "text-amber-900"
                )}>
                  {order.status_charge === 'sudah_diberitahu'
                    ? 'Surat Pemberitahuan Charge Desain Telah Diunggah oleh Marketing'
                    : 'Peringatan: Revisi Desain Telah Mencapai 3 Kali'}
                </h4>
                <p className={cn(
                  "text-xs mt-0.5",
                  order.status_charge === 'sudah_diberitahu' ? "text-purple-700" : "text-amber-700"
                )}>
                  {order.status_charge === 'sudah_diberitahu'
                    ? `Marketing telah mengunggah surat charge desain pada ${order.tanggal_charge_desain ? format(new Date(order.tanggal_charge_desain), 'dd MMM yyyy HH:mm', { locale: localeId }) : '-'}. Studio dapat melanjutkan pengerjaan.`
                    : 'Desain telah mencapai batas maksimal 3x revisi. Harap berkoordinasi dengan Marketing terkait surat charge desain ke klien.'}
                </p>
              </div>
            </div>

            {order.status_charge === 'sudah_diberitahu' && order.file_charge_desain_url && (
              <a
                href={order.file_charge_desain_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-purple-300 bg-white text-purple-700 hover:bg-purple-100 transition-colors shadow-sm shrink-0"
              >
                <FileText className="h-3.5 w-3.5" />
                Lihat Surat Charge Desain
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {/* Bottom Section: Tabel History Progres Desain */}
      <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-indigo-600" />
              <div>
                <CardTitle className="text-base font-bold text-slate-800">
                  History Progres Desain
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Rekam jejak setiap progres desain dan catatan revisi PDF dari klien/marketing.
                </CardDescription>
              </div>
            </div>

            {/* Button Simpan Progres (Opens Modal) */}
            <Button
              size="sm"
              onClick={() => setIsUploadProgresOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm text-xs"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Tambah Data
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow className="border-b border-slate-200">
                  <TableHead className="w-[50px] text-center font-bold text-slate-700 text-xs">No</TableHead>
                  <TableHead className="min-w-[140px] font-bold text-slate-700 text-xs">Progres</TableHead>
                  <TableHead className="min-w-[180px] font-bold text-slate-700 text-xs">Periode Pengerjaan</TableHead>
                  <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">File Desain</TableHead>
                  <TableHead className="min-w-[180px] font-bold text-slate-700 text-xs">File Revisi (PDF)</TableHead>
                  <TableHead className="min-w-[200px] font-bold text-slate-700 text-xs">Keterangan</TableHead>
                  <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">Pengunggah</TableHead>
                  <TableHead className="min-w-[140px] font-bold text-slate-700 text-xs">Tanggal Submit</TableHead>
                  <TableHead className="w-[90px] text-center font-bold text-slate-700 text-xs">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historyList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-10 text-slate-400 text-xs">
                      <Clock className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                      Belum ada history progres desain. Klik tombol "Tambah Data" di atas untuk mengunggah Desain Pertama.
                    </TableCell>
                  </TableRow>
                ) : (
                  historyList.map((item, idx) => (
                    <TableRow key={item.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors text-xs">
                      <TableCell className="text-center font-medium text-slate-500">{idx + 1}</TableCell>

                      {/* Tahap */}
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-bold text-xs",
                            item.tahap === 1
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          )}
                        >
                          {item.nama_tahap}
                        </Badge>
                      </TableCell>

                      {/* Periode */}
                      <TableCell className="text-slate-600">
                        {item.tanggal_mulai ? format(new Date(item.tanggal_mulai), 'dd/MM/yyyy') : '-'}
                        {' s/d '}
                        {item.tanggal_selesai ? format(new Date(item.tanggal_selesai), 'dd/MM/yyyy') : '-'}
                      </TableCell>

                      {/* File Desain */}
                      <TableCell>
                        {item.upload_file_url ? (
                          <a
                            href={item.upload_file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-semibold hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Unduh File
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">Tidak ada file</span>
                        )}
                      </TableCell>

                      {/* Kolom File Revisi (PDF) */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {item.file_revisi_url ? (
                            <div className="flex items-center gap-1.5">
                              <a
                                href={item.file_revisi_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold hover:underline text-xs"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Lihat PDF
                              </a>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 text-[10px] px-1.5 text-slate-500 hover:text-slate-800"
                                onClick={() => {
                                  setRevisiModalProgres(item);
                                  setRevisiPdfFile(null);
                                }}
                                title="Ganti File Revisi"
                              >
                                Ubah
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 text-rose-600 border-rose-200 hover:bg-rose-50"
                              onClick={() => {
                                setRevisiModalProgres(item);
                                setRevisiPdfFile(null);
                              }}
                            >
                              <Upload className="h-3 w-3 mr-1" />
                              Upload PDF Revisi
                            </Button>
                          )}
                        </div>
                      </TableCell>

                      {/* Keterangan */}
                      <TableCell className="max-w-[220px] text-slate-700">
                        <p className="line-clamp-2" title={item.keterangan || ''}>
                          {item.keterangan || '-'}
                        </p>
                      </TableCell>

                      {/* Pengunggah */}
                      <TableCell className="text-slate-700 font-medium">
                        {item.user?.name || '-'}
                      </TableCell>

                      {/* Tanggal Submit */}
                      <TableCell className="text-slate-600 whitespace-nowrap">
                        {item.created_at ? (
                          <div className="space-y-0.5">
                            <p className="font-medium text-slate-700">
                              {format(new Date(item.created_at), 'dd MMM yyyy', { locale: localeId })}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {format(new Date(item.created_at), 'HH:mm')} WIB
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* Kolom Aksi */}
                      <TableCell className="text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs px-2.5 text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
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
        </CardContent>
      </Card>

      {/* Modal: Form Upload Progres Desain */}
      <Dialog open={isUploadProgresOpen} onOpenChange={setIsUploadProgresOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Upload className="h-5 w-5 text-indigo-600" />
              Upload Progres Desain - {nextNamaTahap}
            </DialogTitle>
            <DialogDescription>
              Inputkan progres pengerjaan desain tahap berikutnya secara kronologis.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Automatic Tahap Information */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Tahap Pengerjaan (Otomatis)</Label>
              <div className="flex items-center gap-2 p-2.5 bg-slate-100 rounded-md border border-slate-200 text-sm font-semibold text-slate-800">
                <span className="h-2 w-2 rounded-full bg-indigo-600"></span>
                Tahap {nextTahap} - {nextNamaTahap}
                <span className="text-xs font-normal text-slate-500 ml-auto">
                  (Dihitung otomatis)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tanggal Mulai */}
              <div className="space-y-1.5">
                <Label htmlFor="modal-tgl-mulai" className="text-xs font-semibold text-slate-700">
                  Tanggal Mulai Pengerjaan <span className="text-rose-500">*</span>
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
                  Tanggal Selesai Pengerjaan <span className="text-rose-500">*</span>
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

            {/* Upload File Hasil Desain */}
            <div className="space-y-1.5">
              <Label htmlFor="modal-file-hasil" className="text-xs font-semibold text-slate-700">
                Upload File Hasil Desain <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="modal-file-hasil"
                type="file"
                accept=".pdf,.zip,.rar,.jpg,.jpeg,.png"
                required
                onChange={(e) => setProgresFile(e.target.files?.[0] || null)}
                className="text-xs file:text-xs"
              />
              <p className="text-[11px] text-slate-400">
                Dukungan format PDF, ZIP, RAR, JPG, PNG (Maks. 50MB)
              </p>
            </div>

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
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={() => {
                if (!progresTglMulai) {
                  toast.error('Tanggal mulai pengerjaan wajib diisi');
                  return;
                }
                if (!progresTglSelesai) {
                  toast.error('Tanggal selesai pengerjaan wajib diisi');
                  return;
                }
                if (!progresFile) {
                  toast.error('File hasil desain wajib diunggah');
                  return;
                }
                uploadProgresMutation.mutate();
              }}
              disabled={uploadProgresMutation.isPending}
            >
              <Upload className="h-4 w-4 mr-1.5" />
              {uploadProgresMutation.isPending ? 'Menyimpan...' : 'Submit'}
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
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Pencil className="h-5 w-5 text-indigo-600" />
              Edit Progres Desain - {editModalProgres?.nama_tahap}
            </DialogTitle>
            <DialogDescription>
              Perbarui tanggal pengerjaan, file hasil desain, atau keterangan progres.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Tahap Info */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Tahap Pengerjaan</Label>
              <div className="flex items-center gap-2 p-2.5 bg-slate-100 rounded-md border border-slate-200 text-sm font-semibold text-slate-800">
                <span className="h-2 w-2 rounded-full bg-indigo-600"></span>
                Tahap {editModalProgres?.tahap} ({editModalProgres?.nama_tahap})
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Tanggal Mulai */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-tgl-mulai" className="text-xs font-semibold">Tanggal Mulai Pengerjaan</Label>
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
                <Label htmlFor="edit-tgl-selesai" className="text-xs font-semibold">Tanggal Selesai Pengerjaan</Label>
                <Input
                  id="edit-tgl-selesai"
                  type="date"
                  value={editTglSelesai}
                  onChange={(e) => setEditTglSelesai(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* File Hasil Desain */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-file-desain" className="text-xs font-semibold">
                Ganti File Hasil Desain (Opsional)
              </Label>
              {editModalProgres?.upload_file_url && (
                <div className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                  <span>File saat ini:</span>
                  <a
                    href={editModalProgres.upload_file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="h-3 w-3" /> Unduh file yang ada
                  </a>
                </div>
              )}
              <Input
                id="edit-file-desain"
                type="file"
                accept=".pdf"
                onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                className="h-9 text-xs cursor-pointer file:text-xs"
              />
              <p className="text-[11px] text-slate-400">
                Pilih file baru jika ingin mengganti file desain sebelumnya (PDF).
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
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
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
              Terima & Approval Order Desain
            </DialogTitle>
            <DialogDescription>
              Konfirmasi penerimaan order, sesuaikan target selesai dan tentukan desainer yang bertugas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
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
                              className="bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 text-xs px-2 py-0.5 flex items-center gap-1"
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
                                  "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-indigo-600",
                                  isSelected ? "bg-indigo-600 text-white" : "opacity-50 [&_svg]:invisible"
                                )}
                              >
                                <Check className="h-3.5 w-3.5" />
                              </div>
                              <span className="font-medium text-slate-800">{designer.name}</span>
                              {designer.email && (
                                <span className="text-[11px] text-slate-400 ml-auto">{designer.email}</span>
                              )}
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
              {terimaMutation.isPending ? 'Menyimpan...' : 'Terima & Tugaskan Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
