'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfDay } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
  Palette,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  FolderKanban,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  RefreshCw,
  FileText,
  UserCheck,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  orderDesainService,
  OrderDesainListParams,
} from '@/features/projects/services/order-desain-service';
import { OrderDesainItem } from '@/features/projects/services/parent-project-service';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { MonthlyPerformanceDialog } from '../_components/monthly-performance-dialog';
import { cn } from '@/lib/utils';

export default function OrderDesainStudioPage() {
  const queryClient = useQueryClient();

  // Search, Filters & Pagination
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [prioritasFilter, setPrioritasFilter] = React.useState('all');
  const [picDesainerFilter, setPicDesainerFilter] = React.useState('all');
  const [ketepatanWaktuFilter, setKetepatanWaktuFilter] = React.useState<'tepat_waktu' | 'terlambat' | ''>('');
  const [isTrendModalOpen, setIsTrendModalOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const handleKetepatanWaktuFilterClick = (val: 'tepat_waktu' | 'terlambat') => {
    setKetepatanWaktuFilter((prev) => (prev === val ? '' : val));
    setPage(1);
  };

  // Fetch Designers for Filter
  const { data: designers = [] } = useQuery({
    queryKey: ['order-desain-designers'],
    queryFn: () => orderDesainService.getDesigners(),
  });

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch List
  const listParams: OrderDesainListParams = {
    page,
    per_page: 15,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    prioritas: prioritasFilter !== 'all' ? prioritasFilter : undefined,
    pic_desainer: picDesainerFilter !== 'all' ? picDesainerFilter : undefined,
    ketepatan_waktu: ketepatanWaktuFilter || undefined,
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['order-desain-studio-list', listParams],
    queryFn: () => orderDesainService.getOrderDesainList(listParams),
  });

  // Fetch Stats
  const { data: stats } = useQuery({
    queryKey: ['order-desain-stats'],
    queryFn: () => orderDesainService.getOrderDesainStats(),
  });

  // Quick Accept Mutation
  const terimaMutation = useMutation({
    mutationFn: (id: number) => orderDesainService.terimaOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-studio-list'] });
      queryClient.invalidateQueries({ queryKey: ['order-desain-stats'] });
      toast.success('Order desain berhasil diterima dan ditugaskan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menerima order desain');
    },
  });

  // Update Note Mutation
  const updateNoteMutation = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) =>
      orderDesainService.updateNote(id, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-desain-studio-list'] });
      toast.success('Note berhasil disimpan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan note');
    },
  });

  const orders = data?.data || [];
  const meta = {
    current_page: data?.current_page || 1,
    last_page: data?.last_page || 1,
    total: data?.total || 0,
    from: data?.from || 0,
    to: data?.to || 0,
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Palette className="h-7 w-7 text-indigo-600" />
            Order Desain (Studio)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Daftar Parent Project yang memerlukan proses desain dari tim Studio.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Total */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-3.5 flex items-center justify-between h-full">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Order</p>
              <p className="text-xl font-bold text-slate-900 mt-0.5">{stats?.total ?? 0}</p>
            </div>
            <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Palette className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Pending */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-3.5 flex items-center justify-between h-full">
            <div>
              <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Pending</p>
              <p className="text-xl font-bold text-amber-700 mt-0.5">{stats?.pending ?? 0}</p>
            </div>
            <div className="h-8 w-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Diproses */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-3.5 flex items-center justify-between h-full">
            <div>
              <p className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">Diproses</p>
              <p className="text-xl font-bold text-blue-700 mt-0.5">{stats?.diproses ?? 0}</p>
            </div>
            <div className="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <UserCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Selesai */}
        <Card className="border-slate-200 shadow-sm bg-white">
          <CardContent className="p-3.5 flex items-center justify-between h-full">
            <div>
              <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Selesai</p>
              <p className="text-xl font-bold text-emerald-700 mt-0.5">{stats?.selesai ?? 0}</p>
            </div>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Ketepatan Waktu */}
        <div className="col-span-2 sm:col-span-1 flex flex-col gap-2 p-3.5 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
            <div className="h-6 w-6 rounded bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
              <Clock className="h-3.5 w-3.5" />
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
              Ketepatan Waktu
            </p>
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <span
                className={cn(
                  'text-base font-bold',
                  (stats?.on_time_percentage ?? 0) >= 80
                    ? 'text-emerald-600'
                    : (stats?.on_time_percentage ?? 0) >= 60
                    ? 'text-amber-600'
                    : 'text-rose-600'
                )}
              >
                {stats?.on_time_percentage !== undefined && stats?.on_time_percentage !== null
                  ? `${stats.on_time_percentage}%`
                  : '-'}
              </span>
              <button
                type="button"
                onClick={() => setIsTrendModalOpen(true)}
                className="text-[10px] text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5 cursor-pointer font-medium"
                title="Lihat Tren Bulanan"
              >
                <TrendingUp className="h-3 w-3" />
                <span>Tren</span>
              </button>
            </div>
          </div>

          <div className="flex flex-row gap-1.5 mt-auto">
            {/* Tepat Waktu */}
            <div
              onClick={() => handleKetepatanWaktuFilterClick('tepat_waktu')}
              className={cn(
                'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                ketepatanWaktuFilter === 'tepat_waktu'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold ring-1 ring-emerald-400'
                  : 'border-emerald-100 bg-emerald-50/50 hover:border-emerald-300 text-emerald-700'
              )}
              title="Filter order tepat waktu"
            >
              <span className="truncate mr-1">Tepat Waktu</span>
              <span className="font-bold shrink-0">
                {stats?.on_time_count ?? 0}
              </span>
            </div>

            {/* Terlambat */}
            <div
              onClick={() => handleKetepatanWaktuFilterClick('terlambat')}
              className={cn(
                'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                ketepatanWaktuFilter === 'terlambat'
                  ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold ring-1 ring-rose-400'
                  : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
              )}
              title="Filter order terlambat"
            >
              <span className="truncate mr-1">Terlambat</span>
              <span className="font-bold shrink-0">
                {stats?.late_count ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Table Card with Toolbar inside */}
      <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
        {/* Card Header / Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 max-w-4xl flex-wrap">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Cari nomor order, parent project, atau client..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-9 text-sm border-slate-200"
              />
            </div>

            {/* Filter Status */}
            <div className="w-full sm:w-[150px] shrink-0">
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-sm border-slate-200">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Diproses">Diproses</SelectItem>
                  <SelectItem value="Selesai">Selesai</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Filter Prioritas */}
            <div className="w-full sm:w-[150px] shrink-0">
              <Select
                value={prioritasFilter}
                onValueChange={(val) => {
                  setPrioritasFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-sm border-slate-200">
                  <SelectValue placeholder="Prioritas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Prioritas</SelectItem>
                  <SelectItem value="1">Biasa (Normal)</SelectItem>
                  <SelectItem value="2">Mendesak (Urgent)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Filter PIC Desainer */}
            <div className="w-full sm:w-[160px] shrink-0">
              <Select
                value={picDesainerFilter}
                onValueChange={(val) => {
                  setPicDesainerFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-sm border-slate-200">
                  <SelectValue placeholder="PIC Desainer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Desainer</SelectItem>
                  {designers.map((d: any) => (
                    <SelectItem key={d.id} value={d.id.toString()}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50/80">
              <TableRow className="border-b border-slate-200">
                <TableHead className="w-[50px] text-center font-bold text-slate-700 text-xs">No</TableHead>
                <TableHead className="min-w-[150px] font-bold text-slate-700 text-xs">No. Order</TableHead>
                <TableHead className="min-w-[150px] font-bold text-slate-700 text-xs">Client</TableHead>
                <TableHead className="min-w-[200px] font-bold text-slate-700 text-xs">Nama Project</TableHead>
                <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs">Jenis Order</TableHead>
                <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs">Prioritas</TableHead>
                <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs">Tanggal Masuk</TableHead>
                {/* <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">Target Acuan</TableHead> */}
                <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">Target</TableHead>
                <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">Submit</TableHead>
                <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">PIC Desainer</TableHead>
                <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs text-center">Status</TableHead>
                <TableHead className="min-w-[100px] font-bold text-slate-700 text-xs text-center">Tepat Waktu</TableHead>
                <TableHead className="min-w-[140px] font-bold text-slate-700 text-xs">Note</TableHead>
                <TableHead className="w-[140px] font-bold text-slate-700 text-xs text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={14} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                      <RefreshCw className="h-6 w-6 animate-spin text-indigo-600" />
                      <p className="text-sm">Memuat daftar order desain...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={14} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                      <Palette className="h-8 w-8 text-slate-300" />
                      <p className="text-sm font-medium text-slate-600">Tidak ada order desain</p>
                      <p className="text-xs text-slate-400">
                        Order desain yang dibuat oleh Marketing akan otomatis muncul di sini.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((item, idx) => {
                  const parentProject = item.parent_project || item.parentProject;
                  const client = parentProject?.client;
                  const latestProgres = item.progres?.length
                    ? item.progres.reduce((latest, curr) =>
                        curr.tahap > latest.tahap ? curr : latest
                      )
                    : undefined;
                  const firstProgres = item.progres?.find((p) => p.tahap === 1);
                  const rowNumber = (meta.current_page - 1) * 15 + idx + 1;
                  const isUrgent = item.prioritas === '2';

                  return (
                    <TableRow
                      key={item.id}
                      className={cn(
                        "border-b border-slate-100 hover:bg-slate-50/70 transition-colors",
                        isUrgent && item.status !== 'Selesai' && "bg-rose-50/20"
                      )}
                    >
                      <TableCell className="text-center text-xs text-slate-500 font-medium">{rowNumber}</TableCell>

                      {/* No Order */}
                      <TableCell>
                        <div className="space-y-1">
                          <Link
                            href={`/dashboard/projects-v2/order-desain/${item.id}`}
                            className="font-bold text-xs text-indigo-600 hover:text-indigo-800 hover:underline font-mono"
                          >
                            {item.no_order}
                          </Link>
                        </div>
                      </TableCell>


                      {/* Client */}
                      <TableCell>
                        <div className="flex items-center gap-1 text-xs text-slate-700">
                          <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="font-medium truncate max-w-[160px]">
                            {client?.name || '-'}
                          </span>
                        </div>
                      </TableCell>

                      {/* Parent Project */}
                      <TableCell>
                        <div className="space-y-0.5">
                          <Link
                            href={`/dashboard/projects-v2/order-desain/${item.id}`}
                            className="font-semibold text-xs text-slate-800 hover:text-indigo-600 hover:underline block line-clamp-1"
                          >
                            {parentProject?.nama || '-'}
                          </Link>
                        </div>
                      </TableCell>

                      {/* No Order */}
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="inline-block text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              {item.jenis_order?.includes('1') && item.jenis_order?.includes('2')
                                ? 'Interior & Furniture'
                                : item.jenis_order === '2'
                                ? 'Desain Furniture'
                                : 'Desain Interior'}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      {/* Prioritas */}
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 flex-wrap">
                            {isUrgent ? (
                              <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] font-bold">
                                Mendesak
                              </Badge>
                            ) : (
                              <Badge className="bg-slate-50 text-slate-700 border-slate-200 text-[10px] font-medium">
                                Biasa
                              </Badge>  
                            ) }
                          </div>
                        </div>
                      </TableCell>

                      {/* Tanggal Order */}
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {item.tanggal_order
                          ? format(new Date(item.tanggal_order), 'dd MMM yyyy', { locale: localeId })
                          : item.created_at
                          ? format(new Date(item.created_at), 'dd MMM yyyy', { locale: localeId })
                          : '-'}
                      </TableCell>

                      {/* Target Acuan */}
                      {/* <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {item.target_acuan ? (
                          <span className="font-medium text-slate-700">
                            {format(new Date(item.target_acuan), 'dd MMM yyyy', { locale: localeId })}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </TableCell> */}

                      {/* Target Selesai */}
                      <TableCell className="text-xs">
                        {item.target_selesai ? (
                          <span className={cn(
                            "font-medium",
                            isUrgent ? "text-rose-600 font-bold" : "text-slate-700"
                          )}>
                            {format(new Date(item.target_selesai), 'dd MMM yyyy', { locale: localeId })}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* Tanggal Selesai (Tahap 1) */}
                      <TableCell className="text-xs whitespace-nowrap">
                        {firstProgres?.tanggal_selesai ? (
                          <span className="font-medium text-slate-700">
                            {format(new Date(firstProgres.tanggal_selesai), 'dd MMM yyyy', { locale: localeId })}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* PIC Studio */}
                      <TableCell className="text-xs">
                        {item.desainer_list && item.desainer_list.length > 0 ? (
                          <div className="flex flex-col items-start gap-1">
                            {item.desainer_list.map((d) => (
                              <Badge
                                key={d.id}
                                variant="outline"
                                className="text-[11px] bg-indigo-50 text-indigo-700 border-indigo-200 whitespace-nowrap"
                              >
                                {d.name}
                              </Badge>
                            ))}
                          </div>
                        ) : item.penerima?.name ? (
                          <div className="flex flex-col items-start gap-1">
                            <Badge
                              variant="outline"
                              className="text-[11px] bg-indigo-50 text-indigo-700 border-indigo-200 whitespace-nowrap"
                            >
                              {item.penerima.name}
                            </Badge>
                          </div>
                        ) : (
                          <span className="text-amber-600 font-semibold italic text-[11px]">
                            Belum Diterima
                          </span>
                        )}
                      </TableCell>

                      {/* Status (Gabungan Status Order & Tahap Terakhir) */}
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          {item.status === 'Selesai' ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold whitespace-nowrap">
                              Selesai
                            </Badge>
                          ) : item.status === 'Ditolak' ? (
                            <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[11px] font-semibold whitespace-nowrap">
                              Ditolak
                            </Badge>
                          ) : latestProgres ? (
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[11px] font-semibold whitespace-nowrap',
                                latestProgres.tahap === 1
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              )}
                            >
                              {latestProgres.nama_tahap}
                            </Badge>
                          ) : item.status === 'Diproses' ? (
                            <Badge className="bg-sky-50 text-sky-700 border-sky-200 text-[11px] font-semibold whitespace-nowrap">
                              Diproses
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px] font-semibold whitespace-nowrap">
                              {item.status || 'Pending'}
                            </Badge>
                          )}

                          {item.status_charge === 'perlu_charge' && (
                            <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[9px] whitespace-nowrap">
                              Perlu Charge
                            </Badge>
                          )}
                          {item.status_charge === 'sudah_diberitahu' && (
                            <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] whitespace-nowrap">
                              Charge Terkirim
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* Tepat Waktu (Opsi A: tanggal_selesai tahap 1 <= target_selesai) */}
                      <TableCell className="text-center">
                        {(() => {
                          const target = item.target_selesai;
                          const submit = firstProgres?.tanggal_selesai;
                          if (!target || !submit) {
                            return (
                              <span className="text-muted-foreground italic text-[10px]">
                                -
                              </span>
                            );
                          }
                          const isOnTime =
                            startOfDay(new Date(submit)) <=
                            startOfDay(new Date(target));
                          return (
                            <Badge
                              variant="outline"
                              className={cn(
                                'font-bold text-[11px]',
                                isOnTime
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-red-50 text-red-700 border-red-200'
                              )}
                            >
                              {isOnTime ? 'Ya' : 'Tidak'}
                            </Badge>
                          );
                        })()}
                      </TableCell>

                      {/* Note */}
                      <TableCell>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-full justify-start font-normal text-xs px-2 truncate max-w-[140px]"
                              title={item.note || 'Tambah note'}
                            >
                              {item.note ? (
                                <span className="truncate">{item.note}</span>
                              ) : (
                                <span className="text-muted-foreground italic text-[10px]">
                                  Add note...
                                </span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-80 p-4" align="start">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium text-sm">Studio Note</h4>
                                <span className="text-[10px] text-muted-foreground">
                                  Auto-saves on blur
                                </span>
                              </div>
                              <textarea
                                className="w-full min-h-[100px] text-xs p-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                placeholder="Type your note here..."
                                defaultValue={item.note || ''}
                                onBlur={(e) => {
                                  if (e.target.value !== (item.note || '')) {
                                    updateNoteMutation.mutate({
                                      id: item.id,
                                      note: e.target.value,
                                    });
                                  }
                                }}
                              />
                            </div>
                          </PopoverContent>
                        </Popover>
                      </TableCell>

                      {/* Aksi */}
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center">
                          <Link href={`/dashboard/projects-v2/order-desain/${item.id}`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2.5 border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Detail
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Footer */}
        {meta.total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 text-xs text-slate-600">
            <div>
              Menampilkan <span className="font-semibold text-slate-900">{meta.from}</span> -{' '}
              <span className="font-semibold text-slate-900">{meta.to}</span> dari{' '}
              <span className="font-semibold text-slate-900">{meta.total}</span> data.
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2 text-xs"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                Sebelumnya
              </Button>
              <span className="px-2 text-xs font-medium">
                Halaman {page} dari {meta.last_page}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2 text-xs"
                disabled={page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal Tren Ketepatan Waktu Bulanan */}
      <MonthlyPerformanceDialog
        open={isTrendModalOpen}
        onOpenChange={setIsTrendModalOpen}
        data={stats?.monthly_performance}
        title={`Tren Ketepatan Waktu Studio — Tahun ${new Date().getFullYear()}`}
        description="Statistik ketepatan waktu penyelesaian Desain Pertama (Tahap 1) terhadap target selesai Studio, dikelompokkan berdasarkan bulan tanggal order."
        totalLabel="Total Order"
      />
    </div>
  );
}
