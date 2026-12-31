'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
  FolderKanban,
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Building2,
  Palette,
  ChevronLeft,
  ChevronRight,
  Check,
  ChevronsUpDown,
  Loader2,
  Calendar,
  MoreHorizontal,
  AlertCircle,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  parentProjectService,
  ParentProject,
  ParentProjectListParams,
} from '@/features/projects/services/parent-project-service';
import { ClientService } from '@/features/clients/services/client-service';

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const getDesignStatusStyle = (status: string) => {
  if (status === 'Selesai') {
    return {
      bg: 'bg-emerald-50 border-emerald-200',
      color: 'text-emerald-700',
      dot: 'bg-emerald-500',
    };
  }
  if (status === 'Diproses') {
    return {
      bg: 'bg-blue-50 border-blue-200',
      color: 'text-blue-700',
      dot: 'bg-blue-500',
    };
  }
  if (status === 'Ditolak') {
    return {
      bg: 'bg-red-50 border-red-200',
      color: 'text-red-700',
      dot: 'bg-red-500',
    };
  }
  return {
    bg: 'bg-amber-50 border-amber-200',
    color: 'text-amber-700',
    dot: 'bg-amber-500',
  };
};

export default function ParentProjectsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Search & Filter State
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [marketingFilter, setMarketingFilter] = React.useState<string>('all');
  const [pakaiDesainFilter, setPakaiDesainFilter] = React.useState<string>('all');
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);

  // Query Marketings for Filter Dropdown
  const { data: marketings = [] } = useQuery({
    queryKey: ['parent-project-marketings'],
    queryFn: () => parentProjectService.getMarketings(),
  });

  // Debounce search
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Query Parent Projects
  const queryParams: ParentProjectListParams = {
    page,
    per_page: perPage,
    search: debouncedSearch || undefined,
    marketing_id: marketingFilter !== 'all' ? marketingFilter : undefined,
    pakai_desain: pakaiDesainFilter !== 'all' ? pakaiDesainFilter : undefined,
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['parent-projects', queryParams],
    queryFn: () => parentProjectService.getParentProjects(queryParams),
  });

  // Client Search with Popover + Infinite Scroll (like /marketing create project modal)
  const [clientPopoverOpen, setClientPopoverOpen] = React.useState(false);
  const [clientSearchQuery, setClientSearchQuery] = React.useState('');
  const [debouncedClientSearch, setDebouncedClientSearch] = React.useState('');

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedClientSearch(clientSearchQuery), 400);
    return () => clearTimeout(timer);
  }, [clientSearchQuery]);

  const {
    data: clientsInfiniteData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingClients,
  } = useInfiniteQuery({
    queryKey: ['clients-infinite-parent-projects', debouncedClientSearch],
    queryFn: ({ pageParam = 1 }) =>
      ClientService.getClients({ page: pageParam, search: debouncedClientSearch, per_page: 20 }),
    getNextPageParam: (lastPage: any) => {
      const current_page = lastPage.meta?.current_page;
      const last_page = lastPage.meta?.last_page;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  const clientsRaw = clientsInfiniteData?.pages.flatMap((page) => page.data) || [];
  const clientOptions = Array.from(new Map(clientsRaw.map((c: any) => [c.id, c])).values());

  const observerRef = React.useRef<IntersectionObserver>(null);
  const loadMoreRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (isFetchingNextPage) return;
      if (observerRef.current) observerRef.current.disconnect();

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage();
        }
      });

      if (node) observerRef.current.observe(node);
    },
    [isFetchingNextPage, hasNextPage, fetchNextPage]
  );

  // Form State for Create / Edit
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<ParentProject | null>(null);
  const [formNama, setFormNama] = React.useState('');
  const [formClientId, setFormClientId] = React.useState<string>('');
  const [formPakaiDesain, setFormPakaiDesain] = React.useState(false);
  const [formTanggalOrder, setFormTanggalOrder] = React.useState('');
  const [formKeterangan, setFormKeterangan] = React.useState('');

  // Delete State
  const [deleteId, setDeleteId] = React.useState<number | null>(null);

  const openCreateDialog = () => {
    setEditingItem(null);
    setFormNama('');
    setFormClientId('');
    setFormPakaiDesain(false);
    setFormTanggalOrder(format(new Date(), 'yyyy-MM-dd'));
    setFormKeterangan('');
    setClientSearchQuery('');
    setIsFormOpen(true);
  };

  const openEditDialog = (item: ParentProject) => {
    setEditingItem(item);
    setFormNama(item.nama);
    setFormClientId(String(item.client_id));
    setFormPakaiDesain(!!item.pakai_desain);
    setFormTanggalOrder(item.tanggal_order ? format(new Date(item.tanggal_order), 'yyyy-MM-dd') : '');
    setFormKeterangan(item.keterangan || '');
    setClientSearchQuery('');
    setIsFormOpen(true);
  };

  // Selected client display text
  const selectedClientName =
    clientOptions.find((c) => c.id.toString() === formClientId)?.name ||
    (editingItem && editingItem.client_id.toString() === formClientId
      ? editingItem.client?.name
      : '') ||
    'Pilih Client...';

  // Mutation Create/Update
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!formNama.trim()) throw new Error('Nama Parent Project wajib diisi');
      if (!formClientId) throw new Error('Client wajib dipilih');

      const payload = {
        nama: formNama.trim(),
        client_id: Number(formClientId),
        pakai_desain: formPakaiDesain,
        tanggal_order: formTanggalOrder || null,
        keterangan: formKeterangan.trim() || null,
      };

      if (editingItem) {
        return parentProjectService.updateParentProject(editingItem.id, payload);
      } else {
        return parentProjectService.createParentProject(payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-projects'] });
      toast.success(editingItem ? 'Parent Project berhasil diperbarui' : 'Parent Project berhasil dibuat');
      setIsFormOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal menyimpan Parent Project');
    },
  });

  // Mutation Delete
  const deleteMutation = useMutation({
    mutationFn: (id: number) => parentProjectService.deleteParentProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-projects'] });
      toast.success('Parent Project berhasil dihapus');
      setDeleteId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menghapus Parent Project');
    },
  });

  const parentProjects = data?.data || [];
  const meta = {
    current_page: data?.current_page || 1,
    last_page: data?.last_page || 1,
    total: data?.total || 0,
    from: data?.from || 0,
    to: data?.to || 0,
  };

  return (
    <div className="flex flex-col gap-3 pt-3 md:pt-4 pb-4 font-sans">
      {/* Compact Page Header - Dashboard Style */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-neutral-900 leading-none">
          Parent Projects
        </h1>
        <p className="text-neutral-500 font-medium mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="bg-white border border-neutral-200 px-1.5 py-0.5 rounded text-neutral-600 text-[10px] font-bold uppercase tracking-wider shadow-sm">
            Marketing
          </span>
          <span>Inisiasi pra-SPK untuk klien, kelola order desain, dan kelompokkan sub-projek.</span>
        </p>
      </div>

      {/* Main Table Card - Flush Edge-to-Edge */}
      <div className="rounded-xl border border-neutral-200 shadow-sm bg-white overflow-hidden">
        {/* Card Header & Toolbar */}
        <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/30 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
              <FolderKanban className="h-4 w-4 text-orange-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-800 leading-none">
                Daftar Parent Project
              </h2>
              <p className="text-[10px] text-neutral-500 mt-0.5">
                {meta.total} Total Parent Project
              </p>
            </div>
          </div>

          {/* Search, Filter Dropdown & Tambah Data */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
                <Input
                  placeholder="Cari nama parent project..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-8 text-xs bg-white border-neutral-200 focus-visible:ring-orange-500/20 focus-visible:border-orange-400"
                />
              </div>

              <div className="w-full sm:w-[175px] shrink-0">
                <Select
                  value={marketingFilter}
                  onValueChange={(val) => {
                    setMarketingFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-full h-8 text-xs bg-white border-neutral-200">
                    <SelectValue placeholder="Semua Marketing" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">Semua Marketing</SelectItem>
                    {marketings.map((m) => (
                      <SelectItem key={m.id} value={m.id.toString()} className="text-xs">
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-[160px] shrink-0">
                <Select
                  value={pakaiDesainFilter}
                  onValueChange={(val) => {
                    setPakaiDesainFilter(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-full h-8 text-xs bg-white border-neutral-200">
                    <SelectValue placeholder="Semua Desain" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">Semua Desain</SelectItem>
                    <SelectItem value="true" className="text-xs">Pakai Desain</SelectItem>
                    <SelectItem value="false" className="text-xs">Tanpa Desain</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={openCreateDialog}
              size="sm"
              className="h-8 bg-orange-600 hover:bg-orange-700 text-white shadow-sm text-xs font-semibold shrink-0 self-start md:self-auto"
            >
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Tambah Data
            </Button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-neutral-50/60">
              <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                <TableHead className="w-[52px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 first:pl-4">
                  No
                </TableHead>
                <TableHead className="min-w-[150px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Marketing
                </TableHead>
                <TableHead className="min-w-[220px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Nama
                </TableHead>
                <TableHead className="min-w-[160px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Client
                </TableHead>
                <TableHead className="min-w-[125px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Tanggal Order
                </TableHead>
                <TableHead className="text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Desain
                </TableHead>
                <TableHead className="min-w-[140px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Status Desain
                </TableHead>
                <TableHead className="text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Sub-Projek
                </TableHead>
                <TableHead className="min-w-[200px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Keterangan
                </TableHead>
                <TableHead className="w-[72px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 last:pr-4">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="border-b border-neutral-100 hover:bg-transparent">
                    <TableCell className="py-3 first:pl-4 text-center">
                      <div className="h-3 w-5 bg-neutral-100 rounded animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-28 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-44 bg-neutral-100 rounded animate-pulse" />
                        <div className="h-2.5 w-24 bg-neutral-100 rounded animate-pulse" />
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3.5 w-32 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3 w-24 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-4 w-12 bg-neutral-100 rounded-full animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-20 bg-neutral-100 rounded-full animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-5 w-16 bg-neutral-100 rounded-md animate-pulse mx-auto" />
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="h-3 w-36 bg-neutral-100 rounded animate-pulse" />
                    </TableCell>
                    <TableCell className="py-3 last:pr-4">
                      <div className="h-7 w-7 bg-neutral-100 rounded-md animate-pulse mx-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : isError ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={10} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center py-6">
                      <div className="h-11 w-11 rounded-full bg-red-50 flex items-center justify-center mb-2.5">
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-800 mb-0.5">
                        Gagal memuat Parent Project
                      </p>
                      <p className="text-xs text-neutral-500 mb-3">
                        Terjadi kesalahan saat mengambil data dari server.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                        className="h-8 text-xs border-neutral-200"
                      >
                        Coba Lagi
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : parentProjects.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={10} className="h-48 text-center">
                    <div className="flex flex-col items-center justify-center py-6">
                      <div className="h-11 w-11 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center mb-2.5">
                        <FolderKanban className="h-5 w-5 text-neutral-300" />
                      </div>
                      <p className="text-sm font-semibold text-neutral-700 mb-0.5">
                        Belum ada Parent Project
                      </p>
                      <p className="text-xs text-neutral-400">
                        Klik tombol &quot;Tambah Data&quot; untuk membuat inisiasi projek pertama.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                parentProjects.map((item, idx) => {
                  const order = item.order_desain || item.orderDesain;
                  const rowNumber = (meta.current_page - 1) * perPage + idx + 1;
                  const subCount = item.projects_count ?? item.projects?.length ?? 0;

                  return (
                    <TableRow
                      key={item.id}
                      className="group hover:bg-orange-50/30 border-b border-neutral-100 transition-colors"
                    >
                      <TableCell className="py-2.5 first:pl-4 text-center text-xs text-neutral-400 font-medium">
                        {rowNumber}
                      </TableCell>

                      {/* Marketing */}
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-1.5 text-neutral-700 text-xs">
                          <User className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                          <span
                            className="font-medium truncate max-w-[150px]"
                            title={item.marketing?.name || ''}
                          >
                            {item.marketing?.name || '-'}
                          </span>
                        </div>
                      </TableCell>

                      {/* Nama Parent Project */}
                      <TableCell className="py-2.5">
                        <Link
                          href={`/dashboard/projects-v2/parent-projects/${item.id}`}
                          className="text-[13px] font-semibold text-neutral-900 group-hover:text-orange-600 transition-colors hover:underline block"
                        >
                          {item.nama}
                        </Link>
                        {item.createdBy && (
                          <p className="text-[11px] text-neutral-400 mt-0.5">
                            Oleh: {item.createdBy.name}
                          </p>
                        )}
                      </TableCell>

                      {/* Client */}
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-1.5 text-neutral-700 text-xs">
                          <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                          <span className="font-medium truncate max-w-[180px]" title={item.client?.name || ''}>
                            {item.client?.name || '-'}
                          </span>
                        </div>
                      </TableCell>

                      {/* Tanggal Order */}
                      <TableCell className="py-2.5 text-xs text-neutral-600 font-medium">
                        {item.tanggal_order ? (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3 w-3 text-neutral-400 shrink-0" />
                            <span>{format(new Date(item.tanggal_order), 'dd MMM yyyy', { locale: localeId })}</span>
                          </div>
                        ) : (
                          <span className="text-neutral-300">-</span>
                        )}
                      </TableCell>

                      {/* Pakai Desain */}
                      <TableCell className="py-2.5 text-center">
                        {item.pakai_desain ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Ya
                          </span>
                        ) : (
                          <span className="text-[11px] text-neutral-400 font-medium">Tidak</span>
                        )}
                      </TableCell>

                      {/* Status Desain */}
                      <TableCell className="py-2.5">
                        {!item.pakai_desain ? (
                          <span className="text-[11px] text-neutral-400 italic">Tidak Perlu</span>
                        ) : !order ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none border bg-amber-50 text-amber-700 border-amber-200"
                          >
                            <span className="w-1.5 h-1.5 rounded-full mr-1 bg-amber-500" />
                            Belum Order
                          </Badge>
                        ) : (
                          <div className="flex flex-col items-start gap-1">
                            {(() => {
                              const st = getDesignStatusStyle(order.status);
                              return (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    'text-[10px] px-2 py-0 h-5 font-semibold shadow-none border',
                                    st.bg,
                                    st.color
                                  )}
                                >
                                  <span className={cn('w-1.5 h-1.5 rounded-full mr-1', st.dot)} />
                                  {order.status}
                                </Badge>
                              );
                            })()}
                            {order.status_charge === 'perlu_charge' && (
                              <Badge
                                variant="outline"
                                className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] px-1.5 py-0 h-4 font-semibold shadow-none"
                              >
                                Perlu Charge
                              </Badge>
                            )}
                            {order.status_charge === 'sudah_diberitahu' && (
                              <Badge
                                variant="outline"
                                className="bg-purple-50 text-purple-700 border-purple-200 text-[10px] px-1.5 py-0 h-4 font-semibold shadow-none"
                              >
                                Charge Dikirim
                              </Badge>
                            )}
                          </div>
                        )}
                      </TableCell>

                      {/* Sub Projek Count */}
                      <TableCell className="py-2.5 text-center">
                        <span
                          className={cn(
                            'inline-flex items-center justify-center rounded-md px-2 py-0.5 text-[11px] font-semibold',
                            subCount > 0
                              ? 'bg-orange-50 text-orange-700 border border-orange-100'
                              : 'bg-neutral-100 text-neutral-500'
                          )}
                        >
                          {subCount} Projek
                        </span>
                      </TableCell>

                      {/* Keterangan */}
                      <TableCell className="py-2.5 whitespace-normal">
                        <p
                          className="text-xs text-neutral-500 line-clamp-2 max-w-[220px] leading-relaxed"
                          title={item.keterangan || ''}
                        >
                          {item.keterangan || '-'}
                        </p>
                      </TableCell>

                      {/* Aksi */}
                      <TableCell className="py-2.5 last:pr-4 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-7 w-7 p-0 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100"
                            >
                              <span className="sr-only">Buka menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-36">
                            <DropdownMenuItem
                              onClick={() => router.push(`/dashboard/projects-v2/parent-projects/${item.id}`)}
                              className="cursor-pointer text-xs"
                            >
                              <Eye className="mr-2 h-3.5 w-3.5" />
                              Detail
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => openEditDialog(item)}
                              className="cursor-pointer text-xs"
                            >
                              <Pencil className="mr-2 h-3.5 w-3.5" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600 focus:text-red-600 cursor-pointer text-xs"
                              onClick={() => setDeleteId(item.id)}
                            >
                              <Trash2 className="mr-2 h-3.5 w-3.5" />
                              Hapus
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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

      {/* Dialog Create / Edit Parent Project */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-neutral-900">
              {editingItem ? 'Edit Parent Project' : 'Tambah Parent Project'}
            </DialogTitle>
            <DialogDescription className="text-xs text-neutral-500">
              Isi data projek induk pra-SPK di bawah ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Nama Parent Project */}
            <div className="space-y-1.5">
              <Label htmlFor="nama" className="text-xs font-semibold text-neutral-700">
                Nama Parent Project <span className="text-red-500">*</span>
              </Label>
              <Input
                id="nama"
                placeholder="Contoh: President Suite Lt 4 Gedung 2"
                value={formNama}
                onChange={(e) => setFormNama(e.target.value)}
                className="text-sm border-neutral-200"
              />
            </div>

            {/* Client Select with Popover + Searchable Combobox */}
            <div className="space-y-1.5">
              <Label htmlFor="client" className="text-xs font-semibold text-neutral-700">
                Client <span className="text-red-500">*</span>
              </Label>
              <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className={cn(
                      'w-full justify-between font-normal text-sm border-neutral-200 h-9',
                      !formClientId && 'text-muted-foreground'
                    )}
                  >
                    <span className="truncate">{selectedClientName}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[440px] p-0" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Cari nama client..."
                      value={clientSearchQuery}
                      onValueChange={setClientSearchQuery}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {isLoadingClients ? 'Memuat client...' : 'Client tidak ditemukan.'}
                      </CommandEmpty>
                      <CommandGroup>
                        {clientOptions.map((client) => (
                          <CommandItem
                            key={client.id}
                            value={client.id.toString()}
                            onSelect={() => {
                              setFormClientId(client.id.toString());
                              setClientPopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                'mr-2 h-4 w-4 text-orange-600',
                                client.id.toString() === formClientId
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              )}
                            />
                            <span className="font-medium text-neutral-800">{client.name}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                      {hasNextPage && (
                        <div
                          ref={loadMoreRef}
                          className="py-2.5 flex justify-center items-center text-xs text-muted-foreground"
                        >
                          <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                          Memuat lebih banyak...
                        </div>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Tanggal Order */}
            <div className="space-y-1.5">
              <Label htmlFor="tanggal_order" className="text-xs font-semibold text-neutral-700">
                Tanggal Order Projek
              </Label>
              <Input
                id="tanggal_order"
                type="date"
                value={formTanggalOrder}
                onChange={(e) => setFormTanggalOrder(e.target.value)}
                className="text-sm border-neutral-200"
              />
            </div>

            {/* Pakai Desain Switch */}
            <div className="flex items-center justify-between rounded-lg border border-neutral-200 p-3 bg-neutral-50/60">
              <div className="space-y-0.5">
                <Label htmlFor="pakai-desain" className="text-sm font-semibold text-neutral-800 flex items-center gap-1.5 cursor-pointer">
                  <Palette className="h-4 w-4 text-orange-600" />
                  Pakai Desain
                </Label>
                <p className="text-xs text-neutral-500">
                  Aktifkan jika projek ini membutuhkan proses desain dari Studio.
                </p>
              </div>
              <Switch
                id="pakai-desain"
                checked={formPakaiDesain}
                onCheckedChange={setFormPakaiDesain}
              />
            </div>

            {/* Keterangan */}
            <div className="space-y-1.5">
              <Label htmlFor="keterangan" className="text-xs font-semibold text-neutral-700">
                Keterangan
              </Label>
              <Textarea
                id="keterangan"
                rows={3}
                placeholder="Catatan tambahan mengenai projek ini..."
                value={formKeterangan}
                onChange={(e) => setFormKeterangan(e.target.value)}
                className="text-sm border-neutral-200"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFormOpen(false)} disabled={saveMutation.isPending}>
              Batal
            </Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-white"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Menyimpan...' : editingItem ? 'Perbarui' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Parent Project?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus data parent project ini. Sub-projek yang berafiliasi tidak akan terhapus, tetapi relasi induknya akan dilepas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={deleteMutation.isPending}
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              {deleteMutation.isPending ? 'Menghapus...' : 'Ya, Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
