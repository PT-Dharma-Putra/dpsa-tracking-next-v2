'use client';

import * as React from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  useQuery,
  useMutation,
  useInfiniteQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  MoreHorizontal,
  Loader2,
  Check,
  ChevronsUpDown,
  ArrowUpDown,
  ArrowDown,
  ArrowUp,
  Truck,
  CalendarDays,
  Eye,
  FileText,
  CheckCircle2,
  Activity,
  Clock,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  Zap,
  Briefcase,
  Image as ImageIcon,
  FileEdit,
  Package,
  Hammer,
  ExternalLink,
  Users,
  FileSpreadsheet,
  MapPin,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { format, differenceInDays, startOfDay } from 'date-fns';
import * as XLSX from 'xlsx-js-style';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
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
import { toast } from 'sonner';

import { Checkbox } from '@/components/ui/checkbox';
import {
  projectV2Service,
  ProjectV2,
} from '@/features/projects/services/project-v2-service';
import { ClientService } from '@/features/clients/services/client-service';
import { PengirimanService } from '@/features/pengiriman/services/pengiriman-service';
import { ProjectFormDialog } from './project-form-dialog';
import { ScheduleDeliveryDialog } from './schedule-delivery-dialog';
import { DeadlineDialog } from './deadline-dialog';
import { SetTeamDialog } from './set-team-dialog';
import { SiteReadinessViewDialog } from './site-readiness-view-dialog';
import { JadwalPengirimanViewDialog } from './jadwal-pengiriman-view-dialog';
import { CatatanKeterlambatanDialog } from './catatan-keterlambatan-dialog';
import { CatatanProjectDialog } from './catatan-project-dialog';
import { MonthlyPerformanceDialog } from './monthly-performance-dialog';
const formatRupiah = (value: string | number) => {
  if (value === null || value === undefined || value === '') return '';

  if (typeof value === 'number') {
    const rounded = Math.round(value);
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(rounded);
  }

  if (/^-?\d+(\.\d+)?$/.test(value)) {
    const num = parseFloat(value);
    if (!isNaN(num)) {
      const rounded = Math.round(num);
      return 'Rp ' + new Intl.NumberFormat('id-ID').format(rounded);
    }
  }

  const numberString = value.toString().replace(/[^,\d]/g, '');
  const split = numberString.split(',');
  const sisa = split[0].length % 3;
  let rupiah = split[0].substr(0, sisa);
  const ribuan = split[0].substr(sisa).match(/\d{3}/gi);

  if (ribuan) {
    const separator = sisa ? '.' : '';
    rupiah += separator + ribuan.join('.');
  }

  rupiah = split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
  return 'Rp ' + rupiah;
};

export function ProjectsV2Table({
  showSPD = false,
  showPerencanaan = false,
  showPengirimanV2 = false,
  showProduksi = false,
  showPurchasing = false,
  onlyShowDetail = false,
  showEngineer = false,
  showPiutang = false,
  showQC = false,
  showAllDashboard = false,
  showMarketingFilter = false,
}: {
  showSPD?: boolean;
  showPerencanaan?: boolean;
  showPengirimanV2?: boolean;
  showProduksi?: boolean;
  showPurchasing?: boolean;
  onlyShowDetail?: boolean;
  showEngineer?: boolean;
  showPiutang?: boolean;
  showQC?: boolean;
  showAllDashboard?: boolean;
  showMarketingFilter?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(() => Number(searchParams.get('page')) || 1);
  const parsePerPage = (val: string | null) => {
    const parsed = Number(val);
    return parsed === 10 || parsed === 50 || parsed === 100 ? parsed : 10;
  };
  const [perPage, setPerPage] = React.useState(() =>
    parsePerPage(searchParams.get('per_page'))
  );

  React.useEffect(() => {
    const urlPage = Number(searchParams.get('page')) || 1;
    if (urlPage !== page) {
      setPage(urlPage);
    }
  }, [searchParams]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    const params = new URLSearchParams(searchParams.toString());
    if (newPage > 1) {
      params.set('page', newPage.toString());
    } else {
      params.delete('page');
    }
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handlePerPageChange = (newPerPage: number) => {
    setPerPage(newPerPage);
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (newPerPage !== 10) {
      params.set('per_page', newPerPage.toString());
    } else {
      params.delete('per_page');
    }
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const [search, setSearch] = React.useState(searchParams.get('search') || '');
  const [searchInput, setSearchInput] = React.useState(searchParams.get('search') || '');
  const [clientId, setClientId] = React.useState<string>(
    searchParams.get('client_id') || 'all'
  );
  const [marketingId, setMarketingId] = React.useState<string>(
    searchParams.get('marketing_id') || 'all'
  );
  const [sortBy, setSortBy] = React.useState<string>(searchParams.get('sort_by') || 'created_at');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>((searchParams.get('sort_order') as 'asc' | 'desc') || 'desc');
  const [selectedDivisi, setSelectedDivisi] = React.useState<string>(
    searchParams.get('divisi_id') || 'all'
  );
  const [selectedPenerimaSpk, setSelectedPenerimaSpk] = React.useState<string>(
    searchParams.get('penerima_spk_id') || 'all'
  );
  const [selectedMonth, setSelectedMonth] = React.useState<string>(
    searchParams.get('month') || 'all'
  );
  const [selectedYear, setSelectedYear] = React.useState<string>(
    searchParams.get('year') || 'all'
  );

  const handleFilterParamChange = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'all') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSortChange = (column: string) => {
    const currentSort = searchParams.get('sort_by') || 'created_at';
    const currentOrder = searchParams.get('sort_order') || 'desc';
    let newOrder = 'asc';
    if (currentSort === column) {
      newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort_by', column);
    params.set('sort_order', newOrder);
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const urlSearch = searchParams.get('search') || '';
    if (searchInput !== urlSearch) {
      const params = new URLSearchParams(searchParams.toString());
      if (searchInput) {
        params.set('search', searchInput);
      } else {
        params.delete('search');
      }
      params.delete('page');
      setSearch(searchInput);
      setPage(1);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  };

  React.useEffect(() => {
    const urlPage = Number(searchParams.get('page')) || 1;
    const urlPerPage = parsePerPage(searchParams.get('per_page'));
    const urlSortBy = searchParams.get('sort_by') || 'created_at';
    const urlSortOrder = (searchParams.get('sort_order') as 'asc' | 'desc') || 'desc';
    const urlSearch = searchParams.get('search') || '';
    const urlClientId = searchParams.get('client_id') || 'all';
    const urlMarketingId = searchParams.get('marketing_id') || 'all';
    const urlDivisiId = searchParams.get('divisi_id') || 'all';
    const urlPenerimaSpkId = searchParams.get('penerima_spk_id') || 'all';
    const urlMonth = searchParams.get('month') || 'all';
    const urlYear = searchParams.get('year') || 'all';
    const urlDashboardFilter = (searchParams.get('dashboard_filter') as any) || null;
    const urlPengirimanStatus =
      (searchParams.get('pengiriman_status') as 'completed' | 'not_completed') ||
      null;
    const urlPenagihanStatus =
      (searchParams.get('penagihan_status') as 'belum' | 'kurang_100' | '100') ||
      null;
    const urlBastStatus =
      (searchParams.get('bast_status') as
        | 'uploaded'
        | 'pending'
        | 'tanpa_bast') || null;

    setPage(urlPage);
    setPerPage(urlPerPage);
    setSortBy(urlSortBy);
    setSortOrder(urlSortOrder);
    setSearch(urlSearch);
    setSearchInput(urlSearch);
    setClientId(urlClientId);
    setMarketingId(urlMarketingId);
    setSelectedDivisi(urlDivisiId);
    setSelectedPenerimaSpk(urlPenerimaSpkId);
    setSelectedMonth(urlMonth);
    setSelectedYear(urlYear);
    setDashboardFilter(urlDashboardFilter);
    setPengirimanStatusFilter(urlPengirimanStatus);
    setPenagihanStatusFilter(urlPenagihanStatus);
    setBastStatusFilter(urlBastStatus);
  }, [searchParams]);

  const [poDivisiFilter, setPoDivisiFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(null);
  const [spkFilterActive, setSpkFilterActive] = React.useState(false);
  const [gambarKerjaFilter, setGambarKerjaFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(null);
  const [dokubahFilter, setDokubahFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(null);
  const [stokMaterialFilter, setStokMaterialFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(null);
  const [produksiFilter, setProduksiFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(null);
  const [pengirimanStatusFilter, setPengirimanStatusFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(
    (searchParams.get('pengiriman_status') as 'completed' | 'not_completed') ||
      null
  );
  const [penagihanStatusFilter, setPenagihanStatusFilter] = React.useState<
    'belum' | 'kurang_100' | '100' | null
  >(
    (searchParams.get('penagihan_status') as 'belum' | 'kurang_100' | '100') ||
      null
  );
  const [bastStatusFilter, setBastStatusFilter] = React.useState<
    'uploaded' | 'pending' | 'tanpa_bast' | null
  >(
    (searchParams.get('bast_status') as
      | 'uploaded'
      | 'pending'
      | 'tanpa_bast') || null
  );
  const [qcStatusFilter, setQcStatusFilter] = React.useState<
    'completed' | 'not_completed' | null
  >(null);
  const [orderStatusFilter, setOrderStatusFilter] = React.useState<
    'has_order' | 'tanpa_gambar' | 'sudah_diorder' | 'belum_diorder' | null
  >(null);
  const [dashboardFilter, setDashboardFilter] = React.useState<
    | 'spk'
    | 'sph'
    | 'sph_only'
    | 'belum_sph_spk'
    | 'selesai'
    | 'produksi_selesai'
    | 'on_progress'
    | 'produksi_on_progress'
    | 'belum_produksi'
    | 'deadline_dekat'
    | 'overdue'
    | 'overdue_produksi'
    | 'urgent'
    | 'po_supplier'
    | 'pakai_desain'
    | 'tepat_waktu'
    | 'terlambat'
    | null
  >(searchParams.get('dashboard_filter') as any || null);

  const handleDashboardFilterClick = (
    filter:
      | 'spk'
      | 'sph'
      | 'sph_only'
      | 'belum_sph_spk'
      | 'selesai'
      | 'produksi_selesai'
      | 'on_progress'
      | 'produksi_on_progress'
      | 'belum_produksi'
      | 'deadline_dekat'
      | 'overdue'
      | 'overdue_produksi'
      | 'urgent'
      | 'po_supplier'
      | 'pakai_desain'
      | 'tepat_waktu'
      | 'terlambat'
      | null
  ) => {
    let newFilter = filter;
    if (filter === null) {
      newFilter = null;
    } else {
      newFilter = dashboardFilter === filter ? null : filter;
    }
    
    setDashboardFilter(newFilter);
    
    const params = new URLSearchParams(searchParams.toString());
    if (newFilter) {
      params.set('dashboard_filter', newFilter);
    } else {
      params.delete('dashboard_filter');
    }
    params.delete('pengiriman_status');
    params.delete('penagihan_status');
    params.delete('bast_status');
    params.delete('page');
    // ensure page is reset in url if we had it, but we aren't managing page in url yet, just to be safe
    router.push(`${pathname}?${params.toString()}`, { scroll: false });

    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setBastStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setPage(1);
  };

  const handleFilterClick = (filterType: 'spk') => {
    setSpkFilterActive(!spkFilterActive);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handlePoDivisiFilterClick = (type: 'completed' | 'not_completed') => {
    setPoDivisiFilter(poDivisiFilter === type ? null : type);
    setSpkFilterActive(false);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleGambarKerjaFilterClick = (
    type: 'completed' | 'not_completed'
  ) => {
    setGambarKerjaFilter(gambarKerjaFilter === type ? null : type);
    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleDokubahFilterClick = (type: 'completed' | 'not_completed') => {
    setDokubahFilter(dokubahFilter === type ? null : type);
    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleStokMaterialFilterClick = (
    type: 'completed' | 'not_completed'
  ) => {
    setStokMaterialFilter(stokMaterialFilter === type ? null : type);
    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleProduksiFilterClick = (type: 'completed' | 'not_completed') => {
    setProduksiFilter(produksiFilter === type ? null : type);
    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleQcStatusFilterClick = (type: 'completed' | 'not_completed') => {
    setQcStatusFilter(qcStatusFilter === type ? null : type);
    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handlePengirimanStatusFilterClick = (
    type: 'completed' | 'not_completed'
  ) => {
    const newFilter = pengirimanStatusFilter === type ? null : type;
    setPengirimanStatusFilter(newFilter);

    const params = new URLSearchParams(searchParams.toString());
    if (newFilter) {
      params.set('pengiriman_status', newFilter);
    } else {
      params.delete('pengiriman_status');
    }
    params.delete('dashboard_filter');
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });

    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handlePenagihanStatusFilterClick = (
    type: 'belum' | 'kurang_100' | '100'
  ) => {
    const newFilter = penagihanStatusFilter === type ? null : type;
    setPenagihanStatusFilter(newFilter);

    const params = new URLSearchParams(searchParams.toString());
    if (newFilter) {
      params.set('penagihan_status', newFilter);
    } else {
      params.delete('penagihan_status');
    }
    params.delete('dashboard_filter');
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });

    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleBastStatusFilterClick = (
    type: 'uploaded' | 'pending' | 'tanpa_bast'
  ) => {
    const newFilter = bastStatusFilter === type ? null : type;
    setBastStatusFilter(newFilter);

    const params = new URLSearchParams(searchParams.toString());
    if (newFilter) {
      params.set('bast_status', newFilter);
    } else {
      params.delete('bast_status');
    }
    params.delete('dashboard_filter');
    params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });

    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setQcStatusFilter(null);
    setOrderStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const handleOrderStatusFilterClick = (
    type: 'has_order' | 'tanpa_gambar' | 'sudah_diorder' | 'belum_diorder'
  ) => {
    setOrderStatusFilter(orderStatusFilter === type ? null : type);
    setSpkFilterActive(false);
    setPoDivisiFilter(null);
    setGambarKerjaFilter(null);
    setDokubahFilter(null);
    setStokMaterialFilter(null);
    setProduksiFilter(null);
    setPengirimanStatusFilter(null);
    setPenagihanStatusFilter(null);
    setQcStatusFilter(null);
    setDashboardFilter(null);
    setPage(1);
  };

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedProject, setSelectedProject] =
    React.useState<ProjectV2 | null>(null);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [projectToDelete, setProjectToDelete] =
    React.useState<ProjectV2 | null>(null);

  const [isScheduleOpen, setIsScheduleOpen] = React.useState(false);
  const [projectToSchedule, setProjectToSchedule] =
    React.useState<ProjectV2 | null>(null);

  const [isDeadlineOpen, setIsDeadlineOpen] = React.useState(false);
  const [projectToEditDeadline, setProjectToEditDeadline] =
    React.useState<ProjectV2 | null>(null);

  const [isSetTeamOpen, setIsSetTeamOpen] = React.useState(false);
  const [projectToSetTeam, setProjectToSetTeam] =
    React.useState<ProjectV2 | null>(null);

  const [isReadinessViewOpen, setIsReadinessViewOpen] = React.useState(false);
  const [projectForReadinessView, setProjectForReadinessView] =
    React.useState<ProjectV2 | null>(null);

  const [isJadwalViewOpen, setIsJadwalViewOpen] = React.useState(false);
  const [projectForJadwalView, setProjectForJadwalView] =
    React.useState<ProjectV2 | null>(null);

  const [isCatatanDialogOpen, setIsCatatanDialogOpen] = React.useState(false);
  const [projectForCatatan, setProjectForCatatan] =
    React.useState<ProjectV2 | null>(null);

  const [isCatatanProjectDialogOpen, setIsCatatanProjectDialogOpen] =
    React.useState(false);
  const [projectForCatatanProject, setProjectForCatatanProject] =
    React.useState<ProjectV2 | null>(null);

  const [isTrendModalOpen, setIsTrendModalOpen] = React.useState(false);

  const { user } = useAuth();
  const userRole = (user?.role || '').toLowerCase();
  const userRoles = Array.isArray(user?.roles)
    ? user.roles.map((r: any) =>
        (typeof r === 'string' ? r : r.name).toLowerCase()
      )
    : [];
  const canEditCatatan =
    !showAllDashboard &&
    (userRole === 'marketing' ||
      userRole === 'ppic' ||
      userRole === 'produksi' ||
      userRole === 'super-admin' ||
      userRole === 'admin' ||
      userRoles.includes('marketing') ||
      userRoles.includes('ppic') ||
      userRoles.includes('produksi') ||
      userRoles.includes('super-admin') ||
      userRoles.includes('admin'));

  const { canUpdateDeadline } = usePermissions();
  const isJadwalEditable = showPerencanaan && canUpdateDeadline;
  const isMainProjectsV2Page =
    !showSPD &&
    !showPerencanaan &&
    !showProduksi &&
    !showPurchasing &&
    !showEngineer &&
    !showPiutang &&
    !showQC &&
    !showAllDashboard;

  // Debounce search update to URL query params
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const urlSearch = searchParams.get('search') || '';
      if (searchInput !== urlSearch) {
        const params = new URLSearchParams(searchParams.toString());
        if (searchInput) {
          params.set('search', searchInput);
        } else {
          params.delete('search');
        }
        params.delete('page');
        setSearch(searchInput);
        setPage(1);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, searchParams, pathname, router]);

  const { data, isLoading } = useQuery({
    queryKey: [
      'projects-v2',
      page,
      perPage,
      search,
      clientId,
      marketingId,
      selectedDivisi,
      selectedPenerimaSpk,
      selectedMonth,
      selectedYear,
      sortBy,
      sortOrder,
      poDivisiFilter,
      spkFilterActive,
      gambarKerjaFilter,
      dokubahFilter,
      stokMaterialFilter,
      produksiFilter,
      pengirimanStatusFilter,
      penagihanStatusFilter,
      bastStatusFilter,
      qcStatusFilter,
      orderStatusFilter,
      dashboardFilter,
    ],
    queryFn: () =>
      projectV2Service.getProjects({
        page,
        per_page: perPage,
        search,
        client_id: clientId !== 'all' ? clientId : undefined,
        marketing_id: marketingId !== 'all' ? marketingId : undefined,
        divisi_id: selectedDivisi !== 'all' ? selectedDivisi : undefined,
        penerima_spk_id: selectedPenerimaSpk !== 'all' ? selectedPenerimaSpk : undefined,
        month: selectedMonth !== 'all' ? selectedMonth : undefined,
        year: selectedYear !== 'all' ? selectedYear : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        po_divisi_status: poDivisiFilter || undefined,
        spk_status: spkFilterActive ? 'has_spk' : undefined,
        gambar_kerja_status: gambarKerjaFilter || undefined,
        dokubah_status: dokubahFilter || undefined,
        stok_material_status: stokMaterialFilter || undefined,
        produksi_status: produksiFilter || undefined,
        pengiriman_status: pengirimanStatusFilter || undefined,
        penagihan_status: penagihanStatusFilter || undefined,
        bast_status: bastStatusFilter || undefined,
        qc_status: qcStatusFilter || undefined,
        order_status: orderStatusFilter || undefined,
        dashboard_filter: dashboardFilter || undefined,
      }),
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });

  const { data: stats } = useQuery({
    queryKey: [
      'projects-v2-stats',
      search,
      clientId,
      marketingId,
      selectedDivisi,
      selectedPenerimaSpk,
      selectedMonth,
      selectedYear,
      pengirimanStatusFilter,
      penagihanStatusFilter,
      bastStatusFilter,
      dashboardFilter,
    ],
    queryFn: () =>
      projectV2Service.getProjectStats({
        search,
        client_id: clientId !== 'all' ? clientId : undefined,
        marketing_id: marketingId !== 'all' ? marketingId : undefined,
        divisi_id: selectedDivisi !== 'all' ? selectedDivisi : undefined,
        penerima_spk_id: selectedPenerimaSpk !== 'all' ? selectedPenerimaSpk : undefined,
        month: selectedMonth !== 'all' ? selectedMonth : undefined,
        year: selectedYear !== 'all' ? selectedYear : undefined,
        pengiriman_status: pengirimanStatusFilter || undefined,
        penagihan_status: penagihanStatusFilter || undefined,
        bast_status: bastStatusFilter || undefined,
        dashboard_filter: dashboardFilter || undefined,
      }),
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });

  const [clientPopoverOpen, setClientPopoverOpen] = React.useState(false);
  const [clientSearch, setClientSearch] = React.useState('');
  const [debouncedClientSearch, setDebouncedClientSearch] = React.useState('');

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedClientSearch(clientSearch), 500);
    return () => clearTimeout(timer);
  }, [clientSearch]);

  const {
    data: clientsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingClients,
  } = useInfiniteQuery({
    queryKey: ['clients', debouncedClientSearch],
    queryFn: ({ pageParam = 1 }) =>
      ClientService.getClients({
        page: pageParam,
        search: debouncedClientSearch,
      }),
    getNextPageParam: (lastPage: any) => {
      const current_page = lastPage.meta?.current_page;
      const last_page = lastPage.meta?.last_page;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  const clientsRaw = clientsData?.pages.flatMap((page) => page.data) || [];
  const clients = Array.from(
    new Map(clientsRaw.map((c: any) => [c.id, c])).values()
  );

  const { data: marketingUsers = [] } = useQuery({
    queryKey: ['projects-v2-marketings'],
    queryFn: () => projectV2Service.getMarketings(),
    enabled: showMarketingFilter,
  });

  const { data: divisions = [] } = useQuery({
    queryKey: ['divisions'],
    queryFn: () => projectV2Service.getDivisions(),
  });

  const dpsaGroupDivisions = React.useMemo(() => {
    return divisions.filter((d) => Boolean(d.is_dpsa_group));
  }, [divisions]);

  const divisionsMap = React.useMemo(() => {
    const map = new Map<number, string>();
    divisions.forEach((d) => map.set(d.id, d.nama));
    return map;
  }, [divisions]);

  const [divisiPopoverOpen, setDivisiPopoverOpen] = React.useState(false);

  const selectedDivisiIds = React.useMemo(() => {
    if (!selectedDivisi || selectedDivisi === 'all') return [];
    return selectedDivisi
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [selectedDivisi]);

  const handleToggleDivisi = (divisiId: string) => {
    let newIds: string[];
    if (selectedDivisiIds.includes(divisiId)) {
      newIds = selectedDivisiIds.filter((id) => id !== divisiId);
    } else {
      newIds = [...selectedDivisiIds, divisiId];
    }
    const newValue = newIds.length > 0 ? newIds.join(',') : 'all';
    setSelectedDivisi(newValue);
    handleFilterParamChange('divisi_id', newValue);
  };

  const handleSelectAllDivisi = () => {
    if (selectedDivisiIds.length === divisions.length) {
      setSelectedDivisi('all');
      handleFilterParamChange('divisi_id', 'all');
    } else {
      const allIds = divisions.map((d) => d.id.toString()).join(',');
      setSelectedDivisi(allIds);
      handleFilterParamChange('divisi_id', allIds);
    }
  };

  const handleClearDivisi = () => {
    setSelectedDivisi('all');
    handleFilterParamChange('divisi_id', 'all');
  };

  const [penerimaSpkPopoverOpen, setPenerimaSpkPopoverOpen] = React.useState(false);

  const selectedPenerimaSpkIds = React.useMemo(() => {
    if (!selectedPenerimaSpk || selectedPenerimaSpk === 'all') return [];
    return selectedPenerimaSpk
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
  }, [selectedPenerimaSpk]);

  const handleTogglePenerimaSpk = (divisiId: string) => {
    let newIds: string[];
    if (selectedPenerimaSpkIds.includes(divisiId)) {
      newIds = selectedPenerimaSpkIds.filter((id: string) => id !== divisiId);
    } else {
      newIds = [...selectedPenerimaSpkIds, divisiId];
    }
    const newValue = newIds.length > 0 ? newIds.join(',') : 'all';
    setSelectedPenerimaSpk(newValue);
    handleFilterParamChange('penerima_spk_id', newValue);
  };

  const handleSelectAllPenerimaSpk = () => {
    if (selectedPenerimaSpkIds.length === dpsaGroupDivisions.length) {
      setSelectedPenerimaSpk('all');
      handleFilterParamChange('penerima_spk_id', 'all');
    } else {
      const allIds = dpsaGroupDivisions.map((d) => d.id.toString()).join(',');
      setSelectedPenerimaSpk(allIds);
      handleFilterParamChange('penerima_spk_id', allIds);
    }
  };

  const handleClearPenerimaSpk = () => {
    setSelectedPenerimaSpk('all');
    handleFilterParamChange('penerima_spk_id', 'all');
  };

  const { data: engineers = [] } = useQuery({
    queryKey: ['engineers'],
    queryFn: () => projectV2Service.getEngineers(),
    enabled: showEngineer,
  });

  const engineersMap = React.useMemo(() => {
    const map = new Map<number, string>();
    engineers.forEach((e) => map.set(e.id, e.name));
    return map;
  }, [engineers]);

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

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectV2Service.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-v2'] });
      queryClient.invalidateQueries({ queryKey: ['projects-v2-stats'] });
      toast.success('Project deleted successfully');
      setIsDeleteDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to delete project');
    },
  });

  // PIC Management
  const { data: designers = [] } = useQuery({
    queryKey: ['designers'],
    queryFn: () => projectV2Service.getDesigners('designer'),
    enabled: showSPD,
  });

  const updatePicMutation = useMutation({
    mutationFn: ({
      projectId,
      studioId,
    }: {
      projectId: number;
      studioId: number;
    }) => projectV2Service.updatePic(projectId, studioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-v2'] });
      toast.success('PIC updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update PIC');
    },
  });

  const handlePicChange = (projectId: number, studioId: number) => {
    updatePicMutation.mutate({ projectId, studioId });
  };

  const updateNoteMutation = useMutation({
    mutationFn: ({ projectId, note }: { projectId: number; note: string }) =>
      projectV2Service.updateNote(projectId, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects-v2'] });
      toast.success('Note updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update note');
    },
  });

  const handleUpdateNote = (projectId: number, note: string) => {
    updateNoteMutation.mutate({ projectId, note });
  };

  const handleEdit = (project: ProjectV2) => {
    setSelectedProject(project);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setSelectedProject(null);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (project: ProjectV2) => {
    setProjectToDelete(project);
    setIsDeleteDialogOpen(true);
  };

  const handleScheduleClick = (project: ProjectV2) => {
    setProjectToSchedule(project);
    setIsScheduleOpen(true);
  };

  const handleOpenJadwalView = (project: ProjectV2, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setProjectForJadwalView(project);
    setIsJadwalViewOpen(true);
  };

  const handleDeadlineClick = (project: ProjectV2) => {
    setProjectToEditDeadline(project);
    setIsDeadlineOpen(true);
  };

  const handleSetTeamClick = (project: ProjectV2) => {
    setProjectToSetTeam(project);
    setIsSetTeamOpen(true);
  };

  const confirmDelete = () => {
    if (projectToDelete) {
      deleteMutation.mutate(projectToDelete.id);
    }
  };

  const projects = data?.data || [];

  // Multiple Selection & Export Excel State for Produksi
  const [selectedProjectIds, setSelectedProjectIds] = React.useState<number[]>([]);
  const [isExporting, setIsExporting] = React.useState(false);

  const currentDisplayedIds = React.useMemo(
    () => projects.map((p) => p.id),
    [projects]
  );

  const isAllDisplayedSelected = React.useMemo(() => {
    if (currentDisplayedIds.length === 0) return false;
    return currentDisplayedIds.every((id) => selectedProjectIds.includes(id));
  }, [currentDisplayedIds, selectedProjectIds]);

  const isSomeDisplayedSelected = React.useMemo(() => {
    if (currentDisplayedIds.length === 0) return false;
    const selectedCount = currentDisplayedIds.filter((id) =>
      selectedProjectIds.includes(id)
    ).length;
    return selectedCount > 0 && selectedCount < currentDisplayedIds.length;
  }, [currentDisplayedIds, selectedProjectIds]);

  const handleToggleSelectAllDisplayed = () => {
    if (isAllDisplayedSelected) {
      setSelectedProjectIds((prev) =>
        prev.filter((id) => !currentDisplayedIds.includes(id))
      );
    } else {
      setSelectedProjectIds((prev) => {
        const set = new Set([...prev, ...currentDisplayedIds]);
        return Array.from(set);
      });
    }
  };

  const handleToggleSelectProject = (projectId: number) => {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  const handleExportExcelSelected = async (targetIds?: number[]) => {
    const idsToExport =
      targetIds && targetIds.length > 0 ? targetIds : selectedProjectIds;
    if (idsToExport.length === 0) return;
    setIsExporting(true);

    try {
      // 1. Get selected projects
      const currentMap = new Map<number, ProjectV2>();
      projects.forEach((p) => currentMap.set(p.id, p));

      const missingIds = idsToExport.filter(
        (id) => !currentMap.has(id)
      );
      if (missingIds.length > 0) {
        const fetchedMissing = await Promise.all(
          missingIds.map((id) =>
            projectV2Service.getProject(id).catch(() => null)
          )
        );
        fetchedMissing.forEach((p) => {
          if (p) currentMap.set(p.id, p);
        });
      }

      const selectedProjects = idsToExport
        .map((id) => currentMap.get(id))
        .filter((p): p is ProjectV2 => Boolean(p));

      if (selectedProjects.length === 0) {
        toast.error('Gagal menyiapkan data untuk export Excel');
        setIsExporting(false);
        return;
      }

      // 2. Fetch project items for each selected project
      const projectsWithItems = await Promise.all(
        selectedProjects.map(async (project) => {
          try {
            const items = await projectV2Service.getProjectItems(project.id);
            return { project, items: items || [] };
          } catch (err) {
            console.error(`Failed to load items for project ${project.id}`, err);
            return { project, items: [] };
          }
        })
      );

      // Styles
      const groupHeaderStyle = {
        font: { bold: true, sz: 11, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        fill: { fgColor: { rgb: '1E3A8A' } }, // Dark blue
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const subHeaderStyle = {
        font: { bold: true, sz: 10 },
        alignment: { horizontal: 'center', vertical: 'center' },
        fill: { fgColor: { rgb: 'F1F5F9' } }, // Slate-100
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const yellowSeparatorStyle = {
        fill: { fgColor: { rgb: 'FEF08A' } }, // Yellow-200 separator
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const cellStyleLeft = {
        font: { sz: 10 },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const cellStyleCenter = {
        font: { sz: 10 },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      // Header Row 1: Group Headers
      const groupHeaderRow: any[] = [
        // Project Info (Cols 0..8)
        { v: 'PROJECT', t: 's', s: groupHeaderStyle },
        '', '', '', '', '', '', '', '',
        // Item Info (Cols 9..13)
        { v: 'ITEM', t: 's', s: groupHeaderStyle },
        '', '', '', '',
        // Spesifikasi (Cols 14..19)
        { v: 'SPESIFIKASI', t: 's', s: groupHeaderStyle },
        '', '', '', '', '',
        // Procurement / Material (Cols 20..21)
        { v: 'PROCUREMENT / MATERIAL', t: 's', s: groupHeaderStyle },
        '',
        // Progress (Cols 22..26)
        { v: 'PROGRESS', t: 's', s: groupHeaderStyle },
        '', '', '', '',
      ];

      // Header Row 2: Sub Column Headers
      const colHeaderRow: any[] = [
        { v: 'No', t: 's', s: subHeaderStyle },
        { v: 'Client', t: 's', s: subHeaderStyle },
        { v: 'No SPK', t: 's', s: subHeaderStyle },
        { v: 'SPK Masuk', t: 's', s: subHeaderStyle },
        { v: 'Nama Project', t: 's', s: subHeaderStyle },
        { v: 'Prioritas', t: 's', s: subHeaderStyle },
        { v: 'Team', t: 's', s: subHeaderStyle },
        { v: 'Deadline', t: 's', s: subHeaderStyle },
        { v: 'Jadwal Kirim', t: 's', s: subHeaderStyle },

        { v: 'No Item', t: 's', s: subHeaderStyle },
        { v: 'Lantai', t: 's', s: subHeaderStyle },
        { v: 'Ruang', t: 's', s: subHeaderStyle },
        { v: 'Nama Item', t: 's', s: subHeaderStyle },
        { v: 'Deskripsi', t: 's', s: subHeaderStyle },

        { v: 'Panjang', t: 's', s: subHeaderStyle },
        { v: 'Lebar', t: 's', s: subHeaderStyle },
        { v: 'Tinggi', t: 's', s: subHeaderStyle },
        { v: 'Volume', t: 's', s: subHeaderStyle },
        { v: 'Qty', t: 's', s: subHeaderStyle },
        { v: 'Satuan', t: 's', s: subHeaderStyle },

        { v: 'PO Divisi', t: 's', s: subHeaderStyle },
        { v: 'Stok Material', t: 's', s: subHeaderStyle },

        { v: 'Produksi', t: 's', s: subHeaderStyle },
        { v: 'QC Cek', t: 's', s: subHeaderStyle },
        { v: 'B. Jadi', t: 's', s: subHeaderStyle },
        { v: 'Barang Terkirim', t: 's', s: subHeaderStyle },
        { v: 'Barang Tersetting', t: 's', s: subHeaderStyle },
      ];

      const wsData: any[][] = [groupHeaderRow, colHeaderRow];
      let rowCounter = 1;

      projectsWithItems.forEach(({ project, items }, projIdx) => {
        if (projIdx > 0) {
          // Yellow blank separator row between projects
          wsData.push(
            Array.from({ length: 27 }, () => ({
              v: '',
              t: 's',
              s: yellowSeparatorStyle,
            }))
          );
        }
        const clientStr = project.client?.name || '-';
        const noSpkStr = project.spk?.nomor_spk || project.spk_number || '-';
        const spkMasukStr = project.spk?.tanggal_masuk
          ? format(new Date(project.spk.tanggal_masuk), 'dd MMM yyyy')
          : '-';
        const nameStr = project.name || '-';
        const prioritasStr = project.prioritas || '-';

        let teamStr = '-';
        if (project.project_team?.divisi_id) {
          const teamNames = project.project_team.divisi_id
            .split(',')
            .map((idStr) => {
              const id = parseInt(idStr.trim(), 10);
              return divisionsMap.get(id);
            })
            .filter(Boolean);
          if (teamNames.length > 0) {
            teamStr = teamNames.join(', ');
          }
        }

        const deadlineStr = project.deadline
          ? format(new Date(project.deadline), 'dd MMM yyyy')
          : '-';

        const schedules = Array.isArray(project.jadwal_pengiriman)
          ? project.jadwal_pengiriman
          : project.jadwal_pengiriman
          ? [project.jadwal_pengiriman]
          : [];
        const jadwalKirimStr = schedules.length > 0
          ? schedules
              .map((s: any) => {
                const raw = s.tanggal;
                if (!raw) return null;
                try {
                  return format(new Date(raw), 'dd MMM yyyy');
                } catch {
                  return String(raw);
                }
              })
              .filter(Boolean)
              .join(', ') || '-'
          : '-';

        if (items.length === 0) {
          // Push 1 row with project info and empty item fields if no items
          wsData.push([
            { v: rowCounter++, t: 'n', s: cellStyleCenter },
            { v: clientStr, t: 's', s: cellStyleLeft },
            { v: noSpkStr, t: 's', s: cellStyleCenter },
            { v: spkMasukStr, t: 's', s: cellStyleCenter },
            { v: nameStr, t: 's', s: cellStyleLeft },
            { v: prioritasStr, t: 's', s: cellStyleCenter },
            { v: teamStr, t: 's', s: cellStyleLeft },
            { v: deadlineStr, t: 's', s: cellStyleCenter },
            { v: jadwalKirimStr, t: 's', s: cellStyleCenter },
            // Item fields
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleLeft },
            { v: '-', t: 's', s: cellStyleLeft },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
            { v: '-', t: 's', s: cellStyleCenter },
          ]);
        } else {
          items.forEach((item, itemIdx) => {
            const noItemVal = itemIdx + 1;
            const lantaiStr = item.lantai || '-';
            const ruangStr = item.ruang || '-';
            const namaItemStr = item.item || '-';
            const deskripsiStr = item.keterangan || '-';

            const panjangVal =
              item.panjang !== null && item.panjang !== undefined
                ? Number(item.panjang)
                : '-';
            const lebarVal =
              item.lebar !== null && item.lebar !== undefined
                ? Number(item.lebar)
                : '-';
            const tinggiVal =
              item.tinggi !== null && item.tinggi !== undefined
                ? Number(item.tinggi)
                : '-';
            const volumeVal =
              item.volume !== null && item.volume !== undefined
                ? Number(item.volume)
                : '-';
            const qtyVal =
              item.jumlah !== null && item.jumlah !== undefined
                ? Number(item.jumlah)
                : 0;
            const satuanStr = item.satuan || '-';

            const poDivisiStr = item.divisi?.nama || '-';
            const stokMaterialStr = item.bahan_baku?.ketersediaan_stok || '-';

            const produksiStr = `${Math.round(item.produksi?.persen || 0)}%`;
            const qcCekStr = item.qc_cek ? `${item.qc_cek.qty} Unit` : '-';
            const bJadiStr =
              item.barang_jadi_masuk && item.barang_jadi_masuk.length > 0
                ? `${item.barang_jadi_masuk.reduce(
                    (sum, bj) => sum + Number(bj.jumlah),
                    0
                  )} / ${item.jumlah}`
                : `0 / ${item.jumlah}`;

            const terkirimStr = (() => {
              const total =
                item.detail_pengiriman?.reduce(
                  (sum, d) => sum + Number(d.jumlah_keluar),
                  0
                ) ?? 0;
              return `${total} / ${item.jumlah}`;
            })();

            const tersettingStr = (() => {
              const total =
                item.detail_pengiriman?.reduce(
                  (sum, d) => sum + Number(d.jumlah_tersetting),
                  0
                ) ?? 0;
              return `${total} / ${item.jumlah}`;
            })();

            wsData.push([
              { v: rowCounter++, t: 'n', s: cellStyleCenter },
              { v: clientStr, t: 's', s: cellStyleLeft },
              { v: noSpkStr, t: 's', s: cellStyleCenter },
              { v: spkMasukStr, t: 's', s: cellStyleCenter },
              { v: nameStr, t: 's', s: cellStyleLeft },
              { v: prioritasStr, t: 's', s: cellStyleCenter },
              { v: teamStr, t: 's', s: cellStyleLeft },
              { v: deadlineStr, t: 's', s: cellStyleCenter },
              { v: jadwalKirimStr, t: 's', s: cellStyleCenter },

              { v: noItemVal, t: 'n', s: cellStyleCenter },
              { v: lantaiStr, t: 's', s: cellStyleCenter },
              { v: ruangStr, t: 's', s: cellStyleLeft },
              { v: namaItemStr, t: 's', s: cellStyleLeft },
              { v: deskripsiStr, t: 's', s: cellStyleLeft },

              {
                v: panjangVal,
                t: typeof panjangVal === 'number' ? 'n' : 's',
                s: cellStyleCenter,
              },
              {
                v: lebarVal,
                t: typeof lebarVal === 'number' ? 'n' : 's',
                s: cellStyleCenter,
              },
              {
                v: tinggiVal,
                t: typeof tinggiVal === 'number' ? 'n' : 's',
                s: cellStyleCenter,
              },
              {
                v: volumeVal,
                t: typeof volumeVal === 'number' ? 'n' : 's',
                s: cellStyleCenter,
              },
              { v: qtyVal, t: 'n', s: cellStyleCenter },
              { v: satuanStr, t: 's', s: cellStyleCenter },

              { v: poDivisiStr, t: 's', s: cellStyleLeft },
              { v: stokMaterialStr, t: 's', s: cellStyleCenter },

              { v: produksiStr, t: 's', s: cellStyleCenter },
              { v: qcCekStr, t: 's', s: cellStyleCenter },
              { v: bJadiStr, t: 's', s: cellStyleCenter },
              { v: terkirimStr, t: 's', s: cellStyleCenter },
              { v: tersettingStr, t: 's', s: cellStyleCenter },
            ]);
          });
        }
      });

      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Header Merges for Group Header Row
      ws['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },   // PROJECT
        { s: { r: 0, c: 9 }, e: { r: 0, c: 13 } },  // ITEM
        { s: { r: 0, c: 14 }, e: { r: 0, c: 19 } }, // SPESIFIKASI
        { s: { r: 0, c: 20 }, e: { r: 0, c: 21 } }, // PROCUREMENT / MATERIAL
        { s: { r: 0, c: 22 }, e: { r: 0, c: 26 } }, // PROGRESS
      ];

      // Auto Filter on Header Row 2
      ws['!autofilter'] = {
        ref: XLSX.utils.encode_range({
          s: { r: 1, c: 0 },
          e: { r: wsData.length - 1, c: 26 },
        }),
      };

      // Freeze Row 1 & 2
      ws['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];

      // Column Widths
      ws['!cols'] = [
        { wch: 8 },  // No
        { wch: 25 }, // Client
        { wch: 15 }, // No SPK
        { wch: 15 }, // SPK Masuk
        { wch: 30 }, // Nama Project
        { wch: 15 }, // Prioritas
        { wch: 20 }, // Team
        { wch: 15 }, // Deadline
        { wch: 15 }, // Jadwal Kirim

        { wch: 10 }, // No Item
        { wch: 15 }, // Lantai
        { wch: 20 }, // Ruang
        { wch: 30 }, // Nama Item
        { wch: 40 }, // Deskripsi

        { wch: 12 }, // Panjang
        { wch: 12 }, // Lebar
        { wch: 12 }, // Tinggi
        { wch: 12 }, // Volume
        { wch: 10 }, // Qty
        { wch: 12 }, // Satuan

        { wch: 15 }, // PO Divisi
        { wch: 18 }, // Stok Material

        { wch: 15 }, // Produksi
        { wch: 15 }, // QC Cek
        { wch: 15 }, // B. Jadi
        { wch: 16 }, // Barang Terkirim
        { wch: 16 }, // Barang Tersetting
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Project Items');

      const dateStr = format(new Date(), 'yyyy-MM-dd');
      let fileName = `Export_Project_Items_${dateStr}.xlsx`;
      if (selectedProjects.length === 1) {
        const spkNo = (
          selectedProjects[0].spk?.nomor_spk ||
          selectedProjects[0].spk_number ||
          'Project'
        ).replace(/[^a-zA-Z0-9 _-]/g, '');
        fileName = `Export_Project_${spkNo}_${dateStr}.xlsx`;
      }

      XLSX.writeFile(wb, fileName);

      toast.success('Excel berhasil diexport');
    } catch (error) {
      console.error('Failed to export excel:', error);
      toast.error('Gagal melakukan export Excel');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportRealisasiSelected = async (targetIds?: number[]) => {
    const idsToExport =
      targetIds && targetIds.length > 0 ? targetIds : selectedProjectIds;
    if (idsToExport.length === 0) return;
    setIsExporting(true);

    try {
      // 1. Get selected projects
      const currentMap = new Map<number, ProjectV2>();
      projects.forEach((p) => currentMap.set(p.id, p));

      const missingIds = idsToExport.filter((id) => !currentMap.has(id));
      if (missingIds.length > 0) {
        const fetchedMissing = await Promise.all(
          missingIds.map((id) =>
            projectV2Service.getProject(id).catch(() => null)
          )
        );
        fetchedMissing.forEach((p) => {
          if (p) currentMap.set(p.id, p);
        });
      }

      const selectedProjects = idsToExport
        .map((id) => currentMap.get(id))
        .filter((p): p is ProjectV2 => Boolean(p));

      if (selectedProjects.length === 0) {
        toast.error('Gagal menyiapkan data untuk export Realisasi');
        setIsExporting(false);
        return;
      }

      // 2. Fetch items and shipments for each project
      const projectsWithData = await Promise.all(
        selectedProjects.map(async (project) => {
          const spkId = project.spk?.id || (project as any).spk_id;
          try {
            const [items, shipmentsRes] = await Promise.all([
              projectV2Service.getProjectItems(project.id).catch(() => []),
              spkId
                ? PengirimanService.getPengiriman({
                    spk_id: spkId,
                    per_page: 100,
                  }).catch(() => ({ data: [] }))
                : Promise.resolve({ data: [] }),
            ]);

            const rawShipments = shipmentsRes?.data ?? [];
            const sortedShipments = [...rawShipments].sort(
              (a, b) =>
                new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime() ||
                a.id - b.id
            );

            const sortedItems = [...(items || [])].sort((a, b) => {
              const lantaiA = a.lantai ?? '';
              const lantaiB = b.lantai ?? '';
              const lantaiCmp = lantaiA.localeCompare(lantaiB, undefined, {
                numeric: true,
                sensitivity: 'base',
              });
              if (lantaiCmp !== 0) return lantaiCmp;
              const ruangA = a.ruang ?? '';
              const ruangB = b.ruang ?? '';
              const ruangCmp = ruangA.localeCompare(ruangB, undefined, {
                numeric: true,
                sensitivity: 'base',
              });
              if (ruangCmp !== 0) return ruangCmp;
              return (a.item ?? '').localeCompare(b.item ?? '', undefined, {
                numeric: true,
                sensitivity: 'base',
              });
            });

            return {
              project,
              items: sortedItems,
              shipments: sortedShipments,
            };
          } catch (err) {
            console.error(
              `Failed to load export data for project ${project.id}`,
              err
            );
            return {
              project,
              items: [],
              shipments: [],
            };
          }
        })
      );

      const wb = XLSX.utils.book_new();

      // Style Definitions
      const borderThin = {
        top: { style: 'thin', color: { rgb: 'D4D4D8' } },
        bottom: { style: 'thin', color: { rgb: 'D4D4D8' } },
        left: { style: 'thin', color: { rgb: 'D4D4D8' } },
        right: { style: 'thin', color: { rgb: 'D4D4D8' } },
      };

      const titleStyle = {
        font: { bold: true, sz: 13, color: { rgb: '18181B' } },
        alignment: { horizontal: 'left', vertical: 'center' },
      };

      const projectBannerStyle = {
        font: { bold: true, sz: 11, color: { rgb: 'FFFFFF' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        fill: { fgColor: { rgb: '1E3A8A' } },
        border: borderThin,
      };

      const metaLabelStyle = {
        font: { bold: true, sz: 9, color: { rgb: '71717A' } },
        alignment: { horizontal: 'left', vertical: 'center' },
      };

      const metaValStyle = {
        font: { bold: true, sz: 9, color: { rgb: '18181B' } },
        alignment: { horizontal: 'left', vertical: 'center' },
      };

      const headerBaseStyle = {
        font: { bold: true, sz: 9, color: { rgb: '27272A' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: borderThin,
        fill: { fgColor: { rgb: 'F4F4F5' } },
      };

      const headerShipmentStyle = {
        font: { bold: true, sz: 9, color: { rgb: '1E3A8A' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: borderThin,
        fill: { fgColor: { rgb: 'E0F2FE' } },
      };

      const headerRekapStyle = {
        font: { bold: true, sz: 9, color: { rgb: '78350F' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: borderThin,
        fill: { fgColor: { rgb: 'FEF3C7' } },
      };

      const dataCenter = {
        font: { sz: 9, color: { rgb: '27272A' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin,
      };

      const dataLeft = {
        font: { sz: 9, color: { rgb: '27272A' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
        border: borderThin,
      };

      const dataCenterBold = {
        font: { bold: true, sz: 9, color: { rgb: '18181B' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin,
      };

      const totalRowStyle = {
        font: { bold: true, sz: 9, color: { rgb: '18181B' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin,
        fill: { fgColor: { rgb: 'F4F4F5' } },
      };

      const totalRowLabelStyle = {
        font: { bold: true, sz: 9, color: { rgb: '18181B' } },
        alignment: { horizontal: 'right', vertical: 'center' },
        border: borderThin,
        fill: { fgColor: { rgb: 'F4F4F5' } },
      };

      // ==========================================
      // SHEET 1: REKAP REALISASI (MATRIKS)
      // ==========================================
      const ws1Data: any[][] = [];
      const ws1Merges: any[] = [];
      let maxColsWs1 = 13;

      ws1Data.push([{ v: 'REKAPITULASI REALISASI PENGIRIMAN', t: 's', s: titleStyle }]);
      ws1Data.push([{ v: `TANGGAL EXPORT: ${format(new Date(), 'dd MMMM yyyy')}`, t: 's', s: metaLabelStyle }]);
      ws1Data.push([]);

      projectsWithData.forEach(({ project, items, shipments }, projIdx) => {
        const spkNomor = project.spk?.nomor_spk || project.spk_number || '-';
        const clientName = project.client?.name || '-';
        const projectName = project.name || '-';
        const schedules = Array.isArray(project.jadwal_pengiriman)
          ? project.jadwal_pengiriman
          : project.jadwal_pengiriman
          ? [project.jadwal_pengiriman]
          : [];
        let jadwalKirimStr = '-';
        if (schedules.length > 0) {
          const dates = schedules
            .map((s: any) => {
              const raw = s.tanggal;
              if (!raw) return null;
              try {
                const d = new Date(raw);
                return !isNaN(d.getTime()) ? format(d, 'dd MMM yyyy') : String(raw);
              } catch {
                return String(raw);
              }
            })
            .filter(Boolean);
          if (dates.length > 0) {
            jadwalKirimStr = dates.join(', ');
          }
        }

        if (projIdx > 0) {
          ws1Data.push([]);
          ws1Data.push([]);
        }

        const projBannerRowIdx = ws1Data.length;
        const bannerText = `PROYEK ${projIdx + 1}: ${projectName} | CLIENT: ${clientName} | NO. SPK: ${spkNomor} | JADWAL KIRIM: ${jadwalKirimStr}`;
        const totalColsForProj = 10 + shipments.length * 2 + 3;
        if (totalColsForProj > maxColsWs1) maxColsWs1 = totalColsForProj;

        ws1Data.push([
          { v: bannerText, t: 's', s: projectBannerStyle },
          ...Array(totalColsForProj - 1).fill(''),
        ]);
        ws1Merges.push({
          s: { r: projBannerRowIdx, c: 0 },
          e: { r: projBannerRowIdx, c: totalColsForProj - 1 },
        });

        ws1Data.push([]);

        const headerRow1Idx = ws1Data.length;
        const headerRow2Idx = headerRow1Idx + 1;

        const rowHeader1: any[] = [
          { v: 'NO', t: 's', s: headerBaseStyle },
          { v: 'LANTAI', t: 's', s: headerBaseStyle },
          { v: 'RUANG', t: 's', s: headerBaseStyle },
          { v: 'NAMA ITEM / PERABOT', t: 's', s: headerBaseStyle },
          { v: 'DIMENSI (METER)', t: 's', s: headerBaseStyle },
          '',
          '',
          { v: 'VOL', t: 's', s: headerBaseStyle },
          { v: 'SAT', t: 's', s: headerBaseStyle },
          { v: 'QTY SPK', t: 's', s: headerBaseStyle },
        ];

        const rowHeader2: any[] = [
          '', '', '', '',
          { v: 'P', t: 's', s: headerBaseStyle },
          { v: 'L', t: 's', s: headerBaseStyle },
          { v: 'T', t: 's', s: headerBaseStyle },
          '', '', '',
        ];

        ws1Merges.push(
          { s: { r: headerRow1Idx, c: 0 }, e: { r: headerRow2Idx, c: 0 } },
          { s: { r: headerRow1Idx, c: 1 }, e: { r: headerRow2Idx, c: 1 } },
          { s: { r: headerRow1Idx, c: 2 }, e: { r: headerRow2Idx, c: 2 } },
          { s: { r: headerRow1Idx, c: 3 }, e: { r: headerRow2Idx, c: 3 } },
          { s: { r: headerRow1Idx, c: 4 }, e: { r: headerRow1Idx, c: 6 } },
          { s: { r: headerRow1Idx, c: 7 }, e: { r: headerRow2Idx, c: 7 } },
          { s: { r: headerRow1Idx, c: 8 }, e: { r: headerRow2Idx, c: 8 } },
          { s: { r: headerRow1Idx, c: 9 }, e: { r: headerRow2Idx, c: 9 } }
        );

        shipments.forEach((s, sIdx) => {
          const colStart = 10 + sIdx * 2;
          const tglStr = s.tanggal ? format(new Date(s.tanggal), 'dd/MM/yy') : '-';
          const shipmentTitle = `PENGIRIMAN ${sIdx + 1}\n${tglStr}`;

          rowHeader1.push(
            { v: shipmentTitle, t: 's', s: headerShipmentStyle },
            ''
          );
          rowHeader2.push(
            { v: 'KIRIM', t: 's', s: headerShipmentStyle },
            { v: 'KET', t: 's', s: headerShipmentStyle }
          );

          ws1Merges.push({
            s: { r: headerRow1Idx, c: colStart },
            e: { r: headerRow1Idx, c: colStart + 1 },
          });
        });

        const rekapColStart = 10 + shipments.length * 2;
        rowHeader1.push(
          { v: 'TOTAL TERKIRIM', t: 's', s: headerRekapStyle },
          { v: 'SISA SPK', t: 's', s: headerRekapStyle },
          { v: 'STATUS', t: 's', s: headerRekapStyle }
        );
        rowHeader2.push('', '', '');

        ws1Merges.push(
          { s: { r: headerRow1Idx, c: rekapColStart }, e: { r: headerRow2Idx, c: rekapColStart } },
          { s: { r: headerRow1Idx, c: rekapColStart + 1 }, e: { r: headerRow2Idx, c: rekapColStart + 1 } },
          { s: { r: headerRow1Idx, c: rekapColStart + 2 }, e: { r: headerRow2Idx, c: rekapColStart + 2 } }
        );

        ws1Data.push(rowHeader1);
        ws1Data.push(rowHeader2);

        let grandTotalSpk = 0;
        const grandTotalPerShipment = new Array(shipments.length).fill(0);
        let grandTotalTerkirim = 0;
        let grandTotalSisa = 0;

        if (items.length === 0) {
          const emptyRowIdx = ws1Data.length;
          ws1Data.push([
            { v: 'Tidak ada item pada proyek ini', t: 's', s: dataCenter },
            ...Array(totalColsForProj - 1).fill(''),
          ]);
          ws1Merges.push({
            s: { r: emptyRowIdx, c: 0 },
            e: { r: emptyRowIdx, c: totalColsForProj - 1 },
          });
        } else {
          items.forEach((item, idx) => {
            grandTotalSpk += item.jumlah;
            let totalItemKeluar = 0;

            const row: any[] = [
              { v: idx + 1, t: 'n', s: dataCenter },
              { v: item.lantai || '-', t: 's', s: dataCenter },
              { v: item.ruang || '-', t: 's', s: dataLeft },
              { v: item.item || '-', t: 's', s: dataLeft },
              { v: item.panjang || '-', t: 's', s: dataCenter },
              { v: item.lebar || '-', t: 's', s: dataCenter },
              { v: item.tinggi || '-', t: 's', s: dataCenter },
              { v: item.volume || '-', t: 's', s: dataCenter },
              { v: item.satuan || '-', t: 's', s: dataCenter },
              { v: item.jumlah, t: 'n', s: dataCenterBold },
            ];

            shipments.forEach((s, sIdx) => {
              const detail = s.details?.find(
                (d) => Number(d.project_item_id) === Number(item.id)
              );
              const qtyKeluar = detail ? Number(detail.jumlah_keluar) : 0;
              const ketKeluar = detail?.keterangan || '';

              totalItemKeluar += qtyKeluar;
              grandTotalPerShipment[sIdx] += qtyKeluar;

              row.push(
                {
                  v: qtyKeluar > 0 ? qtyKeluar : '-',
                  t: qtyKeluar > 0 ? 'n' : 's',
                  s: qtyKeluar > 0 ? dataCenterBold : dataCenter,
                },
                {
                  v: ketKeluar || '-',
                  t: 's',
                  s: dataLeft,
                }
              );
            });

            const sisa = Math.max(0, item.jumlah - totalItemKeluar);
            grandTotalTerkirim += totalItemKeluar;
            grandTotalSisa += sisa;

            const statusText =
              totalItemKeluar >= item.jumlah
                ? 'LENGKAP'
                : totalItemKeluar > 0
                ? `PARSIAL (${Math.round((totalItemKeluar / item.jumlah) * 100)}%)`
                : 'BELUM';

            const statusColor =
              totalItemKeluar >= item.jumlah
                ? '15803D'
                : totalItemKeluar > 0
                ? 'D97706'
                : 'DC2626';

            row.push(
              {
                v: totalItemKeluar,
                t: 'n',
                s: { ...dataCenterBold, font: { bold: true, sz: 9, color: { rgb: '0F766E' } } },
              },
              {
                v: sisa,
                t: 'n',
                s: { ...dataCenterBold, font: { bold: true, sz: 9, color: { rgb: sisa > 0 ? 'B45309' : '15803D' } } },
              },
              {
                v: statusText,
                t: 's',
                s: { ...dataCenterBold, font: { bold: true, sz: 9, color: { rgb: statusColor } } },
              }
            );

            ws1Data.push(row);
          });

          // Grand Total Row per project
          const totalRowIdx = ws1Data.length;
          const totalRow: any[] = [
            { v: 'TOTAL PROYEK', t: 's', s: totalRowLabelStyle },
            '', '', '', '', '', '', '', '',
            { v: grandTotalSpk, t: 'n', s: totalRowStyle },
          ];

          ws1Merges.push({
            s: { r: totalRowIdx, c: 0 },
            e: { r: totalRowIdx, c: 8 },
          });

          shipments.forEach((_, sIdx) => {
            totalRow.push(
              { v: grandTotalPerShipment[sIdx], t: 'n', s: totalRowStyle },
              { v: '', t: 's', s: totalRowStyle }
            );
          });

          const percentTerkirim =
            grandTotalSpk > 0 ? Math.round((grandTotalTerkirim / grandTotalSpk) * 100) : 0;
          totalRow.push(
            { v: grandTotalTerkirim, t: 'n', s: { ...totalRowStyle, font: { bold: true, sz: 9, color: { rgb: '0F766E' } } } },
            { v: grandTotalSisa, t: 'n', s: { ...totalRowStyle, font: { bold: true, sz: 9, color: { rgb: 'B45309' } } } },
            { v: `${percentTerkirim}%`, t: 's', s: totalRowStyle }
          );

          ws1Data.push(totalRow);
        }
      });

      const ws1 = XLSX.utils.aoa_to_sheet(ws1Data);
      ws1['!merges'] = ws1Merges;

      const ws1Cols = [
        { wch: 5 },  // NO
        { wch: 10 }, // LANTAI
        { wch: 18 }, // RUANG
        { wch: 32 }, // ITEM
        { wch: 7 },  // P
        { wch: 7 },  // L
        { wch: 7 },  // T
        { wch: 7 },  // VOL
        { wch: 8 },  // SAT
        { wch: 10 }, // QTY SPK
      ];

      for (let c = 10; c < maxColsWs1; c++) {
        ws1Cols.push({ wch: 14 });
      }
      ws1['!cols'] = ws1Cols;

      // ==========================================
      // SHEET 2: RINCIAN PER PENGIRIMAN (VERTIKAL)
      // ==========================================
      const ws2Data: any[][] = [];
      const ws2Merges: any[] = [];

      ws2Data.push([{ v: 'RINCIAN REALISASI ITEM PER PENGIRIMAN', t: 's', s: titleStyle }]);
      ws2Data.push([{ v: `TANGGAL EXPORT: ${format(new Date(), 'dd MMMM yyyy')}`, t: 's', s: metaLabelStyle }]);
      ws2Data.push([]);

      projectsWithData.forEach(({ project, items, shipments }, projIdx) => {
        const spkNomor = project.spk?.nomor_spk || project.spk_number || '-';
        const clientName = project.client?.name || '-';
        const projectName = project.name || '-';
        const schedules = Array.isArray(project.jadwal_pengiriman)
          ? project.jadwal_pengiriman
          : project.jadwal_pengiriman
          ? [project.jadwal_pengiriman]
          : [];
        let jadwalKirimStr = '-';
        if (schedules.length > 0) {
          const dates = schedules
            .map((s: any) => {
              const raw = s.tanggal;
              if (!raw) return null;
              try {
                const d = new Date(raw);
                return !isNaN(d.getTime()) ? format(d, 'dd MMM yyyy') : String(raw);
              } catch {
                return String(raw);
              }
            })
            .filter(Boolean);
          if (dates.length > 0) {
            jadwalKirimStr = dates.join(', ');
          }
        }

        if (projIdx > 0) {
          ws2Data.push([]);
          ws2Data.push([]);
        }

        const projBannerRowIdx = ws2Data.length;
        const bannerText = `PROYEK ${projIdx + 1}: ${projectName} | CLIENT: ${clientName} | NO. SPK: ${spkNomor} | JADWAL KIRIM: ${jadwalKirimStr}`;
        ws2Data.push([
          { v: bannerText, t: 's', s: projectBannerStyle },
          '', '', '', '', '', '', '', '',
        ]);
        ws2Merges.push({
          s: { r: projBannerRowIdx, c: 0 },
          e: { r: projBannerRowIdx, c: 8 },
        });

        ws2Data.push([]);

        if (shipments.length === 0) {
          const emptyRowIdx = ws2Data.length;
          ws2Data.push([
            { v: 'Belum ada riwayat pengiriman untuk proyek ini', t: 's', s: dataCenter },
            '', '', '', '', '', '', '', '',
          ]);
          ws2Merges.push({
            s: { r: emptyRowIdx, c: 0 },
            e: { r: emptyRowIdx, c: 8 },
          });
        } else {
          shipments.forEach((s, sIdx) => {
            const blockStartRow = ws2Data.length;

            const shipmentBannerTitle = `PENGIRIMAN KE-${sIdx + 1} — ${
              s.tanggal ? format(new Date(s.tanggal), 'dd MMMM yyyy') : '-'
            }`;

            const bannerShipmentStyle = {
              font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' } },
              alignment: { horizontal: 'left', vertical: 'center' },
              fill: { fgColor: { rgb: '1E3A8A' } },
              border: borderThin,
            };

            ws2Data.push([
              { v: shipmentBannerTitle, t: 's', s: bannerShipmentStyle },
              '', '', '', '', '', '', '', '',
            ]);
            ws2Merges.push({
              s: { r: blockStartRow, c: 0 },
              e: { r: blockStartRow, c: 8 },
            });

            ws2Data.push([
              { v: 'No. Surat Jalan', t: 's', s: metaLabelStyle },
              { v: `: ${s.surat_jalan || '-'}`, t: 's', s: metaValStyle },
              '',
              { v: 'Nama Supir', t: 's', s: metaLabelStyle },
              { v: `: ${s.supir || '-'}`, t: 's', s: metaValStyle },
              '',
              { v: 'No. Kendaraan', t: 's', s: metaLabelStyle },
              { v: `: ${s.no_kendaraan || '-'}`, t: 's', s: metaValStyle },
            ]);
            ws2Data.push([
              { v: 'No. Setrim', t: 's', s: metaLabelStyle },
              { v: `: ${s.setrim || '-'}`, t: 's', s: metaValStyle },
              '',
              { v: 'No. HP Supir', t: 's', s: metaLabelStyle },
              { v: `: ${s.no_hp || '-'}`, t: 's', s: metaValStyle },
              '',
              { v: 'Koor Setting', t: 's', s: metaLabelStyle },
              { v: `: ${s.koor_setting || '-'}`, t: 's', s: metaValStyle },
            ]);
            ws2Data.push([]);

            ws2Data.push([
              { v: 'NO', t: 's', s: headerShipmentStyle },
              { v: 'LANTAI', t: 's', s: headerShipmentStyle },
              { v: 'RUANG', t: 's', s: headerShipmentStyle },
              { v: 'NAMA ITEM / PERABOT', t: 's', s: headerShipmentStyle },
              { v: 'DIMENSI (P x L x T)', t: 's', s: headerShipmentStyle },
              { v: 'SAT', t: 's', s: headerShipmentStyle },
              { v: 'QTY KELUAR', t: 's', s: headerShipmentStyle },
              { v: 'QTY TERSETTING', t: 's', s: headerShipmentStyle },
              { v: 'KETERANGAN', t: 's', s: headerShipmentStyle },
            ]);

            const shippedDetails = (s.details ?? []).filter(
              (d) => Number(d.jumlah_keluar) > 0 || Number(d.jumlah_tersetting) > 0
            );

            let subtotalKeluar = 0;
            let subtotalSetting = 0;

            if (shippedDetails.length === 0) {
              const emptyDetailsRowIdx = ws2Data.length;
              ws2Data.push([
                { v: 'Belum ada rincian item keluar pada pengiriman ini', t: 's', s: dataCenter },
                '', '', '', '', '', '', '', '',
              ]);
              ws2Merges.push({
                s: { r: emptyDetailsRowIdx, c: 0 },
                e: { r: emptyDetailsRowIdx, c: 8 },
              });
            } else {
              shippedDetails.forEach((detail, dIdx) => {
                const itemMatch = items.find(
                  (i) => Number(i.id) === Number(detail.project_item_id)
                );
                const itemName = itemMatch?.item || detail.project_item?.item || '-';
                const lantai = itemMatch?.lantai || detail.project_item?.lantai || '-';
                const ruang = itemMatch?.ruang || detail.project_item?.ruang || '-';
                const dimensi = itemMatch
                  ? `${itemMatch.panjang || '-'} x ${itemMatch.lebar || '-'} x ${itemMatch.tinggi || '-'}`
                  : '-';
                const satuan = itemMatch?.satuan || detail.project_item?.satuan || '-';
                const jmlKeluar = Number(detail.jumlah_keluar) || 0;
                const jmlSetting = Number(detail.jumlah_tersetting) || 0;

                subtotalKeluar += jmlKeluar;
                subtotalSetting += jmlSetting;

                ws2Data.push([
                  { v: dIdx + 1, t: 'n', s: dataCenter },
                  { v: lantai, t: 's', s: dataCenter },
                  { v: ruang, t: 's', s: dataLeft },
                  { v: itemName, t: 's', s: dataLeft },
                  { v: dimensi, t: 's', s: dataCenter },
                  { v: satuan, t: 's', s: dataCenter },
                  { v: jmlKeluar, t: 'n', s: dataCenterBold },
                  { v: jmlSetting, t: 'n', s: dataCenter },
                  { v: detail.keterangan || '-', t: 's', s: dataLeft },
                ]);
              });

              const subtotalRowIdx = ws2Data.length;
              ws2Data.push([
                { v: `SUBTOTAL PENGIRIMAN KE-${sIdx + 1}`, t: 's', s: totalRowLabelStyle },
                '', '', '', '', '',
                { v: subtotalKeluar, t: 'n', s: totalRowStyle },
                { v: subtotalSetting, t: 'n', s: totalRowStyle },
                { v: '', t: 's', s: totalRowStyle },
              ]);
              ws2Merges.push({
                s: { r: subtotalRowIdx, c: 0 },
                e: { r: subtotalRowIdx, c: 5 },
              });
            }

            ws2Data.push([]);
          });
        }
      });

      const ws2 = XLSX.utils.aoa_to_sheet(ws2Data);
      ws2['!merges'] = ws2Merges;
      ws2['!cols'] = [
        { wch: 5 },  // NO
        { wch: 10 }, // LANTAI
        { wch: 18 }, // RUANG
        { wch: 32 }, // ITEM
        { wch: 20 }, // DIMENSI
        { wch: 8 },  // SAT
        { wch: 14 }, // QTY KELUAR
        { wch: 16 }, // QTY TERSETTING
        { wch: 25 }, // KET
      ];

      XLSX.utils.book_append_sheet(wb, ws1, 'Rekap Matriks');
      XLSX.utils.book_append_sheet(wb, ws2, 'Rincian Pengiriman');

      const dateStr = format(new Date(), 'yyyy-MM-dd');
      let fileName = `Realisasi_Pengiriman_${dateStr}.xlsx`;
      if (selectedProjects.length === 1) {
        const safeProject = (selectedProjects[0].name || 'Project').replace(/[^a-zA-Z0-9 _-]/g, '');
        const safeClient = (selectedProjects[0].client?.name || '').replace(/[^a-zA-Z0-9 _-]/g, '');
        fileName = `Realisasi_Pengiriman_${safeProject}_${safeClient}_${dateStr}`.trim() + '.xlsx';
      } else {
        fileName = `Realisasi_Pengiriman_${selectedProjects.length}_Project_${dateStr}.xlsx`;
      }

      XLSX.writeFile(wb, fileName);
      toast.success('File Realisasi Pengiriman berhasil diunduh');
    } catch (error) {
      console.error('Failed to export realisasi excel:', error);
      toast.error('Gagal melakukan export Realisasi Pengiriman');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className='space-y-6 w-full max-w-full overflow-hidden'>
      {showSPD && !showEngineer && stats && (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full'>
          {/* Total Project */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPH</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.sph_only ?? 0}
                </span>
              </div>

              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.total_spk}
                </span>
              </div>
            </div>
          </div>

          {/* Pakai Desain */}
          <div
            onClick={() => handleDashboardFilterClick('pakai_desain')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-emerald-400 select-none',
              dashboardFilter === 'pakai_desain'
                ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                : 'border-emerald-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <Eye className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-emerald-600 uppercase tracking-wider'>
                  Pakai Desain
                </p>
                <p className='text-xl font-bold text-emerald-800'>
                  {stats.pakai_desain ?? 0}
                </p>
              </div>
            </div>
            {dashboardFilter === 'pakai_desain' && (
              <span className='text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>
        </div>
      )}

      {showEngineer && stats && (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4'>
          {/* Total Project */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPH</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.sph_only ?? 0}
                </span>
              </div>

              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.total_spk}
                </span>
              </div>
            </div>
          </div>

          {/* Order Gambar */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Order Gambar
              </p>
            </div>

            <div className='flex flex-row gap-1.5 mt-auto'>
              {/* Lengkap */}
              <div
                onClick={() => handleGambarKerjaFilterClick('completed')}
                className={cn(
                  'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  gambarKerjaFilter === 'completed'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Lengkap</span>
                <span className='font-bold'>
                  {stats.gambar_kerja_completed}
                </span>
              </div>

              {/* Belum Lengkap */}
              <div
                onClick={() => handleGambarKerjaFilterClick('not_completed')}
                className={cn(
                  'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  gambarKerjaFilter === 'not_completed'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Belum Lengkap</span>
                <span className='font-bold'>
                  {stats.gambar_kerja_not_completed}
                </span>
              </div>
            </div>
          </div>

          {/* Ketepatan Waktu */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <Clock className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Ketepatan Waktu
              </p>
              <div className='ml-auto flex items-center gap-2'>
                <span
                  className={cn(
                    'text-lg font-bold',
                    (stats.on_time_percentage ?? 0) >= 80
                      ? 'text-emerald-600'
                      : (stats.on_time_percentage ?? 0) >= 60
                      ? 'text-amber-600'
                      : 'text-rose-600'
                  )}
                >
                  {stats.on_time_percentage !== undefined && stats.on_time_percentage !== null
                    ? `${stats.on_time_percentage}%`
                    : '-'}
                </span>
                <button
                  type='button'
                  onClick={() => setIsTrendModalOpen(true)}
                  className='text-[10px] text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5 cursor-pointer font-medium'
                  title='Lihat Tren Bulanan'
                >
                  <TrendingUp className='h-3 w-3' />
                  <span>Tren</span>
                </button>
              </div>
            </div>

            <div className='flex flex-row gap-1.5 mt-auto'>
              {/* Tepat Waktu */}
              <div
                onClick={() => handleDashboardFilterClick('tepat_waktu')}
                className={cn(
                  'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'tepat_waktu'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold ring-1 ring-emerald-400'
                    : 'border-emerald-100 bg-emerald-50/50 hover:border-emerald-300 text-emerald-700'
                )}
                title='Filter projek tepat waktu'
              >
                <span className='truncate mr-1'>Tepat Waktu</span>
                <span className='font-bold shrink-0'>
                  {stats.on_time_count ?? 0}
                </span>
              </div>

              {/* Terlambat */}
              <div
                onClick={() => handleDashboardFilterClick('terlambat')}
                className={cn(
                  'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'terlambat'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold ring-1 ring-rose-400'
                    : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
                )}
                title='Filter projek terlambat'
              >
                <span className='truncate mr-1'>Terlambat</span>
                <span className='font-bold shrink-0'>
                  {stats.late_count ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPiutang && stats && (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 w-full'>
          {/* Total Project */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPH</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.sph_only ?? 0}
                </span>
              </div>

              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.total_spk}
                </span>
              </div>
            </div>
          </div>

          {/* Pengiriman */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-blue-100 flex items-center justify-center text-blue-600 shrink-0'>
                <Truck className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Pengiriman
              </p>
            </div>

            <div className='flex flex-row gap-1.5 mt-auto'>
              {/* Terkirim 100% */}
              <div
                onClick={() => handlePengirimanStatusFilterClick('completed')}
                className={cn(
                  'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  pengirimanStatusFilter === 'completed'
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Terkirim 100%</span>
                <span className='font-bold'>
                  {stats.pengiriman_completed ?? 0}
                </span>
              </div>

              {/* Belum 100% */}
              <div
                onClick={() =>
                  handlePengirimanStatusFilterClick('not_completed')
                }
                className={cn(
                  'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  pengirimanStatusFilter === 'not_completed'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Belum 100%</span>
                <span className='font-bold'>
                  {stats.pengiriman_not_completed ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Penagihan */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <FileText className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Penagihan
              </p>
            </div>

            <div className='grid grid-cols-3 gap-1.5 mt-auto'>
              {/* Belum ditagihkan */}
              <div
                onClick={() => handlePenagihanStatusFilterClick('belum')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  penagihanStatusFilter === 'belum'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Belum ditagihkan</span>
                <span className='font-bold shrink-0'>
                  {stats.penagihan_belum ?? 0}
                </span>
              </div>

              {/* < 100 % */}
              <div
                onClick={() => handlePenagihanStatusFilterClick('kurang_100')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  penagihanStatusFilter === 'kurang_100'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>&lt; 100 %</span>
                <span className='font-bold shrink-0'>
                  {stats.penagihan_kurang_100 ?? 0}
                </span>
              </div>

              {/* 100% */}
              <div
                onClick={() => handlePenagihanStatusFilterClick('100')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  penagihanStatusFilter === '100'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>100%</span>
                <span className='font-bold shrink-0'>
                  {stats.penagihan_100 ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* BAST */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0'>
                <CheckCircle2 className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                BAST
              </p>
            </div>

            <div className='grid grid-cols-3 gap-1.5 mt-auto'>
              {/* Terupload */}
              <div
                onClick={() => handleBastStatusFilterClick('uploaded')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  bastStatusFilter === 'uploaded'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Terupload</span>
                <span className='font-bold shrink-0'>
                  {stats.bast_uploaded ?? 0}
                </span>
              </div>

              {/* Belum diupload */}
              <div
                onClick={() => handleBastStatusFilterClick('pending')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  bastStatusFilter === 'pending'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Belum diupload</span>
                <span className='font-bold shrink-0'>
                  {stats.bast_pending ?? 0}
                </span>
              </div>

              {/* Tanpa BAST */}
              <div
                onClick={() => handleBastStatusFilterClick('tanpa_bast')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  bastStatusFilter === 'tanpa_bast'
                    ? 'border-slate-500 bg-slate-100 text-slate-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='truncate mr-1'>Tanpa BAST</span>
                <span className='font-bold shrink-0'>
                  {stats.bast_tanpa ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Total Nominal */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <TrendingUp className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Nominal
              </p>
            </div>

            <div className='flex items-center justify-between mt-auto pt-1'>
              <span className='text-base sm:text-lg font-bold text-emerald-700 truncate'>
                {formatRupiah(stats.total_nominal ?? 0)}
              </span>
            </div>
          </div>
        </div>
      )}

      {showPerencanaan && stats && (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-9 gap-4 w-full'>
          {/* Total Project */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPH</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.sph_only ?? 0}
                </span>
              </div>

              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.total_spk}
                </span>
              </div>
            </div>
          </div>

          {/* PO Divisi */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <CheckCircle2 className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                PO Divisi
              </p>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Sudah ter PO */}
              <div
                onClick={() => handlePoDivisiFilterClick('completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  poDivisiFilter === 'completed'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Sudah ter PO</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.po_divisi_completed}
                </span>
              </div>

              {/* Belum ter PO */}
              <div
                onClick={() => handlePoDivisiFilterClick('not_completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  poDivisiFilter === 'not_completed'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Belum ter PO</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.po_divisi_not_completed}
                </span>
              </div>
            </div>
          </div>

          {/* Gambar Kerja */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-blue-100 flex items-center justify-center text-blue-600 shrink-0'>
                <ImageIcon className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Gambar Kerja
              </p>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Sudah */}
              <div
                onClick={() => handleGambarKerjaFilterClick('completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  gambarKerjaFilter === 'completed'
                    ? 'border-blue-500 bg-blue-55 text-blue-700 font-semibold animate-none'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Lengkap</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.gambar_kerja_completed}
                </span>
              </div>

              {/* Belum */}
              <div
                onClick={() => handleGambarKerjaFilterClick('not_completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  gambarKerjaFilter === 'not_completed'
                    ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Belum Lengkap</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.gambar_kerja_not_completed}
                </span>
              </div>
            </div>
          </div>

          {/* Dokubah */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <FileEdit className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Dokubah
              </p>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Sudah */}
              <div
                onClick={() => handleDokubahFilterClick('completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dokubahFilter === 'completed'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Selesai</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.dokubah_completed}
                </span>
              </div>

              {/* Belum */}
              <div
                onClick={() => handleDokubahFilterClick('not_completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dokubahFilter === 'not_completed'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Belum Selesai</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.dokubah_not_completed}
                </span>
              </div>
            </div>
          </div>

          {/* Stok Material */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-violet-100 flex items-center justify-center text-violet-600 shrink-0'>
                <Package className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Stok Material
              </p>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Sudah */}
              <div
                onClick={() => handleStokMaterialFilterClick('completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  stokMaterialFilter === 'completed'
                    ? 'border-violet-500 bg-violet-50 text-violet-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Sudah Update</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.stok_material_completed}
                </span>
              </div>

              {/* Belum */}
              <div
                onClick={() => handleStokMaterialFilterClick('not_completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  stokMaterialFilter === 'not_completed'
                    ? 'border-violet-500 bg-violet-55 text-violet-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Belum Update</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.stok_material_not_completed}
                </span>
              </div>
            </div>
          </div>

          {/* Perintah Produksi */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-rose-100 flex items-center justify-center text-rose-600 shrink-0'>
                <Hammer className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-rose-600 uppercase tracking-wider'>
                Perintah Produksi
              </p>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Sudah */}
              <div
                onClick={() => handleProduksiFilterClick('completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  produksiFilter === 'completed'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Sudah Diupload</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.produksi_completed}
                </span>
              </div>

              {/* Belum */}
              <div
                onClick={() => handleProduksiFilterClick('not_completed')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  produksiFilter === 'not_completed'
                    ? 'border-rose-55 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-slate-100 hover:border-slate-300 text-slate-600'
                )}
              >
                <span className='leading-tight'>Belum Diupload</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.produksi_not_completed}
                </span>
              </div>
            </div>
          </div>

          {/* Deadline Dekat */}
          <div
            onClick={() => handleDashboardFilterClick('deadline_dekat')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-amber-400 select-none',
              dashboardFilter === 'deadline_dekat'
                ? 'border-amber-500 bg-amber-50/50 ring-2 ring-amber-500/20'
                : 'border-amber-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <Clock className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-amber-600 uppercase tracking-wider'>
                  Deadline Dekat
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {stats.deadline_dekat}
                </p>
              </div>
            </div>
            {dashboardFilter === 'deadline_dekat' && (
              <span className='text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Overdue */}
          <div
            onClick={() => handleDashboardFilterClick('overdue')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-red-400 select-none',
              dashboardFilter === 'overdue'
                ? 'border-red-500 bg-red-50/50 ring-2 ring-red-500/20'
                : 'border-red-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 shrink-0'>
                <AlertCircle className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-red-600 uppercase tracking-wider'>
                  Overdue
                </p>
                <p className='text-xl font-bold text-red-800'>
                  {stats.overdue}
                </p>
              </div>
            </div>
            {dashboardFilter === 'overdue' && (
              <span className='text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Selesai */}
          <div
            onClick={() => handleDashboardFilterClick('selesai')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-emerald-400 select-none',
              dashboardFilter === 'selesai'
                ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                : 'border-emerald-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <CheckCircle2 className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-emerald-600 uppercase tracking-wider'>
                  Selesai
                </p>
                <p className='text-xl font-bold text-emerald-800'>
                  {stats.selesai}
                </p>
              </div>
            </div>
            {dashboardFilter === 'selesai' && (
              <span className='text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>
        </div>
      )}

      {showMarketingFilter && stats && (
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full'>
          {/* Total Projek */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

            <div className='flex flex-wrap gap-1.5 mt-auto'>
              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>{stats.total_spk}</span>
              </div>

              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Terbit SPH, Belum terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>{stats.sph_only ?? 0}</span>
              </div>

              {/* Belum Terbit SPH & SPK */}
              <div
                onClick={() => handleDashboardFilterClick('belum_sph_spk')}
                className={cn(
                  'flex-1 min-w-[90px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'belum_sph_spk'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Belum Terbit SPH & SPK</span>
                <span className='font-bold shrink-0 ml-1'>{stats.belum_sph_spk ?? 0}</span>
              </div>
            </div>
          </div>

          {/* Deadline Dekat */}
          <div
            onClick={() => handleDashboardFilterClick('deadline_dekat')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-amber-400 select-none',
              dashboardFilter === 'deadline_dekat'
                ? 'border-amber-500 bg-amber-50/50 ring-2 ring-amber-500/20'
                : 'border-amber-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <Clock className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-amber-600 uppercase tracking-wider'>
                  Deadline Dekat
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {stats.deadline_dekat}
                </p>
              </div>
            </div>
            {dashboardFilter === 'deadline_dekat' && (
              <span className='text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Overdue */}
          <div
            onClick={() => handleDashboardFilterClick('overdue')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-red-400 select-none',
              dashboardFilter === 'overdue'
                ? 'border-red-500 bg-red-50/50 ring-2 ring-red-500/20'
                : 'border-red-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 shrink-0'>
                <AlertCircle className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-red-600 uppercase tracking-wider'>
                  Overdue
                </p>
                <p className='text-xl font-bold text-red-800'>
                  {stats.overdue}
                </p>
              </div>
            </div>
            {dashboardFilter === 'overdue' && (
              <span className='text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Selesai */}
          <div
            onClick={() => handleDashboardFilterClick('selesai')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-emerald-400 select-none',
              dashboardFilter === 'selesai'
                ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                : 'border-emerald-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <CheckCircle2 className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-emerald-600 uppercase tracking-wider'>
                  Selesai
                </p>
                <p className='text-xl font-bold text-emerald-800'>
                  {stats.selesai}
                </p>
              </div>
            </div>
            {dashboardFilter === 'selesai' && (
              <span className='text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>
        </div>
      )}

      {(showPengirimanV2 || showQC) && stats && (
        <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full'>
          {/* Total Project */}
          <div
            onClick={() => handleDashboardFilterClick(null)}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-slate-400 select-none',
              dashboardFilter === null
                ? 'border-slate-500 bg-slate-50 ring-2 ring-slate-500/20'
                : 'border-slate-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                  Total Projek
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {stats.total_project}
                </p>
              </div>
            </div>
            {dashboardFilter === null && (
              <span className='text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Deadline Dekat */}
          <div
            onClick={() => handleDashboardFilterClick('deadline_dekat')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-amber-400 select-none',
              dashboardFilter === 'deadline_dekat'
                ? 'border-amber-500 bg-amber-50/50 ring-2 ring-amber-500/20'
                : 'border-amber-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <Clock className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-amber-600 uppercase tracking-wider'>
                  Deadline Dekat
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {stats.deadline_dekat}
                </p>
              </div>
            </div>
            {dashboardFilter === 'deadline_dekat' && (
              <span className='text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Overdue */}
          <div
            onClick={() => handleDashboardFilterClick('overdue')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-red-400 select-none',
              dashboardFilter === 'overdue'
                ? 'border-red-500 bg-red-50/50 ring-2 ring-red-500/20'
                : 'border-red-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 shrink-0'>
                <AlertCircle className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-red-600 uppercase tracking-wider'>
                  Overdue
                </p>
                <p className='text-xl font-bold text-red-800'>
                  {stats.overdue}
                </p>
              </div>
            </div>
            {dashboardFilter === 'overdue' && (
              <span className='text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* QC — qc page only */}
          {showQC && (
            <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
              <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
                <div className='h-6 w-6 rounded bg-violet-100 flex items-center justify-center text-violet-600 shrink-0'>
                  <CheckCircle2 className='h-3.5 w-3.5' />
                </div>
                <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                  QC
                </p>
              </div>

              <div className='flex flex-row gap-1.5 mt-auto'>
                {/* Ter QC 100% */}
                <div
                  onClick={() => handleQcStatusFilterClick('completed')}
                  className={cn(
                    'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                    qcStatusFilter === 'completed'
                      ? 'border-violet-500 bg-violet-50 text-violet-700 font-semibold'
                      : 'border-slate-100 hover:border-slate-300 text-slate-600'
                  )}
                >
                  <span className='truncate mr-1'>Ter QC 100%</span>
                  <span className='font-bold'>{stats.qc_completed ?? 0}</span>
                </div>

                {/* Belum 100% */}
                <div
                  onClick={() => handleQcStatusFilterClick('not_completed')}
                  className={cn(
                    'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                    qcStatusFilter === 'not_completed'
                      ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                      : 'border-slate-100 hover:border-slate-300 text-slate-600'
                  )}
                >
                  <span className='truncate mr-1'>Belum 100%</span>
                  <span className='font-bold'>
                    {stats.qc_not_completed ?? 0}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Pengiriman — pengiriman-v2 only */}
          {showPengirimanV2 && (
            <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
              <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
                <div className='h-6 w-6 rounded bg-blue-100 flex items-center justify-center text-blue-600 shrink-0'>
                  <Truck className='h-3.5 w-3.5' />
                </div>
                <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                  Pengiriman
                </p>
              </div>

              <div className='flex flex-row gap-1.5 mt-auto'>
                {/* Terkirim 100% */}
                <div
                  onClick={() => handlePengirimanStatusFilterClick('completed')}
                  className={cn(
                    'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                    pengirimanStatusFilter === 'completed'
                      ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                      : 'border-slate-100 hover:border-slate-300 text-slate-600'
                  )}
                >
                  <span className='truncate mr-1'>Terkirim 100%</span>
                  <span className='font-bold'>
                    {stats.pengiriman_completed ?? 0}
                  </span>
                </div>

                {/* Belum 100% */}
                <div
                  onClick={() =>
                    handlePengirimanStatusFilterClick('not_completed')
                  }
                  className={cn(
                    'flex-1 flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                    pengirimanStatusFilter === 'not_completed'
                      ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                      : 'border-slate-100 hover:border-slate-300 text-slate-600'
                  )}
                >
                  <span className='truncate mr-1'>Belum 100%</span>
                  <span className='font-bold'>
                    {stats.pengiriman_not_completed ?? 0}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {(showProduksi || showPurchasing) && stats && (
        <div
          className={cn(
            'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full',
            'lg:grid-cols-6'
          )}
        >
          {/* Total Projek */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div 
              className='flex items-center gap-2 border-b border-slate-100 pb-2 cursor-pointer'
              onClick={() => handleDashboardFilterClick(null)}
            >
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

            <div className='grid grid-cols-2 gap-1.5 mt-auto'>
              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPH</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.sph_only ?? 0}
                </span>
              </div>

              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>
                  {stats.total_spk}
                </span>
              </div>
            </div>
          </div>

          {/* Overdue */}
          {!showProduksi && (
            <div
              onClick={() => handleDashboardFilterClick('overdue')}
              className={cn(
                'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-red-400 select-none',
                dashboardFilter === 'overdue'
                  ? 'border-red-500 bg-red-50/50 ring-2 ring-red-500/20'
                  : 'border-red-200 bg-white'
              )}
            >
              <div className='flex items-center gap-3'>
                <div className='h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 shrink-0'>
                  <AlertCircle className='h-5 w-5' />
                </div>
                <div>
                  <p className='text-[10px] font-bold text-red-600 uppercase tracking-wider'>
                    Overdue
                  </p>
                  <p className='text-xl font-bold text-red-800'>
                    {stats.overdue}
                  </p>
                </div>
              </div>
              {dashboardFilter === 'overdue' && (
                <span className='text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                  Active
                </span>
              )}
            </div>
          )}

          {/* Produksi Selesai */}
          <div
            onClick={() =>
              handleDashboardFilterClick(
                showProduksi ? 'produksi_selesai' : 'selesai'
              )
            }
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-emerald-400 select-none',
              dashboardFilter === (showProduksi ? 'produksi_selesai' : 'selesai')
                ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                : 'border-emerald-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0'>
                <CheckCircle2 className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-emerald-600 uppercase tracking-wider'>
                  Produksi Selesai
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {showProduksi
                    ? (stats.produksi_selesai ?? 0)
                    : stats.selesai}
                </p>
              </div>
            </div>
            {dashboardFilter === (showProduksi ? 'produksi_selesai' : 'selesai') && (
              <span className='text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Produksi In Progress */}
          <div
            onClick={() =>
              handleDashboardFilterClick(
                showProduksi ? 'produksi_on_progress' : 'on_progress'
              )
            }
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-blue-400 select-none',
              dashboardFilter === (showProduksi ? 'produksi_on_progress' : 'on_progress')
                ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/20'
                : 'border-blue-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 shrink-0'>
                <Activity className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-blue-600 uppercase tracking-wider'>
                  Produksi In Progress
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {showProduksi
                    ? (stats.produksi_on_progress ?? 0)
                    : stats.on_progress}
                </p>
              </div>
            </div>
            {dashboardFilter === (showProduksi ? 'produksi_on_progress' : 'on_progress') && (
              <span className='text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Belum Produksi */}
          {showProduksi && (
            <div
              onClick={() => handleDashboardFilterClick('belum_produksi')}
              className={cn(
                'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-rose-400 select-none',
                dashboardFilter === 'belum_produksi'
                  ? 'border-rose-500 bg-rose-50/50 ring-2 ring-rose-500/20'
                  : 'border-rose-200 bg-white'
              )}
            >
              <div className='flex items-center gap-3'>
                <div className='h-10 w-10 rounded-lg bg-rose-100 flex items-center justify-center text-rose-600 shrink-0'>
                  <Hammer className='h-5 w-5' />
                </div>
                <div>
                  <p className='text-[10px] font-bold text-rose-600 uppercase tracking-wider'>
                    Belum Produksi
                  </p>
                  <p className='text-xl font-bold text-slate-800'>
                    {stats.belum_produksi}
                  </p>
                </div>
              </div>
              {dashboardFilter === 'belum_produksi' && (
                <span className='text-[10px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                  Active
                </span>
              )}
            </div>
          )}

          
          {/* Deadline Terdekat */}
          <div
            onClick={() => handleDashboardFilterClick('deadline_dekat')}
            className={cn(
              'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-amber-400 select-none',
              dashboardFilter === 'deadline_dekat'
                ? 'border-amber-500 bg-amber-50/50 ring-2 ring-amber-500/20'
                : 'border-amber-200 bg-white'
            )}
          >
            <div className='flex items-center gap-3'>
              <div className='h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 shrink-0'>
                <Clock className='h-5 w-5' />
              </div>
              <div>
                <p className='text-[10px] font-bold text-amber-600 uppercase tracking-wider'>
                  Deadline Dekat
                </p>
                <p className='text-xl font-bold text-slate-800'>
                  {stats.deadline_dekat}
                </p>
              </div>
            </div>
            {dashboardFilter === 'deadline_dekat' && (
              <span className='text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                Active
              </span>
            )}
          </div>

          {/* Overdue Produksi — hanya produksi */}
          {showProduksi && (
            <div
              onClick={() => handleDashboardFilterClick('overdue_produksi')}
              className={cn(
                'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-red-500 select-none',
                dashboardFilter === 'overdue_produksi'
                  ? 'border-red-600 bg-red-100/60 ring-2 ring-red-600/20'
                  : 'border-red-300 bg-red-50/40'
              )}
            >
              <div className='flex items-center gap-3'>
                <div className='h-10 w-10 rounded-lg bg-red-200/70 flex items-center justify-center text-red-700 shrink-0'>
                  <AlertTriangle className='h-5 w-5' />
                </div>
                <div>
                  <p className='text-[10px] font-bold text-red-700 uppercase tracking-wider'>
                    Overdue Produksi
                  </p>
                  <p className='text-xl font-bold text-red-900'>
                    {stats.overdue_produksi ?? 0}
                  </p>
                </div>
              </div>
              {dashboardFilter === 'overdue_produksi' && (
                <span className='text-[10px] bg-red-200 text-red-800 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                  Active
                </span>
              )}
            </div>
          )}

          {/* PO Supplier — hanya purchasing */}
          {showPurchasing && (
            <div
              onClick={() => handleDashboardFilterClick('po_supplier')}
              className={cn(
                'flex items-center justify-between p-4 rounded-xl border cursor-pointer shadow-sm transition-all duration-300 hover:shadow-md hover:border-violet-400 select-none',
                dashboardFilter === 'po_supplier'
                  ? 'border-violet-500 bg-violet-50/50 ring-2 ring-violet-500/20'
                  : 'border-violet-200 bg-white'
              )}
            >
              <div className='flex items-center gap-3'>
                <div className='h-10 w-10 rounded-lg bg-violet-100 flex items-center justify-center text-violet-600 shrink-0'>
                  <Truck className='h-5 w-5' />
                </div>
                <div>
                  <p className='text-[10px] font-bold text-violet-600 uppercase tracking-wider'>
                    PO Supplier
                  </p>
                  <p className='text-xl font-bold text-slate-800'>
                    {stats.po_supplier ?? 0}
                  </p>
                </div>
              </div>
              {dashboardFilter === 'po_supplier' && (
                <span className='text-[10px] bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-semibold animate-pulse'>
                  Active
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {showAllDashboard && stats && (
        <div className='grid grid-cols-1 md:grid-cols-3 gap-4 w-full'>
          {/* Total Projek */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Total Projek
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_project}
              </span>
            </div>

                        <div className='flex flex-wrap gap-1.5 mt-auto'>
              {/* Terbit SPK */}
              <div
                onClick={() => handleDashboardFilterClick('spk')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'spk'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>{stats.total_spk}</span>
              </div>

              {/* Terbit SPH */}
              <div
                onClick={() => handleDashboardFilterClick('sph_only')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'sph_only'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Terbit SPH, Belum terbit SPK</span>
                <span className='font-bold shrink-0 ml-1'>{stats.sph_only ?? 0}</span>
              </div>

              {/* Belum Terbit SPH & SPK */}
              <div
                onClick={() => handleDashboardFilterClick('belum_sph_spk')}
                className={cn(
                  'flex-1 min-w-[90px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'belum_sph_spk'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Belum Terbit SPH & SPK</span>
                <span className='font-bold shrink-0 ml-1'>{stats.belum_sph_spk ?? 0}</span>
              </div>
            </div>
          </div>

          {/* Pantau SPK */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Pantau SPK
              </p>
              <span className='ml-auto text-lg font-bold text-slate-800'>
                {stats.total_spk}
              </span>
            </div>

            <div className='flex flex-wrap gap-1.5 mt-auto'>
              {/* Selesai */}
              <div
                onClick={() => handleDashboardFilterClick('selesai')}
                className={cn(
                  'flex-1 min-w-[90px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'selesai'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-semibold'
                    : 'border-indigo-100 bg-indigo-50/50 hover:border-indigo-300 text-indigo-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Selesai</span>
                <span className='font-bold shrink-0 ml-1'>{stats.selesai ?? 0}</span>
              </div>

              {/* On Progress */}
              <div
                onClick={() => handleDashboardFilterClick('on_progress')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'on_progress'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>On Progres</span>
                <span className='font-bold shrink-0 ml-1'>{stats.on_progress ?? 0}</span>
              </div>

              {/* Belum Produksi */}
              <div
                onClick={() => handleDashboardFilterClick('belum_produksi')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'belum_produksi'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Belum Produksi</span>
                <span className='font-bold shrink-0 ml-1'>{stats.belum_produksi ?? 0}</span>
              </div>
            </div>
          </div>

          {/* Perhatian */}
          <div className='flex flex-col gap-2 p-4 rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:shadow-md'>
            <div className='flex items-center gap-2 border-b border-slate-100 pb-2'>
              <div className='h-6 w-6 rounded bg-slate-100 flex items-center justify-center text-slate-600 shrink-0'>
                <Briefcase className='h-3.5 w-3.5' />
              </div>
              <p className='text-[10px] font-bold text-slate-500 uppercase tracking-wider'>
                Perhatian
              </p>
            </div>

            <div className='flex flex-wrap gap-1.5 mt-auto'>
              {/* Deadline Dekat*/}
              <div
                onClick={() => handleDashboardFilterClick('deadline_dekat')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'deadline_dekat'
                    ? 'border-amber-500 bg-amber-50 text-amber-700 font-semibold'
                    : 'border-amber-100 bg-amber-50/50 hover:border-amber-300 text-amber-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Deadline Dekat</span>
                <span className='font-bold shrink-0 ml-1'>{stats.deadline_dekat ?? 0}</span>
              </div>

              {/* Overdue */}
              <div
                onClick={() => handleDashboardFilterClick('overdue')}
                className={cn(
                  'flex-1 min-w-[70px] flex items-center justify-between p-1.5 rounded-lg border cursor-pointer text-[10px] select-none transition-all',
                  dashboardFilter === 'overdue'
                    ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                    : 'border-rose-100 bg-rose-50/50 hover:border-rose-300 text-rose-700'
                )}
              >
                <span className='mr-1 font-medium leading-tight'>Overdue</span>
                <span className='font-bold shrink-0 ml-1'>{stats.overdue ?? 0}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        className={cn(
          'w-full max-w-full overflow-hidden',
          (showAllDashboard ||
            showPerencanaan ||
            showEngineer ||
            showProduksi ||
            showPurchasing ||
            showPengirimanV2 ||
            showQC ||
            showMarketingFilter ||
            showSPD ||
            showPiutang) &&
            'bg-white rounded-xl shadow-sm border border-neutral-200'
        )}
      >
        <div className='flex flex-col gap-4 p-4 w-full max-w-full overflow-hidden'>
          <div className='flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center'>
            <div className='flex flex-1 gap-2 items-center w-full sm:max-w-2xl'>
              <form
                method='GET'
                onSubmit={handleSearchSubmit}
                className='relative flex-1 min-w-[200px] sm:min-w-[250px]'
              >
                <Search className='absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none' />
                <Input
                  name='search'
                  placeholder='Search projects...'
                  className={cn('pl-8', searchInput && 'pr-8')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchSubmit();
                    }
                  }}
                />
                {searchInput && (
                  <button
                    type='button'
                    onClick={() => {
                      setSearchInput('');
                      const params = new URLSearchParams(searchParams.toString());
                      params.delete('search');
                      params.delete('page');
                      setSearch('');
                      setPage(1);
                      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
                    }}
                    className='absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground'
                  >
                    <X className='h-4 w-4' />
                  </button>
                )}
              </form>
              <Popover
                open={clientPopoverOpen}
                onOpenChange={setClientPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant='outline'
                    role='combobox'
                    className={cn(
                      'w-[200px] justify-between',
                      !clientId && 'text-muted-foreground'
                    )}
                  >
                    {clientId && clientId !== 'all'
                      ? clients.find(
                          (client) => client.id.toString() === clientId
                        )?.name || 'Select a client'
                      : 'All Clients'}
                    <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className='w-[300px] p-0' align='start'>
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder='Search clients...'
                      value={clientSearch}
                      onValueChange={setClientSearch}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {isLoadingClients
                          ? 'Loading clients...'
                          : 'No clients found.'}
                      </CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value='all'
                          onSelect={() => {
                            setClientPopoverOpen(false);
                            handleFilterParamChange('client_id', 'all');
                          }}
                        >
                          <Check
                            className={cn(
                              'mr-2 h-4 w-4',
                              clientId === 'all' ? 'opacity-100' : 'opacity-0'
                            )}
                          />
                          All Clients
                        </CommandItem>
                        {clients.map((client) => (
                          <CommandItem
                            value={client.id.toString()}
                            key={client.id}
                            onSelect={() => {
                              setClientPopoverOpen(false);
                              handleFilterParamChange('client_id', client.id.toString());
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
                      {hasNextPage && (
                        <div
                          ref={loadMoreRef}
                          className='py-4 flex justify-center items-center'
                        >
                          <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />
                          <span className='ml-2 text-xs text-muted-foreground'>
                            Loading more...
                          </span>
                        </div>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              {showMarketingFilter && (
                <Select
                  value={marketingId}
                  onValueChange={(v) => handleFilterParamChange('marketing_id', v)}
                >
                  <SelectTrigger className='w-[160px]'>
                    <SelectValue placeholder='All Marketing' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>All Marketing</SelectItem>
                    {marketingUsers.map((m) => (
                      <SelectItem key={m.id} value={m.id.toString()}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className='flex flex-wrap gap-2 items-center'>
              {showPiutang && (
                <Popover open={penerimaSpkPopoverOpen} onOpenChange={setPenerimaSpkPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={penerimaSpkPopoverOpen}
                      className={cn(
                        'h-9 justify-between min-w-[170px] max-w-[250px] font-normal text-sm bg-background',
                        selectedPenerimaSpkIds.length === 0 && 'text-muted-foreground'
                      )}
                    >
                      <div className="flex items-center gap-1.5 truncate mr-1">
                        <span className="truncate text-xs sm:text-sm text-foreground">
                          {selectedPenerimaSpkIds.length === 0
                            ? 'Penerima SPK'
                            : selectedPenerimaSpkIds.length === 1
                            ? dpsaGroupDivisions.find((d) => d.id.toString() === selectedPenerimaSpkIds[0])?.nama || '1 Penerima'
                            : `${selectedPenerimaSpkIds.length} Penerima SPK`}
                        </span>
                        {selectedPenerimaSpkIds.length > 1 && (
                          <Badge
                            variant="secondary"
                            className="h-5 px-1.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                          >
                            {selectedPenerimaSpkIds.length}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {selectedPenerimaSpkIds.length > 0 && (
                          <span
                            role="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearPenerimaSpk();
                            }}
                            className="rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Reset filter penerima SPK"
                          >
                            <X className="h-3 w-3" />
                          </span>
                        )}
                        <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                      </div>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[240px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Cari penerima SPK..." className="h-8 text-xs" />
                      <div className="flex items-center justify-between px-3 py-1.5 border-b text-xs text-muted-foreground bg-muted/30">
                        <span className="text-[11px] font-medium">
                          {selectedPenerimaSpkIds.length > 0
                            ? `${selectedPenerimaSpkIds.length} dipilih`
                            : 'Semua penerima SPK'}
                        </span>
                        {selectedPenerimaSpkIds.length > 0 ? (
                          <button
                            type="button"
                            onClick={handleClearPenerimaSpk}
                            className="text-[11px] text-blue-600 hover:text-blue-800 font-medium hover:underline cursor-pointer"
                          >
                            Reset
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSelectAllPenerimaSpk}
                            className="text-[11px] text-blue-600 hover:text-blue-800 font-medium hover:underline cursor-pointer"
                          >
                            Pilih Semua
                          </button>
                        )}
                      </div>
                      <CommandList className="max-h-[220px] overflow-y-auto p-1">
                        <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
                          Tidak ada divisi ditemukan.
                        </CommandEmpty>
                        <CommandGroup>
                          {dpsaGroupDivisions.map((d) => {
                            const isSelected = selectedPenerimaSpkIds.includes(d.id.toString());
                            return (
                              <CommandItem
                                key={d.id}
                                value={`${d.nama} ${d.nama_panjang || ''}`}
                                onSelect={() => handleTogglePenerimaSpk(d.id.toString())}
                                className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded-sm text-xs hover:bg-accent"
                              >
                                <Checkbox
                                  checked={isSelected}
                                  className="pointer-events-none"
                                />
                                <div className="flex flex-col min-w-0 flex-1 leading-tight">
                                  <span className={cn('truncate', isSelected && 'font-semibold text-primary')}>
                                    {d.nama}
                                  </span>
                                  {d.nama_panjang && (
                                    <span className="text-[10px] text-muted-foreground truncate">
                                      {d.nama_panjang}
                                    </span>
                                  )}
                                </div>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                      <div className="flex items-center justify-between p-2 border-t bg-muted/20 text-xs">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                          onClick={handleSelectAllPenerimaSpk}
                        >
                          {selectedPenerimaSpkIds.length === dpsaGroupDivisions.length ? 'Batal Semua' : 'Pilih Semua'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="default"
                          className="h-7 text-xs px-3 bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={() => setPenerimaSpkPopoverOpen(false)}
                        >
                          Selesai
                        </Button>
                      </div>
                    </Command>
                  </PopoverContent>
                </Popover>
              )}
              <Popover open={divisiPopoverOpen} onOpenChange={setDivisiPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={divisiPopoverOpen}
                    className={cn(
                      'h-9 justify-between min-w-[150px] max-w-[240px] font-normal text-sm bg-background',
                      selectedDivisiIds.length === 0 && 'text-muted-foreground'
                    )}
                  >
                    <div className="flex items-center gap-1.5 truncate mr-1">
                      <span className="truncate text-xs sm:text-sm text-foreground">
                        {selectedDivisiIds.length === 0
                          ? 'Semua Divisi'
                          : selectedDivisiIds.length === 1
                          ? divisions.find((d) => d.id.toString() === selectedDivisiIds[0])?.nama || '1 Divisi'
                          : `${selectedDivisiIds.length} Divisi`}
                      </span>
                      {selectedDivisiIds.length > 1 && (
                        <Badge
                          variant="secondary"
                          className="h-5 px-1.5 text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200"
                        >
                          {selectedDivisiIds.length}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {selectedDivisiIds.length > 0 && (
                        <span
                          role="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearDivisi();
                          }}
                          className="rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                          title="Reset filter divisi"
                        >
                          <X className="h-3 w-3" />
                        </span>
                      )}
                      <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                    </div>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[240px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Cari divisi..." className="h-8 text-xs" />
                    <div className="flex items-center justify-between px-3 py-1.5 border-b text-xs text-muted-foreground bg-muted/30">
                      <span className="text-[11px] font-medium">
                        {selectedDivisiIds.length > 0
                          ? `${selectedDivisiIds.length} dipilih`
                          : 'Semua divisi'}
                      </span>
                      {selectedDivisiIds.length > 0 ? (
                        <button
                          type="button"
                          onClick={handleClearDivisi}
                          className="text-[11px] text-blue-600 hover:text-blue-800 font-medium hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSelectAllDivisi}
                          className="text-[11px] text-blue-600 hover:text-blue-800 font-medium hover:underline cursor-pointer"
                        >
                          Pilih Semua
                        </button>
                      )}
                    </div>
                    <CommandList className="max-h-[220px] overflow-y-auto p-1">
                      <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
                        Tidak ada divisi ditemukan.
                      </CommandEmpty>
                      <CommandGroup>
                        {divisions.map((d) => {
                          const isSelected = selectedDivisiIds.includes(d.id.toString());
                          return (
                            <CommandItem
                              key={d.id}
                              value={`${d.nama} ${d.nama_panjang || ''}`}
                              onSelect={() => handleToggleDivisi(d.id.toString())}
                              className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded-sm text-xs hover:bg-accent"
                            >
                              <Checkbox
                                checked={isSelected}
                                className="pointer-events-none"
                              />
                              <div className="flex flex-col min-w-0 flex-1 leading-tight">
                                <span className={cn('truncate', isSelected && 'font-semibold text-primary')}>
                                  {d.nama}
                                </span>
                                {d.nama_panjang && (
                                  <span className="text-[10px] text-muted-foreground truncate">
                                    {d.nama_panjang}
                                  </span>
                                )}
                              </div>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </CommandList>
                    <div className="flex items-center justify-between p-2 border-t bg-muted/20 text-xs">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                        onClick={handleSelectAllDivisi}
                      >
                        {selectedDivisiIds.length === divisions.length ? 'Batal Semua' : 'Pilih Semua'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="default"
                        className="h-7 text-xs px-3 bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={() => setDivisiPopoverOpen(false)}
                      >
                        Selesai
                      </Button>
                    </div>
                  </Command>
                </PopoverContent>
              </Popover>

              <Select
                value={selectedMonth}
                onValueChange={(v: string) => handleFilterParamChange('month', v)}
              >
                <SelectTrigger className='w-[130px]'>
                  <SelectValue placeholder='Month' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Months</SelectItem>
                  <SelectItem value='1'>January</SelectItem>
                  <SelectItem value='2'>February</SelectItem>
                  <SelectItem value='3'>March</SelectItem>
                  <SelectItem value='4'>April</SelectItem>
                  <SelectItem value='5'>May</SelectItem>
                  <SelectItem value='6'>June</SelectItem>
                  <SelectItem value='7'>July</SelectItem>
                  <SelectItem value='8'>August</SelectItem>
                  <SelectItem value='9'>September</SelectItem>
                  <SelectItem value='10'>October</SelectItem>
                  <SelectItem value='11'>November</SelectItem>
                  <SelectItem value='12'>December</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={selectedYear}
                onValueChange={(v: string) => handleFilterParamChange('year', v)}
              >
                <SelectTrigger className='w-[110px]'>
                  <SelectValue placeholder='Year' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All Years</SelectItem>
                  {Array.from(
                    { length: 5 },
                    (_, i) => new Date().getFullYear() - i
                  ).map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* {!onlyShowDetail && !showAllDashboard && (
              <Button
                onClick={handleCreate}
                className='bg-orange-600 hover:bg-orange-700'
              >
                <Plus className='mr-2 h-4 w-4' />
                New Project
              </Button>
            )} */}
          </div>

          {(showProduksi || showPerencanaan || showPengirimanV2 || showQC) && selectedProjectIds.length > 0 && (
            <div className='flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-900 shadow-sm animate-in fade-in slide-in-from-top-1 duration-200'>
              <div className='flex items-center gap-2 text-xs font-semibold'>
                <CheckCircle2 className='h-4 w-4 text-emerald-600' />
                <span>{selectedProjectIds.length} project dipilih</span>
              </div>
              <div className='flex items-center gap-2'>
                {showPengirimanV2 ? (
                  <Button
                    size='sm'
                    disabled={isExporting}
                    onClick={() => handleExportRealisasiSelected()}
                    className='h-8 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs'
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className='h-3.5 w-3.5 animate-spin' />
                        Menyiapkan Realisasi...
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className='h-3.5 w-3.5' />
                        Export Realisasi
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    size='sm'
                    disabled={isExporting}
                    onClick={() => handleExportExcelSelected()}
                    className='h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs'
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className='h-3.5 w-3.5 animate-spin' />
                        Menyiapkan Excel...
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className='h-3.5 w-3.5' />
                        Export Excel
                      </>
                    )}
                  </Button>
                )}
                <Button
                  size='sm'
                  variant='outline'
                  disabled={isExporting}
                  onClick={() => setSelectedProjectIds([])}
                  className='h-8 text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-900 bg-white'
                >
                  Batal
                </Button>
              </div>
            </div>
          )}

          <div className='rounded-md border overflow-x-auto w-full'>
            <Table>
              <TableHeader className='bg-neutral-50'>
                <TableRow>
                  {(showProduksi || showPerencanaan || showPengirimanV2 || showQC) && (
                    <TableHead className='w-[40px] px-3 text-center'>
                      <Checkbox
                        checked={
                          isAllDisplayedSelected
                            ? true
                            : isSomeDisplayedSelected
                            ? 'indeterminate'
                            : false
                        }
                        onCheckedChange={handleToggleSelectAllDisplayed}
                        aria-label='Select all projects'
                      />
                    </TableHead>
                  )}
                  <TableHead
                    className={cn(
                      'w-[50px]',
                      showAllDashboard &&
                        'min-w-[50px] max-w-[50px] sticky left-0 bg-neutral-50 z-20'
                    )}
                  >
                    #
                  </TableHead>
                  <TableHead
                    className={cn(
                      'text-left',
                      showAllDashboard
                        ? 'w-[90px] min-w-[90px] max-w-[90px] sticky left-[50px] bg-neutral-50 z-20'
                        : 'w-[100px]'
                    )}
                  >
                    ACTION
                  </TableHead>
                  {showAllDashboard ? (
                    <>
                      <TableHead className='w-[110px] min-w-[110px] max-w-[110px] sticky left-[140px] bg-neutral-50 z-20'>
                        MKT
                      </TableHead>
                      <TableHead className='w-[160px] min-w-[160px] max-w-[160px] sticky left-[250px] bg-neutral-50 z-20 border-r border-neutral-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]'>
                        CLIENT
                      </TableHead>
                      <TableHead>NAMA PROJEK</TableHead>
                      <TableHead>NO SPK</TableHead>
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => handleSortChange('spk_masuk')}
                      >
                        <div className='flex items-center gap-1'>
                          SPK MASUK
                          {sortBy === 'spk_masuk' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                      <TableHead>TEAM</TableHead>
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => handleSortChange('deadline')}
                      >
                        <div className='flex items-center gap-1'>
                          DEADLINE
                          {sortBy === 'deadline' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => handleSortChange('sisa_hari')}
                      >
                        <div className='flex items-center gap-1'>
                          SISA HARI
                          {sortBy === 'sisa_hari' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                      <TableHead className='text-center min-w-[140px]'>
                        <div className='flex flex-col items-center'>
                          <span>CATATAN</span>
                          <span>KETERLAMBATAN</span>
                        </div>
                      </TableHead>
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group text-center'
                        onClick={() => handleSortChange('readiness_percentage')}
                      >
                        <div className='flex items-center justify-center gap-1'>
                          <div className='flex flex-col items-center'>
                            <span>KESIAPAN</span>
                            <span>LOKASI</span>
                          </div>
                          {sortBy === 'readiness_percentage' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                    </>
                  ) : (
                    <>
                      {!showProduksi && !showPurchasing && (
                        <TableHead>MKT</TableHead>
                      )}
                      {!showPiutang && <TableHead>CLIENT</TableHead>}
                      {showPiutang && <TableHead>CLIENT (PENERBIT SPK)</TableHead>}
                      {showPiutang && <TableHead>PENERIMA SPK</TableHead>}
                      {(!showSPD || showEngineer) && <TableHead>NO SPK</TableHead>}
                      {showPiutang && <TableHead>NOMINAL</TableHead>}
                      {showMarketingFilter && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('tanggal_spk')}
                        >
                          <div className='flex items-center gap-1'>
                            TGL SPK
                            {sortBy === 'tanggal_spk' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('spk_masuk')}
                        >
                          <div className='flex items-center gap-1'>
                            SPK MASUK
                            {sortBy === 'spk_masuk' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      {(showMarketingFilter || showPerencanaan || showEngineer) && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('spk_diupload')}
                        >
                          <div className='flex items-center gap-1'>
                            SPK DIUPLOAD
                            {sortBy === 'spk_diupload' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                      {!showSPD &&
                        !showProduksi &&
                        !showPurchasing &&
                        !showPengirimanV2 &&
                        !showQC && <TableHead>NO SPH</TableHead>}
                      {!showSPD && (
                        <>
                          {!showMarketingFilter && !showPiutang && (
                            <TableHead
                              className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                              onClick={() => handleSortChange('prioritas')}
                            >
                              <div className='flex items-center gap-1'>
                                PRIORITAS
                                {sortBy === 'prioritas' ? (
                                  sortOrder === 'asc' ? (
                                    <ArrowUp className='h-3 w-3' />
                                  ) : (
                                    <ArrowDown className='h-3 w-3' />
                                  )
                                ) : (
                                  <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                                )}
                              </div>
                            </TableHead>
                          )}
                          <TableHead>TEAM</TableHead>
                        </>
                      )}
                      {showPiutang && (
                    <TableHead
                      className='text-center cursor-pointer hover:bg-neutral-100 transition-colors group'
                      onClick={() => handleSortChange('progres_produksi')}
                    >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>PRODUKSI</span>
                        </div>

                        {sortBy === 'progres_produksi' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                      </div>
                    </TableHead>
                      )}
                      {showPiutang && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('progres_pengiriman')}
                        >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>PENGIRIMAN</span>
                        </div>
                            {sortBy === 'progres_pengiriman' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                      {showPiutang && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group text-center'
                          onClick={() => handleSortChange('bast')}
                        >
                          <div className='flex items-center justify-center gap-1'>
                            <span>BAST</span>
                            {sortBy === 'bast' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                      {showPiutang && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('total_penagihan')}
                        >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>TOTAL</span>
                          <span>PENAGIHAN</span>
                        </div>
                            {sortBy === 'total_penagihan' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                      {showEngineer && <TableHead>TEAM</TableHead>}
                      {showEngineer && <TableHead>PIC</TableHead>}
                      {!showPiutang && (
                        <TableHead>NAMA PROJEK</TableHead>
                      )}
                      {(showMarketingFilter || showPerencanaan || showProduksi) && (
                        <TableHead className='text-center min-w-[140px]'>
                          <div className='flex flex-col items-center'>
                            <span>CATATAN</span>
                          </div>
                        </TableHead>
                      )}
                    </>
                  )}
                  {!showAllDashboard && !showSPD && !showPiutang && (
                    <>
                      {showPerencanaan && (
                        <TableHead>DEADLINE SPK</TableHead>
                      )}
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => {
                          if (sortBy === 'deadline') {
                            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSortBy('deadline');
                            setSortOrder('asc');
                          }
                          setPage(1);
                        }}
                      >
                        <div className='flex items-center gap-1'>
                          DEADLINE
                          {sortBy === 'deadline' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>

                      {!showPiutang && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('sisa_hari')}
                        >
                          <div className='flex items-center gap-1'>
                            SISA HARI
                            {sortBy === 'sisa_hari' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                      {(showMarketingFilter || showPerencanaan || showPengirimanV2) && (
                        <TableHead className='text-center min-w-[140px]'>
                          <div className='flex flex-col items-center'>
                            <span>CATATAN</span>
                            <span>KETERLAMBATAN</span>
                          </div>
                        </TableHead>
                      )}
                      {(showMarketingFilter || showPerencanaan || showPengirimanV2) && (
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group text-center'
                          onClick={() => handleSortChange('readiness_percentage')}
                        >
                          <div className='flex items-center justify-center gap-1'>
                            <div className='flex flex-col items-center'>
                              <span>KESIAPAN</span>
                              <span>LOKASI</span>
                            </div>
                            {sortBy === 'readiness_percentage' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                      )}
                    </>
                  )}
                  {!showAllDashboard &&
                    !showMarketingFilter &&
                    !showProduksi &&
                    !showPurchasing &&
                    !showPiutang &&
                    !showPengirimanV2 &&
                    !showQC && (
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => handleSortChange('need_design')}
                      >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PAKAI</span>
                          <span>DESAIN</span>
                        </div>
                          {sortBy === 'need_design' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                    )}
                  {!showAllDashboard &&
                    !showPurchasing &&
                    !showPiutang &&
                    !showQC && (
                      <TableHead className='text-center'>
                        <div className="flex flex-col items-center">
                          <span>FILE</span>
                          <span>PENDUKUNG</span>
                        </div>
                      </TableHead>
                    )}
                  {!showAllDashboard && !showSPD && !showPiutang && (
                    <TableHead
                      className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                      onClick={() => handleSortChange('jadwal_kirim')}
                    >
                      <div className='flex items-center gap-1'>
                        JADWAL KIRIM
                        {sortBy === 'jadwal_kirim' ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className='h-3 w-3' />
                          ) : (
                            <ArrowDown className='h-3 w-3' />
                          )
                        ) : (
                          <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                        )}
                      </div>
                    </TableHead>
                  )}
                  {(showPengirimanV2 || showQC) && (
                    <TableHead
                      className='text-center cursor-pointer hover:bg-neutral-100 transition-colors group'
                      onClick={() => handleSortChange('progres_produksi')}
                    >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>PRODUKSI</span>
                        </div>

                        {sortBy === 'progres_produksi' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                      </div>
                    </TableHead>
                  )}
                  {showQC && <TableHead>PROGRES QC</TableHead>}
                  {showPengirimanV2 && (
                    <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('progres_pengiriman')}
                        >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>PENGIRIMAN</span>
                        </div>
                            {sortBy === 'progres_pengiriman' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                  )}

                  {showAllDashboard && (
                    <>
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => handleSortChange('jadwal_kirim')}
                      >
                        <div className='flex items-center gap-1'>
                          JADWAL KIRIM
                          {sortBy === 'jadwal_kirim' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                      <TableHead
                        className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                        onClick={() => handleSortChange('persentase_kerja')}
                      >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>KERJA</span>
                        </div>
                          {sortBy === 'persentase_kerja' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>AKHIR</span>
                        </div>
                      </TableHead>
                    </>
                  )}
                  {!showAllDashboard && showSPD && (
                    <>
                      {!showEngineer && <TableHead>SPD</TableHead>}
                      {!showEngineer && <TableHead>PIC</TableHead>}
                      {showEngineer ? (
                        <TableHead>DESAINER</TableHead>
                      ) : (
                        !showEngineer && <TableHead>DESAIN</TableHead>
                      )}
                      {!showEngineer && <TableHead>APPROVAL STATUS</TableHead>}
                      {!showEngineer && <TableHead>TARGET DESAIN</TableHead>}
                      {showEngineer && <TableHead>TARGET</TableHead>}
                      {showEngineer && <TableHead>PERSENTASE</TableHead>}
                      {!showEngineer && <TableHead>SUBMIT</TableHead>}
                      {showEngineer && <TableHead>SUBMIT</TableHead>}
                      <TableHead>TEPAT WAKTU</TableHead>
                      {showEngineer && <TableHead>NOTE</TableHead>}
                      {!showEngineer && <TableHead>LIST FURNITUR</TableHead>}
                    </>
                  )}

                  {(showProduksi || showPurchasing) && (
                    <TableHead
                      className='text-center cursor-pointer hover:bg-neutral-100 transition-colors group'
                      onClick={() => handleSortChange('progres_produksi')}
                    >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>PRODUKSI</span>
                        </div>

                        {sortBy === 'progres_produksi' ? (
                            sortOrder === 'asc' ? (
                              <ArrowUp className='h-3 w-3' />
                            ) : (
                              <ArrowDown className='h-3 w-3' />
                            )
                          ) : (
                            <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                          )}
                      </div>
                    </TableHead>
                  )}
                  {showPurchasing && (
                    <TableHead
                      className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                      onClick={() => handleSortChange('progres_pengiriman')}
                    >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>PENGIRIMAN</span>
                        </div>

                        {sortBy === 'progres_pengiriman' ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className='h-3 w-3' />
                          ) : (
                            <ArrowDown className='h-3 w-3' />
                          )
                        ) : (
                          <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                        )}
                      </div>
                    </TableHead>
                  )}
                  {showProduksi && (
                    <TableHead
                      className='cursor-pointer hover:bg-neutral-100 transition-colors group text-center'
                      onClick={() => handleSortChange('gudang_barang_jadi')}
                    >
                      <div className='flex items-center justify-center gap-1'>
                        <div className="flex flex-col items-center">
                          <span>GUDANG</span>
                          <span>B. JADI</span>
                        </div>
                        {sortBy === 'gudang_barang_jadi' ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className='h-3 w-3' />
                          ) : (
                            <ArrowDown className='h-3 w-3' />
                          )
                        ) : (
                          <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                        )}
                      </div>
                    </TableHead>
                  )}

                  {(isMainProjectsV2Page || showPerencanaan) &&
                    !showPengirimanV2 && (
                      <>
                        <TableHead
                          className='cursor-pointer hover:bg-neutral-100 transition-colors group'
                          onClick={() => handleSortChange('persentase_kerja')}
                        >
                      <div className="flex items-center">
                        <div className="flex flex-col items-center">
                          <span>PROGRES</span>
                          <span>KERJA</span>
                        </div>
                            {sortBy === 'persentase_kerja' ? (
                              sortOrder === 'asc' ? (
                                <ArrowUp className='h-3 w-3' />
                              ) : (
                                <ArrowDown className='h-3 w-3' />
                              )
                            ) : (
                              <ArrowUpDown className='h-3 w-3 opacity-0 group-hover:opacity-50 transition-opacity' />
                            )}
                          </div>
                        </TableHead>
                        <TableHead>
                      <div className="flex">
                        <div className="flex items-center flex-col ">
                          <span>PROGRES</span>
                          <span>AKHIR</span>
                        </div>
                      </div>
                        </TableHead>
                      </>
                    )}
                  </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        showAllDashboard
                          ? 15
                          : showEngineer
                          ? 18
                          : showPurchasing
                          ? 12
                          : showProduksi
                          ? 16
                          : showPiutang
                          ? 14
                          : showMarketingFilter
                          ? 22
                          : showPerencanaan
                          ? 24
                          : isMainProjectsV2Page
                          ? 21
                          : showPengirimanV2
                          ? 19
                          : showQC
                          ? 15
                          : 18
                      }
                      className='h-32 text-center text-muted-foreground'
                    >
                      <div className='flex items-center justify-center'>
                        <Loader2 className='h-6 w-6 animate-spin text-neutral-400' />
                      </div>
                    </TableCell>
                  </TableRow>
                ) : projects.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={
                        showAllDashboard
                          ? 15
                          : showEngineer
                          ? 18
                          : showPurchasing
                          ? 12
                          : showProduksi
                          ? 16
                          : showPiutang
                          ? 14
                          : showMarketingFilter
                          ? 22
                          : showPerencanaan
                          ? 24
                          : isMainProjectsV2Page
                          ? 21
                          : showPengirimanV2
                          ? 19
                          : showQC
                          ? 15
                          : 18
                      }
                      className='h-32 text-center text-muted-foreground'
                    >
                      No projects found.
                    </TableCell>
                  </TableRow>
                ) : (
                  projects.map((project, index) => (
                    <TableRow key={project.id} className='group'>
                      {(showProduksi || showPerencanaan || showPengirimanV2 || showQC) && (
                        <TableCell className='w-[40px] px-3 text-center'>
                          <Checkbox
                            checked={selectedProjectIds.includes(project.id)}
                            onCheckedChange={() =>
                              handleToggleSelectProject(project.id)
                            }
                            aria-label={`Select project ${project.name}`}
                          />
                        </TableCell>
                      )}

                      <TableCell
                        className={cn(
                          'font-medium text-muted-foreground',
                          showAllDashboard &&
                            'w-[50px] min-w-[50px] max-w-[50px] sticky left-0 bg-white group-hover:bg-muted/50 z-10'
                        )}
                      >
                        {((data?.current_page ?? page) - 1) *
                          (data?.per_page ?? perPage) +
                          index +
                          1}
                      </TableCell>
                      {showAllDashboard ? (
                        <TableCell className='text-left w-[90px] min-w-[90px] max-w-[90px] sticky left-[50px] bg-white group-hover:bg-muted/50 z-10'>
                          <Button
                            variant='outline'
                            size='xs'
                            className='text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                            onClick={() =>
                              router.push(
                                `/dashboard/projects-v2/monitoring/${project.id}/detail`
                              )
                            }
                          >
                            Detail
                          </Button>
                        </TableCell>
                      ) : (
                        <TableCell className='text-left'>
                          {onlyShowDetail ? (
                            <div className='flex justify-start'>
                              {showSPD && (
                                <Button
                                  variant='outline'
                                  size='xs'
                                  className='text-orange-600 border-orange-200 hover:bg-orange-50 hover:text-orange-700'
                                  onClick={() =>
                                    router.push(
                                      showEngineer
                                        ? `/dashboard/projects-v2/engineer/${project.id}/detail`
                                        : `/dashboard/projects-v2/perintah-kerja/${project.id}/detail`
                                    )
                                  }
                                >
                                  Detail
                                </Button>
                              )}
                              {showPerencanaan && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant='ghost' className='h-8 w-8 p-0'>
                                      <span className='sr-only'>Open menu</span>
                                      <MoreHorizontal className='h-4 w-4' />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align='start'>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/perencanaan/${project.id}/detail`
                                        )
                                      }
                                    >
                                      Detail
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/perencanaan/${project.id}/rekap`
                                        )
                                      }
                                    >
                                      Rekap
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleExportExcelSelected([project.id])
                                      }
                                    >
                                      <FileSpreadsheet className='mr-2 h-4 w-4 text-emerald-600' />
                                      Export Excel
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                              {showPengirimanV2 && (
                                <Button
                                  variant='outline'
                                  size='xs'
                                  className='text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                                  onClick={() =>
                                    router.push(
                                      `/dashboard/projects-v2/pengiriman-v2/${project.id}/detail`
                                    )
                                  }
                                >
                                  Detail
                                </Button>
                              )}
                              {showProduksi && (
                                <Button
                                  variant='outline'
                                  size='xs'
                                  className='text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700'
                                  onClick={() =>
                                    router.push(
                                      `/dashboard/projects-v2/produksi/${project.id}/detail`
                                    )
                                  }
                                >
                                  Detail
                                </Button>
                              )}
                              {showPurchasing && (
                                <Button
                                  variant='outline'
                                  size='xs'
                                  className='text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                                  onClick={() =>
                                    router.push(
                                      `/dashboard/projects-v2/purchasing/${project.id}/detail`
                                    )
                                  }
                                >
                                  Detail
                                </Button>
                              )}
                              {showQC && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant='ghost' className='h-8 w-8 p-0'>
                                      <span className='sr-only'>Open menu</span>
                                      <MoreHorizontal className='h-4 w-4' />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align='start'>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/qc/${project.id}/detail`
                                        )
                                      }
                                    >
                                      Detail
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleExportExcelSelected([project.id])
                                      }
                                    >
                                      <FileSpreadsheet className='mr-2 h-4 w-4 text-emerald-600' />
                                      Export Excel
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                              {showPiutang && (
                                <Button
                                  variant='outline'
                                  size='xs'
                                  className='text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                                  onClick={() =>
                                    router.push(
                                      `/dashboard/projects-v2/piutang/${project.id}/detail`
                                    )
                                  }
                                >
                                  Detail
                                </Button>
                              )}
                            </div>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant='ghost' className='h-8 w-8 p-0'>
                                  <span className='sr-only'>Open menu</span>
                                  <MoreHorizontal className='h-4 w-4' />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align='start'>
                                <DropdownMenuItem
                                  onClick={() =>
                                    router.push(
                                      `/dashboard/projects-v2/marketing/${project.id}/items`
                                    )
                                  }
                                >
                                  <Plus className='mr-2 h-4 w-4' />
                                  Item
                                </DropdownMenuItem>
                                {showSPD && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      router.push(
                                        `/dashboard/projects-v2/perintah-kerja/${project.id}/detail`
                                      )
                                    }
                                  >
                                    <Plus className='mr-2 h-4 w-4' />
                                    Detail
                                  </DropdownMenuItem>
                                )}
                                {showPerencanaan && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/perencanaan/${project.id}/detail`
                                        )
                                      }
                                    >
                                      <Plus className='mr-2 h-4 w-4' />
                                      Detail
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/perencanaan/${project.id}/rekap`
                                        )
                                      }
                                    >
                                      <FileText className='mr-2 h-4 w-4' />
                                      Rekap
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleExportExcelSelected([project.id])
                                      }
                                    >
                                      <FileSpreadsheet className='mr-2 h-4 w-4 text-emerald-600' />
                                      Export Excel
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {showQC && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/qc/${project.id}/detail`
                                        )
                                      }
                                    >
                                      <Plus className='mr-2 h-4 w-4' />
                                      Detail
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleExportExcelSelected([project.id])
                                      }
                                    >
                                      <FileSpreadsheet className='mr-2 h-4 w-4 text-emerald-600' />
                                      Export Excel
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {showProduksi && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      router.push(
                                        `/dashboard/projects-v2/produksi/${project.id}/detail`
                                      )
                                    }
                                  >
                                    <Plus className='mr-2 h-4 w-4' />
                                    Detail
                                  </DropdownMenuItem>
                                )}
                                {showPurchasing && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      router.push(
                                        `/dashboard/projects-v2/purchasing/${project.id}/detail`
                                      )
                                    }
                                  >
                                    <Plus className='mr-2 h-4 w-4' />
                                    Detail
                                  </DropdownMenuItem>
                                )}
                                {showMarketingFilter && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/marketing/${project.id}/kesiapan-lokasi`
                                        )
                                      }
                                    >
                                      <MapPin className='mr-2 h-4 w-4 text-orange-600' />
                                      Kesiapan Lokasi
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/dashboard/projects-v2/perencanaan/${project.id}/rekap`
                                        )
                                      }
                                    >
                                      <FileText className='mr-2 h-4 w-4' />
                                      Telusuri
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleEdit(project)}
                                >
                                  <Pencil className='mr-2 h-4 w-4' />
                                  Edit
                                </DropdownMenuItem>
                                {isJadwalEditable && (
                                  <DropdownMenuItem
                                    onClick={() => handleScheduleClick(project)}
                                  >
                                    <Truck className='mr-2 h-4 w-4' />
                                    Jadwalkan Pengiriman
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className='text-red-600 focus:text-red-600'
                                  onClick={() => handleDeleteClick(project)}
                                >
                                  <Trash2 className='mr-2 h-4 w-4' />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      )}
                      {showAllDashboard ? (
                        <>
                          <TableCell
                            className='w-[110px] min-w-[110px] max-w-[110px] sticky left-[140px] bg-white group-hover:bg-muted/50 z-10 truncate'
                            title={project.marketing?.name || undefined}
                          >
                            {project.marketing?.name || '-'}
                          </TableCell>
                          <TableCell
                            className='w-[160px] min-w-[160px] max-w-[160px] sticky left-[250px] bg-white group-hover:bg-muted/50 z-10 border-r border-neutral-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)] truncate font-medium'
                            title={project.client?.name || undefined}
                          >
                            {project.client?.name || '-'}
                          </TableCell>
                          <TableCell className='max-w-[200px] truncate'>
                            {project.name || (
                              <span className='text-muted-foreground italic text-xs'>
                                None
                              </span>
                            )}
                          </TableCell>
                          <TableCell
                            className='font-medium text-blue-600 max-w-[100px] truncate'
                            title={project.spk?.nomor_spk}
                          >
                            {project.spk?.nomor_spk || '-'}
                          </TableCell>
                          <TableCell>
                            {project.spk?.tanggal_masuk
                              ? format(
                                  new Date(project.spk.tanggal_masuk),
                                  'dd MMM yyyy'
                                )
                              : '-'}
                          </TableCell>
                          <TableCell>
                            {project.project_team?.divisi_id ? (
                              <div className='flex flex-wrap gap-1 max-w-[200px]'>
                                {project.project_team.divisi_id
                                  .split(',')
                                  .map((idStr) => {
                                    const id = parseInt(idStr.trim(), 10);
                                    const name = divisionsMap.get(id);
                                    if (!name) return null;
                                    return (
                                      <Badge
                                        key={id}
                                        variant='outline'
                                        className='text-[11px] bg-blue-50 text-blue-700 border-blue-200 whitespace-nowrap'
                                      >
                                        {name}
                                      </Badge>
                                    );
                                  })}
                              </div>
                            ) : (
                              <span className='text-muted-foreground italic text-xs'>
                                -
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {project.deadline
                              ? format(
                                  new Date(project.deadline),
                                  'MMM d, yyyy'
                                )
                              : '-'}
                          </TableCell>
                          <TableCell>
                            {project.tanggal_selesai ? (
                              <div className='flex items-center gap-2'>
                                <div className='flex flex-col items-center gap-0.5'>
                                  <div className='flex items-center justify-center h-7 w-7 rounded-full bg-emerald-50 text-emerald-600 shrink-0'>
                                    <Check className='h-4 w-4 stroke-[3]' />
                                  </div>
                                  <span className='text-[10px] text-muted-foreground font-medium whitespace-nowrap'>
                                    {format(new Date(project.tanggal_selesai), 'MMM d, yyyy')}
                                  </span>
                                </div>
                                {project.tanggal_selesai &&
                                  project.deadline &&
                                  (() => {
                                    const diff = differenceInDays(
                                      startOfDay(new Date(project.deadline)),
                                      startOfDay(
                                        new Date(project.tanggal_selesai)
                                      )
                                    );
                                    if (diff >= 4) {
                                      return (
                                        <Badge
                                          variant='outline'
                                          className='bg-emerald-50 text-emerald-700 border-emerald-200 font-bold whitespace-nowrap'
                                        >
                                          Cepat
                                        </Badge>
                                      );
                                    } else if (diff >= 0) {
                                      return (
                                        <Badge
                                          variant='outline'
                                          className='bg-blue-50 text-blue-700 border-blue-200 font-bold whitespace-nowrap'
                                        >
                                          Normal
                                        </Badge>
                                      );
                                    } else {
                                      return (
                                        <Badge
                                          variant='outline'
                                          className='bg-red-50 text-red-700 border-red-200 font-bold whitespace-nowrap'
                                        >
                                          Lambat
                                        </Badge>
                                      );
                                    }
                                  })()}
                              </div>
                            ) : project.deadline ? (
                              (() => {
                                const diff = differenceInDays(
                                  startOfDay(new Date(project.deadline)),
                                  startOfDay(new Date())
                                );
                                return (
                                  <div className='flex items-center gap-1.5'>
                                    <Badge
                                      variant='outline'
                                      className={cn(
                                        'font-bold',
                                        diff < 0
                                          ? 'bg-red-50 text-red-700 border-red-200'
                                          : diff < 8
                                          ? 'bg-orange-50 text-orange-700 border-orange-200'
                                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      )}
                                    >
                                      {diff < 0
                                        ? `Lewat ${Math.abs(diff)} Hari`
                                        : `${diff} Hari`}
                                    </Badge>
                                  </div>
                                );
                              })()
                            ) : (
                              <span className='text-muted-foreground italic text-xs'>
                                -
                              </span>
                            )}
                          </TableCell>
                          <TableCell className='text-center'>
                            {(() => {
                              const noteText =
                                project.catatan_keterlambatan?.catatan ||
                                project.catatan_keterlambatans?.[0]?.catatan;
                              const noteCount =
                                project.catatan_keterlambatans?.length ||
                                (project.catatan_keterlambatan ? 1 : 0);

                              if (noteText) {
                                return (
                                  <button
                                    onClick={() => {
                                      setProjectForCatatan(project);
                                      setIsCatatanDialogOpen(true);
                                    }}
                                    className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100 transition-all max-w-[160px] truncate cursor-pointer shadow-xs'
                                    title={noteText}
                                  >
                                    <FileText className='h-3 w-3 shrink-0 text-amber-600' />
                                    <span className='truncate'>{noteText}</span>
                                    {noteCount > 1 && (
                                      <Badge className='ml-0.5 px-1 py-0 text-[10px] h-4 bg-amber-200 text-amber-900 border-none font-semibold'>
                                        {noteCount}
                                      </Badge>
                                    )}
                                  </button>
                                );
                              }

                              return (
                                <span className='text-muted-foreground italic text-xs'>
                                  -
                                </span>
                              );
                            })()}
                          </TableCell>
                          <TableCell className='text-center'>
                            <button
                              onClick={() => {
                                setProjectForReadinessView(project);
                                setIsReadinessViewOpen(true);
                              }}
                              className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all hover:scale-105 shadow-xs cursor-pointer'
                              style={{
                                backgroundColor:
                                  (project.readiness_percentage ?? 0) === 100
                                    ? '#ecfdf5'
                                    : (project.readiness_percentage ?? 0) >= 75
                                    ? '#eff6ff'
                                    : (project.readiness_percentage ?? 0) >= 40
                                    ? '#fffbeb'
                                    : '#fff1f2',
                                borderColor:
                                  (project.readiness_percentage ?? 0) === 100
                                    ? '#a7f3d0'
                                    : (project.readiness_percentage ?? 0) >= 75
                                    ? '#bfdbfe'
                                    : (project.readiness_percentage ?? 0) >= 40
                                    ? '#fde68a'
                                    : '#fecdd3',
                                color:
                                  (project.readiness_percentage ?? 0) === 100
                                    ? '#047857'
                                    : (project.readiness_percentage ?? 0) >= 75
                                    ? '#1d4ed8'
                                    : (project.readiness_percentage ?? 0) >= 40
                                    ? '#b45309'
                                    : '#be123c',
                              }}
                              title='Klik untuk melihat status Kesiapan Lokasi (Popup)'
                            >
                              <MapPin className='h-3 w-3 shrink-0' />
                              <span>{project.readiness_percentage ?? 0}%</span>
                            </button>
                          </TableCell>
                          <TableCell>
                            {(() => {
                              const schedules = Array.isArray(project.jadwal_pengiriman)
                                ? project.jadwal_pengiriman
                                : project.jadwal_pengiriman
                                ? [project.jadwal_pengiriman]
                                : [];
                              if (schedules.length === 0) {
                                return (
                                  <span className='text-muted-foreground italic text-xs'>
                                    -
                                  </span>
                                );
                              }
                              const firstSchedule = schedules[0];
                              const firstDate =
                                firstSchedule.tanggal;
                              const hasMultiple = schedules.length > 1;

                              return (
                                <div
                                  className={cn(
                                    'flex items-center gap-1.5 text-xs font-medium text-neutral-900',
                                    hasMultiple &&
                                      'cursor-pointer hover:bg-neutral-100 p-1 -m-1 rounded transition-colors group select-none'
                                  )}
                                  onClick={
                                    hasMultiple
                                      ? (e) => handleOpenJadwalView(project, e)
                                      : undefined
                                  }
                                  title={
                                    hasMultiple
                                      ? 'Klik untuk melihat rincian semua jadwal kirim'
                                      : undefined
                                  }
                                >
                                  <Truck
                                    className={cn(
                                      'h-3 w-3 text-orange-500 shrink-0',
                                      hasMultiple &&
                                        'group-hover:scale-110 transition-transform'
                                    )}
                                  />
                                  <span>
                                    {firstDate
                                      ? format(new Date(firstDate), 'MMM d, yyyy')
                                      : '-'}
                                  </span>
                                  {hasMultiple && (
                                    <Badge
                                      variant='outline'
                                      className='text-[10px] h-4 px-1 text-orange-700 bg-orange-50 border-orange-200 font-semibold group-hover:bg-orange-100 transition-colors'
                                    >
                                      +{schedules.length - 1} tahap
                                    </Badge>
                                  )}
                                </div>
                              );
                            })()}
                          </TableCell>
                          <TableCell>
                            {project.progres_kerja ? (
                              <span className='text-sm font-black text-blue-600 tabular-nums'>
                                {Math.floor(Number(project.progres_kerja.total || 0))}%
                              </span>
                            ) : (
                              <span className='text-muted-foreground italic text-xs'>
                                -
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {(() => {
                              if (!project.progres_kerja)
                                return (
                                  <span className='text-muted-foreground italic text-xs'>
                                    -
                                  </span>
                                );

                              const stages = [
                                {
                                  name: 'PO Divisi',
                                  date: project.progres_kerja
                                    .tanggal_update_po_divisi,
                                  color: 'blue',
                                },
                                {
                                  name: 'Gambar Kerja',
                                  date: project.progres_kerja
                                    .tanggal_update_gambar_kerja,
                                  color: 'orange',
                                },
                                {
                                  name: 'Dokubah',
                                  date: project.progres_kerja
                                    .tanggal_update_dokubah,
                                  color: 'purple',
                                },
                                {
                                  name: 'Stok Material',
                                  date: project.progres_kerja
                                    .tanggal_update_stok_material,
                                  color: 'emerald',
                                },
                                {
                                  name: 'Produksi',
                                  date: project.progres_kerja
                                    .tanggal_update_produksi,
                                  color: 'cyan',
                                },
                                {
                                  name: 'Gudang',
                                  date: project.progres_kerja
                                    .tanggal_update_gudang_barang_jadi,
                                  color: 'indigo',
                                },
                                {
                                  name: 'Pengiriman',
                                  date: project.progres_kerja
                                    .tanggal_update_pengiriman,
                                  color: 'rose',
                                },
                              ];

                              const updatedStages = stages.filter((s) => s.date);
                              const latest = updatedStages[updatedStages.length - 1];

                              if (!latest)
                                return (
                                  <span className='text-muted-foreground italic text-xs'>
                                    -
                                  </span>
                                );

                              const getColor = (color: string) => {
                                switch (color) {
                                  case 'blue':
                                    return 'bg-blue-50 text-blue-700 border-blue-200';
                                  case 'orange':
                                    return 'bg-orange-50 text-orange-700 border-orange-200';
                                  case 'purple':
                                    return 'bg-purple-50 text-purple-700 border-purple-200';
                                  case 'emerald':
                                    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
                                  case 'cyan':
                                    return 'bg-cyan-50 text-cyan-700 border-cyan-200';
                                  case 'indigo':
                                    return 'bg-indigo-50 text-indigo-700 border-indigo-200';
                                  case 'rose':
                                    return 'bg-rose-50 text-rose-700 border-rose-200';
                                  default:
                                    return 'bg-neutral-50 text-neutral-700 border-neutral-200';
                                }
                              };

                              return (
                                <div className='flex flex-col gap-0.5'>
                                  <Badge
                                    variant='outline'
                                    className={cn(
                                      'text-[9px] font-bold py-0 h-4 w-fit',
                                      getColor(latest.color)
                                    )}
                                  >
                                    {latest.name}
                                  </Badge>
                                  <span className='text-[8px] text-muted-foreground whitespace-nowrap'>
                                    {format(
                                      new Date(latest.date!),
                                      'MMM d, HH:mm'
                                    )}
                                  </span>
                                </div>
                              );
                            })()}
                          </TableCell>
                        </>
                      ) : (
                        <>
                          {!showAllDashboard &&
                            !showProduksi &&
                            !showPurchasing && (
                              <TableCell>
                                {project.marketing?.name || '-'}
                              </TableCell>
                            )}
                          {!showAllDashboard && !showPiutang && (
                            <TableCell className='font-semibold'>
                              {project.client?.name || '-'}
                            </TableCell>
                          )}
                          {showPiutang && (
                            <TableCell className='font-semibold'>
                              {project.spk?.penerbit?.name || '-'}
                            </TableCell>
                          )}
                          {showPiutang && (
                            <TableCell className='font-semibold'>
                              {project.spk?.penerima?.nama || '-'}
                            </TableCell>
                          )}
                          {(!showSPD || showEngineer) && (
                            <TableCell
                              className='max-w-[50px] truncate'
                              title={project.spk?.nomor_spk}
                            >
                              {project.spk?.nomor_spk || '-'}
                            </TableCell>
                          )}
                          {showPiutang && (
                            <TableCell className='font-semibold text-emerald-700'>
                              {project.spk?.nominal
                                ? formatRupiah(project.spk.nominal)
                                : '-'}
                            </TableCell>
                          )}
                          {showMarketingFilter && (
                            <TableCell>
                              {project.spk?.tanggal_spk
                                ? (() => {
                                    try {
                                      const d = new Date(project.spk.tanggal_spk);
                                      const validD = isNaN(d.getTime())
                                        ? new Date(project.spk.tanggal_spk.replace(' ', 'T'))
                                        : d;
                                      return isNaN(validD.getTime())
                                        ? '-'
                                        : format(validD, 'dd MMM yyyy');
                                    } catch {
                                      return '-';
                                    }
                                  })()
                                : '-'}
                            </TableCell>
                          )}
                            <TableCell>
                              {project.spk?.tanggal_masuk
                                ? format(
                                    new Date(project.spk.tanggal_masuk),
                                    'dd MMM yyyy'
                                  )
                                : '-'}
                            </TableCell>
                          {(showMarketingFilter || showPerencanaan || showEngineer) && (
                            <TableCell
                              title={
                                project.spk?.created_at
                                  ? (() => {
                                      try {
                                        const d = new Date(project.spk.created_at);
                                        const validD = isNaN(d.getTime())
                                          ? new Date(project.spk.created_at.replace(' ', 'T'))
                                          : d;
                                        return isNaN(validD.getTime())
                                          ? undefined
                                          : format(validD, 'dd MMM yyyy HH:mm');
                                      } catch {
                                        return undefined;
                                      }
                                    })()
                                  : undefined
                              }
                            >
                              {project.spk?.created_at
                                ? (() => {
                                    try {
                                      const d = new Date(project.spk.created_at);
                                      const validD = isNaN(d.getTime())
                                        ? new Date(project.spk.created_at.replace(' ', 'T'))
                                        : d;
                                      return isNaN(validD.getTime())
                                        ? '-'
                                        : format(validD, 'dd MMM yyyy');
                                    } catch {
                                      return '-';
                                    }
                                  })()
                                : '-'}
                            </TableCell>
                          )}
                          {!showSPD &&
                            !showProduksi &&
                            !showPurchasing &&
                            !showPengirimanV2 &&
                            !showQC && (
                              <TableCell
                                className='max-w-[50px] truncate'
                                title={project.sph?.nomor_sph}
                              >
                                {project.sph?.nomor_sph || '-'}
                              </TableCell>
                            )}
                          {!showSPD && (
                            <>
                              {!showMarketingFilter && !showPiutang && (
                                <TableCell>
                                  {project.prioritas === 'Urgent' ? (
                                    <Badge className='bg-red-100 text-red-700 border border-red-200 hover:bg-red-100 font-semibold text-[11px]'>
                                      Urgent
                                    </Badge>
                                  ) : project.prioritas === 'Normal' ? (
                                    <Badge
                                      variant='secondary'
                                      className='font-normal text-[11px]'
                                    >
                                      Normal
                                    </Badge>
                                  ) : (
                                    <span className='text-muted-foreground italic text-xs'>
                                      -
                                    </span>
                                  )}
                                </TableCell>
                              )}
                              <TableCell>
                                {project.project_team?.divisi_id ? (
                                  <div className='flex flex-wrap gap-1 max-w-[200px]'>
                                    {project.project_team.divisi_id
                                      .split(',')
                                      .map((idStr) => {
                                        const id = parseInt(idStr.trim(), 10);
                                        const name = divisionsMap.get(id);
                                        if (!name) return null;
                                        return (
                                          <Badge
                                            key={id}
                                            variant='outline'
                                            className='text-[11px] bg-blue-50 text-blue-700 border-blue-200 whitespace-nowrap'
                                          >
                                            {name}
                                          </Badge>
                                        );
                                      })}
                                  </div>
                                ) : (
                                  <span className='text-muted-foreground italic text-xs'>
                                    -
                                  </span>
                                )}
                              </TableCell>
                            </>
                          )}
                        </>
                      )}
                      {showPiutang && (
                        <TableCell className="text-center">
                          <span className='text-xs font-bold text-neutral-700'>
                            {Math.floor(Number(project.progres_produksi || 0))}%
                          </span>
                        </TableCell>
                      )}
                      {showPiutang && (
                        <TableCell className="text-center">
                          <span className='text-xs font-bold text-neutral-700'>
                            {Math.floor(Number(project.progres_kerja?.pengiriman || 0))}%
                          </span>
                        </TableCell>
                      )}
                      {showPiutang && (
                        <TableCell className='text-center'>
                          {(() => {
                            if (!project.spk?.nomor_spk) {
                              return (
                                <span className='text-muted-foreground italic text-xs'>
                                  -
                                </span>
                              );
                            }
                            const hasBast =
                              Array.isArray(project.basts) &&
                              project.basts.length > 0;
                            const spkNominal = project.spk?.nominal
                              ? Number(project.spk.nominal)
                              : 0;
                            const isTanpaBast =
                              spkNominal > 0 && spkNominal < 50000000;

                            if (hasBast) {
                              return (
                                <Badge
                                  variant='outline'
                                  className='bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold whitespace-nowrap'
                                >
                                  Terupload
                                </Badge>
                              );
                            }

                            if (isTanpaBast) {
                              return (
                                <Badge
                                  variant='outline'
                                  className='bg-neutral-100 text-neutral-600 border-neutral-200 font-medium whitespace-nowrap'
                                >
                                  Tanpa BAST
                                </Badge>
                              );
                            }

                            return (
                              <Badge
                                variant='outline'
                                className='bg-amber-50 text-amber-700 border-amber-200 font-semibold whitespace-nowrap'
                              >
                                Belum diupload
                              </Badge>
                            );
                          })()}
                        </TableCell>
                      )}
                      {showAllDashboard && <></>}
                      {!showAllDashboard && showPiutang && (
                        <TableCell className="text-center">
                          <Badge
                            variant='outline'
                            className='bg-amber-50 text-amber-700 border-amber-200 font-bold'
                          >
                            {project.penagihans?.reduce(
                              (sum, p) => sum + Number(p.persentase || 0),
                              0
                            )}
                            %
                          </Badge>
                        </TableCell>
                      )}

                      {showEngineer && (
                        <TableCell>
                          {project.project_team?.divisi_id ? (
                            <div className='flex flex-wrap gap-1 max-w-[200px]'>
                              {project.project_team.divisi_id
                                .split(',')
                                .map((idStr) => {
                                  const id = parseInt(idStr.trim(), 10);
                                  const name = divisionsMap.get(id);
                                  if (!name) return null;
                                  return (
                                    <Badge
                                      key={id}
                                      variant='outline'
                                      className='text-[11px] bg-blue-50 text-blue-700 border-blue-200 whitespace-nowrap'
                                    >
                                      {name}
                                    </Badge>
                                  );
                                })}
                            </div>
                          ) : (
                            <span className='text-muted-foreground italic text-xs'>
                              -
                            </span>
                          )}
                        </TableCell>
                      )}

                      {showEngineer && (
                        <TableCell>
                          {project.project_team?.pic_engineer_id ? (
                            <div className='flex flex-wrap gap-1 max-w-[200px]'>
                              {project.project_team.pic_engineer_id
                                .split(',')
                                .map((idStr) => {
                                  const id = parseInt(idStr.trim(), 10);
                                  const name = engineersMap.get(id);
                                  if (!name) return null;
                                  return (
                                    <Badge
                                      key={id}
                                      variant='outline'
                                      className='text-[11px] bg-indigo-50 text-indigo-700 border-indigo-200 whitespace-nowrap'
                                    >
                                      {name}
                                    </Badge>
                                  );
                                })}
                            </div>
                          ) : (
                            <span className='text-muted-foreground italic text-xs'>
                              -
                            </span>
                          )}
                        </TableCell>
                      )}
                      {!showAllDashboard &&
                        !showPiutang && (
                          <TableCell className='max-w-[200px] truncate'>
                            {project.name || (
                              <span className='text-muted-foreground italic'>
                                None
                              </span>
                            )}
                          </TableCell>
                        )}
                      {(showMarketingFilter || showPerencanaan || showProduksi) && (
                        <TableCell className='text-center'>
                          {(() => {
                            const noteText =
                              project.catatan_project?.catatan ||
                              project.catatan_projects?.[0]?.catatan ||
                              project.catatan;
                            const noteCount =
                              project.catatan_projects?.length ||
                              (project.catatan_project ? 1 : (project.catatan ? 1 : 0));

                            if (noteText) {
                              return (
                                <button
                                  type='button'
                                  onClick={() => {
                                    setProjectForCatatanProject(project);
                                    setIsCatatanProjectDialogOpen(true);
                                  }}
                                  className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100 transition-all max-w-[160px] truncate cursor-pointer shadow-xs'
                                  title={noteText}
                                >
                                  <FileText className='h-3 w-3 shrink-0 text-amber-600' />
                                  <span className='truncate'>{noteText}</span>
                                  {noteCount > 1 && (
                                    <Badge className='ml-0.5 px-1 py-0 text-[10px] h-4 bg-amber-200 text-amber-900 border-none font-semibold'>
                                      {noteCount}
                                    </Badge>
                                  )}
                                </button>
                              );
                            }

                            if (canEditCatatan) {
                              return (
                                <Button
                                  variant='ghost'
                                  size='sm'
                                  onClick={() => {
                                    setProjectForCatatanProject(project);
                                    setIsCatatanProjectDialogOpen(true);
                                  }}
                                  className='h-7 px-2 text-xs text-muted-foreground hover:text-amber-700 hover:bg-amber-50 border border-dashed border-neutral-200'
                                  title='Tambah Catatan'
                                >
                                  <FileText className='h-3 w-3 mr-1 text-neutral-400' />
                                  + Catatan
                                </Button>
                              );
                            }

                            return (
                              <span className='text-muted-foreground italic text-xs'>
                                -
                              </span>
                            );
                          })()}
                        </TableCell>
                      )}
                      {!showAllDashboard && !showSPD && !showPiutang && (
                        <>
                          {showPerencanaan && (
                            <TableCell>
                              {project.spk?.deadline_spk
                                ? format(
                                    new Date(project.spk.deadline_spk),
                                    'MMM d, yyyy'
                                  )
                                : '-'}
                            </TableCell>
                          )}
                          <TableCell>
                            {showPerencanaan && canUpdateDeadline ? (
                              <div
                                className='group flex items-center gap-1.5 cursor-pointer hover:text-orange-600 transition-colors font-medium'
                                onClick={() => handleDeadlineClick(project)}
                              >
                                <span>
                                  {project.deadline
                                    ? format(
                                        new Date(project.deadline),
                                        'MMM d, yyyy'
                                      )
                                    : '-'}
                                </span>
                                <Pencil className='h-3.5 w-3.5 opacity-40 group-hover:opacity-100 transition-opacity text-neutral-400 group-hover:text-orange-600' />
                              </div>
                            ) : project.deadline ? (
                              format(new Date(project.deadline), 'MMM d, yyyy')
                            ) : (
                              '-'
                            )}
                          </TableCell>

                          {!showPiutang && (
                            <TableCell>
                              {project.tanggal_selesai ? (
                                <div className='flex items-center gap-2'>
                                  <div className='flex flex-col items-center gap-0.5'>
                                    <div className='flex items-center justify-center h-7 w-7 rounded-full bg-emerald-50 text-emerald-600 shrink-0'>
                                      <Check className='h-4 w-4 stroke-[3]' />
                                    </div>
                                    <span className='text-[10px] text-muted-foreground font-medium whitespace-nowrap'>
                                      {format(new Date(project.tanggal_selesai), 'MMM d, yyyy')}
                                    </span>
                                  </div>
                                  {project.tanggal_selesai &&
                                    project.deadline &&
                                    (() => {
                                      const diff = differenceInDays(
                                        startOfDay(new Date(project.deadline)),
                                        startOfDay(
                                          new Date(project.tanggal_selesai)
                                        )
                                      );
                                      if (diff >= 4) {
                                        return (
                                          <Badge
                                            variant='outline'
                                            className='bg-emerald-50 text-emerald-700 border-emerald-200 font-bold whitespace-nowrap'
                                          >
                                            Cepat
                                          </Badge>
                                        );
                                      } else if (diff >= 0) {
                                        return (
                                          <Badge
                                            variant='outline'
                                            className='bg-blue-50 text-blue-700 border-blue-200 font-bold whitespace-nowrap'
                                          >
                                            Normal
                                          </Badge>
                                        );
                                      } else {
                                        return (
                                          <Badge
                                            variant='outline'
                                            className='bg-red-50 text-red-700 border-red-200 font-bold whitespace-nowrap'
                                          >
                                            Lambat
                                          </Badge>
                                        );
                                      }
                                    })()}
                                </div>
                              ) : project.deadline ? (
                                (() => {
                                  const diff = differenceInDays(
                                    startOfDay(new Date(project.deadline)),
                                    startOfDay(new Date())
                                  );
                                  return (
                                    <div className='flex items-center gap-1.5'>
                                      <Badge
                                        variant='outline'
                                        className={cn(
                                          'font-bold',
                                          diff < 0
                                            ? 'bg-red-50 text-red-700 border-red-200'
                                            : diff < 8
                                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        )}
                                      >
                                        {diff < 0
                                          ? `Lewat ${Math.abs(diff)} Hari`
                                          : `${diff} Hari`}
                                      </Badge>
                                    </div>
                                  );
                                })()
                              ) : (
                                <span className='text-muted-foreground italic text-xs'>
                                  -
                                </span>
                              )}
                            </TableCell>
                          )}
                          {(showMarketingFilter || showPerencanaan || showPengirimanV2) && (
                            <TableCell className='text-center'>
                            {(() => {
                                const noteText =
                                  project.catatan_keterlambatan?.catatan ||
                                  project.catatan_keterlambatans?.[0]?.catatan;
                                const noteCount =
                                  project.catatan_keterlambatans?.length ||
                                  (project.catatan_keterlambatan ? 1 : 0);

                                if (noteText) {
                                  return (
                                    <button
                                      onClick={() => {
                                        setProjectForCatatan(project);
                                        setIsCatatanDialogOpen(true);
                                      }}
                                      className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100 transition-all max-w-[160px] truncate cursor-pointer shadow-xs'
                                      title={noteText}
                                    >
                                      <FileText className='h-3 w-3 shrink-0 text-amber-600' />
                                      <span className='truncate'>{noteText}</span>
                                      {noteCount > 1 && (
                                        <Badge className='ml-0.5 px-1 py-0 text-[10px] h-4 bg-amber-200 text-amber-900 border-none font-semibold'>
                                          {noteCount}
                                        </Badge>
                                      )}
                                    </button>
                                  );
                                }

                                if (canEditCatatan) {
                                  return (
                                    <Button
                                      variant='ghost'
                                      size='sm'
                                      onClick={() => {
                                        setProjectForCatatan(project);
                                        setIsCatatanDialogOpen(true);
                                      }}
                                      className='h-7 px-2 text-xs text-muted-foreground hover:text-amber-700 hover:bg-amber-50 border border-dashed border-neutral-200'
                                      title='Tambah Catatan Keterlambatan'
                                    >
                                      <FileText className='h-3 w-3 mr-1 text-neutral-400' />
                                      + Catatan
                                    </Button>
                                  );
                                }

                                return (
                                  <span className='text-muted-foreground italic text-xs'>
                                    -
                                  </span>
                                );
                              })()}
                            </TableCell>
                          )}
                          {(showMarketingFilter || showPerencanaan || showPengirimanV2) && (
                            <TableCell className='text-center'>
                              <button
                                onClick={() => {
                                  if (showPerencanaan || showPengirimanV2) {
                                    setProjectForReadinessView(project);
                                    setIsReadinessViewOpen(true);
                                  } else {
                                    router.push(
                                      `/dashboard/projects-v2/marketing/${project.id}/kesiapan-lokasi`
                                    );
                                  }
                                }}
                                className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-all hover:scale-105 shadow-xs cursor-pointer'
                                style={{
                                  backgroundColor:
                                    (project.readiness_percentage ?? 0) === 100
                                      ? '#ecfdf5'
                                      : (project.readiness_percentage ?? 0) >= 75
                                      ? '#eff6ff'
                                      : (project.readiness_percentage ?? 0) >= 40
                                      ? '#fffbeb'
                                      : '#fff1f2',
                                  borderColor:
                                    (project.readiness_percentage ?? 0) === 100
                                      ? '#a7f3d0'
                                      : (project.readiness_percentage ?? 0) >= 75
                                      ? '#bfdbfe'
                                      : (project.readiness_percentage ?? 0) >= 40
                                      ? '#fde68a'
                                      : '#fecdd3',
                                  color:
                                    (project.readiness_percentage ?? 0) === 100
                                      ? '#047857'
                                      : (project.readiness_percentage ?? 0) >= 75
                                      ? '#1d4ed8'
                                      : (project.readiness_percentage ?? 0) >= 40
                                      ? '#b45309'
                                      : '#be123c',
                                }}
                                title={
                                  showPerencanaan || showPengirimanV2
                                    ? 'Klik untuk melihat status Kesiapan Lokasi (Popup)'
                                    : 'Klik untuk buka halaman Kesiapan Lokasi'
                                }
                              >
                                <MapPin className='h-3 w-3 shrink-0' />
                                <span>{project.readiness_percentage ?? 0}%</span>
                              </button>
                            </TableCell>
                          )}
                        </>
                      )}
                      {!showAllDashboard &&
                        !showMarketingFilter &&
                        !showProduksi &&
                        !showPurchasing &&
                        !showPiutang &&
                        !showPengirimanV2 &&
                        !showQC && (
                          <TableCell>
                            {(() => {
                              const isNeedDesign = Boolean(
                                project.need_design ||
                                  project.parent_project?.pakai_desain
                              );

                              const accProgresList =
                                project.parent_project?.order_desain?.progres?.filter(
                                  (p) =>
                                    p.status_approval === 'acc' &&
                                    (p.file_acc_url || p.file_acc)
                                ) || [];
                              const latestAccProgres =
                                accProgresList.length > 0
                                  ? [...accProgresList].sort(
                                      (a, b) => (b.tahap || 0) - (a.tahap || 0)
                                    )[0]
                                  : null;

                              const storageBaseUrl = (
                                process.env.NEXT_PUBLIC_API_URL ||
                                'http://localhost:8000'
                              ).replace('/api', '');

                              const accFileUrl =
                                latestAccProgres?.file_acc_url ||
                                (latestAccProgres?.file_acc
                                  ? `${storageBaseUrl}/storage/${latestAccProgres.file_acc}`
                                  : null) ||
                                (project.designs?.[0]?.final_file_path
                                  ? `${storageBaseUrl}/storage/${project.designs[0].final_file_path}`
                                  : null);

                              return (
                                <div className='flex items-center gap-2'>
                                  <span>{isNeedDesign ? 'Ya' : 'Tidak'}</span>
                                  {isNeedDesign && accFileUrl && (
                                    <Button
                                      variant='ghost'
                                      size='icon'
                                      className='h-5 w-5 text-blue-600'
                                      title='Lihat File Desain ACC'
                                      asChild
                                    >
                                      <a
                                        href={accFileUrl}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                      >
                                        <Eye className='h-3 w-3' />
                                      </a>
                                    </Button>
                                  )}
                                </div>
                              );
                            })()}
                          </TableCell>
                        )}
                      {!showAllDashboard &&
                        !showPurchasing &&
                        !showPiutang &&
                        !showQC && (
                          <TableCell className='text-center'>
                            {project.file_pendukung_spd &&
                            project.file_pendukung_spd.length > 0 &&
                            project.file_pendukung_spd[0]?.file ? (
                              <Button
                                variant='ghost'
                                size='sm'
                                className='h-7 text-xs text-orange-600 hover:bg-orange-50 gap-1'
                                asChild
                              >
                                <a
                                  href={
                                    project.file_pendukung_spd[0].file.startsWith(
                                      'http'
                                    )
                                      ? project.file_pendukung_spd[0].file
                                      : `http://${project.file_pendukung_spd[0].file}`
                                  }
                                  target='_blank'
                                  rel='noopener noreferrer'
                                >
                                  <ExternalLink className='h-3.5 w-3.5' />
                                  Link
                                </a>
                              </Button>
                            ) : (
                              <span className='text-muted-foreground italic text-xs'>
                                -
                              </span>
                            )}
                          </TableCell>
                        )}
                      {!showAllDashboard && !showSPD && !showPiutang && (
                        <TableCell>
                          {(() => {
                            const schedules = Array.isArray(project.jadwal_pengiriman)
                              ? project.jadwal_pengiriman
                              : project.jadwal_pengiriman
                              ? [project.jadwal_pengiriman]
                              : [];

                            if (schedules.length > 0) {
                              const firstSchedule = schedules[0];
                              const firstDate =
                                firstSchedule.tanggal;
                              const diff =
                                firstDate && project.deadline
                                  ? differenceInDays(
                                      startOfDay(new Date(project.deadline)),
                                      startOfDay(new Date(firstDate))
                                    )
                                  : null;
                              const hasMultiple = schedules.length > 1;

                              return (
                                <div
                                  className={cn(
                                    'space-y-1 p-1 rounded-md transition-colors group',
                                    isJadwalEditable &&
                                      'cursor-pointer hover:bg-neutral-50',
                                    !isJadwalEditable &&
                                      hasMultiple &&
                                      'cursor-pointer hover:bg-neutral-100 select-none'
                                  )}
                                  onClick={
                                    isJadwalEditable
                                      ? () => handleScheduleClick(project)
                                      : hasMultiple
                                      ? (e) => handleOpenJadwalView(project, e)
                                      : undefined
                                  }
                                  title={
                                    isJadwalEditable
                                      ? 'Klik untuk mengedit jadwal kirim'
                                      : hasMultiple
                                      ? 'Klik untuk melihat rincian semua jadwal kirim'
                                      : undefined
                                  }
                                >
                                  <div className='flex items-center justify-between gap-1'>
                                    <div className='flex items-center gap-1.5 text-xs font-medium text-neutral-900'>
                                      <Truck
                                        className={cn(
                                          'h-3 w-3 text-orange-500 shrink-0',
                                          hasMultiple &&
                                            'group-hover:scale-110 transition-transform'
                                        )}
                                      />
                                      <span>
                                        {firstDate
                                          ? format(
                                              new Date(firstDate),
                                              'MMM d, yyyy'
                                            )
                                          : '-'}
                                      </span>
                                      {hasMultiple && (
                                        <Badge
                                          variant='outline'
                                          className={cn(
                                            'text-[10px] h-4 px-1 text-orange-700 bg-orange-50 border-orange-200 font-semibold transition-colors',
                                            'group-hover:bg-orange-100',
                                            isJadwalEditable &&
                                              'hover:bg-orange-200 hover:text-orange-900'
                                          )}
                                          onClick={
                                            isJadwalEditable
                                              ? (e) =>
                                                  handleOpenJadwalView(
                                                    project,
                                                    e
                                                  )
                                              : undefined
                                          }
                                          title={
                                            isJadwalEditable
                                              ? 'Klik untuk melihat rincian tahap jadwal kirim'
                                              : undefined
                                          }
                                        >
                                          +{schedules.length - 1} tahap
                                        </Badge>
                                      )}
                                    </div>
                                    {isJadwalEditable && (
                                      <Pencil className='h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0' />
                                    )}
                                  </div>
                                  {diff !== null && (
                                    <Badge
                                      variant='secondary'
                                      className={cn(
                                        'text-[10px] h-4 px-1.5',
                                        diff < 0
                                          ? 'bg-red-50 text-red-600'
                                          : diff <= 2
                                          ? 'bg-orange-50 text-orange-600'
                                          : 'bg-emerald-50 text-emerald-600'
                                      )}
                                    >
                                      {diff < 0
                                        ? `Lewat ${Math.abs(diff)} hari`
                                        : diff === 0
                                        ? 'Tepat Deadline'
                                        : `${diff} hari sebelum deadline`}
                                    </Badge>
                                  )}
                                </div>
                              );
                            }

                            if (isJadwalEditable) {
                              return (
                                <Button
                                  variant='outline'
                                  size='sm'
                                  className='h-8 text-xs text-muted-foreground hover:text-orange-600 border border-neutral-200 shadow-sm bg-white'
                                  onClick={() => handleScheduleClick(project)}
                                >
                                  <CalendarDays className='mr-1.5 h-3.5 w-3.5' />
                                  Set Jadwal
                                </Button>
                              );
                            }

                            return (
                              <span className='text-muted-foreground italic text-xs'>
                                -
                              </span>
                            );
                          })()}
                        </TableCell>
                      )}
                      {(showPengirimanV2 || showQC) && (
                        <TableCell>
                          {project.progres_kerja ? (
                            <span
                              className={cn(
                                'text-xs font-black tabular-nums',
                                project.progres_kerja.produksi >= 100
                                  ? 'text-emerald-600'
                                  : 'text-cyan-600'
                              )}
                            >
                              {Math.floor(Number(project.progres_kerja.produksi || 0))}%
                            </span>
                          ) : (
                            <span className='text-muted-foreground italic text-xs'>
                              -
                            </span>
                          )}
                        </TableCell>
                      )}
                      {showQC && (
                        <TableCell>
                          {project.progres_kerja ? (
                            <span
                              className={cn(
                                'text-xs font-black tabular-nums',
                                project.progres_kerja.gudang_barang_jadi >= 100
                                  ? 'text-emerald-600'
                                  : 'text-violet-600'
                              )}
                            >
                              {Math.round(
                                project.progres_kerja.gudang_barang_jadi
                              )}
                              %
                            </span>
                          ) : (
                            <span className='text-muted-foreground italic text-xs'>
                              -
                            </span>
                          )}
                        </TableCell>
                      )}
                      {showPengirimanV2 && (
                        <TableCell>
                          {project.progres_kerja ? (
                            <span
                              className={cn(
                                'text-xs font-black tabular-nums',
                                project.progres_kerja.pengiriman >= 100
                                  ? 'text-emerald-600'
                                  : 'text-blue-600'
                              )}
                            >
                              {Math.floor(Number(project.progres_kerja.pengiriman || 0))}%
                            </span>
                          ) : (
                            <span className='text-muted-foreground italic text-xs'>
                              -
                            </span>
                          )}
                        </TableCell>
                      )}
                      {(isMainProjectsV2Page || showPerencanaan) &&
                        !showPengirimanV2 && (
                          <>
                            <TableCell>
                              {project.progres_kerja ? (
                                <span className='text-sm font-black text-blue-600 tabular-nums'>
                                  {Math.floor(Number(project.progres_kerja.total || 0))}%
                                </span>
                              ) : (
                                <span className='text-muted-foreground italic text-xs'>
                                  -
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {(() => {
                                if (!project.progres_kerja)
                                  return (
                                    <span className='text-muted-foreground italic text-xs'>
                                      -
                                    </span>
                                  );

                                const stages = [
                                  {
                                    name: 'PO Divisi',
                                    date: project.progres_kerja
                                      .tanggal_update_po_divisi,
                                    color: 'blue',
                                  },
                                  {
                                    name: 'Gambar Kerja',
                                    date: project.progres_kerja
                                      .tanggal_update_gambar_kerja,
                                    color: 'orange',
                                  },
                                  {
                                    name: 'Dokubah',
                                    date: project.progres_kerja
                                      .tanggal_update_dokubah,
                                    color: 'purple',
                                  },
                                  {
                                    name: 'Stok Material',
                                    date: project.progres_kerja
                                      .tanggal_update_stok_material,
                                    color: 'emerald',
                                  },
                                  {
                                    name: 'Produksi',
                                    date: project.progres_kerja
                                      .tanggal_update_produksi,
                                    color: 'cyan',
                                  },
                                  {
                                    name: 'Gudang',
                                    date: project.progres_kerja
                                      .tanggal_update_gudang_barang_jadi,
                                    color: 'indigo',
                                  },
                                  {
                                    name: 'Pengiriman',
                                    date: project.progres_kerja
                                      .tanggal_update_pengiriman,
                                    color: 'rose',
                                  },
                                ];

                                const updatedStages = stages.filter((s) => s.date);
                                const latest = updatedStages[updatedStages.length - 1];

                                if (!latest)
                                  return (
                                    <span className='text-muted-foreground italic text-xs'>
                                      -
                                    </span>
                                  );

                                const getColor = (color: string) => {
                                  switch (color) {
                                    case 'blue':
                                      return 'bg-blue-50 text-blue-700 border-blue-200';
                                    case 'orange':
                                      return 'bg-orange-50 text-orange-700 border-orange-200';
                                    case 'purple':
                                      return 'bg-purple-50 text-purple-700 border-purple-200';
                                    case 'emerald':
                                      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
                                    case 'cyan':
                                      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
                                    case 'indigo':
                                      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
                                    case 'rose':
                                      return 'bg-rose-50 text-rose-700 border-rose-200';
                                    default:
                                      return 'bg-neutral-50 text-neutral-700 border-neutral-200';
                                  }
                                };

                                return (
                                  <div className='flex flex-col gap-0.5'>
                                    <Badge
                                      variant='outline'
                                      className={cn(
                                        'text-[9px] font-bold py-0 h-4 w-fit',
                                        getColor(latest.color)
                                      )}
                                    >
                                      {latest.name}
                                    </Badge>
                                    <span className='text-[8px] text-muted-foreground whitespace-nowrap'>
                                      {format(
                                        new Date(latest.date!),
                                        'MMM d, HH:mm'
                                      )}
                                    </span>
                                  </div>
                                );
                              })()}
                            </TableCell>
                          </>
                        )}
                      {!showAllDashboard && showSPD && (
                        <>
                          {!showEngineer && (
                            <TableCell>
                              {project.designs?.[0]?.spd_file ? (
                                <div className='flex items-center gap-2'>
                                  <Badge
                                    variant='outline'
                                    className='bg-orange-50 text-orange-700 border-orange-200'
                                  >
                                    Uploaded
                                  </Badge>
                                  <Button
                                    variant='ghost'
                                    size='icon'
                                    className='h-7 w-7 text-orange-600'
                                    asChild
                                  >
                                    <a
                                      href={`${(
                                        process.env.NEXT_PUBLIC_API_URL ||
                                        'http://localhost:8000'
                                      ).replace('/api', '')}/storage/${
                                        project.designs[0].spd_file
                                      }`}
                                      target='_blank'
                                      rel='noopener noreferrer'
                                    >
                                      <ArrowDown className='h-3 w-3' />
                                    </a>
                                  </Button>
                                </div>
                              ) : (
                                <span className='text-muted-foreground italic text-[10px]'>
                                  Not Uploaded
                                </span>
                              )}
                            </TableCell>
                          )}
                          {!showEngineer && (
                            <TableCell>
                              {project.need_design === 0 ? (
                                <span className='text-muted-foreground italic text-xs'>
                                  -
                                </span>
                              ) : project.designs?.[0]?.spd_file ? (
                                <Popover>
                                  <PopoverTrigger asChild>
                                    <Button
                                      variant='ghost'
                                      size='sm'
                                      className={cn(
                                        'h-8 px-2 font-medium flex items-center gap-1.5',
                                        project.designs?.[0]?.studio?.name
                                          ? 'text-neutral-900'
                                          : 'text-muted-foreground italic'
                                      )}
                                    >
                                      {project.designs?.[0]?.studio?.name ||
                                        (project.designs?.[0]?.studio_id
                                          ? `ID: ${project.designs[0].studio_id}`
                                          : 'Select Pic')}
                                      <ChevronsUpDown className='h-3 w-3 opacity-50' />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent
                                    className='w-[200px] p-0'
                                    align='start'
                                  >
                                    <Command>
                                      <CommandInput placeholder='Search designer...' />
                                      <CommandList>
                                        <CommandEmpty>
                                          No designer found.
                                        </CommandEmpty>
                                        <CommandGroup>
                                          {designers.map((designer) => (
                                            <CommandItem
                                              key={designer.id}
                                              value={designer.name}
                                              onSelect={() => {
                                                handlePicChange(
                                                  project.id,
                                                  designer.id
                                                );
                                              }}
                                            >
                                              <Check
                                                className={cn(
                                                  'mr-2 h-4 w-4',
                                                  project.designs?.[0]
                                                    ?.studio_id === designer.id
                                                    ? 'opacity-100'
                                                    : 'opacity-0'
                                                )}
                                              />
                                              {designer.name}
                                            </CommandItem>
                                          ))}
                                        </CommandGroup>
                                      </CommandList>
                                    </Command>
                                  </PopoverContent>
                                </Popover>
                              ) : (
                                <div className='flex items-center gap-1.5 px-2 py-1 text-muted-foreground italic text-[10px] bg-neutral-50 rounded border border-dashed border-neutral-200 w-fit'>
                                  Menunggu SPD
                                </div>
                              )}
                            </TableCell>
                          )}
                          {showEngineer && (
                            <TableCell>
                              <div className='flex flex-col gap-1'>
                                <span className='text-xs font-medium'>
                                  {project.designs?.[0]?.studio?.name || '-'}
                                </span>
                              </div>
                            </TableCell>
                          )}
                          {!showEngineer && (
                            <TableCell>
                              {project.designs?.[0]?.design_progres &&
                              project.designs[0].design_progres.length > 0 ? (
                                <Badge
                                  variant='outline'
                                  className='bg-blue-50 text-blue-700 border-blue-200'
                                >
                                  {
                                    project.designs[0].design_progres[
                                      project.designs[0].design_progres.length -
                                        1
                                    ].tahap_design?.nama
                                  }
                                </Badge>
                              ) : (
                                <Badge
                                  variant='secondary'
                                  className='bg-neutral-100 text-neutral-500 border-none font-normal'
                                >
                                  Belum
                                </Badge>
                              )}
                            </TableCell>
                          )}

                          {showEngineer && (
                            <TableCell className='text-xs'>
                              {project.order_gambar_kerja?.[0]?.target_selesai
                                ? format(
                                    new Date(
                                      project.order_gambar_kerja[0].target_selesai
                                    ),
                                    'MMM d, yyyy'
                                  )
                                : '-'}
                            </TableCell>
                          )}
                          {showEngineer && (
                            <TableCell>
                              <div className='flex items-center gap-2 min-w-[80px]'>
                                <div className='h-1.5 flex-1 bg-neutral-100 rounded-full overflow-hidden'>
                                  <div
                                    className='h-full bg-orange-500 transition-all duration-500'
                                    style={{
                                      width: `${
                                        project.drawing_progress ?? 0
                                      }%`,
                                    }}
                                  />
                                </div>
                                <span className='text-[10px] font-bold text-orange-600 tabular-nums'>
                                  {project.drawing_progress ?? 0}%
                                </span>
                              </div>
                            </TableCell>
                          )}
                          {!showEngineer && (
                            <TableCell>
                              {project.designs?.[0]?.acc_design?.status ? (
                                <Badge
                                  variant='outline'
                                  className={cn(
                                    'font-bold',
                                    project.designs[0].acc_design.status ===
                                      'Approved'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  )}
                                >
                                  {project.designs[0].acc_design.status}
                                </Badge>
                              ) : (
                                <span className='text-muted-foreground italic text-[10px]'>
                                  -
                                </span>
                              )}
                            </TableCell>
                          )}
                          {!showEngineer && (
                            <TableCell>
                              {project.designs?.[0]?.target_selesai ? (
                                <span className='text-xs'>
                                  {format(
                                    new Date(project.designs[0].target_selesai),
                                    'MMM d, yyyy'
                                  )}
                                </span>
                              ) : (
                                <span className='text-muted-foreground italic text-[10px]'>
                                  -
                                </span>
                              )}
                            </TableCell>
                          )}
                          {!showEngineer && (
                            <TableCell>
                              {project.designs?.[0]?.design_progres &&
                              project.designs[0].design_progres.length > 0 ? (
                                <span className='text-xs'>
                                  {(() => {
                                    const latest =
                                      project.designs[0].design_progres[
                                        project.designs[0].design_progres
                                          .length - 1
                                      ];
                                    return latest.tanggal_selesai
                                      ? format(
                                          new Date(latest.tanggal_selesai),
                                          'MMM d, yyyy'
                                        )
                                      : '-';
                                  })()}
                                </span>
                              ) : (
                                <span className='text-muted-foreground italic text-[10px]'>
                                  -
                                </span>
                              )}
                            </TableCell>
                          )}
                          {showEngineer && (
                            <TableCell className='text-xs'>
                              {project.latest_drawing_submit
                                ? format(
                                    new Date(project.latest_drawing_submit),
                                    'MMM d, yyyy'
                                  )
                                : '-'}
                            </TableCell>
                          )}
                          <TableCell>
                            {(() => {
                              const design = project.designs?.[0];
                              const target = showEngineer
                                ? project.order_gambar_kerja?.[0]
                                    ?.target_selesai
                                : design?.target_selesai;

                              const submit = showEngineer
                                ? project.latest_drawing_submit
                                : design?.design_progres?.[
                                    design.design_progres.length - 1
                                  ]?.tanggal_selesai;

                              if (!target || !submit)
                                return (
                                  <span className='text-muted-foreground italic text-[10px]'>
                                    -
                                  </span>
                                );

                              const isOnTime =
                                startOfDay(new Date(submit)) <=
                                startOfDay(new Date(target));
                              return (
                                <Badge
                                  variant='outline'
                                  className={cn(
                                    'font-bold',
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
                          {showEngineer && (
                            <TableCell>
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant='ghost'
                                    size='sm'
                                    className='h-8 w-full justify-start font-normal text-xs px-2 truncate max-w-[120px]'
                                  >
                                    {project.note_engineer || (
                                      <span className='text-muted-foreground italic text-[10px]'>
                                        Add note...
                                      </span>
                                    )}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                  className='w-80 p-4'
                                  align='start'
                                >
                                  <div className='space-y-3'>
                                    <div className='flex items-center justify-between'>
                                      <h4 className='font-medium text-sm'>
                                        Engineer Note
                                      </h4>
                                      <span className='text-[10px] text-muted-foreground'>
                                        Auto-saves on blur
                                      </span>
                                    </div>
                                    <textarea
                                      className='w-full min-h-[100px] text-xs p-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-orange-500'
                                      placeholder='Type your note here...'
                                      defaultValue={project.note_engineer || ''}
                                      onBlur={(e) => {
                                        if (
                                          e.target.value !==
                                          (project.note_engineer || '')
                                        ) {
                                          handleUpdateNote(
                                            project.id,
                                            e.target.value
                                          );
                                        }
                                      }}
                                    />
                                  </div>
                                </PopoverContent>
                              </Popover>
                            </TableCell>
                          )}
                          {!showEngineer && (
                            <TableCell>
                              {project.list_furnitur ? (
                                <div className='flex items-center justify-center h-7 w-7 rounded-full bg-emerald-50 text-emerald-600 mx-auto'>
                                  <Check className='h-4 w-4' />
                                </div>
                              ) : (
                                <Badge
                                  variant='secondary'
                                  className='bg-neutral-100 text-neutral-500 border-none font-normal'
                                >
                                  Belum
                                </Badge>
                              )}
                            </TableCell>
                          )}
                        </>
                      )}

                      {(showProduksi || showPurchasing) && (
                        <TableCell className="text-center">
                          <span className='text-xs font-bold text-neutral-700'>
                            {Math.floor(Number(project.progres_produksi || 0))}%
                          </span>
                        </TableCell>
                      )}
                      {showPurchasing && (
                        <TableCell className="text-center">
                          <span className='text-xs font-bold text-neutral-700'>
                            {Math.floor(Number(project.progres_kerja?.pengiriman || 0))}%
                          </span>
                        </TableCell>
                      )}
                      {showProduksi && (
                        <TableCell className="text-center">
                          {project.progres_kerja ? (
                            <span
                              className={cn(
                                'text-xs font-bold tabular-nums',
                                project.progres_kerja.gudang_barang_jadi >=
                                  100
                                  ? 'text-emerald-600'
                                  : 'text-violet-600'
                              )}
                            >
                              {Math.round(
                                project.progres_kerja.gudang_barang_jadi || 0
                              )}
                              %
                            </span>
                          ) : (
                            <span className='text-muted-foreground italic text-xs'>
                              -
                            </span>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {data && data.total > 0 && (
            <div className='flex flex-col sm:flex-row items-center justify-between gap-3 py-4 text-xs text-neutral-500'>
              <p>
                Menampilkan{' '}
                <span className='font-semibold text-neutral-800'>
                  {data.from || 0}
                </span>{' '}
                -{' '}
                <span className='font-semibold text-neutral-800'>
                  {data.to || 0}
                </span>{' '}
                dari{' '}
                <span className='font-semibold text-neutral-800'>
                  {data.total}
                </span>{' '}
                data
              </p>
              <div className='flex flex-wrap items-center gap-3'>
                <div className='flex items-center gap-1.5'>
                  <span className='text-neutral-500'>Baris:</span>
                  <Select
                    value={perPage.toString()}
                    onValueChange={(val) => handlePerPageChange(Number(val))}
                  >
                    <SelectTrigger className='h-7 w-[70px] text-xs bg-white border-neutral-200'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='10'>10</SelectItem>
                      <SelectItem value='50'>50</SelectItem>
                      <SelectItem value='100'>100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className='flex items-center gap-1'>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() => handlePageChange(Math.max(1, page - 1))}
                    disabled={page <= 1 || isLoading}
                    className='h-7 px-2 text-xs bg-white border-neutral-200'
                  >
                    <ChevronLeft className='h-3.5 w-3.5 mr-1' />
                    Sebelumnya
                  </Button>
                  <span className='px-2 text-xs font-medium text-neutral-700'>
                    Hal. {data.current_page} / {data.last_page}
                  </span>
                  <Button
                    variant='outline'
                    size='sm'
                    onClick={() =>
                      handlePageChange(Math.min(data.last_page, page + 1))
                    }
                    disabled={page >= data.last_page || isLoading}
                    className='h-7 px-2 text-xs bg-white border-neutral-200'
                  >
                    Berikutnya
                    <ChevronRight className='h-3.5 w-3.5 ml-1' />
                  </Button>
                </div>
              </div>
            </div>
          )}

          <ProjectFormDialog
            open={isFormOpen}
            onOpenChange={setIsFormOpen}
            project={selectedProject}
          />

          <ScheduleDeliveryDialog
            open={isScheduleOpen}
            onOpenChange={setIsScheduleOpen}
            project={projectToSchedule}
          />

          <DeadlineDialog
            open={isDeadlineOpen}
            onOpenChange={setIsDeadlineOpen}
            project={projectToEditDeadline}
          />

          <SetTeamDialog
            open={isSetTeamOpen}
            onOpenChange={setIsSetTeamOpen}
            project={projectToSetTeam}
          />

          <SiteReadinessViewDialog
            projectId={projectForReadinessView?.id ?? null}
            isOpen={isReadinessViewOpen}
            onClose={() => {
              setIsReadinessViewOpen(false);
              setProjectForReadinessView(null);
            }}
            projectName={projectForReadinessView?.name}
            clientName={projectForReadinessView?.client?.name}
            spkNumber={
              projectForReadinessView?.spk_number ||
              projectForReadinessView?.spk?.nomor_spk ||
              undefined
            }
            deadline={projectForReadinessView?.deadline}
          />

          <JadwalPengirimanViewDialog
            open={isJadwalViewOpen}
            onOpenChange={(open) => {
              setIsJadwalViewOpen(open);
              if (!open) {
                setProjectForJadwalView(null);
              }
            }}
            project={projectForJadwalView}
          />

          <CatatanKeterlambatanDialog
            open={isCatatanDialogOpen}
            onOpenChange={setIsCatatanDialogOpen}
            project={projectForCatatan}
            canEdit={canEditCatatan}
            isViewOnlyAllDashboard={showAllDashboard}
          />

          <CatatanProjectDialog
            open={isCatatanProjectDialogOpen}
            onOpenChange={setIsCatatanProjectDialogOpen}
            project={projectForCatatanProject}
            canEdit={canEditCatatan}
            isViewOnlyAllDashboard={showAllDashboard}
          />

          <MonthlyPerformanceDialog
            open={isTrendModalOpen}
            onOpenChange={setIsTrendModalOpen}
            data={stats?.monthly_performance}
            year={selectedYear}
          />

          <AlertDialog
            open={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete the project{' '}
                  {projectToDelete?.name}. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={confirmDelete}
                  className='bg-red-600 hover:bg-red-700 focus:ring-red-600'
                >
                  {deleteMutation.isPending && (
                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  )}
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
