'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
  Palette,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  Building2,
  Hospital,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ChevronsUpDown,
  Check,
  MapPin,
  Layers,
  X,
} from 'lucide-react';

import { useAuthStore } from '@/lib/auth-store';
import { isHerminaPusatUser, isDirekturRegionalUser } from '@/lib/get-user-role';
import { ClientService } from '@/features/dashboard/services/client-service';
import { RegionalHerminaService } from '@/features/regional-hermina/services/regional-hermina-service';
import {
  ClientOrderDesainService,
  ExternalOrderDesainListParams,
} from '@/features/dashboard/services/client-order-desain-service';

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
import { cn } from '@/lib/utils';

export default function ExternalOrderDesainPage() {
  const { user } = useAuthStore();

  const userRoles = [
    user?.role,
    ...(user?.roles_list || []),
    ...(user?.roles?.map((r: any) => (typeof r === 'string' ? r : r.name)) || []),
  ].filter(Boolean) as string[];

  const isHerminaPusat =
    isHerminaPusatUser(user) ||
    userRoles.some((r) => r?.toLowerCase().includes('hermina pusat')) ||
    user?.role_id === 19;

  const isDirekturRegional =
    isDirekturRegionalUser(user) ||
    userRoles.some((r) => r?.toLowerCase().includes('direktur regional')) ||
    user?.role_id === 23;

  const isMultiClientViewer = isHerminaPusat || isDirekturRegional;

  // Filters & Pagination
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [herminaTab, setHerminaTab] = React.useState<'all' | '1' | '2'>('all');
  const [selectedClientId, setSelectedClientId] = React.useState<string>('all');
  const [isClientPopoverOpen, setIsClientPopoverOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Regional scope for Direktur Regional
  const userRegionalId =
    user?.regional_hermina_id || (user?.regional_hermina ? user.regional_hermina.id : null);

  const { data: regionalList = [] } = useQuery({
    queryKey: ['all-regional-hermina'],
    queryFn: () => RegionalHerminaService.getRegionalHermina(),
    enabled: isDirekturRegional,
  });

  const activeRegionalObj = React.useMemo(() => {
    if (!isDirekturRegional || !userRegionalId) return null;
    return regionalList.find((r) => r.id === Number(userRegionalId)) || user?.regional_hermina || null;
  }, [isDirekturRegional, userRegionalId, regionalList, user]);

  // Branch lists for Multi-client viewers
  const { data: herminaClients = [] } = useQuery({
    queryKey: ['hermina-clients', isDirekturRegional ? userRegionalId : 'all'],
    queryFn: () =>
      ClientService.getHerminaClients(isDirekturRegional ? (userRegionalId || undefined) : undefined),
    enabled: isMultiClientViewer,
  });

  const { data: managedClients = [] } = useQuery({
    queryKey: ['managed-hermina-clients', isDirekturRegional ? userRegionalId : 'all'],
    queryFn: () =>
      ClientService.getManagedByHerminaClients(
        isDirekturRegional ? (userRegionalId || undefined) : undefined
      ),
    enabled: isMultiClientViewer,
  });

  const availableClients = React.useMemo(() => {
    const list =
      herminaTab === '1'
        ? herminaClients
        : herminaTab === '2'
        ? managedClients
        : [...herminaClients, ...managedClients];

    const filtered =
      isDirekturRegional && userRegionalId
        ? list.filter((c) => c.regional_hermina_id === Number(userRegionalId))
        : list;

    return filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [herminaTab, herminaClients, managedClients, isDirekturRegional, userRegionalId]);

  const selectedClientObj = React.useMemo(
    () => availableClients.find((c) => String(c.id) === selectedClientId) || null,
    [availableClients, selectedClientId]
  );

  // Scope params shared between list & stats
  const scopeParams = {
    hermina: isMultiClientViewer && herminaTab !== 'all' ? herminaTab : undefined,
    client_id: isMultiClientViewer && selectedClientId !== 'all' ? selectedClientId : undefined,
    regional_hermina_id: isDirekturRegional && userRegionalId ? userRegionalId : undefined,
  };

  const listParams: ExternalOrderDesainListParams = {
    page,
    per_page: 15,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    ...scopeParams,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['external-order-desain-list', listParams],
    queryFn: () => ClientOrderDesainService.getList(listParams),
  });

  const { data: stats } = useQuery({
    queryKey: ['external-order-desain-stats', scopeParams],
    queryFn: () => ClientOrderDesainService.getStats(scopeParams),
  });

  const orders = data?.data || [];
  const meta = {
    current_page: data?.current_page || 1,
    last_page: data?.last_page || 1,
    total: data?.total || 0,
    from: data?.from || 0,
    to: data?.to || 0,
  };

  const handleStatusCardClick = (status: string) => {
    setStatusFilter((prev) => (prev === status ? 'all' : status));
    setPage(1);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-neutral-200">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
              <Palette className="h-6 w-6 text-orange-600" />
              Order Desain
            </h1>
            {isHerminaPusat && (
              <Badge className="bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
                Hermina Pusat
              </Badge>
            )}
            {isDirekturRegional && (
              <Badge className="bg-blue-600 text-white font-semibold hover:bg-blue-700 inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Regional {activeRegionalObj ? activeRegionalObj.angka_romawi || activeRegionalObj.regional : ''}
              </Badge>
            )}
          </div>
          <p className="text-sm text-neutral-500">
            {isHerminaPusat
              ? 'Pantau seluruh antrean order desain dan riwayat progres desain cabang RS Hermina secara terpusat.'
              : isDirekturRegional
              ? 'Pantau order desain dan riwayat progres desain cabang RS Hermina di regional Anda.'
              : 'Pantau status order desain dan riwayat progres pengerjaan desain untuk projek Anda.'}
          </p>
        </div>

        {/* Category Switcher for Hermina Pusat */}
        {isHerminaPusat && (
          <div className="inline-flex items-center p-1 bg-neutral-100/90 rounded-xl border border-neutral-200/80 gap-1 self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                setHerminaTab('all');
                setSelectedClientId('all');
                setPage(1);
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                herminaTab === 'all'
                  ? 'bg-white text-orange-700 shadow-sm border border-neutral-200/60'
                  : 'text-neutral-500 hover:text-neutral-900'
              )}
            >
              Semua Hermina
            </button>
            <button
              type="button"
              onClick={() => {
                setHerminaTab('1');
                setSelectedClientId('all');
                setPage(1);
              }}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                herminaTab === '1'
                  ? 'bg-white text-emerald-700 shadow-sm border border-neutral-200/60'
                  : 'text-neutral-500 hover:text-neutral-900'
              )}
            >
              <Hospital className="h-3.5 w-3.5" />
              Cabang Hermina
            </button>
            <button
              type="button"
              onClick={() => {
                setHerminaTab('2');
                setSelectedClientId('all');
                setPage(1);
              }}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                herminaTab === '2'
                  ? 'bg-white text-indigo-700 shadow-sm border border-neutral-200/60'
                  : 'text-neutral-500 hover:text-neutral-900'
              )}
            >
              <Building2 className="h-3.5 w-3.5" />
              Managed
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card
          onClick={() => handleStatusCardClick('all')}
          className={cn(
            'border-neutral-200 shadow-sm bg-white cursor-pointer transition-all hover:shadow-md',
            statusFilter === 'all' && 'ring-1 ring-orange-400 border-orange-300'
          )}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                Total Order Desain
              </p>
              <p className="text-2xl font-bold text-neutral-900 mt-0.5">{stats?.total ?? 0}</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600">
              <Palette className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => handleStatusCardClick('Pending')}
          className={cn(
            'border-neutral-200 shadow-sm bg-white cursor-pointer transition-all hover:shadow-md',
            statusFilter === 'Pending' && 'ring-1 ring-amber-400 border-amber-300'
          )}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Pending</p>
              <p className="text-2xl font-bold text-amber-700 mt-0.5">{stats?.pending ?? 0}</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => handleStatusCardClick('Diproses')}
          className={cn(
            'border-neutral-200 shadow-sm bg-white cursor-pointer transition-all hover:shadow-md',
            statusFilter === 'Diproses' && 'ring-1 ring-blue-400 border-blue-300'
          )}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">
                Sedang Diproses
              </p>
              <p className="text-2xl font-bold text-blue-700 mt-0.5">{stats?.diproses ?? 0}</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
              <Layers className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => handleStatusCardClick('Selesai')}
          className={cn(
            'border-neutral-200 shadow-sm bg-white cursor-pointer transition-all hover:shadow-md',
            statusFilter === 'Selesai' && 'ring-1 ring-emerald-400 border-emerald-300'
          )}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                Selesai (ACC)
              </p>
              <p className="text-2xl font-bold text-emerald-700 mt-0.5">{stats?.selesai ?? 0}</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table Card */}
      <Card className="border-neutral-200 shadow-sm bg-white overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <Input
              placeholder="Cari nomor order, nama project, atau cabang RS..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 h-9 text-xs border-neutral-200 focus-visible:ring-orange-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Cabang RS (Multi-client viewer only) */}
          {isMultiClientViewer && (
            <Popover open={isClientPopoverOpen} onOpenChange={setIsClientPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={isClientPopoverOpen}
                  className="w-full sm:w-[240px] justify-between h-9 text-xs font-normal border-neutral-200"
                >
                  <span className="truncate">
                    {selectedClientObj ? selectedClientObj.name : 'Semua Cabang RS'}
                  </span>
                  <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[260px] p-0" align="end">
                <Command>
                  <CommandInput placeholder="Cari cabang RS..." className="h-9 text-xs" />
                  <CommandList>
                    <CommandEmpty className="text-xs py-3 text-center text-neutral-400">
                      Cabang tidak ditemukan.
                    </CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="semua cabang rs"
                        onSelect={() => {
                          setSelectedClientId('all');
                          setPage(1);
                          setIsClientPopoverOpen(false);
                        }}
                        className="text-xs cursor-pointer"
                      >
                        <Check
                          className={cn(
                            'mr-2 h-3.5 w-3.5',
                            selectedClientId === 'all' ? 'opacity-100' : 'opacity-0'
                          )}
                        />
                        Semua Cabang RS
                      </CommandItem>
                      {availableClients.map((client) => (
                        <CommandItem
                          key={client.id}
                          value={`${client.name} ${client.kode || ''}`}
                          onSelect={() => {
                            setSelectedClientId(String(client.id));
                            setPage(1);
                            setIsClientPopoverOpen(false);
                          }}
                          className="text-xs cursor-pointer"
                        >
                          <Check
                            className={cn(
                              'mr-2 h-3.5 w-3.5',
                              selectedClientId === String(client.id) ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          <span className="truncate">{client.name}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}

          {/* Filter Status */}
          <div className="w-full sm:w-[155px] shrink-0">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs border-neutral-200">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Diproses">Diproses</SelectItem>
                <SelectItem value="Selesai">Selesai (ACC)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-neutral-50/80">
              <TableRow className="border-b border-neutral-200">
                <TableHead className="w-[50px] text-center font-bold text-neutral-700 text-xs">
                  No
                </TableHead>
                {isMultiClientViewer && (
                  <TableHead className="min-w-[170px] font-bold text-neutral-700 text-xs">
                    Cabang RS
                  </TableHead>
                )}
                <TableHead className="min-w-[200px] font-bold text-neutral-700 text-xs">
                  Nama Project
                </TableHead>
                <TableHead className="min-w-[120px] font-bold text-neutral-700 text-xs">
                  Tanggal Order
                </TableHead>
                <TableHead className="min-w-[125px] font-bold text-neutral-700 text-xs">
                  Target Selesai
                </TableHead>
                <TableHead className="min-w-[140px] font-bold text-neutral-700 text-xs text-center">
                  Status
                </TableHead>
                <TableHead className="w-[130px] font-bold text-neutral-700 text-xs text-center">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={isMultiClientViewer ? 7 : 6} className="h-44 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-neutral-500">
                      <RefreshCw className="h-6 w-6 animate-spin text-orange-600" />
                      <p className="text-sm">Memuat daftar order desain...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isMultiClientViewer ? 7 : 6} className="h-44 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-neutral-500">
                      <Palette className="h-8 w-8 text-neutral-300" />
                      <p className="text-sm font-medium text-neutral-600">
                        Belum ada data order desain
                      </p>
                      <p className="text-xs text-neutral-400">
                        Order desain yang sedang atau telah diproses akan ditampilkan di sini.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((item, idx) => {
                  const parentProject = item.parent_project;
                  const client = parentProject?.client;
                  const latestProgres = item.latest_progres;
                  const rowNumber = (meta.current_page - 1) * 15 + idx + 1;

                  return (
                    <TableRow
                      key={item.id}
                      className="border-b border-neutral-100 hover:bg-orange-50/20 transition-colors"
                    >
                      <TableCell className="text-center text-xs text-neutral-500 font-medium">
                        {rowNumber}
                      </TableCell>

                      {/* Cabang RS */}
                      {isMultiClientViewer && (
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-xs text-neutral-700">
                            <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                            <span className="font-medium truncate max-w-[180px]" title={client?.name || ''}>
                              {client?.name || '-'}
                            </span>
                          </div>
                        </TableCell>
                      )}

                      {/* Nama Project */}
                      <TableCell>
                        <Link
                          href={`/dashboard/external/order-desain/${item.id}`}
                          className="font-semibold text-xs text-neutral-900 hover:text-orange-600 hover:underline block line-clamp-1"
                        >
                          {parentProject?.nama || '-'}
                        </Link>
                        {typeof item.progres_count === 'number' && item.progres_count > 0 && (
                          <span className="text-[11px] text-neutral-400">
                            {item.progres_count} riwayat progres
                            {item.projects_count ? ` • ${item.projects_count} sub-projek` : ''}
                          </span>
                        )}
                      </TableCell>

                      {/* Tanggal Order */}
                      <TableCell className="text-xs text-neutral-600 whitespace-nowrap">
                        {item.tanggal_order
                          ? format(new Date(item.tanggal_order), 'dd MMM yyyy', { locale: localeId })
                          : item.created_at
                          ? format(new Date(item.created_at), 'dd MMM yyyy', { locale: localeId })
                          : '-'}
                      </TableCell>

                      {/* Target Selesai */}
                      <TableCell className="text-xs text-neutral-700 font-medium whitespace-nowrap">
                        {item.target_selesai ? (
                          format(new Date(item.target_selesai), 'dd MMM yyyy', { locale: localeId })
                        ) : (
                          <span className="text-neutral-400 italic font-normal">-</span>
                        )}
                      </TableCell>

                      {/* Status Gabungan */}
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-0.5">
                          {item.status === 'Selesai' ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold whitespace-nowrap">
                              Selesai (ACC)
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
                          {item.status !== 'Selesai' && latestProgres?.status_approval === 'review' && (
                            <span className="text-[10px] text-amber-600 font-medium">
                              Sedang di Review
                            </span>
                          )}
                          {item.status !== 'Selesai' && latestProgres?.status_approval === 'revisi' && (
                            <span className="text-[10px] text-rose-600 font-medium">
                              Menunggu Revisi
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Aksi */}
                      <TableCell className="text-center">
                        <Link href={`/dashboard/external/order-desain/${item.id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-[11px] px-2.5 border-orange-200 text-orange-700 hover:bg-orange-50 hover:text-orange-800"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Lihat Histori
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

        {/* Pagination */}
        {meta.total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-neutral-200 text-xs text-neutral-600">
            <div>
              Menampilkan <span className="font-semibold text-neutral-900">{meta.from}</span> -{' '}
              <span className="font-semibold text-neutral-900">{meta.to}</span> dari{' '}
              <span className="font-semibold text-neutral-900">{meta.total}</span> data
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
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
                className="h-8 px-2.5 text-xs"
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
    </div>
  );
}
