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
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  TrendingUp,
  AlertCircle,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  orderDesainService,
  OrderDesainListParams,
} from '@/features/projects/services/order-desain-service';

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
  const [perPage, setPerPage] = React.useState(10);

  const handleStatusCardClick = (status: 'all' | 'Pending' | 'Diproses' | 'Selesai') => {
    if (status === 'all') {
      setStatusFilter('all');
    } else {
      setStatusFilter((prev) => (prev === status ? 'all' : status));
    }
    setPage(1);
  };

  const handleKetepatanWaktuFilterClick = (val: 'tepat_waktu' | 'terlambat') => {
    setKetepatanWaktuFilter((prev) => (prev === val ? '' : val));
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    prioritasFilter !== 'all' ||
    picDesainerFilter !== 'all' ||
    Boolean(ketepatanWaktuFilter);

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setPrioritasFilter('all');
    setPicDesainerFilter('all');
    setKetepatanWaktuFilter('');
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
    per_page: perPage,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    prioritas: prioritasFilter !== 'all' ? prioritasFilter : undefined,
    pic_desainer: picDesainerFilter !== 'all' ? picDesainerFilter : undefined,
    ketepatan_waktu: ketepatanWaktuFilter || undefined,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['order-desain-studio-list', listParams],
    queryFn: () => orderDesainService.getOrderDesainList(listParams),
  });

  // Fetch Stats
  const { data: stats } = useQuery({
    queryKey: ['order-desain-stats'],
    queryFn: () => orderDesainService.getOrderDesainStats(),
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
    <div className="flex flex-col gap-3 pt-3 md:pt-4 pb-6 font-sans">
      {/* Compact Page Header - Dashboard Style */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-neutral-900 leading-none">
          Order Desain
        </h1>
        <p className="text-neutral-500 font-medium mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="bg-white border border-neutral-200 px-1.5 py-0.5 rounded text-neutral-600 text-[10px] font-bold uppercase tracking-wider shadow-sm">
            Studio
          </span>
          <span>Daftar Parent Project yang memerlukan proses desain dari tim Studio.</span>
        </p>
      </div>

      {/* Compact KPI Summary Strip - Dashboard StatsOverview Style (Clickable) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Total Order */}
        <button
          type="button"
          onClick={() => handleStatusCardClick('all')}
          className={cn(
            'text-left rounded-xl border bg-white p-3 transition-all hover:shadow-sm cursor-pointer select-none',
            statusFilter === 'all' && !ketepatanWaktuFilter
              ? 'border-orange-300 ring-1 ring-orange-300/70 bg-orange-50/20'
              : 'border-orange-100 hover:border-orange-200'
          )}
          title="Tampilkan semua status order"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
              <Palette className="h-4 w-4 text-orange-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Total Order
              </p>
              <p className="text-xl font-bold leading-tight text-orange-600">
                {stats?.total ?? 0}
              </p>
            </div>
          </div>
        </button>

        {/* Pending */}
        <button
          type="button"
          onClick={() => handleStatusCardClick('Pending')}
          className={cn(
            'text-left rounded-xl border bg-white p-3 transition-all hover:shadow-sm cursor-pointer select-none',
            statusFilter === 'Pending'
              ? 'border-amber-400 ring-1 ring-amber-400 bg-amber-50/40'
              : 'border-amber-100 hover:border-amber-200'
          )}
          title="Filter order berstatus Pending"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Pending
              </p>
              <p className="text-xl font-bold leading-tight text-amber-600">
                {stats?.pending ?? 0}
              </p>
            </div>
          </div>
        </button>

        {/* Diproses */}
        <button
          type="button"
          onClick={() => handleStatusCardClick('Diproses')}
          className={cn(
            'text-left rounded-xl border bg-white p-3 transition-all hover:shadow-sm cursor-pointer select-none',
            statusFilter === 'Diproses'
              ? 'border-blue-400 ring-1 ring-blue-400 bg-blue-50/40'
              : 'border-blue-100 hover:border-blue-200'
          )}
          title="Filter order berstatus Diproses"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <UserCheck className="h-4 w-4 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Diproses
              </p>
              <p className="text-xl font-bold leading-tight text-blue-600">
                {stats?.diproses ?? 0}
              </p>
            </div>
          </div>
        </button>

        {/* Selesai */}
        <button
          type="button"
          onClick={() => handleStatusCardClick('Selesai')}
          className={cn(
            'text-left rounded-xl border bg-white p-3 transition-all hover:shadow-sm cursor-pointer select-none',
            statusFilter === 'Selesai'
              ? 'border-emerald-400 ring-1 ring-emerald-400 bg-emerald-50/40'
              : 'border-emerald-100 hover:border-emerald-200'
          )}
          title="Filter order berstatus Selesai"
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                Selesai
              </p>
              <p className="text-xl font-bold leading-tight text-emerald-600">
                {stats?.selesai ?? 0}
              </p>
            </div>
          </div>
        </button>

        {/* Ketepatan Waktu */}
        <div
          className={cn(
            'col-span-2 sm:col-span-1 flex flex-col justify-center gap-1.5 px-3 py-2 rounded-xl border bg-white transition-all hover:shadow-sm',
            ketepatanWaktuFilter ? 'border-neutral-300' : 'border-neutral-200'
          )}
        >
          <div className="flex items-center gap-1.5">
            <div className="h-5 w-5 rounded-md bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
              <Clock className="h-3 w-3" />
            </div>
            <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
              Ketepatan Waktu
            </p>
            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              <span
                className={cn(
                  'text-xs font-bold leading-none',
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
                className="text-[10px] text-orange-600 hover:text-orange-700 hover:underline flex items-center gap-0.5 cursor-pointer font-semibold leading-none"
                title="Lihat Tren Bulanan"
              >
                <TrendingUp className="h-3 w-3" />
                <span>Tren</span>
              </button>
            </div>
          </div>

          <div className="flex flex-row gap-1.5">
            {/* Tepat Waktu */}
            <button
              type="button"
              onClick={() => handleKetepatanWaktuFilterClick('tepat_waktu')}
              className={cn(
                'flex-1 flex items-center justify-between px-1.5 py-0.5 rounded-md border cursor-pointer text-[10px] leading-tight select-none transition-all',
                ketepatanWaktuFilter === 'tepat_waktu'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold ring-1 ring-emerald-400'
                  : 'border-emerald-100 bg-emerald-50/50 hover:border-emerald-300 text-emerald-700'
              )}
              title="Filter order tepat waktu"
            >
              <span className="truncate mr-1">Tepat</span>
              <span className="font-bold shrink-0">{stats?.on_time_count ?? 0}</span>
            </button>

            {/* Terlambat */}
            <button
              type="button"
              onClick={() => handleKetepatanWaktuFilterClick('terlambat')}
              className={cn(
                'flex-1 flex items-center justify-between px-1.5 py-0.5 rounded-md border cursor-pointer text-[10px] leading-tight select-none transition-all',
                ketepatanWaktuFilter === 'terlambat'
                  ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold ring-1 ring-rose-400'
                  : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
              )}
              title="Filter order terlambat"
            >
              <span className="truncate mr-1">Telat</span>
              <span className="font-bold shrink-0">{stats?.late_count ?? 0}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Table Card - Flush Edge-to-Edge */}
      <div className="rounded-xl border border-neutral-200 shadow-sm bg-white overflow-hidden">
        {/* Card Header & Toolbar */}
        <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/30 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                <Palette className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-neutral-800 leading-none">
                  Daftar Order Desain
                </h2>
                <p className="text-[10px] text-neutral-500 mt-0.5">
                  {meta.total} Total Order Desain
                </p>
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 px-2.5 text-[11px] bg-white border-neutral-200 text-neutral-600 hover:text-orange-600 hover:border-orange-200 hover:bg-orange-50/50"
              >
                <X className="h-3 w-3 mr-1" />
                Reset Filter
              </Button>
            )}
          </div>

          {/* Search & Filter Dropdowns */}
          <div className="flex flex-col md:flex-row md:items-center gap-2 flex-wrap">
            {/* Search Input */}
            <div className="relative w-full md:w-72 lg:w-80">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <Input
                placeholder="Cari nomor order, parent project, atau client..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-8 h-8 text-xs bg-white border-neutral-200 focus-visible:ring-orange-500/20 focus-visible:border-orange-400"
              />
            </div>

            {/* Filter Prioritas */}
            <div className="w-full sm:w-[155px] shrink-0">
              <Select
                value={prioritasFilter}
                onValueChange={(val) => {
                  setPrioritasFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 text-xs bg-white border-neutral-200">
                  <SelectValue placeholder="Semua Prioritas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">Semua Prioritas</SelectItem>
                  <SelectItem value="1" className="text-xs">Biasa (Normal)</SelectItem>
                  <SelectItem value="2" className="text-xs">Mendesak (Urgent)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Filter PIC Desainer */}
            <div className="w-full sm:w-[165px] shrink-0">
              <Select
                value={picDesainerFilter}
                onValueChange={(val) => {
                  setPicDesainerFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 text-xs bg-white border-neutral-200">
                  <SelectValue placeholder="Semua Desainer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">Semua Desainer</SelectItem>
                  {designers.map((d: any) => (
                    <SelectItem key={d.id} value={d.id.toString()} className="text-xs">
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {ketepatanWaktuFilter && (
              <Badge
                variant="outline"
                className={cn(
                  'h-7 px-2.5 text-[11px] font-semibold shadow-none flex items-center gap-1.5',
                  ketepatanWaktuFilter === 'tepat_waktu'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                )}
              >
                <span>
                  {ketepatanWaktuFilter === 'tepat_waktu' ? 'Filter: Tepat Waktu' : 'Filter: Terlambat'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setKetepatanWaktuFilter('');
                    setPage(1);
                  }}
                  className="hover:opacity-70 cursor-pointer"
                  title="Hapus filter ketepatan waktu"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-neutral-50/60">
              <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                <TableHead className="w-[48px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 first:pl-4">
                  No
                </TableHead>
                <TableHead className="min-w-[145px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  No. Order
                </TableHead>
                <TableHead className="min-w-[150px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Client
                </TableHead>
                <TableHead className="min-w-[190px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Nama Project
                </TableHead>
                <TableHead className="min-w-[130px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Jenis Order
                </TableHead>
                <TableHead className="min-w-[105px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Prioritas
                </TableHead>
                <TableHead className="min-w-[120px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Tanggal Masuk
                </TableHead>
                <TableHead className="min-w-[120px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Target
                </TableHead>
                <TableHead className="min-w-[120px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Submit
                </TableHead>
                <TableHead className="min-w-[130px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  PIC Desainer
                </TableHead>
                <TableHead className="min-w-[125px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Status
                </TableHead>
                <TableHead className="min-w-[100px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Tepat Waktu
                </TableHead>
                <TableHead className="min-w-[140px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Note
                </TableHead>
                <TableHead className="w-[96px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 last:pr-4">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i} className="border-b border-neutral-100 hover:bg-transparent">
                    <TableCell className="py-3 first:pl-4 text-center">
                      <div className="h-3 w-5 bg-neutral-100 rounded animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-28 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-28 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-40 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-24 bg-neutral-100 rounded-full animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-16 bg-neutral-100 rounded-full animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-20 bg-neutral-100 rounded-full animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-20 bg-neutral-100 rounded-full animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-12 bg-neutral-100 rounded-full animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-24 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3 last:pr-4">
                      <div className="h-7 w-16 bg-neutral-100 rounded-md animate-pulse mx-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : isError ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={14} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center py-6">
                      <div className="h-11 w-11 rounded-full bg-red-50 flex items-center justify-center mb-2.5">
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-800 mb-0.5">
                        Gagal memuat Order Desain
                      </p>
                      <p className="text-xs text-neutral-500 mb-3">
                        Terjadi kesalahan saat mengambil data dari server.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                        className="h-8 text-xs border-neutral-200 bg-white"
                      >
                        Coba Lagi
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={14} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center py-6">
                      <div className="h-11 w-11 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center mb-2.5">
                        <Palette className="h-5 w-5 text-neutral-300" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-700 mb-0.5">
                        Tidak ada order desain
                      </p>
                      <p className="text-xs text-neutral-400">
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
                  const rowNumber = (meta.current_page - 1) * perPage + idx + 1;
                  const isUrgent = item.prioritas === '2';

                  return (
                    <TableRow
                      key={item.id}
                      className={cn(
                        'group border-b border-neutral-100 hover:bg-orange-50/30 transition-colors',
                        isUrgent && item.status !== 'Selesai' && 'bg-rose-50/20'
                      )}
                    >
                      <TableCell className="py-2.5 first:pl-4 text-center text-xs text-neutral-400 font-medium">
                        {rowNumber}
                      </TableCell>

                      {/* No Order */}
                      <TableCell className="py-2.5 whitespace-nowrap">
                        <Link
                          href={`/dashboard/projects-v2/order-desain/${item.id}`}
                          className="font-bold text-xs text-orange-600 hover:text-orange-700 hover:underline font-mono"
                        >
                          {item.no_order}
                        </Link>
                      </TableCell>

                      {/* Client */}
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-1.5 text-xs text-neutral-700">
                          <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                          <span className="font-medium truncate max-w-[160px]" title={client?.name || ''}>
                            {client?.name || '-'}
                          </span>
                        </div>
                      </TableCell>

                      {/* Parent Project */}
                      <TableCell className="py-2.5">
                        <Link
                          href={`/dashboard/projects-v2/order-desain/${item.id}`}
                          className="text-[13px] font-semibold text-neutral-900 group-hover:text-orange-600 transition-colors hover:underline block line-clamp-1"
                          title={parentProject?.nama || ''}
                        >
                          {parentProject?.nama || '-'}
                        </Link>
                      </TableCell>

                      {/* Jenis Order */}
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-1 flex-wrap">
                          {item.jenis_order?.includes('1') && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-orange-50 border-orange-200 text-orange-700 whitespace-nowrap"
                            >
                              Desain Interior
                            </Badge>
                          )}
                          {item.jenis_order?.includes('2') && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-purple-50 border-purple-200 text-purple-700 whitespace-nowrap"
                            >
                              Desain Furniture
                            </Badge>
                          )}
                          {!item.jenis_order?.includes('1') && !item.jenis_order?.includes('2') && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-orange-50 border-orange-200 text-orange-700 whitespace-nowrap"
                            >
                              Desain Interior
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* Prioritas */}
                      <TableCell className="py-2.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] px-2 py-0 h-5 font-semibold shadow-none whitespace-nowrap',
                            isUrgent
                              ? 'border-red-200 text-red-700 bg-red-50'
                              : 'border-neutral-200 text-neutral-600 bg-white'
                          )}
                        >
                          <span
                            className={cn(
                              'w-1.5 h-1.5 rounded-full mr-1',
                              isUrgent ? 'bg-red-500' : 'bg-neutral-400'
                            )}
                          />
                          {isUrgent ? 'Mendesak' : 'Biasa'}
                        </Badge>
                      </TableCell>

                      {/* Tanggal Masuk */}
                      <TableCell className="py-2.5 text-xs text-neutral-600 font-medium whitespace-nowrap">
                        {item.tanggal_order || item.created_at ? (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3 w-3 text-neutral-400 shrink-0" />
                            <span>
                              {format(
                                new Date(item.tanggal_order || item.created_at),
                                'dd MMM yyyy',
                                { locale: localeId }
                              )}
                            </span>
                          </div>
                        ) : (
                          <span className="text-neutral-300">-</span>
                        )}
                      </TableCell>

                      {/* Target Selesai */}
                      <TableCell className="py-2.5 text-xs whitespace-nowrap">
                        {item.target_selesai ? (
                          <span
                            className={cn(
                              'font-medium',
                              isUrgent ? 'text-rose-600 font-bold' : 'text-neutral-700'
                            )}
                          >
                            {format(new Date(item.target_selesai), 'dd MMM yyyy', { locale: localeId })}
                          </span>
                        ) : (
                          <span className="text-neutral-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* Tanggal Selesai (Tahap 1) */}
                      <TableCell className="py-2.5 text-xs whitespace-nowrap">
                        {firstProgres?.tanggal_selesai ? (
                          <span className="font-medium text-neutral-700">
                            {format(new Date(firstProgres.tanggal_selesai), 'dd MMM yyyy', { locale: localeId })}
                          </span>
                        ) : (
                          <span className="text-neutral-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* PIC Studio */}
                      <TableCell className="py-2.5 text-xs">
                        {item.desainer_list && item.desainer_list.length > 0 ? (
                          <div className="flex flex-col items-start gap-1">
                            {item.desainer_list.map((d) => (
                              <Badge
                                key={d.id}
                                variant="outline"
                                className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-blue-50 text-blue-700 border-blue-200 whitespace-nowrap"
                              >
                                {d.name}
                              </Badge>
                            ))}
                          </div>
                        ) : item.penerima?.name ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none bg-blue-50 text-blue-700 border-blue-200 whitespace-nowrap"
                          >
                            {item.penerima.name}
                          </Badge>
                        ) : (
                          <span className="text-amber-600 font-medium italic text-[11px]">
                            Belum Diterima
                          </span>
                        )}
                      </TableCell>

                      {/* Status (Gabungan Status Order & Tahap Terakhir) */}
                      <TableCell className="py-2.5 text-center">
                        <div className="flex flex-col items-center gap-1">
                          {item.status === 'Selesai' ? (
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] px-2 py-0 h-5 font-semibold shadow-none whitespace-nowrap"
                            >
                              <span className="w-1.5 h-1.5 rounded-full mr-1 bg-emerald-500" />
                              Selesai
                            </Badge>
                          ) : item.status === 'Ditolak' ? (
                            <Badge
                              variant="outline"
                              className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] px-2 py-0 h-5 font-semibold shadow-none whitespace-nowrap"
                            >
                              <span className="w-1.5 h-1.5 rounded-full mr-1 bg-rose-500" />
                              Ditolak
                            </Badge>
                          ) : latestProgres ? (
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px] px-2 py-0 h-5 font-semibold shadow-none whitespace-nowrap',
                                latestProgres.tahap === 1
                                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              )}
                            >
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full mr-1',
                                  latestProgres.tahap === 1 ? 'bg-orange-500' : 'bg-blue-500'
                                )}
                              />
                              {latestProgres.nama_tahap}
                            </Badge>
                          ) : item.status === 'Diproses' ? (
                            <Badge
                              variant="outline"
                              className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] px-2 py-0 h-5 font-semibold shadow-none whitespace-nowrap"
                            >
                              <span className="w-1.5 h-1.5 rounded-full mr-1 bg-blue-500" />
                              Diproses
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] px-2 py-0 h-5 font-semibold shadow-none whitespace-nowrap"
                            >
                              <span className="w-1.5 h-1.5 rounded-full mr-1 bg-amber-500" />
                              {item.status || 'Pending'}
                            </Badge>
                          )}

                          {item.status_charge === 'perlu_charge' && (
                            <Badge
                              variant="outline"
                              className="bg-rose-50 text-rose-700 border-rose-200 text-[9px] px-1.5 py-0 h-4 font-semibold shadow-none whitespace-nowrap"
                            >
                              Perlu Charge
                            </Badge>
                          )}
                          {item.status_charge === 'sudah_diberitahu' && (
                            <Badge
                              variant="outline"
                              className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] px-1.5 py-0 h-4 font-semibold shadow-none whitespace-nowrap"
                            >
                              Charge Terkirim
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      {/* Tepat Waktu (tanggal_selesai tahap 1 <= target_selesai) */}
                      <TableCell className="py-2.5 text-center">
                        {(() => {
                          const target = item.target_selesai;
                          const submit = firstProgres?.tanggal_selesai;
                          if (!target || !submit) {
                            return (
                              <span className="text-neutral-400 italic text-[10px]">-</span>
                            );
                          }
                          const isOnTime =
                            startOfDay(new Date(submit)) <=
                            startOfDay(new Date(target));
                          return (
                            <Badge
                              variant="outline"
                              className={cn(
                                'text-[10px] px-2 py-0 h-5 font-semibold shadow-none',
                                isOnTime
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-red-50 text-red-700 border-red-200'
                              )}
                            >
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full mr-1',
                                  isOnTime ? 'bg-emerald-500' : 'bg-red-500'
                                )}
                              />
                              {isOnTime ? 'Ya' : 'Tidak'}
                            </Badge>
                          );
                        })()}
                      </TableCell>

                      {/* Note */}
                      <TableCell className="py-2.5">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-full justify-start font-normal text-xs px-2 truncate max-w-[140px] text-neutral-700 hover:bg-neutral-100"
                              title={item.note || 'Tambah note'}
                            >
                              {item.note ? (
                                <span className="truncate">{item.note}</span>
                              ) : (
                                <span className="text-neutral-400 italic text-[10px]">
                                  Add note...
                                </span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-80 p-4" align="start">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-sm text-neutral-800">Studio Note</h4>
                                <span className="text-[10px] text-neutral-400">
                                  Auto-saves on blur
                                </span>
                              </div>
                              <textarea
                                className="w-full min-h-[100px] text-xs p-2 border border-neutral-200 rounded-md focus:outline-none focus:ring-1 focus:ring-orange-400 focus:border-orange-400"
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
                      <TableCell className="py-2.5 last:pr-4 text-center">
                        <Link href={`/dashboard/projects-v2/order-desain/${item.id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs px-2.5 text-neutral-700 border-neutral-200 bg-white hover:bg-orange-50/50 hover:text-orange-600 hover:border-orange-200 transition-colors"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Detail
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Footer - Flush */}
        {meta.total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 border-t border-neutral-100 bg-neutral-50/30 text-xs text-neutral-500">
            <div>
              Menampilkan <span className="font-semibold text-neutral-800">{meta.from}</span> -{' '}
              <span className="font-semibold text-neutral-800">{meta.to}</span> dari{' '}
              <span className="font-semibold text-neutral-800">{meta.total}</span> data
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {/* Dropdown Jumlah Baris */}
              <div className="flex items-center gap-1.5">
                <span className="text-neutral-500">Baris:</span>
                <Select
                  value={perPage.toString()}
                  onValueChange={(val) => {
                    setPerPage(Number(val));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-7 w-[70px] text-xs bg-white border-neutral-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Tombol Pagination */}
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs bg-white border-neutral-200"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Sebelumnya
                </Button>
                <span className="px-2 text-xs font-medium text-neutral-700">
                  Hal. {page} / {meta.last_page}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs bg-white border-neutral-200"
                  disabled={page >= meta.last_page}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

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
