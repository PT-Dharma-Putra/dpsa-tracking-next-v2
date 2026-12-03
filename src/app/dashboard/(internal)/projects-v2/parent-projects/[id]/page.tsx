'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
  ArrowLeft,
  Plus,
  Palette,
  Layers,
  Building2,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Upload,
  Download,
  ExternalLink,
  User as UserIcon,
  FileCheck,
  RefreshCw,
  Eye,
  Paperclip,
  Check,
  AlertCircle,
  Package,
  ChevronDown,
  Loader2,
  ClipboardCheck,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  parentProjectService,
  ParentProject,
  OrderDesainItem,
  OrderDesainProgresItem,
} from '@/features/projects/services/parent-project-service';
import { orderDesainService } from '@/features/projects/services/order-desain-service';
import { projectV2Service } from '@/features/projects/services/project-v2-service';
import { ClientService } from '@/features/clients/services/client-service';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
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
import { cn } from '@/lib/utils';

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

const parseRawNumber = (value: string) => {
  return value.replace(/[^0-9]/g, '');
};

export default function ParentProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const parentId = Number(params?.id);

  // Fetch Parent Project detail
  const { data: parentProject, isLoading, isError, refetch } = useQuery({
    queryKey: ['parent-project', parentId],
    queryFn: () => parentProjectService.getParentProject(parentId),
    enabled: !!parentId,
  });

  // Fetch unassigned projects with the same client as this parent project
  const { data: unassignedProjects = [] } = useQuery({
    queryKey: ['parent-project-available-projects', parentId],
    queryFn: () => parentProjectService.getAvailableProjects(parentId),
    enabled: !!parentId,
  });

  // Order Desain Dialog State
  const [isOrderDesainOpen, setIsOrderDesainOpen] = React.useState(false);
  const [orderNoOrder, setOrderNoOrder] = React.useState('');
  const [orderJenisOrder, setOrderJenisOrder] = React.useState<string[]>(['1']);
  const [orderTargetAcuan, setOrderTargetAcuan] = React.useState('');
  const [orderPrioritas, setOrderPrioritas] = React.useState<'1' | '2'>('1');
  const [orderStandarBaru, setOrderStandarBaru] = React.useState<boolean>(false);
  const [orderDetailPekerjaan, setOrderDetailPekerjaan] = React.useState('');
  const [orderCatatan, setOrderCatatan] = React.useState('');
  const [orderFile, setOrderFile] = React.useState<File | null>(null);

  const handleToggleJenisOrder = (val: string) => {
    setOrderJenisOrder((prev) => {
      if (prev.includes(val)) {
        if (prev.length === 1) {
          toast.warning('Pilih minimal satu jenis order');
          return prev;
        }
        return prev.filter((item) => item !== val);
      }
      return [...prev, val];
    });
  };

  const handleOpenOrderDesain = () => {
    const todayStr = format(new Date(), 'yyyyMMdd');
    const defaultNo = `OD/${todayStr}/${parentId}/01`;
    setOrderNoOrder(defaultNo);
    setOrderJenisOrder(['1']);
    setOrderTargetAcuan('');
    setOrderPrioritas('1');
    setOrderStandarBaru(false);
    setOrderDetailPekerjaan('');
    setOrderCatatan('');
    setOrderFile(null);
    setIsOrderDesainOpen(true);
  };

  // Charge Desain Dialog State
  const [isChargeDialogOpen, setIsChargeDialogOpen] = React.useState(false);
  const [chargeFile, setChargeFile] = React.useState<File | null>(null);
  const [chargeCatatan, setChargeCatatan] = React.useState('');

  // Review & Approval Progres Modal State
  const [approvalModalProgres, setApprovalModalProgres] = React.useState<OrderDesainProgresItem | null>(null);
  const [approvalDecision, setApprovalDecision] = React.useState<'revisi' | 'acc'>('acc');
  const [approvalTanggal, setApprovalTanggal] = React.useState('');
  const [approvalFile, setApprovalFile] = React.useState<File | null>(null);
  const [approvalCatatan, setApprovalCatatan] = React.useState('');

  const approvalMinDate = approvalModalProgres?.created_at
    ? format(new Date(approvalModalProgres.created_at), 'yyyy-MM-dd')
    : undefined;

  const previewLamaReview = React.useMemo(() => {
    if (!approvalModalProgres) return 0;
    if (!approvalTanggal || !approvalModalProgres.created_at) {
      return approvalModalProgres.lama_hari_review ?? 0;
    }
    const startStr = format(new Date(approvalModalProgres.created_at), 'yyyy-MM-dd');
    const startDate = new Date(`${startStr}T00:00:00`);
    const endDate = new Date(`${approvalTanggal}T00:00:00`);
    const diffDays = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }, [approvalModalProgres, approvalTanggal]);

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

  // Mutation: Submit Review & Approval Progres
  const submitApprovalMutation = useMutation({
    mutationFn: () => {
      if (!approvalModalProgres) throw new Error('Data progres tidak ditemukan');
      const labelTanggal = approvalDecision === 'revisi' ? 'Tanggal revisi' : 'Tanggal ACC';
      if (!approvalTanggal) {
        throw new Error(`${labelTanggal} wajib diisi`);
      }
      if (approvalMinDate && approvalTanggal < approvalMinDate) {
        throw new Error(`${labelTanggal} tidak boleh lebih awal dari tanggal submit`);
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
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      queryClient.invalidateQueries({ queryKey: ['order-desain-detail'] });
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

  // Add Project Dialog State
  const [isAddProjectOpen, setIsAddProjectOpen] = React.useState(false);
  const [addProjectType, setAddProjectType] = React.useState<'new' | 'existing'>('new');
  const [newProjectName, setNewProjectName] = React.useState('');
  const [newProjectCatatan, setNewProjectCatatan] = React.useState('');
  const [selectedExistingProjectId, setSelectedExistingProjectId] = React.useState<string>('');
  const [existingProjectPopoverOpen, setExistingProjectPopoverOpen] = React.useState(false);

  // Upload SPH / SPK / BAST Dialog States per Child Project
  const [activeUploadModal, setActiveUploadModal] = React.useState<{
    type: 'sph' | 'spk' | 'bast';
    projectId: number;
    projectName: string;
  } | null>(null);
  const [uploadFileTarget, setUploadFileTarget] = React.useState<File | null>(null);
  const [uploadNomorDoc, setUploadNomorDoc] = React.useState('');
  const [uploadSphNominal, setUploadSphNominal] = React.useState('');
  const [uploadSphPpn, setUploadSphPpn] = React.useState('');
  const [uploadSphGrandTotal, setUploadSphGrandTotal] = React.useState('');
  const [uploadTanggalDoc, setUploadTanggalDoc] = React.useState('');

  // Upload SPK States (matching /marketing/[id]/items)
  const [spkTanggalSpk, setSpkTanggalSpk] = React.useState('');
  const [spkDeadlineSpk, setSpkDeadlineSpk] = React.useState('');
  const [spkTanggalMasuk, setSpkTanggalMasuk] = React.useState('');
  const [spkNominal, setSpkNominal] = React.useState('');
  const [spkDiskonPersen, setSpkDiskonPersen] = React.useState('');
  const [spkDiskonNominal, setSpkDiskonNominal] = React.useState('');
  const [spkPpn, setSpkPpn] = React.useState('');
  const [spkGrandTotal, setSpkGrandTotal] = React.useState('');
  const [spkPenerbitId, setSpkPenerbitId] = React.useState('');
  const [spkPenerbitName, setSpkPenerbitName] = React.useState('');
  const [spkPenerimaId, setSpkPenerimaId] = React.useState('');

  const [spkClientPopoverOpen, setSpkClientPopoverOpen] = React.useState(false);
  const [spkClientSearchQuery, setSpkClientSearchQuery] = React.useState('');
  const [debouncedSpkClientSearch, setDebouncedSpkClientSearch] = React.useState('');

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSpkClientSearch(spkClientSearchQuery), 500);
    return () => clearTimeout(timer);
  }, [spkClientSearchQuery]);

  const {
    data: spkClientsData,
    fetchNextPage: fetchNextSpkClients,
    hasNextPage: hasNextSpkClients,
    isFetchingNextPage: isFetchingNextSpkClients,
    isLoading: isLoadingSpkClients,
  } = useInfiniteQuery({
    queryKey: ['clients', debouncedSpkClientSearch],
    queryFn: ({ pageParam = 1 }) =>
      ClientService.getClients({ page: pageParam, search: debouncedSpkClientSearch }),
    getNextPageParam: (lastPage: any) => {
      const current_page = lastPage.meta?.current_page;
      const last_page = lastPage.meta?.last_page;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    initialPageParam: 1,
    enabled: activeUploadModal?.type === 'spk',
  });

  const { data: divisions = [] } = useQuery({
    queryKey: ['divisions'],
    queryFn: () => projectV2Service.getDivisions(),
    enabled: activeUploadModal?.type === 'spk',
  });

  const dpsaDivisions = React.useMemo(
    () =>
      divisions
        .filter((d) => Boolean(d.is_dpsa_group))
        .sort(
          (a, b) =>
            (a.urutan ?? 999) - (b.urutan ?? 999) || a.nama.localeCompare(b.nama)
        ),
    [divisions]
  );

  const spkClientsRaw = spkClientsData?.pages.flatMap((page: any) => page.data) || [];
  const spkClients = React.useMemo(() => {
    const map = new Map<number, any>();
    if (parentProject?.client) {
      map.set(parentProject.client.id, parentProject.client);
    }
    spkClientsRaw.forEach((c: any) => {
      map.set(c.id, c);
    });
    return Array.from(map.values());
  }, [spkClientsRaw, parentProject?.client]);

  const spkClientObserverRef = React.useRef<IntersectionObserver | null>(null);
  const spkClientLoadMoreRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (isFetchingNextSpkClients) return;
      if (spkClientObserverRef.current) spkClientObserverRef.current.disconnect();

      spkClientObserverRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextSpkClients) {
          fetchNextSpkClients();
        }
      });

      if (node) spkClientObserverRef.current.observe(node);
    },
    [isFetchingNextSpkClients, hasNextSpkClients, fetchNextSpkClients]
  );

  const recalculateSpkTotals = (
    nominalVal: string,
    diskonNomVal: string,
    ppnVal: string
  ) => {
    const dppNum = parseInt(parseRawNumber(nominalVal) || '0', 10);
    const diskonNom = parseInt(parseRawNumber(diskonNomVal) || '0', 10);
    const netDpp = Math.max(0, dppNum - diskonNom);
    const ppnAmount = Math.round(netDpp * (parseFloat(ppnVal || '0') / 100));
    const grandTotal = netDpp + ppnAmount;
    setSpkGrandTotal(grandTotal > 0 ? grandTotal.toString() : '');
  };

  const handleSpkNominalChange = (val: string) => {
    const formatted = formatRupiah(val);
    setSpkNominal(formatted);
    const dppNum = parseInt(parseRawNumber(val) || '0', 10);

    let updatedDiskonNom = spkDiskonNominal;
    if (spkDiskonPersen && dppNum > 0) {
      const pct = parseFloat(spkDiskonPersen) || 0;
      const nom = Math.round(dppNum * (pct / 100));
      updatedDiskonNom = nom > 0 ? formatRupiah(nom.toString()) : '';
      setSpkDiskonNominal(updatedDiskonNom);
    } else if (spkDiskonNominal && dppNum > 0) {
      const nom = parseInt(parseRawNumber(spkDiskonNominal) || '0', 10);
      const pct = (nom / dppNum) * 100;
      setSpkDiskonPersen(pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(2));
    }

    recalculateSpkTotals(formatted, updatedDiskonNom, spkPpn);
  };

  const handleSpkDiskonPersenChange = (val: string) => {
    setSpkDiskonPersen(val);
    const dppNum = parseInt(parseRawNumber(spkNominal) || '0', 10);
    const pct = parseFloat(val) || 0;

    let diskonNomStr = '';
    if (dppNum > 0 && pct > 0) {
      const diskonNom = Math.round(dppNum * (pct / 100));
      diskonNomStr = formatRupiah(diskonNom.toString());
      setSpkDiskonNominal(diskonNomStr);
    } else {
      setSpkDiskonNominal('');
    }

    recalculateSpkTotals(spkNominal, diskonNomStr, spkPpn);
  };

  const handleSpkDiskonNominalChange = (val: string) => {
    const formatted = formatRupiah(val);
    setSpkDiskonNominal(formatted);
    const dppNum = parseInt(parseRawNumber(spkNominal) || '0', 10);
    const diskonNom = parseInt(parseRawNumber(val) || '0', 10);

    if (dppNum > 0 && diskonNom > 0) {
      const pct = (diskonNom / dppNum) * 100;
      setSpkDiskonPersen(pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(2));
    } else {
      setSpkDiskonPersen('');
    }

    recalculateSpkTotals(spkNominal, formatted, spkPpn);
  };

  const handleSpkPpnChange = (checked: boolean) => {
    const pct = checked ? '11' : '0';
    setSpkPpn(pct);
    recalculateSpkTotals(spkNominal, spkDiskonNominal, pct);
  };

  const resetUploadModal = () => {
    setActiveUploadModal(null);
    setUploadFileTarget(null);
    setUploadNomorDoc('');
    setUploadSphNominal('');
    setUploadSphPpn('');
    setUploadSphGrandTotal('');
    setSpkTanggalSpk('');
    setSpkDeadlineSpk('');
    setSpkTanggalMasuk('');
    setSpkNominal('');
    setSpkDiskonPersen('');
    setSpkDiskonNominal('');
    setSpkPpn('');
    setSpkGrandTotal('');
    setSpkPenerbitId('');
    setSpkPenerbitName('');
    setSpkPenerimaId('');
    setSpkClientPopoverOpen(false);
    setSpkClientSearchQuery('');
  };

  // Mutation: Create Order Desain
  const createOrderDesainMutation = useMutation({
    mutationFn: () => {
      if (!orderNoOrder.trim()) {
        throw new Error('Nomor order wajib diisi');
      }
      if (orderJenisOrder.length === 0) {
        throw new Error('Pilih minimal satu jenis order (Desain Interior atau Desain Furniture)');
      }
      return orderDesainService.createOrderDesain(parentId, {
        no_order: orderNoOrder.trim(),
        jenis_order: orderJenisOrder,
        target_acuan: orderTargetAcuan || null,
        target_selesai: orderTargetAcuan || null,
        prioritas: orderPrioritas,
        standar_baru: orderStandarBaru,
        detail_pekerjaan: orderDetailPekerjaan.trim() || null,
        catatan_pengirim: orderCatatan.trim() || null,
        file: orderFile,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      toast.success('Order Desain berhasil dibuat dan dikirim ke Studio');
      setIsOrderDesainOpen(false);
      setOrderNoOrder('');
      setOrderJenisOrder(['1']);
      setOrderTargetAcuan('');
      setOrderPrioritas('1');
      setOrderStandarBaru(false);
      setOrderDetailPekerjaan('');
      setOrderCatatan('');
      setOrderFile(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal membuat Order Desain');
    },
  });

  // Mutation: Upload Charge Desain
  const uploadChargeMutation = useMutation({
    mutationFn: () => {
      if (!chargeFile) throw new Error('File PDF surat pemberitahuan wajib dipilih');
      return parentProjectService.uploadChargeDesain(parentId, chargeFile, chargeCatatan);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      toast.success('File pemberitahuan charge desain berhasil diunggah');
      setIsChargeDialogOpen(false);
      setChargeFile(null);
      setChargeCatatan('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal mengunggah file charge desain');
    },
  });

  // Mutation: Add Child Project
  const addProjectMutation = useMutation({
    mutationFn: () => {
      if (addProjectType === 'new') {
        if (!newProjectName.trim()) throw new Error('Nama projek wajib diisi');
        return parentProjectService.addProject(parentId, {
          name: newProjectName.trim(),
          catatan: newProjectCatatan.trim() || undefined,
        });
      } else {
        if (!selectedExistingProjectId) throw new Error('Pilih projek yang ingin dikaitkan');
        return parentProjectService.addProject(parentId, {
          project_id: Number(selectedExistingProjectId),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      queryClient.invalidateQueries({ queryKey: ['parent-project-available-projects', parentId] });
      toast.success('Projek berhasil ditambahkan ke Parent Project ini');
      setIsAddProjectOpen(false);
      setNewProjectName('');
      setNewProjectCatatan('');
      setSelectedExistingProjectId('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal menambahkan projek');
    },
  });

  // Mutation: Upload SPH
  const uploadSphMutation = useMutation({
    mutationFn: async () => {
      if (!activeUploadModal || !uploadFileTarget) throw new Error('Pilih file yang ingin diunggah');
      const nomor = uploadNomorDoc.trim() || `SPH-${activeUploadModal.projectId}`;
      return projectV2Service.uploadSPH(
        activeUploadModal.projectId,
        uploadFileTarget,
        nomor,
        uploadSphNominal || undefined,
        uploadSphPpn || undefined,
        uploadSphGrandTotal || undefined
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      if (activeUploadModal?.projectId) {
        queryClient.invalidateQueries({ queryKey: ['projects-v2', activeUploadModal.projectId] });
      }
      toast.success('File SPH berhasil diunggah');
      resetUploadModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengunggah SPH');
    },
  });

  // Mutation: Upload SPK
  const uploadSpkMutation = useMutation({
    mutationFn: async () => {
      if (!activeUploadModal || !uploadFileTarget || !uploadNomorDoc.trim() || !spkPenerbitId || !spkPenerimaId) {
        throw new Error('Harap lengkapi file SPK, nomor SPK, diterbitkan oleh, dan diterima oleh');
      }
      return projectV2Service.uploadSPK(
        activeUploadModal.projectId,
        uploadFileTarget,
        uploadNomorDoc.trim(),
        undefined,
        spkTanggalMasuk || undefined,
        parseRawNumber(spkNominal) || undefined,
        spkTanggalSpk || undefined,
        spkPpn || undefined,
        spkGrandTotal || undefined,
        spkPenerbitId || undefined,
        spkDeadlineSpk || undefined,
        spkPenerimaId || undefined,
        spkDiskonPersen || '0',
        parseRawNumber(spkDiskonNominal) || '0'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      if (activeUploadModal?.projectId) {
        queryClient.invalidateQueries({ queryKey: ['projects-v2', activeUploadModal.projectId] });
      }
      toast.success('File SPK berhasil diunggah');
      resetUploadModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Gagal mengunggah SPK');
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-500">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">Memuat detail Parent Project...</p>
      </div>
    );
  }

  if (isError || !parentProject) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-slate-500">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <p className="text-base font-semibold text-slate-800">Parent Project tidak ditemukan</p>
        <Link href="/dashboard/projects-v2/parent-projects">
          <Button variant="outline" size="sm">Kembali ke Daftar</Button>
        </Link>
      </div>
    );
  }

  const orderDesain = parentProject.order_desain || parentProject.orderDesain;
  const childProjects = parentProject.projects || [];
  const progresList = orderDesain?.progres || [];
  const maxTahap = progresList.length > 0 ? Math.max(...progresList.map((p) => p.tahap)) : 0;
  const nextTahap = maxTahap + 1;
  const isChargeEligible =
    Boolean(orderDesain?.is_charge_eligible) ||
    (orderDesain?.revisi_count || 0) >= 3 ||
    nextTahap >= 4;
  const isChargeNotified = orderDesain?.status_charge === 'sudah_diberitahu';

  return (
    <div className="space-y-6 pb-12">
      {/* Header Info (Matching Perencanaan Detail style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="flex items-start gap-4 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/dashboard/projects-v2/parent-projects')}
            className="rounded-full hover:bg-neutral-100 mt-0.5"
            title="Kembali ke Daftar Parent Project"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-1.5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                {parentProject.nama}
              </h1>
              <p className="text-xs text-muted-foreground italic">Parent Project Detail</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {parentProject.client?.name && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <Building2 className="h-3 w-3 text-neutral-400" />
                  {parentProject.client.name}
                </span>
              )}
              <span className="flex items-center gap-1 text-xs text-neutral-600">
                <Calendar className="h-3 w-3 text-neutral-400" />
                {parentProject.tanggal_order
                  ? format(new Date(parentProject.tanggal_order), 'dd MMMM yyyy', { locale: localeId })
                  : parentProject.created_at
                  ? format(new Date(parentProject.created_at), 'dd MMMM yyyy', { locale: localeId })
                  : '-'}
              </span>
              <span className="flex items-center gap-1 text-xs text-neutral-600">
                <Layers className="h-3 w-3 text-neutral-400" />
                {childProjects.length} Sub-Projek
              </span>
              {parentProject.createdBy?.name && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <UserIcon className="h-3 w-3 text-neutral-400" />
                  {parentProject.createdBy.name}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Status Badges */}
        {/* <div className="flex items-center gap-2 flex-wrap ml-12 sm:ml-0">
          {parentProject.pakai_desain ? (
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs px-2.5 py-0.5 flex items-center gap-1">
              <Palette className="h-3 w-3" />
              Pakai Desain
            </Badge>
          ) : (
            <Badge variant="outline" className="text-neutral-500 border-neutral-200 text-xs px-2.5 py-0.5">
              Tanpa Desain
            </Badge>
          )}
          <Badge variant="secondary" className="text-xs px-2.5 py-0.5">
            Status: {parentProject.status || 'Inquiry'}
          </Badge>
        </div> */}
      </div>

      {/* Keterangan */}
      {parentProject.keterangan && (
        <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-600">
          <span className="font-semibold text-neutral-800">Catatan/Keterangan: </span>
          {parentProject.keterangan}
        </div>
      )}

      {/* Charge Desain Notification Banner (Appears when revisi >= 3) */}
      {isChargeEligible && (
        <Card className={cn(
          "border shadow-sm",
          isChargeNotified
            ? "border-purple-200 bg-purple-50/70"
            : "border-amber-300 bg-amber-50/80"
        )}>
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className={cn(
                "h-5 w-5 mt-0.5 shrink-0",
                isChargeNotified ? "text-purple-600" : "text-amber-600"
              )} />
              <div>
                <h4 className={cn(
                  "text-sm font-bold",
                  isChargeNotified ? "text-purple-900" : "text-amber-900"
                )}>
                  {isChargeNotified
                    ? 'Surat Pemberitahuan Charge Desain Telah Diunggah'
                    : 'Peringatan: Revisi Desain Telah Mencapai 3 Kali'}
                </h4>
                <p className={cn(
                  "text-xs mt-0.5",
                  isChargeNotified ? "text-purple-700" : "text-amber-700"
                )}>
                  {isChargeNotified
                    ? `Surat pemberitahuan charge desain telah diunggah pada ${orderDesain?.tanggal_charge_desain ? format(new Date(orderDesain.tanggal_charge_desain), 'dd MMM yyyy HH:mm', { locale: localeId }) : '-'}.`
                    : 'Desain telah mencapai batas maksimal 3x revisi. Marketing dapat mengunggah file PDF surat pemberitahuan charge desain kepada klien.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isChargeNotified && orderDesain?.file_charge_desain_url && (
                <a
                  href={orderDesain.file_charge_desain_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-purple-300 bg-white text-purple-700 hover:bg-purple-100 transition-colors shadow-sm"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Lihat PDF Charge
                </a>
              )}
              <Button
                size="sm"
                onClick={() => setIsChargeDialogOpen(true)}
                className={cn(
                  "text-xs font-semibold shadow-sm text-white",
                  isChargeNotified
                    ? "bg-purple-600 hover:bg-purple-700"
                    : "bg-amber-600 hover:bg-amber-700"
                )}
              >
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                {isChargeNotified ? 'Unggah Ulang PDF Charge' : 'Upload Pemberitahuan Charge'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Section 1: Order Desain (Only if parent project uses design) */}
      {parentProject.pakai_desain && (
        <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
          <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-indigo-600" />
                <div>
                  <CardTitle className="text-base font-bold text-slate-800">Order Desain</CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Kebutuhan desain terpusat pada tingkat Parent Project.
                  </CardDescription>
                </div>
              </div>

              {!orderDesain && (
                <Button
                  size="sm"
                  onClick={handleOpenOrderDesain}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Buat Order Desain
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {!orderDesain ? (
              <div className="text-center py-8 px-4 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                <Palette className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-700">Belum Ada Order Desain</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                  Parent project ini diset membutuhkan desain. Silakan buat Order Desain agar tim Studio dapat memprosesnya.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Order Information Card */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-sm text-slate-900 tracking-wide font-mono">
                        {orderDesain.no_order}
                      </span>
                      {orderDesain.jenis_order && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {orderDesain.jenis_order.includes('1') && (
                            <Badge
                              variant="outline"
                              className="text-xs font-semibold bg-indigo-50/60 border-indigo-200 text-indigo-700"
                            >
                              Desain Interior
                            </Badge>
                          )}
                          {orderDesain.jenis_order.includes('2') && (
                            <Badge
                              variant="outline"
                              className="text-xs font-semibold bg-purple-50/60 border-purple-200 text-purple-700"
                            >
                              Desain Furniture
                            </Badge>
                          )}
                        </div>
                      )}
                      <Badge
                        className={cn(
                          'text-xs font-semibold',
                          orderDesain.status === 'Selesai'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : orderDesain.status === 'Diproses'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        )}
                      >
                        {orderDesain.status}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-xs font-semibold',
                          orderDesain.prioritas === '2'
                            ? 'border-rose-300 text-rose-700 bg-rose-50'
                            : 'border-slate-300 text-slate-600 bg-white'
                        )}
                      >
                        {orderDesain.prioritas === '2' ? 'Mendesak' : 'Biasa'}
                      </Badge>
                      {orderDesain.standar_baru && (
                        <Badge
                          variant="outline"
                          className="text-xs font-semibold border-teal-300 text-teal-700 bg-teal-50"
                        >
                          Standar Baru: Ya
                        </Badge>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Tanggal Order: {orderDesain.tanggal_order ? format(new Date(orderDesain.tanggal_order), 'dd MMM yyyy', { locale: localeId }) : '-'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs pt-1">
                    <div>
                      <p className="text-slate-400 font-medium">Target Acuan</p>
                      <p className="font-semibold text-slate-800 text-sm mt-0.5">
                        {orderDesain.target_acuan
                          ? format(new Date(orderDesain.target_acuan), 'dd MMMM yyyy', { locale: localeId })
                          : '-'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-400 font-medium">Target Selesai Studio</p>
                      <p className="font-semibold text-slate-800 text-sm mt-0.5">
                        {orderDesain.target_selesai
                          ? format(new Date(orderDesain.target_selesai), 'dd MMMM yyyy', { locale: localeId })
                          : 'Tidak ditentukan'}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-400 font-medium">PIC Penerima (Studio)</p>
                      <p className="font-semibold text-slate-800 text-sm mt-0.5">
                        {orderDesain.penerima?.name ? (
                          <span className="text-blue-700 flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                            {orderDesain.penerima.name}
                          </span>
                        ) : (
                          <span className="text-amber-600 italic">Menunggu Penerimaan Studio</span>
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-400 font-medium">File Acuan / Brief Klien</p>
                      {orderDesain.file_url ? (
                        <a
                          href={orderDesain.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-semibold mt-0.5 hover:underline"
                        >
                          <Paperclip className="h-3.5 w-3.5" />
                          Unduh Dokumen Brief
                        </a>
                      ) : (
                        <p className="text-slate-400 italic mt-0.5">Tidak ada file lampiran</p>
                      )}
                    </div>
                  </div>

                  {orderDesain.detail_pekerjaan && (
                    <div className="text-xs text-slate-700 pt-2 border-t border-slate-100">
                      <span className="font-semibold text-slate-800">Detail Pekerjaan: </span>
                      {orderDesain.detail_pekerjaan}
                    </div>
                  )}

                  {orderDesain.catatan_pengirim && (
                    <div className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-800">Catatan Marketing: </span>
                      {orderDesain.catatan_pengirim}
                    </div>
                  )}

                  {orderDesain.catatan_penerima && (
                    <div className="text-xs text-blue-800 bg-blue-50/70 p-2.5 rounded border border-blue-200">
                      <span className="font-semibold">Catatan dari Studio: </span>
                      {orderDesain.catatan_penerima}
                    </div>
                  )}
                </div>

                {/* Riwayat Progres Desain Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-indigo-600" />
                      Riwayat Progres Desain oleh Studio ({orderDesain.progres?.length || 0})
                    </h4>
                    <span className="text-xs text-slate-400">
                      Pengerjaan progres dilakukan di modul Studio. Review &amp; approval (Revisi / ACC) dapat diisi langsung di sini.
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-slate-50/50">
                          <TableRow className="border-b border-slate-200">
                            <TableHead className="w-[50px] text-center font-bold text-slate-700 text-xs">No</TableHead>
                            <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">Tahap</TableHead>
                            <TableHead className="min-w-[170px] font-bold text-slate-700 text-xs">Periode Pengerjaan</TableHead>
                            <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs">File Desain</TableHead>
                            <TableHead className="min-w-[130px] font-bold text-slate-700 text-xs">Tanggal Submit</TableHead>
                            <TableHead className="min-w-[110px] font-bold text-slate-700 text-xs">Lama Review</TableHead>
                            <TableHead className="min-w-[140px] font-bold text-slate-700 text-xs">Status Approval</TableHead>
                            <TableHead className="min-w-[190px] font-bold text-slate-700 text-xs">Berkas Bukti (Revisi / ACC)</TableHead>
                            <TableHead className="min-w-[180px] font-bold text-slate-700 text-xs">Keterangan</TableHead>
                            <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs">Pengunggah</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {!orderDesain.progres || orderDesain.progres.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={10} className="text-center py-6 text-xs text-slate-400">
                                Belum ada progres desain yang diunggah oleh tim Studio.
                              </TableCell>
                            </TableRow>
                          ) : (
                            orderDesain.progres.map((p, idx) => (
                              <TableRow key={p.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors text-xs">
                                <TableCell className="text-center font-medium text-slate-500">{idx + 1}</TableCell>

                                {/* Tahap */}
                                <TableCell>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "font-bold text-xs",
                                      p.tahap === 1
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-blue-50 text-blue-700 border-blue-200"
                                    )}
                                  >
                                    {p.nama_tahap}
                                  </Badge>
                                </TableCell>

                                {/* Periode Pengerjaan */}
                                <TableCell className="text-slate-600 whitespace-nowrap">
                                  {p.tanggal_mulai ? format(new Date(p.tanggal_mulai), 'dd/MM/yyyy') : '-'}
                                  {' s/d '}
                                  {p.tanggal_selesai ? format(new Date(p.tanggal_selesai), 'dd/MM/yyyy') : '-'}
                                </TableCell>

                                {/* File Desain */}
                                <TableCell>
                                  {p.upload_file_url ? (
                                    <a
                                      href={p.upload_file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-semibold hover:underline whitespace-nowrap"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                      Unduh File
                                    </a>
                                  ) : (
                                    <span className="text-slate-400 italic">Tidak ada file</span>
                                  )}
                                </TableCell>

                                {/* Tanggal Submit */}
                                <TableCell className="text-slate-600 whitespace-nowrap">
                                  {p.created_at ? (
                                    <div className="space-y-0.5">
                                      <p className="font-medium text-slate-700">
                                        {format(new Date(p.created_at), 'dd MMM yyyy', { locale: localeId })}
                                      </p>
                                      <p className="text-[10px] text-slate-400">
                                        {format(new Date(p.created_at), 'HH:mm')} WIB
                                      </p>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic">-</span>
                                  )}
                                </TableCell>

                                {/* Lama Review */}
                                <TableCell>
                                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                                    <Clock className="h-3 w-3 text-slate-500" />
                                    <span>{p.lama_hari_review ?? 0} Hari</span>
                                  </div>
                                </TableCell>

                                {/* Status Approval */}
                                <TableCell>
                                  {p.status_approval === 'acc' ? (
                                    <div className="space-y-1">
                                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold text-xs flex items-center gap-1 w-fit whitespace-nowrap">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                        ACC
                                      </Badge>
                                      {p.tanggal_approval && (
                                        <p className="text-[11px] text-slate-500 flex items-center gap-1 whitespace-nowrap">
                                          <Calendar className="h-3 w-3 text-emerald-600 shrink-0" />
                                          <span>{format(new Date(p.tanggal_approval), 'dd MMM yyyy', { locale: localeId })}</span>
                                        </p>
                                      )}
                                    </div>
                                  ) : p.status_approval === 'revisi' ? (
                                    <div className="space-y-1">
                                      <Badge className="bg-rose-50 text-rose-700 border-rose-300 font-semibold text-xs flex items-center gap-1 w-fit whitespace-nowrap">
                                        <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                                        Revisi
                                      </Badge>
                                      {p.tanggal_approval && (
                                        <p className="text-[11px] text-slate-500 flex items-center gap-1 whitespace-nowrap">
                                          <Calendar className="h-3 w-3 text-rose-500 shrink-0" />
                                          <span>{format(new Date(p.tanggal_approval), 'dd MMM yyyy', { locale: localeId })}</span>
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 font-medium text-xs flex items-center gap-1 w-fit whitespace-nowrap">
                                      <Clock className="h-3.5 w-3.5 text-amber-600" />
                                      Sedang di Review
                                    </Badge>
                                  )}
                                </TableCell>

                                {/* Berkas Bukti (Revisi / ACC) */}
                                <TableCell>
                                  <div className="space-y-1">
                                    {p.status_approval === 'acc' ? (
                                      p.file_acc_url ? (
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <a
                                            href={p.file_acc_url}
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
                                            className="h-6 text-[10px] px-1.5 text-slate-500 hover:text-slate-800"
                                            onClick={() => handleOpenApprovalModal(p)}
                                            title="Ubah Berkas / Keputusan"
                                          >
                                            Ubah
                                          </Button>
                                        </div>
                                      ) : (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-7 text-[11px] px-2 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                                          onClick={() => handleOpenApprovalModal(p)}
                                        >
                                          <Upload className="h-3 w-3 mr-1" />
                                          Upload File ACC
                                        </Button>
                                      )
                                    ) : p.status_approval === 'revisi' ? (
                                      p.file_revisi_url ? (
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <a
                                            href={p.file_revisi_url}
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
                                            className="h-6 text-[10px] px-1.5 text-slate-500 hover:text-slate-800"
                                            onClick={() => handleOpenApprovalModal(p)}
                                            title="Ubah Berkas / Keputusan"
                                          >
                                            Ubah
                                          </Button>
                                        </div>
                                      ) : (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-7 text-[11px] px-2 text-rose-600 border-rose-200 hover:bg-rose-50"
                                          onClick={() => handleOpenApprovalModal(p)}
                                        >
                                          <Upload className="h-3 w-3 mr-1" />
                                          Upload PDF Revisi
                                        </Button>
                                      )
                                    ) : (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-[11px] px-2.5 font-medium text-amber-700 border-amber-300 hover:bg-amber-50"
                                        onClick={() => handleOpenApprovalModal(p)}
                                      >
                                        <FileCheck className="h-3 w-3 mr-1" />
                                        Review Progres
                                      </Button>
                                    )}
                                  </div>
                                </TableCell>

                                {/* Keterangan */}
                                <TableCell className="max-w-[220px] text-slate-700">
                                  <div className="space-y-1">
                                    {p.keterangan ? (
                                      <p className="line-clamp-2" title={p.keterangan}>
                                        {p.keterangan}
                                      </p>
                                    ) : (
                                      <span className="text-slate-400 italic">-</span>
                                    )}
                                    {p.catatan_approval && (
                                      <div className="text-[11px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-150">
                                        <span className="font-semibold text-slate-700">Catatan Review:</span> {p.catatan_approval}
                                      </div>
                                    )}
                                  </div>
                                </TableCell>

                                {/* Pengunggah */}
                                <TableCell className="text-slate-700 font-medium">
                                  {p.user?.name || '-'}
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
            )}
          </CardContent>
        </Card>
      )}

      {/* Section 2: Daftar Sub-Projek (Child Projects) */}
      <Card className="border-slate-200 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/70 border-b border-slate-100 py-3.5 px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-600" />
              <div>
                <CardTitle className="text-base font-bold text-slate-800">
                  Daftar Sub-Projek ({childProjects.length})
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Setiap sub-projek mengelola upload SPH, SPK, serta import item.
                </CardDescription>
              </div>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setAddProjectType('new');
                setNewProjectName('');
                setNewProjectCatatan('');
                setSelectedExistingProjectId('');
                setIsAddProjectOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs shadow-sm shrink-0"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Tambah Projek ke Parent
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow className="border-b border-slate-200">
                  <TableHead className="w-[50px] text-center font-bold text-slate-700 text-xs">No</TableHead>
                  <TableHead className="min-w-[180px] font-bold text-slate-700 text-xs">Nama Projek</TableHead>
                  <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs">Status</TableHead>
                  <TableHead className="min-w-[140px] font-bold text-slate-700 text-xs text-center">SPH</TableHead>
                  <TableHead className="min-w-[160px] font-bold text-slate-700 text-xs text-center">SPK</TableHead>
                  <TableHead className="min-w-[120px] font-bold text-slate-700 text-xs text-center">Item Projek</TableHead>
                  <TableHead className="w-[120px] font-bold text-slate-700 text-xs text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {childProjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                      <p className="text-sm font-semibold text-slate-700">Belum ada sub-projek</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  childProjects.map((cp, idx) => {
                    const hasSpk = !!cp.spk?.nomor_spk || !!cp.spk_number;
                    const hasSph = !!cp.sphs && cp.sphs.length > 0;

                    return (
                      <TableRow key={cp.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                        <TableCell className="text-center text-xs text-slate-500 font-medium">{idx + 1}</TableCell>
                        
                        {/* Nama Projek */}
                        <TableCell>
                          <Link
                            href={`/dashboard/projects-v2/marketing/${cp.id}/items`}
                            className="font-semibold text-sm text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1.5"
                          >
                            <span>{cp.name}</span>
                            <ExternalLink className="h-3 w-3 opacity-60" />
                          </Link>
                          {cp.marketing && (
                            <p className="text-[11px] text-slate-400">PIC: {cp.marketing.name}</p>
                          )}
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          <Badge variant="secondary" className="text-[11px] font-semibold">
                            {cp.status || 'DRAFT'}
                          </Badge>
                        </TableCell>

                        {/* SPH */}
                        <TableCell className="text-center">
                          {hasSph ? (
                            <div className="flex flex-col items-center gap-1">
                              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                                SPH Terunggah
                              </Badge>
                              {cp.sphs?.[0]?.file && (
                                <a
                                  href={`/storage/${cp.sphs[0].file}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                                >
                                  <Download className="h-2.5 w-2.5" />
                                  Unduh
                                </a>
                              )}
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                              onClick={() => {
                                setActiveUploadModal({ type: 'sph', projectId: cp.id, projectName: cp.name });
                                setUploadFileTarget(null);
                                setUploadNomorDoc('');
                                setUploadSphNominal('');
                                setUploadSphPpn('');
                                setUploadSphGrandTotal('');
                              }}
                            >
                              <Upload className="h-3 w-3 mr-1" />
                              Upload SPH
                            </Button>
                          )}
                        </TableCell>

                        {/* SPK */}
                        <TableCell className="text-center">
                          {hasSpk ? (
                            <div className="flex flex-col items-center gap-0.5">
                              <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[10px]">
                                {cp.spk?.nomor_spk || cp.spk_number}
                              </Badge>
                              {cp.spk?.file && (
                                <a
                                  href={`/storage/${cp.spk.file}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] text-indigo-600 hover:underline inline-flex items-center gap-0.5"
                                >
                                  <Download className="h-2.5 w-2.5" />
                                  Unduh File
                                </a>
                              )}
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                              onClick={() => {
                                setActiveUploadModal({ type: 'spk', projectId: cp.id, projectName: cp.name });
                                setUploadFileTarget(null);
                                setUploadNomorDoc('');
                                setSpkTanggalSpk('');
                                setSpkDeadlineSpk('');
                                setSpkTanggalMasuk(format(new Date(), 'yyyy-MM-dd'));
                                setSpkNominal('');
                                setSpkDiskonPersen('');
                                setSpkDiskonNominal('');
                                setSpkPpn('');
                                setSpkGrandTotal('');
                                setSpkPenerbitId(parentProject.client_id ? String(parentProject.client_id) : '');
                                setSpkPenerbitName(parentProject.client?.name || '');
                                setSpkPenerimaId('');
                              }}
                            >
                              <Upload className="h-3 w-3 mr-1" />
                              Upload SPK
                            </Button>
                          )}
                        </TableCell>

                        {/* Item Projek & Import */}
                        <TableCell className="text-center">
                          <Link href={`/dashboard/projects-v2/marketing/${cp.id}/items`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 border-slate-200 hover:bg-slate-50"
                            >
                              <Package className="h-3 w-3 mr-1 text-slate-500" />
                              {cp.items_count ?? 0} Item
                            </Button>
                          </Link>
                        </TableCell>

                        {/* Aksi */}
                        <TableCell className="text-center">
                          <Link href={`/dashboard/projects-v2/marketing/${cp.id}/items`}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs px-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
                            >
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
        </CardContent>
      </Card>

      {/* Modal: Buat Order Desain (Marketing) */}
      <Dialog open={isOrderDesainOpen} onOpenChange={setIsOrderDesainOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Palette className="h-5 w-5 text-indigo-600" />
              Buat Order Desain
            </DialogTitle>
            <DialogDescription>
              Kirimkan pesanan desain kepada tim Studio untuk Parent Project ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Nomor Order */}
            <div className="space-y-1.5">
              <Label htmlFor="no-order" className="text-xs font-semibold">
                Nomor Order <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="no-order"
                placeholder="Contoh: XXX/ORDER/MKT-YYY"
                value={orderNoOrder}
                onChange={(e) => setOrderNoOrder(e.target.value)}
                className="text-sm font-mono"
              />
            </div>

            {/* Jenis Order (Checkbox) */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">
                Jenis Order <span className="text-rose-500">*</span>
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleToggleJenisOrder('1')}
                  className={cn(
                    "flex items-center space-x-2.5 p-2.5 rounded-lg border cursor-pointer transition-all",
                    orderJenisOrder.includes('1')
                      ? "border-indigo-300 bg-indigo-50/50 text-indigo-900"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <Checkbox
                    id="jenis-interior"
                    checked={orderJenisOrder.includes('1')}
                    onCheckedChange={() => handleToggleJenisOrder('1')}
                  />
                  <Label htmlFor="jenis-interior" className="text-xs font-medium cursor-pointer flex-1">
                    1 - Desain Interior
                  </Label>
                </div>

                <div
                  onClick={() => handleToggleJenisOrder('2')}
                  className={cn(
                    "flex items-center space-x-2.5 p-2.5 rounded-lg border cursor-pointer transition-all",
                    orderJenisOrder.includes('2')
                      ? "border-indigo-300 bg-indigo-50/50 text-indigo-900"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <Checkbox
                    id="jenis-furniture"
                    checked={orderJenisOrder.includes('2')}
                    onCheckedChange={() => handleToggleJenisOrder('2')}
                  />
                  <Label htmlFor="jenis-furniture" className="text-xs font-medium cursor-pointer flex-1">
                    2 - Desain Furniture
                  </Label>
                </div>
              </div>
            </div>

            {/* Prioritas Switch (Matching Order Gambar Kerja V2) */}
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-neutral-200 bg-neutral-50/50">
              <div className="space-y-0.5">
                <Label className="text-xs font-bold text-neutral-800">Prioritas</Label>
                <p className="text-[10px] text-muted-foreground">
                  {orderPrioritas === '2' ? 'Prioritas pengerjaan mendesak / urgent' : 'Prioritas pengerjaan standar / biasa'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("text-[10px] font-bold transition-colors", orderPrioritas === '1' ? "text-blue-600" : "text-neutral-400")}>
                  Biasa
                </span>
                <Switch
                  checked={orderPrioritas === '2'}
                  onCheckedChange={(checked) => setOrderPrioritas(checked ? '2' : '1')}
                />
                <span className={cn("text-[10px] font-bold transition-colors", orderPrioritas === '2' ? "text-red-600" : "text-neutral-400")}>
                  Mendesak
                </span>
              </div>
            </div>

            {/* Standar Baru Switch */}
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-neutral-200 bg-neutral-50/50">
              <div className="space-y-0.5">
                <Label className="text-xs font-bold text-neutral-800">Standar Baru</Label>
                <p className="text-[10px] text-muted-foreground">
                  {orderStandarBaru ? 'Pilihan: Ya' : 'Pilihan: Tidak'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn("text-[10px] font-bold transition-colors", !orderStandarBaru ? "text-blue-600" : "text-neutral-400")}>
                  Tidak
                </span>
                <Switch
                  checked={orderStandarBaru}
                  onCheckedChange={(checked) => setOrderStandarBaru(checked)}
                />
                <span className={cn("text-[10px] font-bold transition-colors", orderStandarBaru ? "text-emerald-600" : "text-neutral-400")}>
                  Ya
                </span>
              </div>
            </div>

            {/* Target Acuan */}
            <div className="space-y-1.5">
              <Label htmlFor="target-acuan" className="text-xs font-semibold">Target Acuan</Label>
              <Input
                id="target-acuan"
                type="date"
                value={orderTargetAcuan}
                onChange={(e) => setOrderTargetAcuan(e.target.value)}
                className="text-sm"
              />
            </div>

            {/* Detail Pekerjaan */}
            <div className="space-y-1.5">
              <Label htmlFor="detail-desain" className="text-xs font-semibold">Detail Pekerjaan Desain</Label>
              <Textarea
                id="detail-desain"
                rows={3}
                placeholder="Rincian ruangan, konsep, tema, atau spesifikasi yang diminta klien..."
                value={orderDetailPekerjaan}
                onChange={(e) => setOrderDetailPekerjaan(e.target.value)}
                className="text-sm"
              />
            </div>

            {/* Catatan Pengirim */}
            <div className="space-y-1.5">
              <Label htmlFor="catatan-desain" className="text-xs font-semibold">Catatan Khusus Marketing</Label>
              <Textarea
                id="catatan-desain"
                rows={2}
                placeholder="Instruksi khusus kepada desainer studio..."
                value={orderCatatan}
                onChange={(e) => setOrderCatatan(e.target.value)}
                className="text-sm"
              />
            </div>

            {/* File Acuan */}
            <div className="space-y-1.5">
              <Label htmlFor="file-brief" className="text-xs font-semibold">Unggah File Acuan / Brief / Moodboard</Label>
              <Input
                id="file-brief"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  const selectedFile = e.target.files?.[0] || null;
                  if (selectedFile) {
                    const nameLower = selectedFile.name.toLowerCase();
                    if (nameLower.endsWith('.zip') || nameLower.endsWith('.rar') || nameLower.endsWith('.7z') || nameLower.endsWith('.tar') || nameLower.endsWith('.gz')) {
                      toast.error('File acuan tidak dapat berupa arsip (ZIP). Silakan pilih format PDF, Gambar, atau Dokumen.');
                      e.target.value = '';
                      setOrderFile(null);
                      return;
                    }
                  }
                  setOrderFile(selectedFile);
                }}
                className="text-xs file:text-xs"
              />
              <p className="text-[11px] text-slate-500">
                Format PDF, JPG, PNG (Maks. 20MB).{' '}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOrderDesainOpen(false)} disabled={createOrderDesainMutation.isPending}>
              Batal
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={() => createOrderDesainMutation.mutate()}
              disabled={createOrderDesainMutation.isPending || !orderNoOrder.trim() || orderJenisOrder.length === 0}
            >
              {createOrderDesainMutation.isPending ? 'Mengirim...' : 'Kirim Order ke Studio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Upload Surat Pemberitahuan Charge Desain (PDF) */}
      <Dialog open={isChargeDialogOpen} onOpenChange={setIsChargeDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Upload Surat Pemberitahuan Charge Desain
            </DialogTitle>
            <DialogDescription>
              Karena telah mencapai 3x revisi, silakan unggah bukti surat pemberitahuan charge desain kepada klien.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            <div className="space-y-1.5">
              <Label htmlFor="charge-file" className="text-xs font-semibold">
                File Surat Pemberitahuan (Wajib PDF) <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="charge-file"
                type="file"
                accept=".pdf"
                onChange={(e) => setChargeFile(e.target.files?.[0] || null)}
                className="text-xs file:text-xs"
              />
              <p className="text-[11px] text-slate-400">Hanya format PDF, maksimal 10MB.</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="charge-catatan" className="text-xs font-semibold">Catatan / Nominal Charge (Opsional)</Label>
              <Textarea
                id="charge-catatan"
                rows={3}
                placeholder="Misal: Sudah disepakati biaya tambahan revisi Rp 1.500.000 dengan Ibu Ani..."
                value={chargeCatatan}
                onChange={(e) => setChargeCatatan(e.target.value)}
                className="text-sm"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsChargeDialogOpen(false)} disabled={uploadChargeMutation.isPending}>
              Batal
            </Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white"
              onClick={() => uploadChargeMutation.mutate()}
              disabled={uploadChargeMutation.isPending || !chargeFile}
            >
              {uploadChargeMutation.isPending ? 'Mengunggah...' : 'Unggah Surat'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Tambah Child Project */}
      <Dialog open={isAddProjectOpen} onOpenChange={setIsAddProjectOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Layers className="h-5 w-5 text-indigo-600" />
              Tambah Projek ke Parent Project
            </DialogTitle>
            <DialogDescription>
              Pilih apakah ingin membuat projek baru atau mengaitkan projek yang sudah ada.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={addProjectType} onValueChange={(val: any) => setAddProjectType(val)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="new">Buat Projek Baru</TabsTrigger>
              <TabsTrigger value="existing">Kaitkan Projek Eksisting</TabsTrigger>
            </TabsList>

            {/* Tab: Buat Projek Baru */}
            <TabsContent value="new" className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <Label htmlFor="proj-name" className="text-xs font-semibold">
                  Nama Sub-Projek <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="proj-name"
                  placeholder="Contoh: Pekerjaan Ruang Poli Anak Lantai 2"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-catatan" className="text-xs font-semibold">Catatan</Label>
                <Textarea
                  id="proj-catatan"
                  rows={2}
                  placeholder="Catatan tambahan untuk sub-projek ini..."
                  value={newProjectCatatan}
                  onChange={(e) => setNewProjectCatatan(e.target.value)}
                  className="text-sm"
                />
              </div>
            </TabsContent>

            {/* Tab: Kaitkan Projek Eksisting */}
            <TabsContent value="existing" className="space-y-4 pt-3">
              <div className="space-y-1.5">
                <Label htmlFor="existing-proj" className="text-xs font-semibold">
                  Pilih Projek <span className="text-rose-500">*</span>
                </Label>
                {(() => {
                  const selectedProj = unassignedProjects.find(
                    (p: any) => String(p.id) === selectedExistingProjectId
                  );
                  const selectedNomorSpk =
                    selectedProj?.spk?.nomor_spk || selectedProj?.spk_number;

                  return (
                    <Popover
                      open={existingProjectPopoverOpen}
                      onOpenChange={setExistingProjectPopoverOpen}
                      modal={true}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          id="existing-proj"
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={existingProjectPopoverOpen}
                          className={cn(
                            'w-full justify-between text-sm font-normal h-9',
                            !selectedProj && 'text-muted-foreground'
                          )}
                        >
                          <span className="truncate">
                            {selectedProj
                              ? `${selectedProj.name}${selectedNomorSpk ? ` (${selectedNomorSpk})` : ''}`
                              : 'Pilih projek eksisting...'}
                          </span>
                          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-[--radix-popover-trigger-width] p-0"
                        align="start"
                      >
                        <Command>
                          <CommandInput
                            placeholder="Cari nama projek atau nomor SPK..."
                            className="text-xs h-9"
                          />
                          <CommandList className="max-h-60">
                            <CommandEmpty className="py-4 text-center text-xs text-slate-400">
                              {unassignedProjects.length === 0
                                ? 'Tidak ada projek eksisting dengan klien yang sama yang tersedia.'
                                : 'Projek tidak ditemukan.'}
                            </CommandEmpty>
                            <CommandGroup>
                              {unassignedProjects.map((p: any) => {
                                const nomorSpk = p.spk?.nomor_spk || p.spk_number;
                                const isSelected = String(p.id) === selectedExistingProjectId;
                                return (
                                  <CommandItem
                                    key={p.id}
                                    value={`${p.name} ${nomorSpk || ''} ${p.id}`}
                                    onSelect={() => {
                                      setSelectedExistingProjectId(String(p.id));
                                      setExistingProjectPopoverOpen(false);
                                    }}
                                    className="text-xs cursor-pointer"
                                  >
                                    <Check
                                      className={cn(
                                        'mr-2 h-4 w-4 shrink-0',
                                        isSelected ? 'opacity-100' : 'opacity-0'
                                      )}
                                    />
                                    <span className="truncate">
                                      {p.name} {nomorSpk ? `(${nomorSpk})` : ''}
                                    </span>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  );
                })()}
                <p className="text-[11px] text-slate-400">
                  Hanya menampilkan projek dengan klien yang sama yang belum terafiliasi dengan parent project lain.
                </p>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setIsAddProjectOpen(false)} disabled={addProjectMutation.isPending}>
              Batal
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={() => addProjectMutation.mutate()}
              disabled={addProjectMutation.isPending}
            >
              {addProjectMutation.isPending ? 'Menyimpan...' : 'Tambahkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Upload SPH / SPK Direct Helper */}
      <Dialog open={activeUploadModal !== null} onOpenChange={(open) => !open && resetUploadModal()}>
        <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className={cn(
              "flex items-center gap-2",
              activeUploadModal?.type === 'spk' ? 'text-purple-700' : 'text-slate-900'
            )}>
              {activeUploadModal?.type === 'spk' && <ClipboardCheck className="h-5 w-5" />}
              {activeUploadModal?.type === 'sph' ? 'Upload Surat Penawaran Harga (SPH)' : 'Upload Surat Perintah Kerja (SPK)'}
            </DialogTitle>
            <DialogDescription>
              Projek: <span className="font-semibold text-slate-800">{activeUploadModal?.projectName}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 py-2 text-sm">
            <div className="space-y-1.5">
              <Label
                htmlFor="doc-nomor"
                className={cn(
                  "text-xs font-semibold",
                  activeUploadModal?.type === 'spk' && 'text-purple-700'
                )}
              >
                {activeUploadModal?.type === 'spk' ? 'Nomor SPK' : 'Nomor SPH'} <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="doc-nomor"
                placeholder={activeUploadModal?.type === 'spk' ? 'Nomor SPK' : 'Nomor SPH'}
                value={uploadNomorDoc}
                onChange={(e) => setUploadNomorDoc(e.target.value)}
                className={cn(
                  "h-9 text-xs",
                  activeUploadModal?.type === 'spk' && 'border-purple-200'
                )}
              />
            </div>

            {activeUploadModal?.type === 'sph' && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="sph-nominal-dpp" className="text-xs font-semibold">
                    Nominal (DPP)
                  </Label>
                  <Input
                    id="sph-nominal-dpp"
                    type="text"
                    placeholder="Rp 0"
                    value={formatRupiah(uploadSphNominal)}
                    onChange={(e) => {
                      const raw = parseRawNumber(e.target.value);
                      setUploadSphNominal(raw);
                      const nominalNum = parseInt(raw || '0', 10);
                      const ppnAmount = Math.round(
                        nominalNum * (parseFloat(uploadSphPpn || '0') / 100)
                      );
                      setUploadSphGrandTotal(
                        nominalNum + ppnAmount > 0
                          ? (nominalNum + ppnAmount).toString()
                          : ''
                      );
                    }}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    PPN 12% (11/12 x 12%)
                  </Label>
                  <div className="flex items-center gap-3 h-9">
                    <Switch
                      checked={uploadSphPpn === '11'}
                      onCheckedChange={(checked) => {
                        const pct = checked ? '11' : '0';
                        setUploadSphPpn(pct);
                        const nominalNum = parseInt(uploadSphNominal || '0', 10);
                        const ppnAmount = Math.round(
                          nominalNum * (parseFloat(pct || '0') / 100)
                        );
                        setUploadSphGrandTotal(
                          nominalNum + ppnAmount > 0
                            ? (nominalNum + ppnAmount).toString()
                            : ''
                        );
                      }}
                    />
                    <span className="text-xs font-medium text-neutral-600">
                      {uploadSphPpn === '11' ? 'Ya' : 'Tidak'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sph-grand-total" className="text-xs font-semibold">
                    Grand Total
                  </Label>
                  <Input
                    id="sph-grand-total"
                    type="text"
                    placeholder="Rp 0"
                    value={formatRupiah(uploadSphGrandTotal)}
                    onChange={(e) =>
                      setUploadSphGrandTotal(parseRawNumber(e.target.value))
                    }
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </>
            )}

            {activeUploadModal?.type === 'spk' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-purple-700">
                      Tanggal SPK
                    </Label>
                    <Input
                      type="date"
                      value={spkTanggalSpk}
                      onChange={(e) => setSpkTanggalSpk(e.target.value)}
                      className="h-9 text-xs border-purple-200 w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-purple-700">
                      Deadline SPK
                    </Label>
                    <Input
                      type="date"
                      value={spkDeadlineSpk}
                      onChange={(e) => setSpkDeadlineSpk(e.target.value)}
                      className="h-9 text-xs border-purple-200 w-full"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-purple-700">
                    Tanggal Masuk
                  </Label>
                  <Input
                    type="date"
                    value={spkTanggalMasuk}
                    onChange={(e) => setSpkTanggalMasuk(e.target.value)}
                    className="h-9 text-xs border-purple-200 w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-purple-700">
                    Nominal (DPP)
                  </Label>
                  <Input
                    type="text"
                    placeholder="Rp 0"
                    value={spkNominal}
                    onChange={(e) => handleSpkNominalChange(e.target.value)}
                    className="h-9 text-xs border-purple-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-purple-700">
                      Diskon (%)
                    </Label>
                    <div className="relative">
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        max="100"
                        placeholder="0"
                        value={spkDiskonPersen}
                        onChange={(e) => handleSpkDiskonPersenChange(e.target.value)}
                        className="h-9 text-xs border-purple-200 pr-7"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 font-medium pointer-events-none">
                        %
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-purple-700">
                      Diskon (Nominal)
                    </Label>
                    <Input
                      type="text"
                      placeholder="Rp 0"
                      value={spkDiskonNominal}
                      onChange={(e) => handleSpkDiskonNominalChange(e.target.value)}
                      className="h-9 text-xs border-purple-200"
                    />
                  </div>
                </div>

                {parseInt(parseRawNumber(spkDiskonNominal) || '0', 10) > 0 && (
                  <div className="p-2 rounded bg-purple-50/70 border border-purple-100 flex items-center justify-between text-xs">
                    <span className="text-purple-700 font-medium">DPP Setelah Diskon:</span>
                    <span className="font-semibold text-purple-900">
                      {formatRupiah(
                        Math.max(
                          0,
                          parseInt(parseRawNumber(spkNominal) || '0', 10) -
                            parseInt(parseRawNumber(spkDiskonNominal) || '0', 10)
                        ).toString()
                      )}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-purple-700">
                    PPN 12% (11/12 x 12%)
                  </Label>
                  <div className="flex items-center gap-3 h-9">
                    <Switch
                      checked={spkPpn === '11'}
                      onCheckedChange={handleSpkPpnChange}
                    />
                    <span className="text-xs font-medium text-neutral-600">
                      {spkPpn === '11' ? 'Ya' : 'Tidak'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-purple-700">
                    Grand Total
                  </Label>
                  <Input
                    type="text"
                    placeholder="Rp 0"
                    value={formatRupiah(spkGrandTotal)}
                    onChange={(e) =>
                      setSpkGrandTotal(parseRawNumber(e.target.value))
                    }
                    className="h-9 text-xs font-mono border-purple-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-purple-700 flex items-center gap-1">
                      <span>Diterbitkan Oleh</span>
                      <span className="text-red-500">*</span>
                    </Label>
                    <Popover
                      open={spkClientPopoverOpen}
                      onOpenChange={setSpkClientPopoverOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            'w-full justify-between h-9 text-xs border-purple-200 font-normal',
                            !spkPenerbitId && 'text-muted-foreground'
                          )}
                        >
                          <span className="truncate">
                            {spkPenerbitName ||
                              (spkPenerbitId &&
                                (spkClients.find(
                                  (client) => client.id.toString() === spkPenerbitId
                                )?.name ||
                                  (parentProject?.client &&
                                  parentProject.client.id.toString() === spkPenerbitId
                                    ? parentProject.client.name
                                    : null))) ||
                              'Pilih Penerbit...'}
                          </span>
                          <ChevronDown className="ml-1 h-3.5 w-3.5 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[280px] p-0" align="start">
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Cari client..."
                            value={spkClientSearchQuery}
                            onValueChange={setSpkClientSearchQuery}
                            className="text-xs h-9"
                          />
                          <CommandList>
                            <CommandEmpty className="text-xs p-2 text-center text-muted-foreground">
                              {isLoadingSpkClients ? 'Loading...' : 'Tidak ditemukan.'}
                            </CommandEmpty>
                            <CommandGroup>
                              {spkClients.map((client) => (
                                <CommandItem
                                  value={client.id.toString()}
                                  key={client.id}
                                  onSelect={() => {
                                    setSpkPenerbitId(client.id.toString());
                                    setSpkPenerbitName(client.name);
                                    setSpkClientPopoverOpen(false);
                                  }}
                                  className="text-xs"
                                >
                                  <Check
                                    className={cn(
                                      'mr-2 h-4 w-4',
                                      client.id.toString() === spkPenerbitId
                                        ? 'opacity-100'
                                        : 'opacity-0'
                                    )}
                                  />
                                  {client.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                            {hasNextSpkClients && (
                              <div
                                ref={spkClientLoadMoreRef}
                                className="py-2 flex justify-center items-center"
                              >
                                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                                <span className="ml-2 text-[10px] text-muted-foreground">
                                  Loading more...
                                </span>
                              </div>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-purple-700 flex items-center gap-1">
                      <span>Diterima Oleh</span>
                      <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={spkPenerimaId || 'none'}
                      onValueChange={(val) => setSpkPenerimaId(val === 'none' ? '' : val)}
                    >
                      <SelectTrigger className="w-full h-9 text-xs border-purple-200">
                        <SelectValue placeholder="Pilih Penerima..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none" className="text-xs text-muted-foreground">
                          -- Pilih Penerima --
                        </SelectItem>
                        {dpsaDivisions.map((divisi) => (
                          <SelectItem
                            key={divisi.id}
                            value={String(divisi.id)}
                            className="text-xs"
                          >
                            {divisi.nama}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label
                htmlFor="doc-file"
                className={cn(
                  "text-xs font-semibold flex items-center gap-1",
                  activeUploadModal?.type === 'spk' && 'text-purple-700'
                )}
              >
                <span>
                  {activeUploadModal?.type === 'spk'
                    ? 'File SPK (PDF/JPG/PNG/DOC)'
                    : 'File (PDF/JPG/PNG/DOC)'}
                </span>
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="doc-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={(e) => setUploadFileTarget(e.target.files?.[0] || null)}
                className={cn(
                  "h-9 text-xs file:text-xs",
                  activeUploadModal?.type === 'spk' && 'border-purple-200'
                )}
              />
              <p className="text-[11px] text-slate-400">PDF, Gambar, atau DOC (Maks. 10MB)</p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={resetUploadModal}
              disabled={uploadSphMutation.isPending || uploadSpkMutation.isPending}
            >
              Batal
            </Button>
            <Button
              className={cn(
                "text-white",
                activeUploadModal?.type === 'spk'
                  ? 'bg-purple-600 hover:bg-purple-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              )}
              onClick={() => {
                if (activeUploadModal?.type === 'sph') {
                  uploadSphMutation.mutate();
                } else if (activeUploadModal?.type === 'spk') {
                  uploadSpkMutation.mutate();
                }
              }}
              disabled={
                !uploadFileTarget ||
                !uploadNomorDoc.trim() ||
                (activeUploadModal?.type === 'spk' && (!spkPenerbitId || !spkPenerimaId)) ||
                uploadSphMutation.isPending ||
                uploadSpkMutation.isPending
              }
            >
              {uploadSphMutation.isPending || uploadSpkMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  Mengunggah...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-1.5" />
                  Simpan &amp; Upload
                </>
              )}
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
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <FileCheck className="h-5 w-5 text-indigo-600" />
              Review &amp; Approval Progres - {approvalModalProgres?.nama_tahap}
            </DialogTitle>
            <DialogDescription>
              Tentukan status review progres desain ini apakah Revisi atau ACC (Disetujui).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            {/* Info Tahap & Tanggal Submit */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Tahap:</span>
                <span className="font-semibold text-slate-800">{approvalModalProgres?.nama_tahap}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Tanggal Submit:</span>
                <span className="font-medium text-slate-700">
                  {approvalModalProgres?.created_at
                    ? format(new Date(approvalModalProgres.created_at), 'dd MMMM yyyy HH:mm', { locale: localeId }) + ' WIB'
                    : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Lama Waktu Review:</span>
                <span className="font-semibold text-indigo-600">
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
                      name="approvalDecisionParent"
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
                      name="approvalDecisionParent"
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
              <Label htmlFor="parent-tanggal-approval-input" className="text-xs font-semibold text-slate-700">
                {approvalDecision === 'revisi' ? 'Tanggal Revisi' : 'Tanggal ACC'}{' '}
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="parent-tanggal-approval-input"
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
                {approvalModalProgres?.created_at && (
                  <> Tidak boleh lebih awal dari tanggal submit ({format(new Date(approvalModalProgres.created_at), 'dd MMM yyyy', { locale: localeId })}).</>
                )}
              </p>
            </div>

            {/* Dynamic File Upload */}
            {approvalDecision === 'revisi' ? (
              <div className="space-y-1.5">
                <Label htmlFor="parent-file-revisi-input" className="text-xs font-semibold text-slate-700">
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
                  id="parent-file-revisi-input"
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
                <Label htmlFor="parent-file-acc-input" className="text-xs font-semibold text-slate-700">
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
                  id="parent-file-acc-input"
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
              <Label htmlFor="parent-catatan-approval-input" className="text-xs font-semibold text-slate-700">
                Catatan / Keterangan Approval <span className="text-slate-400 font-normal">(Opsional)</span>
              </Label>
              <Textarea
                id="parent-catatan-approval-input"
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
                    `${labelTanggal} tidak boleh lebih awal dari tanggal submit (${format(
                      new Date(approvalModalProgres!.created_at),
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
    </div>
  );
}
