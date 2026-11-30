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
  RefreshCw,
  Building2,
  Palette,
  Layers,
  ChevronLeft,
  ChevronRight,
  Check,
  ChevronsUpDown,
  Loader2,
  Calendar,
  MoreHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  parentProjectService,
  ParentProject,
  ParentProjectListParams,
} from '@/features/projects/services/parent-project-service';
import { ClientService, Client } from '@/features/clients/services/client-service';

import { Card, CardContent } from '@/components/ui/card';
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

export default function ParentProjectsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Search & Filter State
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [pakaiDesainFilter, setPakaiDesainFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<string>('all');
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);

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
    pakai_desain: pakaiDesainFilter !== 'all' ? pakaiDesainFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="pt-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <FolderKanban className="h-7 w-7 text-indigo-600" />
          Parent Projects
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Inisiasi pra-SPK untuk klien, kelola order desain, dan kelompokkan sub-projek ke dalam projek induk.
        </p>
      </div>

      {/* Table Card (Toolbar: Search, Filter Semua Desain & Button Tambah di dalam card, diatas tabel) */}
      <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
        {/* Card Header / Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 max-w-xl">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Cari nama parent project..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm border-slate-200"
              />
            </div>

            {/* Filter Semua Desain */}
            <div className="w-full sm:w-[170px] shrink-0">
              <Select
                value={pakaiDesainFilter}
                onValueChange={(val) => {
                  setPakaiDesainFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-sm border-slate-200">
                  <SelectValue placeholder="Semua Desain" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Desain</SelectItem>
                  <SelectItem value="true">Pakai Desain</SelectItem>
                  <SelectItem value="false">Tanpa Desain</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Button Tambah Parent Project */}
          <Button
            onClick={openCreateDialog}
            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-1.5 shrink-0 text-sm h-9"
          >
            <Plus className="h-4 w-4" />
            Tambah Data
          </Button>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50/80">
              <TableRow className="border-b border-slate-200">
                <TableHead className="w-[50px] text-center font-bold text-slate-700">No</TableHead>
                <TableHead className="min-w-[200px] font-bold text-slate-700">Nama</TableHead>
                <TableHead className="min-w-[160px] font-bold text-slate-700">Client</TableHead>
                <TableHead className="min-w-[130px] font-bold text-slate-700">Tanggal Order</TableHead>
                <TableHead className="text-center font-bold text-slate-700">Pakai Desain</TableHead>
                <TableHead className="min-w-[140px] font-bold text-slate-700">Status Desain</TableHead>
                <TableHead className="text-center font-bold text-slate-700">Sub-Projek</TableHead>
                <TableHead className="min-w-[200px] font-bold text-slate-700">Keterangan</TableHead>
                <TableHead className="w-[80px] text-center font-bold text-slate-700">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                      <RefreshCw className="h-6 w-6 animate-spin text-indigo-600" />
                      <p className="text-sm">Memuat data parent project...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : parentProjects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-40 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                      <FolderKanban className="h-8 w-8 text-slate-300" />
                      <p className="text-sm font-medium text-slate-600">Belum ada Parent Project</p>
                      <p className="text-xs text-slate-400">
                        Klik tombol "Tambah Parent Project" untuk membuat inisiasi projek pertama.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                parentProjects.map((item, idx) => {
                  const order = item.order_desain || item.orderDesain;
                  const rowNumber = (meta.current_page - 1) * perPage + idx + 1;

                  return (
                    <TableRow key={item.id} className="hover:bg-slate-50/70 border-b border-slate-100 transition-colors">
                      <TableCell className="text-center text-xs text-slate-500 font-medium">{rowNumber}</TableCell>

                      {/* Nama Parent Project */}
                      <TableCell>
                        <Link
                          href={`/dashboard/projects-v2/parent-projects/${item.id}`}
                          className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1.5 text-sm"
                        >
                          <FolderKanban className="h-4 w-4 shrink-0 text-indigo-500" />
                          <span>{item.nama}</span>
                        </Link>
                        {item.createdBy && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Oleh: {item.createdBy.name}
                          </p>
                        )}
                      </TableCell>

                      {/* Client */}
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-slate-700 text-sm">
                          <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="font-medium">{item.client?.name || '-'}</span>
                        </div>
                      </TableCell>

                      {/* Tanggal Order */}
                      <TableCell className="text-xs text-slate-700 font-medium">
                        {item.tanggal_order ? (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{format(new Date(item.tanggal_order), 'dd MMM yyyy', { locale: localeId })}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* Pakai Desain */}
                      <TableCell className="text-center">
                        {item.pakai_desain ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-xs font-semibold">
                            Ya
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-slate-500 border-slate-200 text-xs">
                            Tidak
                          </Badge>
                        )}
                      </TableCell>

                      {/* Status Desain */}
                      <TableCell>
                        {!item.pakai_desain ? (
                          <span className="text-xs text-slate-400 italic">Tidak Perlu</span>
                        ) : !order ? (
                          <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                            Belum Order
                          </Badge>
                        ) : (
                          <div className="space-y-1">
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
                            {order.status_charge === 'perlu_charge' && (
                              <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[10px] block w-fit">
                                Perlu Charge
                              </Badge>
                            )}
                            {order.status_charge === 'sudah_diberitahu' && (
                              <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[10px] block w-fit">
                                Charge Dikirim
                              </Badge>
                            )}
                          </div>
                        )}
                      </TableCell>

                      {/* Sub Projek Count */}
                      <TableCell className="text-center">
                        <Badge variant="outline" className="bg-indigo-50/50 text-indigo-700 border-indigo-200 text-xs">
                          {item.projects_count ?? item.projects?.length ?? 0} Projek
                        </Badge>
                      </TableCell>

                      {/* Keterangan */}
                      <TableCell>
                        <p className="text-xs text-slate-600 line-clamp-2 max-w-[220px]" title={item.keterangan || ''}>
                          {item.keterangan || '-'}
                        </p>
                      </TableCell>

                      {/* Aksi */}
                      <TableCell className="text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Buka menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => router.push(`/dashboard/projects-v2/parent-projects/${item.id}`)}
                              className="cursor-pointer"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              Detail
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => openEditDialog(item)}
                              className="cursor-pointer"
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600 focus:text-red-600 cursor-pointer"
                              onClick={() => setDeleteId(item.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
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

        {/* Pagination Footer */}
        {meta.total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 text-xs text-slate-600">
            <div>
              Menampilkan <span className="font-semibold text-slate-900">{meta.from}</span> -{' '}
              <span className="font-semibold text-slate-900">{meta.to}</span> dari{' '}
              <span className="font-semibold text-slate-900">{meta.total}</span> data
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {/* Dropdown Jumlah Baris */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">Baris:</span>
                <Select
                  value={perPage.toString()}
                  onValueChange={(val) => {
                    setPerPage(Number(val));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-8 w-[76px] text-xs bg-white border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
                {/* <span className="text-slate-500">baris</span> */}
              </div>

              {/* Tombol Pagination */}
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
          </div>
        )}
      </Card>

      {/* Dialog Create / Edit Parent Project */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Parent Project' : 'Tambah Parent Project'}</DialogTitle>
            <DialogDescription>
              Isi data projek induk pra-SPK di bawah ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Nama Parent Project */}
            <div className="space-y-1.5">
              <Label htmlFor="nama" className="text-xs font-semibold">
                Nama Parent Project <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="nama"
                placeholder="Contoh: President Suite Lt 4 Gedung 2"
                value={formNama}
                onChange={(e) => setFormNama(e.target.value)}
                className="text-sm"
              />
            </div>

            {/* Client Select with Popover + Searchable Combobox */}
            <div className="space-y-1.5">
              <Label htmlFor="client" className="text-xs font-semibold">
                Client <span className="text-rose-500">*</span>
              </Label>
              <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className={cn(
                      'w-full justify-between font-normal text-sm border-slate-200 h-9',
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
                                'mr-2 h-4 w-4',
                                client.id.toString() === formClientId
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              )}
                            />
                            <span className="font-medium text-slate-800">{client.name}</span>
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
              <Label htmlFor="tanggal_order" className="text-xs font-semibold">
                Tanggal Order
              </Label>
              <Input
                id="tanggal_order"
                type="date"
                value={formTanggalOrder}
                onChange={(e) => setFormTanggalOrder(e.target.value)}
                className="text-sm"
              />
            </div>

            {/* Pakai Desain Switch */}
            <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3 bg-slate-50/50">
              <div className="space-y-0.5">
                <Label htmlFor="pakai-desain" className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                  <Palette className="h-4 w-4 text-indigo-600" />
                  Pakai Desain
                </Label>
                <p className="text-xs text-slate-500">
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
              <Label htmlFor="keterangan" className="text-xs font-semibold">Keterangan</Label>
              <Textarea
                id="keterangan"
                rows={3}
                placeholder="Catatan tambahan mengenai projek ini..."
                value={formKeterangan}
                onChange={(e) => setFormKeterangan(e.target.value)}
                className="text-sm"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFormOpen(false)} disabled={saveMutation.isPending}>
              Batal
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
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
              className="bg-rose-600 hover:bg-rose-700 text-white"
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
