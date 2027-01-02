'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  FileWarning,
  Search,
  Trash,
  Pencil,
  Printer,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Building2,
  Calendar,
  Truck,
  User,
  Eye,
  Check,
  ChevronsUpDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import {
  PengirimanService,
  Pengiriman,
} from '@/features/pengiriman/services/pengiriman-service';
import { ClientService } from '@/features/clients/services/client-service';
import { PengirimanFormDialog } from './_components/pengiriman-form-dialog';

const monthFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  timeZone: 'UTC',
});
const months = Array.from({ length: 12 }, (_, index) =>
  monthFormatter.format(new Date(Date.UTC(2000, index, 1)))
);

export default function PengirimanPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState('');
  const [clientId, setClientId] = React.useState('');
  const [month, setMonth] = React.useState('all');
  const [year, setYear] = React.useState('all');
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(10);
  const [setrimStatus, setSetrimStatus] = React.useState<'all' | 'missing'>('all');
  const [tanggalSortOrder, setTanggalSortOrder] = React.useState<'asc' | 'desc' | null>(null);
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
  const [clientPopoverOpen, setClientPopoverOpen] = React.useState(false);

  // Form dialog state
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [selectedPengiriman, setSelectedPengiriman] =
    React.useState<Pengiriman | null>(null);

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [pengirimanToDelete, setPengirimanToDelete] = React.useState<
    number | null
  >(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch Shipments
  const {
    data: shipmentsData,
    isLoading: isLoadingShipments,
    isError: isShipmentsError,
    refetch: refetchShipments,
  } = useQuery({
    queryKey: ['pengiriman', page, debouncedSearch, clientId, perPage, setrimStatus, month, year, tanggalSortOrder],
    queryFn: () =>
      PengirimanService.getPengiriman({
        page,
        search: debouncedSearch,
        client_id: clientId || undefined,
        per_page: perPage,
        setrim_status: setrimStatus,
        month: month === 'all' ? undefined : Number(month),
        year: year === 'all' ? undefined : Number(year),
        sort_by: tanggalSortOrder ? 'tanggal' : undefined,
        sort_order: tanggalSortOrder ?? undefined,
      }),
  });

  const handleToggleTanggalSort = () => {
    setTanggalSortOrder((prev) =>
      prev === null ? 'desc' : prev === 'desc' ? 'asc' : null
    );
    setPage(1);
    setSelectedIds([]);
  };

  const currentShipments = shipmentsData?.data || [];
  const currentIds = currentShipments.map((s) => s.id);

  const isAllSelected =
    currentIds.length > 0 && currentIds.every((id) => selectedIds.includes(id));
  const isSomeSelected =
    currentIds.some((id) => selectedIds.includes(id)) && !isAllSelected;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const combined = Array.from(new Set([...selectedIds, ...currentIds]));
      setSelectedIds(combined);
    } else {
      setSelectedIds(selectedIds.filter((id) => !currentIds.includes(id)));
    }
  };

  const handleToggleRow = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBulkPrint = () => {
    if (selectedIds.length === 0) return;
    window.open(
      `/dashboard/projects-v2/pengiriman/print?ids=${selectedIds.join(',')}`,
      '_blank'
    );
  };

  // Fetch Clients for Filter dropdown (load all clients for searchable combobox)
  const { data: clientsResponse, isLoading: isLoadingClients } = useQuery({
    queryKey: ['clients-all-filter'],
    queryFn: () => ClientService.getClients({ per_page: -1 }),
  });
  const clientsList = clientsResponse?.data || [];

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => PengirimanService.deletePengiriman(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pengiriman'] });
      queryClient.invalidateQueries({ queryKey: ['project-v2-items'] });
      queryClient.invalidateQueries({ queryKey: ['pengiriman-per-spk'] });
      queryClient.invalidateQueries({ queryKey: ['projects-v2'] });
      toast.success('Data pengiriman berhasil dihapus');
      setDeleteDialogOpen(false);
    },
    onError: () => {
      toast.error('Gagal menghapus data pengiriman');
    },
  });

  const handleEdit = (item: Pengiriman) => {
    setSelectedPengiriman(item);
    setDialogOpen(true);
  };

  const handleDeleteClick = (id: number) => {
    setPengirimanToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (pengirimanToDelete) {
      deleteMutation.mutate(pengirimanToDelete);
    }
  };

  const handlePrint = (id: number) => {
    window.open(`/dashboard/projects-v2/pengiriman/print?id=${id}`, '_blank');
  };

  return (
    <div className='flex flex-col gap-3 pt-3 pb-4 font-sans md:pt-4'>
      <div>
        <h1 className='text-xl font-bold leading-none tracking-tight text-neutral-900'>
          Project V2 | Pengiriman
        </h1>
        <p className='mt-1 text-xs font-medium text-neutral-500'>
          Kelola data pengiriman, pantau surat jalan, dan koordinasikan pemasangan item proyek.
        </p>
      </div>

      <button
        type='button'
        aria-pressed={setrimStatus === 'missing'}
        aria-controls='daftar-pengiriman'
        onClick={() => {
          setSetrimStatus((status) => status === 'missing' ? 'all' : 'missing');
          setPage(1);
          setSelectedIds([]);
        }}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:border-orange-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:w-64',
          setrimStatus === 'missing'
            ? 'border-orange-400 bg-orange-50 ring-1 ring-orange-200'
            : 'border-neutral-200 bg-white'
        )}
      >
        <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-700'>
          <FileWarning className='h-4 w-4' aria-hidden='true' />
        </span>
        <span>
          <span className='block text-[10px] font-medium uppercase tracking-wider text-neutral-500'>
            Setrim Belum Diunggah
          </span>
          <span className='block text-xl font-bold leading-tight text-orange-700' aria-live='polite'>
            {shipmentsData?.missing_setrim_count ?? '—'}
          </span>
        </span>
      </button>

      <section id='daftar-pengiriman' aria-labelledby='judul-daftar-pengiriman' className='overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm'>
        <div className='space-y-2.5 border-b border-neutral-100 bg-neutral-50/30 px-4 py-3'>
          <div className='flex items-center gap-2.5'>
            <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100'>
              <FileText className='h-4 w-4 text-orange-600' />
            </div>
            <div>
              <h2 id='judul-daftar-pengiriman' className='text-sm font-bold leading-none text-neutral-800'>
                Daftar Pengiriman
              </h2>
              {shipmentsData && (
                <p className='mt-0.5 text-[10px] text-neutral-500'>
                  {shipmentsData.total} Data Ditemukan
                </p>
              )}
            </div>
          </div>
          <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
            {/* Search bar */}
            <div className='relative w-full sm:w-64'>
              <Search className='absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400' />
              <Input
                placeholder='Cari surat jalan, supir, kendaraan...'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label='Cari pengiriman'
                className='h-8 border-neutral-200 bg-white pl-8 text-xs md:text-xs focus-visible:border-orange-400 focus-visible:ring-orange-500/20'
              />
            </div>

            {/* Client Filter */}
            <div className='w-full sm:w-48'>
              <Popover
                open={clientPopoverOpen}
                onOpenChange={setClientPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant='outline'
                    role='combobox'
                    aria-label='Filter Client'
                    aria-expanded={clientPopoverOpen}
                    className={cn(
                      'h-8 w-full justify-between border-neutral-200 bg-white px-2.5 text-xs font-normal',
                      !clientId && 'text-muted-foreground'
                    )}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <Building2 className='h-4 w-4 text-neutral-400 shrink-0' />
                      <span className='truncate'>
                        {clientId
                          ? clientsList.find(
                              (client) => client.id.toString() === clientId
                            )?.name || 'Pilih Client'
                          : 'Semua Client'}
                      </span>
                    </span>
                    <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className='w-[350px] max-w-[calc(100vw-2rem)] p-0' align='start'>
                  <Command>
                    <CommandInput placeholder='Cari client...' />
                    <CommandList className='max-h-[280px] overflow-y-auto'>
                      <CommandEmpty>
                        {isLoadingClients
                          ? 'Memuat client...'
                          : 'Client tidak ditemukan.'}
                      </CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value='Semua Client'
                          onSelect={() => {
                            setClientId('');
                            setPage(1);
                            setClientPopoverOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              !clientId ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          Semua Client
                        </CommandItem>
                        {clientsList.map((client) => (
                          <CommandItem
                            key={client.id}
                            value={client.name}
                            onSelect={() => {
                              setClientId(client.id.toString());
                              setPage(1);
                              setClientPopoverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                'mr-2 h-4 w-4',
                                clientId === client.id.toString()
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              )}
                            />
                            {client.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <Select value={month} onValueChange={(value) => {
              setMonth(value);
              setPage(1);
              setSelectedIds([]);
            }}>
              <SelectTrigger aria-label='Filter Bulan' size='sm' className='h-8 w-full border-neutral-200 bg-white text-xs sm:w-36'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>Semua Bulan</SelectItem>
                {months.map((label, index) => (
                  <SelectItem key={label} value={String(index + 1)}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={year} onValueChange={(value) => {
              setYear(value);
              setPage(1);
              setSelectedIds([]);
            }}>
              <SelectTrigger aria-label='Filter Tahun' size='sm' className='h-8 w-full border-neutral-200 bg-white text-xs sm:w-32'>
                <SelectValue>{year === 'all' ? 'Semua Tahun' : year}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>Semua Tahun</SelectItem>
                {shipmentsData?.available_years?.map((option) => (
                  <SelectItem key={option} value={String(option)}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Contextual Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className='flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 bg-orange-50/60 px-4 py-2'>
            <span className='text-xs font-semibold text-orange-800' aria-live='polite'>
              {selectedIds.length} pengiriman dipilih
            </span>

            <div className='flex items-center gap-2'>
              <Button
                onClick={handleBulkPrint}
                className='h-8 gap-1.5 bg-orange-600 text-xs font-semibold text-white hover:bg-orange-700'
              >
                <Printer className='h-3.5 w-3.5' />
                Cetak Surat Jalan ({selectedIds.length})
              </Button>
              <Button
                variant='outline'
                onClick={() => setSelectedIds([])}
                className='h-8 border-neutral-200 bg-white text-xs text-neutral-700'
              >
                Batal
              </Button>
            </div>
          </div>
        )}

        {/* Table */}
        {isLoadingShipments ? (
          <div role='status' className='flex items-center justify-center gap-2 px-4 py-12 text-xs text-neutral-500'>
            <Loader2 className='h-4 w-4 animate-spin text-orange-600' />
            Memuat data pengiriman…
          </div>
        ) : isShipmentsError && !shipmentsData ? (
          <div className='flex flex-col items-center gap-2 px-4 py-12 text-center'>
            <p role='alert' className='text-sm font-semibold text-neutral-800'>Data pengiriman gagal dimuat.</p>
            <Button variant='outline' size='sm' onClick={() => void refetchShipments()}>
              Coba lagi
            </Button>
          </div>
        ) : !shipmentsData || shipmentsData.data.length === 0 ? (
          <div className='flex flex-col items-center gap-1 px-4 py-12 text-center'>
            <FileText className='mb-1 h-5 w-5 text-neutral-400' />
            <p className='text-sm font-semibold text-neutral-800'>
              {setrimStatus === 'missing'
                ? 'Tidak ada pengiriman dengan Setrim yang belum diunggah.'
                : 'Tidak ada data pengiriman.'}
            </p>
            {(debouncedSearch || clientId || month !== 'all' || year !== 'all') && (
              <p className='text-xs text-neutral-500'>Ubah kata kunci atau filter untuk melihat hasil lain.</p>
            )}
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <table className='w-full border-collapse text-left text-xs [&_td]:px-3 [&_td]:py-2 [&_th]:h-9 [&_th]:whitespace-nowrap [&_th]:px-3'>
              <thead>
                <tr className='border-b border-neutral-100 bg-neutral-50/60 text-[11px] font-bold uppercase tracking-wider text-neutral-500'>
                  <th className='w-10 text-center'>
                    <Checkbox
                      checked={
                        isAllSelected
                          ? true
                          : isSomeSelected
                          ? 'indeterminate'
                          : false
                      }
                      onCheckedChange={(checked) => handleSelectAll(!!checked)}
                      aria-label='Pilih semua pengiriman'
                    />
                  </th>
                  <th
                    aria-sort={
                      tanggalSortOrder === 'asc'
                        ? 'ascending'
                        : tanggalSortOrder === 'desc'
                        ? 'descending'
                        : 'none'
                    }
                  >
                    <button
                      type='button'
                      onClick={handleToggleTanggalSort}
                      className={cn(
                        'inline-flex items-center gap-1.5 uppercase tracking-wider transition-colors hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500',
                        tanggalSortOrder && 'text-orange-700'
                      )}
                      title={
                        tanggalSortOrder === 'desc'
                          ? 'Urutkan tanggal: terlama ke terbaru'
                          : tanggalSortOrder === 'asc'
                          ? 'Reset urutan tanggal'
                          : 'Urutkan tanggal: terbaru ke terlama'
                      }
                    >
                      <span>Tanggal</span>
                      {tanggalSortOrder === 'desc' ? (
                        <ArrowDown className='h-3.5 w-3.5' aria-hidden='true' />
                      ) : tanggalSortOrder === 'asc' ? (
                        <ArrowUp className='h-3.5 w-3.5' aria-hidden='true' />
                      ) : (
                        <ArrowUpDown className='h-3.5 w-3.5 opacity-60' aria-hidden='true' />
                      )}
                    </button>
                  </th>
                  <th>Client</th>
                  <th>Surat Jalan</th>
                  <th>Supir & Kendaraan</th>
                  <th>Setrim</th>
                  <th>Setting (Pemasangan)</th>
                  <th>Dibuat Oleh</th>
                  <th className='text-center'>Aksi</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-neutral-100'>
                {shipmentsData.data.map((item) => (
                  <tr
                    key={item.id}
                    className={cn(
                      'hover:bg-neutral-50/50 transition-colors',
                      selectedIds.includes(item.id) && 'bg-orange-50/50 hover:bg-orange-50'
                    )}
                  >
                    {/* Checkbox */}
                    <td className='text-center'>
                      <Checkbox
                        checked={selectedIds.includes(item.id)}
                        onCheckedChange={() => handleToggleRow(item.id)}
                        aria-label={`Pilih pengiriman ${item.id}`}
                      />
                    </td>
                    {/* Tanggal */}
                    <td className='whitespace-nowrap font-medium text-neutral-700'>
                      <div className='flex items-center gap-2'>
                        <Calendar className='h-4 w-4 text-neutral-400 shrink-0' />
                        {format(new Date(item.tanggal), 'dd MMM yyyy')}
                      </div>
                    </td>

                    {/* Client */}
                    <td className='whitespace-nowrap'>
                      <div className='flex items-center gap-2 text-neutral-700'>
                        <Building2 className='h-4 w-4 text-neutral-400 shrink-0' />
                        <span className='truncate max-w-[180px]'>
                          {item.client?.name || 'Unknown Client'}
                        </span>
                      </div>
                    </td>

                    {/* No Surat Jalan */}
                    <td className='font-semibold text-neutral-900 whitespace-nowrap'>
                      {(item?.surat_jalan && (
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-5 w-5 text-blue-600'
                          asChild
                        >
                          <a
                            href={`${(
                              process.env.NEXT_PUBLIC_API_URL ||
                              'http://localhost:8000'
                            ).replace('/api', '')}/storage/${item.surat_jalan}`}
                            target='_blank'
                            rel='noopener noreferrer'
                          >
                            <Eye className='h-3 w-3' />
                          </a>
                        </Button>
                      )) ||
                        '-'}
                    </td>

                    {/* Supir & Kendaraan */}
                    <td>
                      <div className='space-y-0.5 text-neutral-700 text-xs'>
                        {item.supir && (
                          <div className='flex items-center gap-1.5'>
                            <User className='h-3 w-3 text-neutral-400 shrink-0' />
                            <span>{item.supir}</span>
                          </div>
                        )}
                        {item.no_kendaraan && (
                          <div className='flex items-center gap-1.5'>
                            <Truck className='h-3 w-3 text-neutral-400 shrink-0' />
                            <span>{item.no_kendaraan}</span>
                          </div>
                        )}
                        {!item.supir && !item.no_kendaraan && (
                          <span className='text-neutral-400'>-</span>
                        )}
                      </div>
                    </td>

                    {/* Setrim */}
                    <td className='whitespace-nowrap text-neutral-700 truncate max-w-[120px]'>
                      {item.setrim?.trim() ? (
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-5 w-5 text-blue-600'
                          asChild
                        >
                          <a
                            href={`${(
                              process.env.NEXT_PUBLIC_API_URL ||
                              'http://localhost:8000'
                            ).replace('/api', '')}/storage/${item.setrim}`}
                            target='_blank'
                            rel='noopener noreferrer'
                            aria-label='Lihat file Setrim'
                          >
                            <Eye className='h-3 w-3' />
                          </a>
                        </Button>
                      ) : (
                        <span className='rounded bg-orange-50 px-1.5 py-0.5 text-orange-800'>
                          Belum diunggah
                        </span>
                      )}
                    </td>

                    {/* Setting */}
                    <td>
                      <div className='space-y-1 text-xs text-neutral-700'>
                        {item.koor_setting && (
                          <div>
                            <span className='text-neutral-400'>Koor:</span>{' '}
                            {item.koor_setting}
                          </div>
                        )}
                        {(item.tanggal_mulai_setting ||
                          item.tanggal_selesai_setting) && (
                          <div className='text-neutral-500 font-mono'>
                            {item.tanggal_mulai_setting
                              ? format(
                                  new Date(item.tanggal_mulai_setting),
                                  'dd/MM/yy'
                                )
                              : '?'}{' '}
                            -{' '}
                            {item.tanggal_selesai_setting
                              ? format(
                                  new Date(item.tanggal_selesai_setting),
                                  'dd/MM/yy'
                                )
                              : '?'}
                          </div>
                        )}
                        {!item.koor_setting &&
                          !item.tanggal_mulai_setting &&
                          !item.tanggal_selesai_setting && (
                            <span className='text-neutral-400'>-</span>
                          )}
                      </div>
                    </td>

                    {/* Dibuat Oleh */}
                    <td className='whitespace-nowrap text-neutral-700'>
                      <div className='flex items-center gap-2'>
                        <User className='h-4 w-4 text-neutral-400 shrink-0' />
                        <span className='truncate max-w-[150px] font-medium'>
                          {item.user?.name || '-'}
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td>
                      <div className='flex items-center justify-center gap-1.5'>
                        {/* Print */}
                        <Button
                          variant='ghost'
                          size='icon'
                          onClick={() => handlePrint(item.id)}
                          className='h-8 w-8 text-neutral-500 hover:text-primary hover:bg-neutral-100'
                          title='Cetak Surat Jalan'
                        >
                          <Printer className='h-4 w-4' />
                        </Button>

                        {/* Edit */}
                        <Button
                          variant='ghost'
                          size='icon'
                          onClick={() => handleEdit(item)}
                          className='h-8 w-8 text-neutral-500 hover:text-amber-600 hover:bg-neutral-100'
                          title='Edit Pengiriman'
                        >
                          <Pencil className='h-4 w-4' />
                        </Button>

                        {/* Delete */}
                        <Button
                          variant='ghost'
                          size='icon'
                          onClick={() => handleDeleteClick(item.id)}
                          className='h-8 w-8 text-neutral-500 hover:text-red-600 hover:bg-neutral-100'
                          title='Hapus'
                        >
                          <Trash className='h-4 w-4' />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {shipmentsData && shipmentsData.total > 0 && (
          <div className='flex flex-col items-start justify-between gap-3 border-t border-neutral-100 bg-neutral-50/30 px-4 py-2.5 text-xs text-neutral-500 sm:flex-row sm:items-center'>
            <p>
              Menampilkan{' '}
              <span className='font-semibold text-neutral-800'>
                {shipmentsData.data.length ? (shipmentsData.current_page - 1) * perPage + 1 : 0}
                {' – '}
                {shipmentsData.data.length ? (shipmentsData.current_page - 1) * perPage + shipmentsData.data.length : 0}
              </span>{' '}
              dari <span className='font-semibold text-neutral-800'>{shipmentsData.total}</span> data
            </p>
            <div className='flex flex-wrap items-center gap-2'>
              <div className='flex items-center gap-1.5'>
                <span>Baris</span>
                <Select
                  value={String(perPage)}
                  onValueChange={(value) => {
                    setPerPage(Number(value));
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label='Baris per halaman' size='sm' className='h-7 w-[70px] border-neutral-200 bg-white text-xs'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='10'>10</SelectItem>
                    <SelectItem value='50'>50</SelectItem>
                    <SelectItem value='100'>100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant='outline'
                size='sm'
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1}
                className='h-7 gap-1 border-neutral-200 bg-white px-2 text-xs'
              >
                <ChevronLeft className='h-3 w-3' />
                Sebelumnya
              </Button>
              <span className='font-medium text-neutral-700'>
                Hal. {shipmentsData.current_page} / {shipmentsData.last_page}
              </span>
              <Button
                variant='outline'
                size='sm'
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, shipmentsData.last_page))
                }
                disabled={page === shipmentsData.last_page}
                className='h-7 gap-1 border-neutral-200 bg-white px-2 text-xs'
              >
                Berikutnya
                <ChevronRight className='h-3 w-3' />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Form Dialog */}
      <PengirimanFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        pengiriman={selectedPengiriman}
      />

      {/* Delete Confirmation Alert */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apakah Anda sangat yakin?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Menghapus data pengiriman ini
              juga akan menghapus seluruh data item detail yang terkait.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className='bg-red-600 hover:bg-red-700 text-white'
            >
              Hapus Data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
