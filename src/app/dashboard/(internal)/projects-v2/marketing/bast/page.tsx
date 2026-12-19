'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Search,
  ExternalLink,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  Loader2,
  X,
  Pencil,
  FileCheck,
  ArrowUpDown,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { toast } from 'sonner';

import {
  bastService,
  ProjectBastRow,
  BastListParams,
} from '@/features/projects/services/bast-service';
import { projectV2Service } from '@/features/projects/services/project-v2-service';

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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const formatRupiah = (val: number | string | null | undefined) => {
  if (val === null || val === undefined || val === '') return '-';
  const num =
    typeof val === 'number'
      ? val
      : parseFloat(val.toString().replace(/[^0-9.-]+/g, ''));
  if (isNaN(num)) return '-';
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(num));
};

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(
      dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T')
    );
    if (isNaN(d.getTime())) return '-';
    return format(d, 'dd MMM yyyy', { locale: localeId });
  } catch {
    return '-';
  }
};

export default function MarketingBastPage() {
  const queryClient = useQueryClient();

  // Filters State
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [marketingFilter, setMarketingFilter] = React.useState('all');
  const [statusBastFilter, setStatusBastFilter] = React.useState('all');
  const [pengirimanFilter, setPengirimanFilter] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(15);
  const [sortBy, setSortBy] = React.useState<
    'spk_masuk' | 'nominal' | 'pengiriman' | 'tgl_upload'
  >('spk_masuk');
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('desc');

  // Debounce search
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Query Params
  const queryParams: BastListParams = {
    page,
    per_page: perPage,
    search: debouncedSearch || undefined,
    marketing_id: marketingFilter !== 'all' ? marketingFilter : undefined,
    status_bast: statusBastFilter !== 'all' ? statusBastFilter : undefined,
    pengiriman: pengirimanFilter !== 'all' ? pengirimanFilter : undefined,
    sort: sortBy,
    direction: sortDir,
  };

  // Queries
  const {
    data: listData,
    isLoading: isLoadingList,
    isError: isErrorList,
    refetch: refetchList,
  } = useQuery({
    queryKey: ['bast-rekap', queryParams],
    queryFn: () => bastService.getBastRekap(queryParams),
  });

  const { data: statsData, isLoading: isLoadingStats } = useQuery({
    queryKey: ['bast-stats', marketingFilter],
    queryFn: () =>
      bastService.getBastStats(
        marketingFilter !== 'all' ? { marketing_id: marketingFilter } : undefined
      ),
  });

  const { data: marketings = [] } = useQuery({
    queryKey: ['marketings-list'],
    queryFn: () => projectV2Service.getMarketings(),
  });

  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setMarketingFilter('all');
    setStatusBastFilter('all');
    setPengirimanFilter('all');
    setSortBy('spk_masuk');
    setSortDir('desc');
    setPage(1);
  };

  // Modal State for Upload / Edit BAST
  const [isBastModalOpen, setIsBastModalOpen] = React.useState(false);
  const [selectedProject, setSelectedProject] = React.useState<ProjectBastRow | null>(null);
  const [bastNoSurat, setBastNoSurat] = React.useState('');
  const [bastDate, setBastDate] = React.useState('');
  const [bastFile, setBastFile] = React.useState<File | null>(null);

  const openUploadModal = (project: ProjectBastRow) => {
    setSelectedProject(project);
    const existingBast = project.basts && project.basts.length > 0 ? project.basts[0] : null;
    if (existingBast) {
      setBastNoSurat(existingBast.no_surat || '');
      setBastDate(existingBast.date || '');
    } else {
      setBastNoSurat('');
      setBastDate(format(new Date(), 'yyyy-MM-dd'));
    }
    setBastFile(null);
    setIsBastModalOpen(true);
  };

  const uploadBastMutation = useMutation({
    mutationFn: (payload: { no_surat: string; date: string; file?: File | null }) => {
      if (!selectedProject) throw new Error('No project selected');
      return bastService.uploadBast(selectedProject.id, payload);
    },
    onSuccess: () => {
      toast.success('BAST berhasil disimpan');
      queryClient.invalidateQueries({ queryKey: ['bast-rekap'] });
      queryClient.invalidateQueries({ queryKey: ['bast-stats'] });
      setIsBastModalOpen(false);
      setSelectedProject(null);
      setBastNoSurat('');
      setBastDate('');
      setBastFile(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan BAST');
    },
  });

  const handleSaveBast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    const hasExistingBast = selectedProject.basts && selectedProject.basts.length > 0;
    if (!bastNoSurat.trim() || !bastDate) {
      toast.error('Harap lengkapi Nomor Surat dan Tanggal BAST');
      return;
    }

    if (!hasExistingBast && !bastFile) {
      toast.error('Harap pilih file dokumen BAST (PDF)');
      return;
    }

    if (bastFile) {
      const isPdf =
        bastFile.type === 'application/pdf' ||
        bastFile.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        toast.error('File BAST harus berformat PDF (.pdf)');
        return;
      }
    }

    uploadBastMutation.mutate({
      no_surat: bastNoSurat,
      date: bastDate,
      file: bastFile,
    });
  };

  const handleSortToggle = (
    col: 'spk_masuk' | 'nominal' | 'pengiriman' | 'tgl_upload'
  ) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
    setPage(1);
  };

  const projects = listData?.data || [];
  const totalItems = listData?.total || 0;
  const totalPages = listData?.last_page || 1;
  const fromItem = listData?.from || 0;
  const toItem = listData?.to || 0;

  const hasActiveFilters = Boolean(
    search ||
      marketingFilter !== 'all' ||
      statusBastFilter !== 'all' ||
      pengirimanFilter !== 'all' ||
      sortBy !== 'spk_masuk'
  );

  const statCards = [
    {
      key: 'all',
      filterable: true,
      label: 'Total Proyek SPK',
      sub: 'Semua SPK aktif',
      value: statsData?.total_spk ?? 0,
      icon: FileText,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      border: 'border-orange-100',
      activeClass: 'border-orange-300 ring-1 ring-orange-200 bg-orange-50/20',
    },
    {
      key: 'wajib',
      filterable: false,
      label: 'Wajib BAST (≥ 50 Jt)',
      sub: 'Nominal ≥ Rp 50 Jt',
      value: statsData?.wajib_bast ?? 0,
      icon: ShieldCheck,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
      activeClass: '',
    },
    {
      key: 'uploaded',
      filterable: true,
      label: 'BAST Terupload',
      sub: 'Dokumen lengkap',
      value: statsData?.bast_uploaded ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
      activeClass: 'border-emerald-300 ring-1 ring-emerald-200 bg-emerald-50/20',
    },
    {
      key: 'pending',
      filterable: true,
      label: 'BAST Belum Diupload',
      sub: 'Perlu diunggah (≥ 50 Jt)',
      value: statsData?.bast_pending ?? 0,
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
      activeClass: 'border-amber-300 ring-1 ring-amber-200 bg-amber-50/20',
    },
  ] as const;

  return (
    <div className="flex flex-col gap-3 pt-3 md:pt-4 pb-6 font-sans">
      {/* Compact Page Header - Dashboard Style */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-neutral-900 leading-none">
          Rekap BAST Marketing
        </h1>
        <p className="text-neutral-500 font-medium mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="bg-white border border-neutral-200 px-1.5 py-0.5 rounded text-neutral-600 text-[10px] font-bold uppercase tracking-wider shadow-sm">
            Marketing
          </span>
          <span>
            Monitoring Berita Acara Serah Terima (BAST) untuk seluruh proyek yang memiliki SPK.
          </span>
        </p>
      </div>

      {/* Compact KPI Stats Row - Dashboard StatsOverview Style */}
      {isLoadingStats && !statsData ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-[74px] rounded-xl border border-neutral-100 bg-white animate-pulse"
            >
              <div className="p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-neutral-100 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-2.5 w-20 bg-neutral-100 rounded" />
                  <div className="h-5 w-10 bg-neutral-100 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {statCards.map((stat) => {
            const isActive = stat.filterable && statusBastFilter === stat.key;
            const handleClick = () => {
              if (!stat.filterable) return;
              setStatusBastFilter(
                stat.key === 'all'
                  ? 'all'
                  : statusBastFilter === stat.key
                  ? 'all'
                  : stat.key
              );
              setPage(1);
            };

            const cardBody = (
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'h-9 w-9 rounded-lg flex items-center justify-center shrink-0',
                    stat.bg
                  )}
                >
                  <stat.icon className={cn('h-4 w-4', stat.color)} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                    {stat.label}
                  </p>
                  <p className={cn('text-xl font-bold leading-tight', stat.color)}>
                    {stat.value}
                  </p>
                  <p className="text-[10px] text-neutral-400 truncate">{stat.sub}</p>
                </div>
              </div>
            );

            return stat.filterable ? (
              <button
                key={stat.key}
                type="button"
                onClick={handleClick}
                className={cn(
                  'rounded-xl border bg-white p-3 transition-all hover:shadow-sm text-left cursor-pointer select-none',
                  isActive ? stat.activeClass : stat.border
                )}
              >
                {cardBody}
              </button>
            ) : (
              <div
                key={stat.key}
                className={cn(
                  'rounded-xl border bg-white p-3 transition-all hover:shadow-sm',
                  stat.border
                )}
              >
                {cardBody}
              </div>
            );
          })}
        </div>
      )}

      {/* Main Table Card - Flush Edge-to-Edge */}
      <div className="rounded-xl border border-neutral-200 shadow-sm bg-white overflow-hidden">
        {/* Card Header & Toolbar */}
        <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/30 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                <FileCheck className="h-4 w-4 text-orange-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-neutral-800 leading-none">
                  Daftar Rekap BAST
                </h2>
                <p className="text-[10px] text-neutral-500 mt-0.5">
                  {totalItems} Total Proyek SPK
                </p>
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-7 px-2.5 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 font-medium shrink-0"
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Reset Filter
              </Button>
            )}
          </div>

          {/* Search & Dropdown Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <Input
                placeholder="Cari No SPK, Nama Proyek, BAST..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-7 h-8 text-xs bg-white border-neutral-200 focus-visible:ring-orange-500/20 focus-visible:border-orange-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Marketing */}
            <Select
              value={marketingFilter}
              onValueChange={(val) => {
                setMarketingFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-white border-neutral-200">
                <SelectValue placeholder="Filter Marketing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  Semua Marketing
                </SelectItem>
                {marketings.map((m: any) => (
                  <SelectItem key={m.id} value={m.id.toString()} className="text-xs">
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filter Progres Pengiriman */}
            <Select
              value={pengirimanFilter}
              onValueChange={(val) => {
                setPengirimanFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-white border-neutral-200">
                <SelectValue placeholder="Progres Pengiriman" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  Semua Pengiriman
                </SelectItem>
                <SelectItem value="completed" className="text-xs">
                  Selesai (100%)
                </SelectItem>
                <SelectItem value="in_progress" className="text-xs">
                  Sedang Dikirim (1–99%)
                </SelectItem>
                <SelectItem value="not_started" className="text-xs">
                  Belum Dikirim (0%)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-neutral-50/60">
              <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                {/* 0. NO */}
                <TableHead className="w-[52px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 first:pl-4">
                  No
                </TableHead>

                {/* 1. MKT */}
                <TableHead className="w-[110px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  MKT
                </TableHead>

                {/* 2. CLIENT */}
                <TableHead className="min-w-[170px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Client
                </TableHead>

                {/* 3. NO SPK */}
                <TableHead className="min-w-[210px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  No SPK
                </TableHead>

                {/* 3. SPK MASUK */}
                <TableHead
                  className="w-[130px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 cursor-pointer hover:text-neutral-800 transition-colors"
                  onClick={() => handleSortToggle('spk_masuk')}
                >
                  <div className="flex items-center gap-1">
                    SPK Masuk
                    <ArrowUpDown
                      className={cn(
                        'h-3 w-3',
                        sortBy === 'spk_masuk' ? 'text-orange-600' : 'text-neutral-400'
                      )}
                    />
                  </div>
                </TableHead>

                {/* 4. NOMINAL SPK */}
                <TableHead
                  className="w-[155px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 text-right cursor-pointer hover:text-neutral-800 transition-colors"
                  onClick={() => handleSortToggle('nominal')}
                >
                  <div className="flex items-center justify-end gap-1">
                    Nominal SPK
                    <ArrowUpDown
                      className={cn(
                        'h-3 w-3',
                        sortBy === 'nominal' ? 'text-orange-600' : 'text-neutral-400'
                      )}
                    />
                  </div>
                </TableHead>

                {/* 5. PROGRES PENGIRIMAN */}
                <TableHead
                  className="w-[165px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 cursor-pointer hover:text-neutral-800 transition-colors"
                  onClick={() => handleSortToggle('pengiriman')}
                >
                  <div className="flex items-center gap-1">
                    Pengiriman
                    <ArrowUpDown
                      className={cn(
                        'h-3 w-3',
                        sortBy === 'pengiriman' ? 'text-orange-600' : 'text-neutral-400'
                      )}
                    />
                  </div>
                </TableHead>

                {/* 6. FILE BAST */}
                <TableHead className="min-w-[235px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  File BAST
                </TableHead>

                {/* 7. TGL UPLOAD */}
                <TableHead
                  className="w-[135px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 whitespace-nowrap cursor-pointer hover:text-neutral-800 transition-colors last:pr-4"
                  onClick={() => handleSortToggle('tgl_upload')}
                >
                  <div className="flex items-center gap-1">
                    Tgl Upload
                    <ArrowUpDown
                      className={cn(
                        'h-3 w-3',
                        sortBy === 'tgl_upload' ? 'text-orange-600' : 'text-neutral-400'
                      )}
                    />
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoadingList ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow
                    key={i}
                    className="border-b border-neutral-100 hover:bg-transparent"
                  >
                    <TableCell className="py-3 first:pl-4 text-center">
                      <div className="h-3 w-5 bg-neutral-100 rounded animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-16 bg-neutral-100 rounded-md animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-32 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-36 bg-neutral-100 rounded animate-pulse" />
                        <div className="h-2.5 w-44 bg-neutral-100 rounded animate-pulse" />
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-24 bg-neutral-100 rounded animate-pulse ml-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="space-y-1.5">
                        <div className="h-2.5 w-24 bg-neutral-100 rounded animate-pulse" />
                        <div className="h-1.5 w-full bg-neutral-100 rounded-full animate-pulse" />
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="space-y-1.5">
                        <div className="h-5 w-24 bg-neutral-100 rounded-full animate-pulse" />
                        <div className="h-3 w-36 bg-neutral-100 rounded animate-pulse" />
                      </div>
                    </TableCell>
                    <TableCell className="py-3 last:pr-4">
                      <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                  </TableRow>
                ))
              ) : isErrorList ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={9} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center py-6">
                      <div className="h-11 w-11 rounded-full bg-red-50 flex items-center justify-center mb-2.5">
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-800 mb-0.5">
                        Gagal memuat data Rekap BAST
                      </p>
                      <p className="text-xs text-neutral-500 mb-3">
                        Terjadi kesalahan saat mengambil data dari server.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetchList()}
                        className="h-8 text-xs border-neutral-200 bg-white"
                      >
                        Coba Lagi
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : projects.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={9} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center py-6">
                      <div className="h-11 w-11 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center mb-2.5">
                        <FileText className="h-5 w-5 text-neutral-300" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-700 mb-0.5">
                        Tidak ada data proyek SPK
                      </p>
                      <p className="text-xs text-neutral-400">
                        Coba sesuaikan kata kunci pencarian atau filter Anda.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                projects.map((project, index) => {
                  const rowNumber = (page - 1) * perPage + index + 1;
                  const spkNominal = project.spk?.nominal ? Number(project.spk.nominal) : 0;
                  const isBelow50Juta = spkNominal > 0 && spkNominal < 50000000;
                  const pengirimanPersen = Math.round(
                    Number(project.progres_kerja?.pengiriman || 0)
                  );
                  const latestBast =
                    project.basts && project.basts.length > 0 ? project.basts[0] : null;

                  return (
                    <TableRow
                      key={project.id}
                      className="group border-b border-neutral-100 hover:bg-orange-50/30 transition-colors text-xs"
                    >
                      {/* 0. NO */}
                      <TableCell className="text-center font-medium text-neutral-400 align-top py-3 first:pl-4">
                        {rowNumber}
                      </TableCell>

                      {/* 1. MKT */}
                      <TableCell className="align-top py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-neutral-100 text-neutral-700">
                          {project.marketing?.name || '-'}
                        </span>
                      </TableCell>

                      {/* 2. CLIENT */}
                      <TableCell className="align-top py-3">
                        {project.client?.name ? (
                          <div
                            className="text-xs font-medium text-neutral-800 flex items-center gap-1.5 max-w-[220px]"
                            title={project.client.name}
                          >
                            <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                            <span className="truncate">{project.client.name}</span>
                          </div>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </TableCell>

                      {/* 3. NO SPK */}
                      <TableCell className="align-top py-3 space-y-0.5">
                        <Link
                          href={`/dashboard/projects-v2/marketing/${project.id}/items`}
                          className="text-[13px] font-semibold text-neutral-900 group-hover:text-orange-600 transition-colors hover:underline inline-flex items-center gap-1"
                          title="Buka detail item proyek"
                        >
                          <span>{project.spk?.nomor_spk || '-'}</span>
                          <ExternalLink className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                        </Link>
                        <div
                          className="text-[11px] text-neutral-500 line-clamp-1 max-w-[260px]"
                          title={project.name}
                        >
                          {project.name}
                        </div>
                      </TableCell>

                      {/* 3. SPK MASUK */}
                      <TableCell className="align-top py-3 text-neutral-600 whitespace-nowrap font-medium">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3 text-neutral-400 shrink-0" />
                          <span>
                            {formatDate(project.spk?.tanggal_masuk || project.spk?.created_at)}
                          </span>
                        </div>
                      </TableCell>

                      {/* 4. NOMINAL SPK */}
                      <TableCell className="align-top py-3 text-right font-semibold text-neutral-900 whitespace-nowrap tabular-nums">
                        <div>{formatRupiah(project.spk?.nominal)}</div>
                      </TableCell>

                      {/* 5. PROGRES PENGIRIMAN */}
                      <TableCell className="align-top py-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                          <span
                            className={cn(
                              pengirimanPersen >= 100
                                ? 'text-emerald-700 font-bold'
                                : pengirimanPersen > 0
                                ? 'text-blue-700 font-semibold'
                                : 'text-neutral-500'
                            )}
                          >
                            {pengirimanPersen}%
                          </span>
                          <span className="text-[10px] text-neutral-400">
                            {pengirimanPersen >= 100
                              ? 'Terkirim Lengkap'
                              : pengirimanPersen > 0
                              ? 'Sebagian'
                              : 'Belum Kirim'}
                          </span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              pengirimanPersen >= 100
                                ? 'bg-emerald-500'
                                : pengirimanPersen > 0
                                ? 'bg-gradient-to-r from-orange-400 to-orange-500'
                                : 'bg-neutral-300'
                            )}
                            style={{ width: `${Math.min(pengirimanPersen, 100)}%` }}
                          />
                        </div>
                      </TableCell>

                      {/* 6. FILE BAST */}
                      <TableCell className="align-top py-3">
                        {isBelow50Juta ? (
                          // Case: Nominal SPK < 50 Juta
                          <div className="space-y-1.5">
                            <Badge
                              variant="outline"
                              className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none border bg-neutral-50 text-neutral-600 border-neutral-200"
                            >
                              <span className="w-1.5 h-1.5 rounded-full mr-1 bg-neutral-400" />
                              Tanpa BAST
                            </Badge>
                            {latestBast ? (
                              <div className="flex items-center gap-2 pt-0.5">
                                <a
                                  href={latestBast.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-orange-600 hover:text-orange-700 font-semibold hover:underline"
                                >
                                  <FileText className="h-3 w-3" />
                                  <span>Lihat File BAST</span>
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              </div>
                            ) : null}
                          </div>
                        ) : latestBast ? (
                          // Case: Nominal >= 50 Juta & Sudah ada BAST
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Badge
                                variant="outline"
                                className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none border bg-emerald-50 text-emerald-700 border-emerald-200"
                              >
                                <span className="w-1.5 h-1.5 rounded-full mr-1 bg-emerald-500" />
                                BAST Selesai
                              </Badge>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openUploadModal(project)}
                                className="h-6 px-1.5 text-[10px] text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                                title="Edit / Ganti BAST"
                              >
                                <Pencil className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                            </div>
                            <div
                              className="text-[11px] font-semibold text-neutral-800 truncate max-w-[220px]"
                              title={latestBast.no_surat}
                            >
                              {latestBast.no_surat}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-neutral-400">
                              <span>{formatDate(latestBast.date)}</span>
                              <span>·</span>
                              <a
                                href={latestBast.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-orange-600 hover:text-orange-700 font-semibold inline-flex items-center gap-0.5 hover:underline"
                              >
                                <FileText className="h-3 w-3" />
                                PDF
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          // Case: Nominal >= 50 Juta & Belum ada BAST
                          <div className="space-y-1.5">
                            <div>
                              <Button
                                size="xs"
                                onClick={() => openUploadModal(project)}
                                className="h-7 px-2.5 text-[11px] font-semibold bg-orange-600 hover:bg-orange-700 text-white shadow-sm"
                              >
                                <Upload className="h-3 w-3 mr-1.5" />
                                Upload
                              </Button>
                            </div>
                          </div>
                        )}
                      </TableCell>

                      {/* 7. TGL UPLOAD */}
                      <TableCell className="align-top py-3 last:pr-4 text-neutral-600 whitespace-nowrap font-medium">
                        {latestBast?.created_at ? (
                          <span title={latestBast.created_at}>
                            {formatDate(latestBast.created_at)}
                          </span>
                        ) : (
                          <span className="text-neutral-300">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Footer - Flush */}
        {totalItems > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 border-t border-neutral-100 bg-neutral-50/30 text-xs text-neutral-500">
            <div>
              Menampilkan <span className="font-semibold text-neutral-800">{fromItem}</span> -{' '}
              <span className="font-semibold text-neutral-800">{toItem}</span> dari{' '}
              <span className="font-semibold text-neutral-800">{totalItems}</span> proyek
            </div>

            <div className="flex flex-wrap items-center gap-3">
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
                    <SelectItem value="15">15</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page <= 1 || isLoadingList}
                  className="h-7 px-2 text-xs bg-white border-neutral-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Sebelumnya
                </Button>
                <span className="px-2 text-xs font-medium text-neutral-700">
                  Hal. {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page >= totalPages || isLoadingList}
                  className="h-7 px-2 text-xs bg-white border-neutral-200"
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Upload / Edit BAST */}
      <Dialog open={isBastModalOpen} onOpenChange={setIsBastModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <FileCheck className="h-4 w-4 text-orange-600" />
              {selectedProject?.basts && selectedProject.basts.length > 0
                ? 'Edit Dokumen BAST'
                : 'Upload Dokumen BAST'}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500">
              Proyek: <strong className="text-neutral-800">{selectedProject?.name}</strong>
              <br />
              No. SPK:{' '}
              <strong className="text-neutral-800">
                {selectedProject?.spk?.nomor_spk || '-'}
              </strong>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveBast} className="space-y-4 py-2 text-xs">
            {/* Nomor Surat */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700">
                Nomor Surat BAST <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="Contoh: 001/DPSA/BAST/X/2026"
                value={bastNoSurat}
                onChange={(e) => setBastNoSurat(e.target.value)}
                className="text-xs h-9 border-neutral-200"
                required
              />
            </div>

            {/* Tanggal BAST */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700">
                Tanggal BAST <span className="text-red-500">*</span>
              </Label>
              <Input
                type="date"
                value={bastDate}
                onChange={(e) => setBastDate(e.target.value)}
                className="text-xs h-9 border-neutral-200"
                required
              />
            </div>

            {/* File BAST */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-neutral-700">
                File Dokumen BAST (PDF){' '}
                {selectedProject?.basts && selectedProject.basts.length > 0 && (
                  <span className="text-neutral-400 font-normal">(Opsional jika tidak ganti)</span>
                )}
                {!selectedProject?.basts || selectedProject.basts.length === 0 ? (
                  <span className="text-red-500">*</span>
                ) : null}
              </Label>
              <div className="relative group border-2 border-dashed border-neutral-200 rounded-xl p-4 bg-neutral-50/40 hover:bg-orange-50/40 hover:border-orange-400 transition-colors flex flex-col items-center justify-center text-center">
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file) {
                      const isPdf =
                        file.type === 'application/pdf' ||
                        file.name.toLowerCase().endsWith('.pdf');
                      if (!isPdf) {
                        toast.error('File BAST harus berformat PDF (.pdf)');
                        e.target.value = '';
                        setBastFile(null);
                        return;
                      }
                      setBastFile(file);
                    } else {
                      setBastFile(null);
                    }
                  }}
                />
                <Upload className="h-6 w-6 text-neutral-400 group-hover:text-orange-500 transition-colors mb-1.5" />
                {bastFile ? (
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-neutral-900 truncate max-w-[260px]">
                      {bastFile.name}
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      {(bastFile.size / 1024 / 1024).toFixed(2)} MB (PDF)
                    </p>
                  </div>
                ) : selectedProject?.basts && selectedProject.basts.length > 0 ? (
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-emerald-600">
                      File BAST sudah tersimpan
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      Klik atau drag file PDF baru untuk mengganti
                    </p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-neutral-700">
                      Klik atau drag file PDF ke area ini
                    </p>
                    <p className="text-[10px] text-neutral-400">
                      Hanya file format PDF (.pdf) maks 15MB
                    </p>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsBastModalOpen(false)}
                className="text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={uploadBastMutation.isPending}
                className="text-xs bg-orange-600 hover:bg-orange-700 text-white"
              >
                {uploadBastMutation.isPending && (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                )}
                Simpan BAST
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
