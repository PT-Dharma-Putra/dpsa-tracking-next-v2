'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Loader2,
  ArrowLeft,
  FileText,
  ListChecks,
  CheckCircle2,
  Eye,
  BarChart3,
  Building2,
  Info,
  ChevronDown,
  Package,
  FileDown,
  X,
  Truck,
  QrCode,
  Printer,
  Search,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  SlidersHorizontal,
  Camera,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import * as XLSX from 'xlsx-js-style';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

import {
  projectV2Service,
  ProjectItemV2,
  Produksi,
  BarangSupplier,
} from '@/features/projects/services/project-v2-service';
import { kopSuratService } from '@/features/master-data/services/kop-surat-service';
import { ProduksiDocumentationDialog } from '@/app/dashboard/(internal)/projects-v2/_components/produksi-documentation-dialog';
import { QRCodeSVG } from 'qrcode.react';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const PROGRES_PRODUKSI_STAGES = [
  { key: 'cold_press', label: 'Cold Press', mulaiKey: 'tanggal_mulai_cold_press', selesaiKey: 'tanggal_selesai_cold_press' },
  { key: 'running_saw', label: 'Running Saw', mulaiKey: 'tanggal_mulai_running_saw', selesaiKey: 'tanggal_selesai_running_saw' },
  { key: 'edging', label: 'Edging', mulaiKey: 'tanggal_mulai_edging', selesaiKey: 'tanggal_selesai_edging' },
  { key: 'cnc', label: 'CNC', mulaiKey: 'tanggal_mulai_cnc', selesaiKey: 'tanggal_selesai_cnc' },
  { key: 'tukang_kayu', label: 'Tukang Kayu', mulaiKey: 'tanggal_mulai_tukang_kayu', selesaiKey: 'tanggal_selesai_tukang_kayu' },
  { key: 'tukang_jok', label: 'Tukang Jok', mulaiKey: 'tanggal_mulai_tukang_jok', selesaiKey: 'tanggal_selesai_tukang_jok' },
  { key: 'rakit', label: 'Rakit', mulaiKey: 'tanggal_mulai_rakit', selesaiKey: 'tanggal_selesai_rakit' },
  { key: 'finishing', label: 'Finishing', mulaiKey: 'tanggal_mulai_finishing', selesaiKey: 'tanggal_selesai_finishing' },
] as const;

const BARANG_SUPPLIER_STAGES = [
  { key: 'barang_dipesan', dateKey: 'tanggal_barang_dipesan', label: 'Barang Dipesan' },
  { key: 'barang_tersedia', dateKey: 'tanggal_barang_tersedia', label: 'Barang Tersedia' },
  { key: 'rakit', dateKey: 'tanggal_rakit', label: 'Rakit' },
  { key: 'packing', dateKey: 'tanggal_packing', label: 'Packing' },
] as const;

export default function ProduksiDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const projectId = parseInt(params.id as string);

  // Data Queries
  const { data: project, isLoading: isLoadingProject } = useQuery({
    queryKey: ['projects-v2', projectId],
    queryFn: () => projectV2Service.getProject(projectId),
  });

  const { data: items, isLoading: isLoadingItems } = useQuery({
    queryKey: ['project-v2-items', projectId],
    queryFn: () => projectV2Service.getProjectItems(projectId),
  });

  const { data: teamData } = useQuery({
    queryKey: ['project-team', projectId],
    queryFn: () => projectV2Service.getProjectTeam(projectId),
  });

  const { data: kopSuratList } = useQuery({
    queryKey: ['kop-surat-list'],
    queryFn: () => kopSuratService.getKopSuratList(),
  });

  const { data: kopSuratActive } = useQuery({
    queryKey: ['kop-surat-active'],
    queryFn: () => kopSuratService.getActiveKopSurat(),
  });

  const { data: produksiDocs } = useQuery({
    queryKey: ['produksi-documentation', projectId],
    queryFn: () => projectV2Service.getProduksiDocumentation(projectId),
    enabled: !!projectId,
  });

  const [selectedKopId, setSelectedKopId] = React.useState<number | null>(null);

  const projectDivisiIds = React.useMemo(() => {
    const raw = teamData?.divisi_id || (project as any)?.project_team?.divisi_id || '';
    if (!raw) return [];
    return String(raw)
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n));
  }, [teamData, project]);

  React.useEffect(() => {
    if (selectedKopId !== null || !kopSuratList || kopSuratList.length === 0) return;

    if (projectDivisiIds.length > 0) {
      const match = kopSuratList.find(
        (k) => k.divisi_id !== null && k.divisi_id !== undefined && projectDivisiIds.includes(Number(k.divisi_id))
      );
      if (match) {
        setSelectedKopId(match.id);
        return;
      }
    }

    if (kopSuratActive) {
      setSelectedKopId(kopSuratActive.id);
      return;
    }

    if (kopSuratList[0]) {
      setSelectedKopId(kopSuratList[0].id);
    }
  }, [kopSuratList, kopSuratActive, projectDivisiIds, selectedKopId]);

  const selectedKop = React.useMemo(() => {
    if (selectedKopId) {
      const found = kopSuratList?.find((k) => k.id === selectedKopId);
      if (found) return found;
    }
    return kopSuratActive || kopSuratList?.[0] || null;
  }, [selectedKopId, kopSuratList, kopSuratActive]);

  const kopData = React.useMemo(() => {
    return {
      logo: selectedKop?.logo || '/Logo.png',
      nama_perusahaan: selectedKop?.nama_perusahaan || 'PT DHARMA PUTERA SEJAHTERA ABADI',
      jenis_usaha: selectedKop?.jenis_usaha || 'Interior & Furniture Manufaktur',
      alamat: selectedKop?.alamat || 'Jl. Matraman No. 88, Ringinsari, Maguwoharjo, Depok, Sleman, Yogyakarta',
      telepon: selectedKop?.telepon || '(0274) 2800089',
      fax: selectedKop?.fax || '(0274) 433 2248',
      email: selectedKop?.email || 'piutang.dpsa@gmail.com',
      website: selectedKop?.website || 'www.dpm-jogja.com',
      nama_identitas_iso: selectedKop?.nama_identitas_iso || 'PROD',
      nomor_identitas_iso: selectedKop?.nomor_identitas_iso || '003',
      revisi_ke: selectedKop?.revisi_ke || '00',
      terbit: selectedKop?.terbit || '08/25',
    };
  }, [selectedKop]);

  // Produksi State
  const [isProduksiDialogOpen, setIsProduksiDialogOpen] = React.useState(false);
  const [produksiItem, setProduksiItem] = React.useState<ProjectItemV2 | null>(
    null
  );
  const [produksiData, setProduksiData] = React.useState<Partial<Produksi>>({});
  const [skippedFields, setSkippedFields] = React.useState<
    Record<string, boolean>
  >({});
  const [isOrderCollapsed, setIsOrderCollapsed] = React.useState(false);
  const [isProgressCollapsed, setIsProgressCollapsed] = React.useState(false);
  const [isDocCollapsed, setIsDocCollapsed] = React.useState(false);
  const [isProduksiDocOpen, setIsProduksiDocOpen] = React.useState(false);

  // QC View State
  const [isQcViewOpen, setIsQcViewOpen] = React.useState(false);
  const [qcViewItem, setQcViewItem] = React.useState<ProjectItemV2 | null>(
    null
  );

  const openQcView = (item: ProjectItemV2) => {
    setQcViewItem(item);
    setIsQcViewOpen(true);
  };

  // Barang Jadi Masuk View State (View Only)
  const [isBjDialogOpen, setIsBjDialogOpen] = React.useState(false);
  const [bjItem, setBjItem] = React.useState<ProjectItemV2 | null>(null);

  const openBjDialog = (item: ProjectItemV2) => {
    setBjItem(item);
    setIsBjDialogOpen(true);
  };

  // Packing View State (View Only)
  const [isPackingViewOpen, setIsPackingViewOpen] = React.useState(false);
  const [packingViewItem, setPackingViewItem] =
    React.useState<ProjectItemV2 | null>(null);

  // QR Code Print State (bulk - all items)
  const [isQrDialogOpen, setIsQrDialogOpen] = React.useState(false);
  const qrPrintRef = React.useRef<HTMLDivElement>(null);

  // Items Search State
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isGrouped, setIsGrouped] = React.useState(false);

  const filteredItems = React.useMemo(() => {
    if (!items) return [];
    if (!searchQuery.trim()) return items;
    const query = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        item.item?.toLowerCase().includes(query) ||
        (item.ruang && item.ruang.toLowerCase().includes(query)) ||
        (item.lantai && item.lantai.toLowerCase().includes(query)) ||
        (item.keterangan && item.keterangan.toLowerCase().includes(query))
    );
  }, [items, searchQuery]);

  const displayItems = React.useMemo(() => {
    if (!isGrouped) return filteredItems;
    
    const grouped = new Map<string, ProjectItemV2 & { groupedItems?: { id: number, jumlah: number }[] }>();
    
    filteredItems.forEach(item => {
      const key = (item.item || '').toLowerCase();
      if (grouped.has(key)) {
        const existing = grouped.get(key)!;
        existing.jumlah += item.jumlah;
        
        const existingVol = Number(existing.volume || 0);
        const itemVol = Number(item.volume || 0);
        if (!isNaN(existingVol) && !isNaN(itemVol)) {
          existing.volume = Number((existingVol + itemVol).toFixed(3));
        }

        if (existing.produksi && item.produksi) {
          const fields = [
            'menggunakan_stok', 'cold_press', 'running_saw', 'edging', 'cnc',
            'tukang_kayu', 'tukang_jok', 'finishing', 'rakit', 'quality_control', 'packing'
          ];
          fields.forEach(f => {
            if (typeof (item.produksi as any)[f] === 'number') {
              (existing.produksi as any)[f] = ((existing.produksi as any)[f] || 0) + (item.produksi as any)[f];
            }
          });
        } else if (!existing.produksi && item.produksi) {
          existing.produksi = { ...item.produksi };
        }

        if (existing.groupedItems) {
          existing.groupedItems.push({ id: item.id, jumlah: item.jumlah });
        }
      } else {
        const newItem = { ...item, groupedItems: [{ id: item.id, jumlah: item.jumlah }] };
        if (newItem.produksi) newItem.produksi = { ...newItem.produksi };
        grouped.set(key, newItem);
      }
    });
    
    return Array.from(grouped.values());
  }, [filteredItems, isGrouped]);

  // Bulk Selection State
  const [selectedItemIds, setSelectedItemIds] = React.useState<number[]>([]);
  const [isBulkProduksiOpen, setIsBulkProduksiOpen] = React.useState(false);

  // Bulk Production Data (0-100%)
  const [bulkProduksiData, setBulkProduksiData] = React.useState<Record<string, number>>({
    cold_press: 0,
    running_saw: 0,
    edging: 0,
    cnc: 0,
    tukang_kayu: 0,
    tukang_jok: 0,
    rakit: 0,
    finishing: 0,
    menggunakan_stok: 0,
  });

  // Bulk Supplier Data (0-100%)
  const [bulkSupplierData, setBulkSupplierData] = React.useState<Record<string, number>>({
    barang_dipesan: 0,
    barang_tersedia: 0,
    rakit: 0,
    packing: 0,
  });

  // Bulk Production Dates
  const [bulkProduksiDates, setBulkProduksiDates] = React.useState<Record<string, string | null>>({
    tanggal_mulai_cold_press: null,
    tanggal_selesai_cold_press: null,
    tanggal_mulai_running_saw: null,
    tanggal_selesai_running_saw: null,
    tanggal_mulai_edging: null,
    tanggal_selesai_edging: null,
    tanggal_mulai_cnc: null,
    tanggal_selesai_cnc: null,
    tanggal_mulai_tukang_kayu: null,
    tanggal_selesai_tukang_kayu: null,
    tanggal_mulai_tukang_jok: null,
    tanggal_selesai_tukang_jok: null,
    tanggal_mulai_rakit: null,
    tanggal_selesai_rakit: null,
    tanggal_mulai_finishing: null,
    tanggal_selesai_finishing: null,
  });

  // Bulk Supplier Dates
  const [bulkSupplierDates, setBulkSupplierDates] = React.useState<Record<string, string | null>>({
    tanggal_barang_dipesan: null,
    tanggal_barang_tersedia: null,
    tanggal_rakit: null,
    tanggal_packing: null,
  });

  // Bulk Skipped Fields
  const [bulkSkippedFields, setBulkSkippedFields] = React.useState<Record<string, boolean>>({});

  const allSelectedAreSupplier = React.useMemo(() => {
    if (selectedItemIds.length === 0) return false;
    return selectedItemIds.every((id) => {
      const item = items?.find((i) => i.id === id);
      return item?.produksi?.is_supplier;
    });
  }, [selectedItemIds, items]);

  const totalQtySelected = React.useMemo(() => {
    return selectedItemIds.reduce((sum, itemId) => {
      const item = items?.find((i) => i.id === itemId);
      return sum + (item?.jumlah || 0);
    }, 0);
  }, [selectedItemIds, items]);

  const bulkEstimatedPersen = React.useMemo(() => {
    if (totalQtySelected === 0) return 0;
    if (allSelectedAreSupplier) {
      const allFields = ['barang_dipesan', 'barang_tersedia', 'rakit', 'packing'];
      const skipped = Object.keys(bulkSkippedFields).filter((k) => bulkSkippedFields[k]);
      const activeFields = allFields.filter((f) => !skipped.includes(f));
      const activeCount = activeFields.length;
      if (activeCount === 0) return 0;
      
      let totalSum = 0;
      activeFields.forEach((f) => {
        totalSum += bulkSupplierData[f] || 0;
      });
      return (totalSum * 100) / (activeCount * totalQtySelected);
    } else {
      const allFields = ['cold_press', 'running_saw', 'edging', 'cnc', 'tukang_kayu', 'finishing', 'rakit'];
      const skipped = Object.keys(bulkSkippedFields).filter((k) => bulkSkippedFields[k]);
      const activeFields = allFields.filter((f) => !skipped.includes(f));
      const activeCount = activeFields.length;
      
      let totalSum = 0;
      activeFields.forEach((f) => {
        totalSum += bulkProduksiData[f] || 0;
      });
      
      const persenProduksi = activeCount > 0 ? ((totalSum * 100) / (activeCount * totalQtySelected)) : 0;
      const persenStok = (bulkProduksiData.menggunakan_stok / totalQtySelected) * 100;
      return Math.min(persenProduksi + persenStok, 100);
    }
  }, [allSelectedAreSupplier, bulkProduksiData, bulkSupplierData, bulkSkippedFields, totalQtySelected]);

  const openBulkProduksiDialog = () => {
    const selectedItems = selectedItemIds
      .map((itemId) => items?.find((i) => i.id === itemId))
      .filter(Boolean) as ProjectItemV2[];

    // 1. Initialize bulk production data with sums
    const initialProduksiData: Record<string, number> = {
      cold_press: 0,
      running_saw: 0,
      edging: 0,
      cnc: 0,
      tukang_kayu: 0,
      tukang_jok: 0,
      rakit: 0,
      finishing: 0,
      menggunakan_stok: 0,
    };

    selectedItems.forEach((item) => {
      if (item.produksi) {
        initialProduksiData.cold_press += parseInt(item.produksi.cold_press as any, 10) || 0;
        initialProduksiData.running_saw += parseInt(item.produksi.running_saw as any, 10) || 0;
        initialProduksiData.edging += parseInt(item.produksi.edging as any, 10) || 0;
        initialProduksiData.cnc += parseInt(item.produksi.cnc as any, 10) || 0;
        initialProduksiData.tukang_kayu += parseInt(item.produksi.tukang_kayu as any, 10) || 0;
        initialProduksiData.tukang_jok += parseInt(item.produksi.tukang_jok as any, 10) || 0;
        initialProduksiData.rakit += parseInt(item.produksi.rakit as any, 10) || 0;
        initialProduksiData.finishing += parseInt(item.produksi.finishing as any, 10) || 0;
        initialProduksiData.menggunakan_stok += parseInt(item.produksi.menggunakan_stok as any, 10) || 0;
      }
    });

    const initialProduksiDates: Record<string, string | null> = {
      tanggal_mulai_cold_press: null,
      tanggal_selesai_cold_press: null,
      tanggal_mulai_running_saw: null,
      tanggal_selesai_running_saw: null,
      tanggal_mulai_edging: null,
      tanggal_selesai_edging: null,
      tanggal_mulai_cnc: null,
      tanggal_selesai_cnc: null,
      tanggal_mulai_tukang_kayu: null,
      tanggal_selesai_tukang_kayu: null,
      tanggal_mulai_tukang_jok: null,
      tanggal_selesai_tukang_jok: null,
      tanggal_mulai_rakit: null,
      tanggal_selesai_rakit: null,
      tanggal_mulai_finishing: null,
      tanggal_selesai_finishing: null,
    };

    const regularItems = selectedItems.filter((i) => i.produksi && !i.produksi.is_supplier);
    if (regularItems.length > 0) {
      const prodDateKeys = [
        'tanggal_mulai_cold_press',
        'tanggal_selesai_cold_press',
        'tanggal_mulai_running_saw',
        'tanggal_selesai_running_saw',
        'tanggal_mulai_edging',
        'tanggal_selesai_edging',
        'tanggal_mulai_cnc',
        'tanggal_selesai_cnc',
        'tanggal_mulai_tukang_kayu',
        'tanggal_selesai_tukang_kayu',
        'tanggal_mulai_tukang_jok',
        'tanggal_selesai_tukang_jok',
        'tanggal_mulai_rakit',
        'tanggal_selesai_rakit',
        'tanggal_mulai_finishing',
        'tanggal_selesai_finishing',
      ] as const;

      prodDateKeys.forEach((dKey) => {
        const firstVal = regularItems[0].produksi?.[dKey]
          ? String(regularItems[0].produksi[dKey]).slice(0, 10)
          : null;
        const allSame = regularItems.every((i) => {
          const val = i.produksi?.[dKey]
            ? String(i.produksi[dKey]).slice(0, 10)
            : null;
          return val === firstVal;
        });
        if (allSame && firstVal) {
          initialProduksiDates[dKey] = firstVal;
        }
      });
    }

    // 2. Initialize bulk supplier data with sums
    const initialSupplierData: Record<string, number> = {
      barang_dipesan: 0,
      barang_tersedia: 0,
      rakit: 0,
      packing: 0,
    };

    const initialSupplierDates: Record<string, string | null> = {
      tanggal_barang_dipesan: null,
      tanggal_barang_tersedia: null,
      tanggal_rakit: null,
      tanggal_packing: null,
    };

    selectedItems.forEach((item) => {
      if (item.barang_supplier) {
        initialSupplierData.barang_dipesan += parseInt(item.barang_supplier.barang_dipesan as any, 10) || 0;
        initialSupplierData.barang_tersedia += parseInt(item.barang_supplier.barang_tersedia as any, 10) || 0;
        initialSupplierData.rakit += parseInt(item.barang_supplier.rakit as any, 10) || 0;
        initialSupplierData.packing += parseInt(item.barang_supplier.packing as any, 10) || 0;
      }
    });

    const supplierItems = selectedItems.filter((i) => i.barang_supplier);
    if (supplierItems.length > 0) {
      const dateKeys = [
        'tanggal_barang_dipesan',
        'tanggal_barang_tersedia',
        'tanggal_rakit',
        'tanggal_packing',
      ] as const;

      dateKeys.forEach((dKey) => {
        const firstVal = supplierItems[0].barang_supplier?.[dKey]
          ? String(supplierItems[0].barang_supplier[dKey]).slice(0, 10)
          : null;
        const allSame = supplierItems.every((i) => {
          const val = i.barang_supplier?.[dKey]
            ? String(i.barang_supplier[dKey]).slice(0, 10)
            : null;
          return val === firstVal;
        });
        if (allSame && firstVal) {
          initialSupplierDates[dKey] = firstVal;
        }
      });
    }

    // 3. Initialize skipped fields (if a field is skipped in all selected items, mark it as skipped in bulk)
    const initialSkippedFields: Record<string, boolean> = {};
    const allSkippedFieldsLists = selectedItems.map((item) => {
      if (item.produksi?.is_supplier) {
        return item.barang_supplier?.skipped_fields || [];
      } else {
        return item.produksi?.skipped_fields || [];
      }
    });

    if (allSkippedFieldsLists.length > 0) {
      const firstList = allSkippedFieldsLists[0];
      firstList.forEach((field) => {
        const isSkippedInAll = allSkippedFieldsLists.every((list) => list.includes(field));
        if (isSkippedInAll) {
          initialSkippedFields[field] = true;
        }
      });
    }

    setBulkProduksiData(initialProduksiData);
    setBulkProduksiDates(initialProduksiDates);
    setBulkSupplierData(initialSupplierData);
    setBulkSupplierDates(initialSupplierDates);
    setBulkSkippedFields(initialSkippedFields);
    setIsBulkProduksiOpen(true);
  };

  const toggleBulkSkipField = (field: string) => {
    setBulkSkippedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const bulkUpdateProduksiMutation = useMutation({
    mutationFn: async () => {
      const skippedList = Object.keys(bulkSkippedFields).filter((k) => bulkSkippedFields[k]);
      const selectedItems = selectedItemIds
        .map((itemId) => items?.find((i) => i.id === itemId))
        .filter(Boolean) as ProjectItemV2[];

      if (allSelectedAreSupplier) {
        // It's a supplier item, update barang_supplier
        const fields = ['barang_dipesan', 'barang_tersedia', 'rakit', 'packing'] as const;
        
        const updates = selectedItems.map((item) => {
          return {
            id: item.id,
            data: {
              jumlah_order: item.jumlah,
              skipped_fields: skippedList,
            } as any,
            capacity: item.jumlah,
          };
        });

        fields.forEach((f) => {
          let remaining = bulkSupplierData[f] || 0;
          updates.forEach((update) => {
            if (skippedList.includes(f)) {
              update.data[f] = 0;
            } else {
              const allocate = Math.min(remaining, update.capacity);
              update.data[f] = allocate;
              remaining -= allocate;
            }
          });
        });

        const dateFieldMapping = [
          { field: 'barang_dipesan', dateKey: 'tanggal_barang_dipesan' },
          { field: 'barang_tersedia', dateKey: 'tanggal_barang_tersedia' },
          { field: 'rakit', dateKey: 'tanggal_rakit' },
          { field: 'packing', dateKey: 'tanggal_packing' },
        ] as const;

        updates.forEach((update) => {
          const item = selectedItems.find((i) => i.id === update.id);
          dateFieldMapping.forEach(({ field, dateKey }) => {
            if (skippedList.includes(field)) {
              update.data[dateKey] = null;
            } else if (bulkSupplierDates[dateKey]) {
              update.data[dateKey] = bulkSupplierDates[dateKey];
            } else if (item?.barang_supplier && (item.barang_supplier as any)[dateKey]) {
              update.data[dateKey] = (item.barang_supplier as any)[dateKey];
            } else {
              update.data[dateKey] = null;
            }
          });
        });

        const promises = updates.map((update) =>
          projectV2Service.updateBarangSupplier(update.id, update.data)
        );
        await Promise.all(promises);
      } else {
        // It's a regular production item, update produksi
        const fields = [
          'cold_press',
          'running_saw',
          'edging',
          'cnc',
          'tukang_kayu',
          'tukang_jok',
          'rakit',
          'finishing',
        ] as const;

        const updates = selectedItems.map((item) => {
          return {
            id: item.id,
            data: {
              jumlah_order: item.jumlah,
              skipped_fields: skippedList,
            } as any,
            capacity: item.jumlah,
          };
        });

        fields.forEach((f) => {
          let remaining = bulkProduksiData[f] || 0;
          updates.forEach((update) => {
            if (skippedList.includes(f)) {
              update.data[f] = 0;
            } else {
              const allocate = Math.min(remaining, update.capacity);
              update.data[f] = allocate;
              remaining -= allocate;
            }
          });
        });

        let remainingStok = bulkProduksiData.menggunakan_stok || 0;
        updates.forEach((update) => {
          const allocate = Math.min(remainingStok, update.capacity);
          update.data.menggunakan_stok = allocate;
          remainingStok -= allocate;
        });

        // Dates for produksi stages
        const produksiDateMapping = [
          { field: 'cold_press', mulaiKey: 'tanggal_mulai_cold_press', selesaiKey: 'tanggal_selesai_cold_press' },
          { field: 'running_saw', mulaiKey: 'tanggal_mulai_running_saw', selesaiKey: 'tanggal_selesai_running_saw' },
          { field: 'edging', mulaiKey: 'tanggal_mulai_edging', selesaiKey: 'tanggal_selesai_edging' },
          { field: 'cnc', mulaiKey: 'tanggal_mulai_cnc', selesaiKey: 'tanggal_selesai_cnc' },
          { field: 'tukang_kayu', mulaiKey: 'tanggal_mulai_tukang_kayu', selesaiKey: 'tanggal_selesai_tukang_kayu' },
          { field: 'tukang_jok', mulaiKey: 'tanggal_mulai_tukang_jok', selesaiKey: 'tanggal_selesai_tukang_jok' },
          { field: 'rakit', mulaiKey: 'tanggal_mulai_rakit', selesaiKey: 'tanggal_selesai_rakit' },
          { field: 'finishing', mulaiKey: 'tanggal_mulai_finishing', selesaiKey: 'tanggal_selesai_finishing' },
        ] as const;

        updates.forEach((update) => {
          const item = selectedItems.find((i) => i.id === update.id);
          produksiDateMapping.forEach(({ field, mulaiKey, selesaiKey }) => {
            if (skippedList.includes(field)) {
              update.data[mulaiKey] = null;
              update.data[selesaiKey] = null;
            } else {
              if (bulkProduksiDates[mulaiKey]) {
                update.data[mulaiKey] = bulkProduksiDates[mulaiKey];
              } else if (item?.produksi && (item.produksi as any)[mulaiKey]) {
                update.data[mulaiKey] = (item.produksi as any)[mulaiKey];
              } else {
                update.data[mulaiKey] = null;
              }

              if (bulkProduksiDates[selesaiKey]) {
                update.data[selesaiKey] = bulkProduksiDates[selesaiKey];
              } else if (item?.produksi && (item.produksi as any)[selesaiKey]) {
                update.data[selesaiKey] = (item.produksi as any)[selesaiKey];
              } else {
                update.data[selesaiKey] = null;
              }
            }
          });
        });

        // Keep other fields (quality_control, packing)
        updates.forEach((update) => {
          const item = selectedItems.find((i) => i.id === update.id);
          const otherFields = ['quality_control', 'packing'];
          otherFields.forEach((field) => {
            if (item && item.produksi && (item.produksi as any)[field] !== undefined) {
              update.data[field] = (item.produksi as any)[field];
            } else {
              update.data[field] = 0;
            }
          });
        });

        const promises = updates.map((update) =>
          projectV2Service.updateProduksi(update.id, update.data)
        );
        await Promise.all(promises);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      queryClient.invalidateQueries({ queryKey: ['projects-v2', projectId] });
      toast.success('Progress produksi massal berhasil diupdate');
      setSelectedItemIds([]);
      setIsBulkProduksiOpen(false);
    },
    onError: () => {
      toast.error('Gagal mengupdate progress produksi massal');
    },
  });

  const bulkProduksiValidation = React.useMemo(() => {
    if (bulkUpdateProduksiMutation.isPending) {
      return { isDisabled: true, message: null };
    }

    if (allSelectedAreSupplier) {
      let hasAnyInput = false;
      const invalidStages: { label: string; reason: 'missing_date' | 'missing_qty' }[] = [];

      for (const stage of BARANG_SUPPLIER_STAGES) {
        if (bulkSkippedFields[stage.key]) continue;

        const qty = Number(bulkSupplierData[stage.key]) || 0;
        const tgl = bulkSupplierDates[stage.dateKey]
          ? String(bulkSupplierDates[stage.dateKey]).slice(0, 10).trim()
          : '';
        const hasDate = !!tgl;

        if (qty > 0) {
          hasAnyInput = true;
          if (!hasDate) {
            invalidStages.push({ label: stage.label, reason: 'missing_date' });
          }
        } else {
          if (hasDate) {
            invalidStages.push({ label: stage.label, reason: 'missing_qty' });
          }
        }
      }

      if (invalidStages.length > 0) {
        const first = invalidStages[0];
        let msg = `Lengkapi tanggal pada tahapan ${first.label}`;
        if (first.reason === 'missing_qty') {
          msg = `Isi jumlah item pada tahapan ${first.label} atau kosongkan tanggal`;
        }
        return { isDisabled: true, message: msg };
      }

      if (!hasAnyInput) {
        return {
          isDisabled: true,
          message: 'Masukkan progres tahapan supplier terlebih dahulu',
        };
      }

      return { isDisabled: false, message: null };
    } else {
      let hasAnyInput = (Number(bulkProduksiData.menggunakan_stok) || 0) > 0;
      const invalidStages: { label: string; reason: 'missing_dates' | 'invalid_range' | 'missing_qty' }[] = [];

      for (const stage of PROGRES_PRODUKSI_STAGES) {
        if (bulkSkippedFields[stage.key]) continue;

        const qty = Number(bulkProduksiData[stage.key]) || 0;
        const tglMulai = bulkProduksiDates[stage.mulaiKey]
          ? String(bulkProduksiDates[stage.mulaiKey]).slice(0, 10).trim()
          : '';
        const tglSelesai = bulkProduksiDates[stage.selesaiKey]
          ? String(bulkProduksiDates[stage.selesaiKey]).slice(0, 10).trim()
          : '';

        const hasMulai = !!tglMulai;
        const hasSelesai = !!tglSelesai;

        if (qty > 0) {
          hasAnyInput = true;
          if (!hasMulai || !hasSelesai) {
            invalidStages.push({ label: stage.label, reason: 'missing_dates' });
          } else if (tglMulai > tglSelesai) {
            invalidStages.push({ label: stage.label, reason: 'invalid_range' });
          }
        } else {
          if (hasMulai || hasSelesai) {
            if (!hasMulai || !hasSelesai) {
              invalidStages.push({ label: stage.label, reason: 'missing_dates' });
            } else if (tglMulai > tglSelesai) {
              invalidStages.push({ label: stage.label, reason: 'invalid_range' });
            } else {
              invalidStages.push({ label: stage.label, reason: 'missing_qty' });
            }
          }
        }
      }

      if (invalidStages.length > 0) {
        const first = invalidStages[0];
        let msg = `Lengkapi tanggal mulai dan tanggal selesai pada tahapan ${first.label}`;
        if (first.reason === 'invalid_range') {
          msg = `Tanggal mulai tidak boleh melebihi tanggal selesai pada tahapan ${first.label}`;
        } else if (first.reason === 'missing_qty') {
          msg = `Isi jumlah item pada tahapan ${first.label} atau kosongkan tanggal`;
        }
        return { isDisabled: true, message: msg };
      }

      if (!hasAnyInput) {
        return {
          isDisabled: true,
          message: 'Masukkan progres tahapan produksi atau stok terlebih dahulu',
        };
      }

      return { isDisabled: false, message: null };
    }
  }, [
    bulkUpdateProduksiMutation.isPending,
    allSelectedAreSupplier,
    bulkSkippedFields,
    bulkSupplierData,
    bulkSupplierDates,
    bulkProduksiData,
    bulkProduksiDates,
  ]);

  const handleBulkUpdateProduksi = () => {
    if (bulkProduksiValidation.isDisabled) return;
    bulkUpdateProduksiMutation.mutate();
  };

  const bulkMarkAsSupplierMutation = useMutation({
    mutationFn: async () => {
      const promises = selectedItemIds.map((id) => projectV2Service.markAsSupplier(id));
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-v2-items', projectId] });
      toast.success('Berhasil menandai sebagai barang supplier');
      setBulkSkippedFields({});
    },
    onError: () => {
      toast.error('Gagal menandai sebagai barang supplier');
    },
  });

  const bulkCancelSupplierMutation = useMutation({
    mutationFn: async () => {
      const promises = selectedItemIds.map((id) => projectV2Service.cancelBarangSupplier(id));
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-v2-items', projectId] });
      toast.success('Berhasil membatalkan status barang supplier');
      setBulkSkippedFields({});
    },
    onError: () => {
      toast.error('Gagal membatalkan status barang supplier');
    },
  });

  // Export Excel Function
  const handleExportExcel = () => {
    if (!displayItems || displayItems.length === 0) {
      toast.error('Tidak ada data item untuk diekspor');
      return;
    }

    const clientName = project?.client?.name || '-';
    const nomorSpk = project?.spk_number || project?.spk?.nomor_spk || '-';
    const deadlineStr = project?.deadline
      ? format(new Date(project.deadline), 'dd/MM/yyyy')
      : '-';

    const headerLabelStyle = {
      font: { bold: true, sz: 10 },
      alignment: { horizontal: 'left', vertical: 'center' },
    };

    const headerValueStyle = {
      font: { sz: 10 },
      alignment: { horizontal: 'left', vertical: 'center' },
    };

    const tableHeaderStyle = {
      font: { bold: true, sz: 10 },
      alignment: { horizontal: 'center', vertical: 'center' },
      border: {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' },
      },
      fill: { fgColor: { rgb: 'F5F5F5' } },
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

    const wsData: any[][] = [
      [
        { v: 'Client:', t: 's', s: headerLabelStyle },
        { v: clientName, t: 's', s: headerValueStyle },
      ],
      [
        { v: 'Nomor SPK:', t: 's', s: headerLabelStyle },
        { v: nomorSpk, t: 's', s: headerValueStyle },
      ],
      [
        { v: 'Deadline:', t: 's', s: headerLabelStyle },
        { v: deadlineStr, t: 's', s: headerValueStyle },
      ],
      [],
      [
        { v: 'No', t: 's', s: tableHeaderStyle },
        { v: 'Nama Item', t: 's', s: tableHeaderStyle },
        { v: 'Deskripsi', t: 's', s: tableHeaderStyle },
        { v: 'Vol', t: 's', s: tableHeaderStyle },
        { v: 'Dimensi', t: 's', s: tableHeaderStyle },
        { v: 'Qty', t: 's', s: tableHeaderStyle },
        { v: 'Satuan', t: 's', s: tableHeaderStyle },
        { v: 'PO Divisi', t: 's', s: tableHeaderStyle },
        { v: 'Stok Material', t: 's', s: tableHeaderStyle },
        { v: 'Produksi', t: 's', s: tableHeaderStyle },
        { v: 'QC Cek', t: 's', s: tableHeaderStyle },
        { v: 'B. Jadi', t: 's', s: tableHeaderStyle },
        { v: 'Terkirim', t: 's', s: tableHeaderStyle },
        { v: 'Tersetting', t: 's', s: tableHeaderStyle },
      ],
    ];

    displayItems.forEach((item, index) => {
      const dimensiStr = `${item.panjang || '-'} x ${item.lebar || '-'} x ${item.tinggi || '-'}`;
      const poDivisiStr = item.divisi?.nama || '-';
      const stokMaterialStr = item.bahan_baku?.ketersediaan_stok || '-';
      const produksiStr = `${Math.round(item.produksi?.persen || 0)}%`;
      const qcCekStr = isGrouped
        ? '-'
        : item.qc_cek
        ? `${item.qc_cek.qty} Unit`
        : '-';
      const bJadiStr = isGrouped
        ? '-'
        : item.barang_jadi_masuk && item.barang_jadi_masuk.length > 0
        ? `${item.barang_jadi_masuk.reduce(
            (sum, bj) => sum + Number(bj.jumlah),
            0
          )} / ${item.jumlah}`
        : `0 / ${item.jumlah}`;
      const terkirimStr = isGrouped
        ? '-'
        : (() => {
            const total =
              item.detail_pengiriman?.reduce(
                (sum, d) => sum + Number(d.jumlah_keluar),
                0
              ) ?? 0;
            return `${total} / ${item.jumlah}`;
          })();
      const tersettingStr = isGrouped
        ? '-'
        : (() => {
            const total =
              item.detail_pengiriman?.reduce(
                (sum, d) => sum + Number(d.jumlah_tersetting),
                0
              ) ?? 0;
            return `${total} / ${item.jumlah}`;
          })();

      wsData.push([
        { v: index + 1, t: 'n', s: cellStyleCenter },
        { v: item.item || '-', t: 's', s: cellStyleLeft },
        { v: item.keterangan || '-', t: 's', s: cellStyleLeft },
        { v: item.volume ?? '-', t: typeof item.volume === 'number' ? 'n' : 's', s: cellStyleCenter },
        { v: dimensiStr, t: 's', s: cellStyleCenter },
        { v: item.jumlah ?? 0, t: 'n', s: cellStyleCenter },
        { v: item.satuan || '-', t: 's', s: cellStyleCenter },
        { v: poDivisiStr, t: 's', s: cellStyleLeft },
        { v: stokMaterialStr, t: 's', s: cellStyleCenter },
        { v: produksiStr, t: 's', s: cellStyleCenter },
        { v: qcCekStr, t: 's', s: cellStyleCenter },
        { v: bJadiStr, t: 's', s: cellStyleCenter },
        { v: terkirimStr, t: 's', s: cellStyleCenter },
        { v: tersettingStr, t: 's', s: cellStyleCenter },
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    ws['!cols'] = [
      { wch: 6 },  // No
      { wch: 30 }, // Nama Item
      { wch: 30 }, // Deskripsi
      { wch: 10 }, // Vol
      { wch: 20 }, // Dimensi
      { wch: 8 },  // Qty
      { wch: 10 }, // Satuan
      { wch: 18 }, // PO Divisi
      { wch: 16 }, // Stok Material
      { wch: 12 }, // Produksi
      { wch: 12 }, // QC Cek
      { wch: 14 }, // B. Jadi
      { wch: 14 }, // Terkirim
      { wch: 14 }, // Tersetting
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Detail Produksi');

    const safeProjectName = (project?.name || 'Project').replace(/[^a-zA-Z0-9 _-]/g, '');
    const fileName = `Detail_Produksi_${safeProjectName}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // QR Code per-item State
  const [isItemQrDialogOpen, setIsItemQrDialogOpen] = React.useState(false);
  const [qrItem, setQrItem] = React.useState<ProjectItemV2 | null>(null);
  const [qrPrintQty, setQrPrintQty] = React.useState<string>('1');
  const [qrParts, setQrParts] = React.useState<number>(1);
  const [qrModalWidth, setQrModalWidth] = React.useState<'normal' | 'wide' | 'extra' | 'full'>('wide');
  const [qrLabelZoom, setQrLabelZoom] = React.useState<number>(100);
  const hiddenQrRef = React.useRef<HTMLDivElement>(null);

  // Mass QR Print State
  const [selectedQrItemIds, setSelectedQrItemIds] = React.useState<number[]>([]);
  const [isMassQrDialogOpen, setIsMassQrDialogOpen] = React.useState(false);
  const [massQrQtyConfig, setMassQrQtyConfig] = React.useState<Record<number, string>>({});
  const [massQrPartsConfig, setMassQrPartsConfig] = React.useState<Record<number, number>>({});
  const hiddenMassQrRef = React.useRef<HTMLDivElement>(null);

  const toggleSelectQrItem = (id: number) => {
    setSelectedQrItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAllQrItems = (checked: boolean) => {
    if (checked && items) {
      const filteredItems = items.filter((item) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          item.item?.toLowerCase().includes(q) ||
          (item.lantai ?? '').toLowerCase().includes(q) ||
          (item.ruang ?? '').toLowerCase().includes(q) ||
          (item.keterangan ?? '').toLowerCase().includes(q)
        );
      });
      setSelectedQrItemIds(filteredItems.map(i => i.id));
    } else {
      setSelectedQrItemIds([]);
    }
  };

  const openMassQrDialog = () => {
    const initialQtyConfig: Record<number, string> = {};
    const initialConfig: Record<number, number> = {};
    selectedQrItemIds.forEach(id => {
      const item = items?.find(i => i.id === id);
      initialQtyConfig[id] = item ? String(item.jumlah) : '1';
      initialConfig[id] = 1;
    });
    setMassQrQtyConfig(initialQtyConfig);
    setMassQrPartsConfig(initialConfig);
    setIsMassQrDialogOpen(true);
  };

  const handlePrintMassQR = () => {
    if (selectedQrItemIds.length === 0 || !items) return;

    const selectedItems = items.filter(i => selectedQrItemIds.includes(i.id));

    const spkYear = project?.spk?.tanggal_spk
      ? new Date(project.spk.tanggal_spk).getFullYear()
      : project?.created_at
      ? new Date(project.created_at).getFullYear()
      : '';
    const spkValue = [project?.spk?.nomor_spk, spkYear].filter(Boolean).join(' / ') || '-';

    const labelsData: string[] = [];

    selectedItems.forEach(item => {
      const parts = massQrPartsConfig[item.id] || 1;
      const qtyCetak = Math.max(
        1,
        parseInt(massQrQtyConfig[item.id] ?? String(item.jumlah), 10) || 1
      );
      const total = item.jumlah;
      const qrCodeValue = item.id.toString();

      const svgEl = hiddenMassQrRef.current?.querySelector(`#qr-svg-${item.id} svg`);
      const svgString = svgEl?.outerHTML ?? '';

      const makeLabelHTML = (itemIndex: number, partIndex: number) => {
        const rows: [string, string][] = [
          ['NAMA ITEM', item.item || '-'],
          ['UKURAN', `${item.panjang || '-'} x ${item.lebar || '-'} x ${item.tinggi || '-'}`],
          ['JUMLAH', `${itemIndex + 1}/${total} ${item.satuan || ''}`.trim()],
        ];
        
        if (parts > 1) {
          rows.push(['BAGIAN', `${partIndex + 1}/${parts}`]);
        }
        
        rows.push(
          ['RUANG', item.ruang || '-'],
          ['RUMAH SAKIT', project?.client?.name || '-'],
          ['NO. SPK/TAHUN', spkValue]
        );

        const logoUrl = kopData.logo.startsWith('/')
          ? `${window.location.origin}${kopData.logo}`
          : kopData.logo;

        return `
          <div class="label">
            <div class="hdr">
              <div class="logo"><img src="${logoUrl}" alt="Logo"/></div>
              <div class="co">
                <p class="n">${kopData.nama_perusahaan}</p>
                ${kopData.jenis_usaha ? `<p class="it">${kopData.jenis_usaha}</p>` : ''}
                ${kopData.alamat ? `<p>${kopData.alamat}</p>` : ''}
                <p>Telepon : ${kopData.telepon || '-'}&nbsp;&nbsp;Fax : ${kopData.fax || '-'}</p>
                <p>E-mail : ${kopData.email || '-'}&nbsp;Website : ${kopData.website || '-'}</p>
              </div>
              <div class="dc">
                <div class="dr">${kopData.nama_identitas_iso || 'PROD'}</div><div class="dr b">${kopData.nomor_identitas_iso || '003'}</div>
                <div class="db"><span>Rev:${kopData.revisi_ke || '00'}</span><span>Terbit:<br>${kopData.terbit || '08/25'}</span></div>
              </div>
            </div>
            <div class="bd">
              <div class="info">
                ${rows
                  .map(
                    ([l, v], ri) =>
                      `<div class="row${
                        ri === rows.length - 1 ? ' last' : ''
                      }"><div class="lbl">${l}</div><div class="sep">:</div><div class="val">${v}</div></div>`
                  )
                  .join('')}
              </div>
              <div class="qr">${svgString}<p>${qrCodeValue}</p></div>
            </div>
          </div>`;
      };

      for (let i = 0; i < qtyCetak; i++) {
        for (let p = 0; p < parts; p++) {
          labelsData.push(makeLabelHTML(i, p));
        }
      }
    });

    const pages: string[][] = [];
    for (let i = 0; i < labelsData.length; i += 12) {
      pages.push(labelsData.slice(i, i + 12));
    }

    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) return;

    printWindow.document.write(`<!DOCTYPE html><html><head>
      <title>Print Label Produksi Massal</title>
      <style>
        @page { size: A4 portrait; margin: 5mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; font-size: 9px; color: #171717; background: #fff; }
        .pg {
          display: grid;
          grid-template-columns: 1fr 1fr;
          grid-template-rows: auto auto;
          gap: 3mm;
          width: 100%;
          page-break-after: always;
          break-after: page;
        }
        .pg.last { page-break-after: auto; break-after: auto; }
        .empty { border: 1px dashed #ccc; }
        .label { border: 1px solid #000; }
        .hdr { display: flex; border-bottom: 1px solid #000; }
        .logo { width: 44px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; padding: 4px; border-right: 1px solid #000; }
        .logo img { width: 34px; height: 34px; object-fit: contain; }
        .co { flex: 1; text-align: center; padding: 3px 5px; border-right: 1px solid #000; }
        .co .n  { font-weight: 900; color: #1d4ed8; font-size: 8.5px; text-transform: uppercase; line-height: 1.2; }
        .co .it { font-style: italic; font-size: 7.5px; color: #525252; }
        .co p   { font-size: 7.5px; color: #525252; line-height: 1.3; }
        .dc { width: 58px; flex-shrink: 0; display: flex; flex-direction: column; text-align: center; font-size: 7.5px; }
        .dr { border-bottom: 1px solid #000; padding: 1px 2px; font-weight: 700; }
        .dr.b { font-size: 11px; }
        .db { display: flex; }
        .db span { flex: 1; padding: 1px 2px; line-height: 1.2; }
        .db span:first-child { border-right: 1px solid #000; }
        .bd { display: flex; }
        .info { flex: 1; border-right: 1px solid #000; }
        .row { display: flex; border-bottom: 1px solid #000; }
        .row.last { border-bottom: none; }
        .lbl { width: 78px; font-weight: 700; padding: 3px 4px; border-right: 1px solid #000; flex-shrink: 0; font-size: 8px; }
        .sep { width: 12px; text-align: center; padding: 3px 0; border-right: 1px solid #000; flex-shrink: 0; }
        .val { flex: 1; padding: 3px 4px; font-size: 8px; word-break: break-word; }
        .qr  { width: 94px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 4px; padding: 6px 5px; }
        .qr svg { display: block; width: 76px !important; height: 76px !important; }
        .qr p { font-family: monospace; font-weight: 700; text-align: center; word-break: break-all; font-size: 7.5px; }
      </style>
    </head><body>
      ${pages
        .map(
          (page, pi) => `
        <div class="pg${pi === pages.length - 1 ? ' last' : ''}">
          ${page.join('')}
          ${Array.from(
            { length: 12 - page.length },
            () => '<div class="empty"></div>'
          ).join('')}
        </div>`
        )
        .join('')}
      <script>
        window.onload = function() {
          window.print();
          setTimeout(() => window.close(), 500);
        };
      </script>
    </body></html>`);
    printWindow.document.close();
  };

  const openItemQrDialog = (item: ProjectItemV2) => {
    setQrItem(item);
    setQrPrintQty(String(item.jumlah || 1));
    setQrParts(1);
    setQrLabelZoom(100);
    setIsItemQrDialogOpen(true);
  };

  const handlePrintItemQR = () => {
    if (!qrItem) return;

    const qrCodeValue = qrItem.id.toString();

    // Capture the already-rendered QR SVG from hidden div
    const svgEl = hiddenQrRef.current?.querySelector('svg');
    const svgString = svgEl?.outerHTML ?? '';

    const total = qrItem.jumlah;
    const qtyCetak = Math.max(1, parseInt(qrPrintQty, 10) || 1);
    const spkYear = project?.spk?.tanggal_spk
      ? new Date(project.spk.tanggal_spk).getFullYear()
      : project?.created_at
      ? new Date(project.created_at).getFullYear()
      : '';
    const spkValue =
      [project?.spk?.nomor_spk, spkYear].filter(Boolean).join(' / ') || '-';

    // Builds one label cell
    const makeLabelHTML = (itemIndex: number, partIndex: number) => {
      const rows: [string, string][] = [
        ['NAMA ITEM', qrItem.item || '-'],
        [
          'UKURAN',
          `${qrItem.panjang || '-'} x ${qrItem.lebar || '-'} x ${
            qrItem.tinggi || '-'
          }`,
        ],
        ['JUMLAH', `${itemIndex + 1}/${total} ${qrItem.satuan || ''}`.trim()],
      ];
      
      if (qrParts > 1) {
        rows.push(['BAGIAN', `${partIndex + 1}/${qrParts}`]);
      }
      
      rows.push(
        ['RUANG', qrItem.ruang || '-'],
        ['RUMAH SAKIT', project?.client?.name || '-'],
        ['NO. SPK/TAHUN', spkValue]
      );

      const logoUrl = kopData.logo.startsWith('/')
        ? `${window.location.origin}${kopData.logo}`
        : kopData.logo;

      return `
        <div class="label">
          <div class="hdr">
            <div class="logo"><img src="${logoUrl}" alt="Logo"/></div>
            <div class="co">
              <p class="n">${kopData.nama_perusahaan}</p>
              ${kopData.jenis_usaha ? `<p class="it">${kopData.jenis_usaha}</p>` : ''}
              ${kopData.alamat ? `<p>${kopData.alamat}</p>` : ''}
              <p>Telepon : ${kopData.telepon || '-'}&nbsp;&nbsp;Fax : ${kopData.fax || '-'}</p>
              <p>E-mail : ${kopData.email || '-'}&nbsp;Website : ${kopData.website || '-'}</p>
            </div>
            <div class="dc">
              <div class="dr">${kopData.nama_identitas_iso || 'PROD'}</div><div class="dr b">${kopData.nomor_identitas_iso || '003'}</div>
              <div class="db"><span>Rev:${kopData.revisi_ke || '00'}</span><span>Terbit:<br>${kopData.terbit || '08/25'}</span></div>
            </div>
          </div>
          <div class="bd">
            <div class="info">
              ${rows
                .map(
                  ([l, v], ri) =>
                    `<div class="row${
                      ri === rows.length - 1 ? ' last' : ''
                    }"><div class="lbl">${l}</div><div class="sep">:</div><div class="val">${v}</div></div>`
                )
                .join('')}
            </div>
            <div class="qr">${svgString}<p>${
        qrCodeValue
      }</p></div>
          </div>
        </div>`;
    };

    const labelsData = [];
    for (let i = 0; i < qtyCetak; i++) {
      for (let p = 0; p < qrParts; p++) {
        labelsData.push({ itemIndex: i, partIndex: p });
      }
    }

    // Group indices into pages of 12
    const pages: any[][] = [];
    for (let i = 0; i < labelsData.length; i += 12) {
      pages.push(labelsData.slice(i, i + 12));
    }

    const html = `<!DOCTYPE html><html><head>
      <title>Label - ${qrItem.item}</title>
      <style>
        @page { size: A4 portrait; margin: 5mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; font-size: 9px; color: #171717; background: #fff; }
        /* Page: 2×2 grid — height auto agar label hanya setinggi konten */
        .pg {
          display: grid;
          grid-template-columns: 1fr 1fr;
          grid-template-rows: auto auto;
          gap: 3mm;
          width: 100%;
          page-break-after: always;
          break-after: page;
        }
        .pg.last { page-break-after: auto; break-after: auto; }
        .empty { border: 1px dashed #ccc; }
        /* Label — tidak flex agar tinggi ikut konten */
        .label { border: 1px solid #000; }
        /* Header */
        .hdr { display: flex; border-bottom: 1px solid #000; }
        .logo { width: 44px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; padding: 4px; border-right: 1px solid #000; }
        .logo img { width: 34px; height: 34px; object-fit: contain; }
        .co { flex: 1; text-align: center; padding: 3px 5px; border-right: 1px solid #000; }
        .co .n  { font-weight: 900; color: #1d4ed8; font-size: 8.5px; text-transform: uppercase; line-height: 1.2; }
        .co .it { font-style: italic; font-size: 7.5px; color: #525252; }
        .co p   { font-size: 7.5px; color: #525252; line-height: 1.3; }
        .dc { width: 58px; flex-shrink: 0; display: flex; flex-direction: column; text-align: center; font-size: 7.5px; }
        .dr { border-bottom: 1px solid #000; padding: 1px 2px; font-weight: 700; }
        .dr.b { font-size: 11px; }
        .db { display: flex; }
        .db span { flex: 1; padding: 1px 2px; line-height: 1.2; }
        .db span:first-child { border-right: 1px solid #000; }
        /* Body — tanpa flex:1 agar tinggi natural */
        .bd { display: flex; }
        .info { flex: 1; border-right: 1px solid #000; }
        .row { display: flex; border-bottom: 1px solid #000; }
        .row.last { border-bottom: none; }
        .lbl { width: 78px; font-weight: 700; padding: 3px 4px; border-right: 1px solid #000; flex-shrink: 0; font-size: 8px; }
        .sep { width: 12px; text-align: center; padding: 3px 0; border-right: 1px solid #000; flex-shrink: 0; }
        .val { flex: 1; padding: 3px 4px; font-size: 8px; word-break: break-word; }
        /* QR — justify-content: flex-start agar rata atas, bukan mengapung di tengah */
        .qr  { width: 94px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 4px; padding: 6px 5px; }
        .qr svg { display: block; width: 76px !important; height: 76px !important; }
        .qr p { font-family: monospace; font-weight: 700; text-align: center; word-break: break-all; font-size: 7.5px; }
      </style>
    </head><body>
      ${pages
        .map(
          (page, pi) => `
        <div class="pg${pi === pages.length - 1 ? ' last' : ''}">
          ${page.map((data) => makeLabelHTML(data.itemIndex, data.partIndex)).join('')}
          ${Array.from(
            { length: 12 - page.length },
            () => '<div class="empty"></div>'
          ).join('')}
        </div>`
        )
        .join('')}
    </body></html>`;

    const win = window.open('', '_blank');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    let printed = false;
    const doPrint = () => {
      if (printed) return;
      printed = true;
      win.print();
    };
    win.addEventListener('load', doPrint);
    setTimeout(doPrint, 800);
  };

  const handlePrintQR = () => {
    const printStyle = document.createElement('style');
    printStyle.id = 'qr-print-style';
    printStyle.innerHTML = `
      @media print {
        body * { visibility: hidden !important; }
        #qr-print-area, #qr-print-area * { visibility: visible !important; }
        #qr-print-area {
          position: fixed !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          padding: 16px !important;
        }
      }
    `;
    document.head.appendChild(printStyle);
    window.print();
    document.head.removeChild(printStyle);
  };

  const openPackingView = (item: ProjectItemV2) => {
    setPackingViewItem(item);
    setIsPackingViewOpen(true);
  };

  const toggleSkipField = (field: string) => {
    setSkippedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const updateProduksiMutation = useMutation({
    mutationFn: async (payload: { items: { id: number, data: Partial<Produksi> }[] }) => {
      await Promise.all(payload.items.map(item => projectV2Service.updateProduksi(item.id, item.data)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      queryClient.invalidateQueries({ queryKey: ['projects-v2', projectId] });
      toast.success('Produksi updated');
      setIsProduksiDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to update Produksi');
    },
  });


  const produksiValidation = React.useMemo(() => {
    if (updateProduksiMutation.isPending) {
      return { isDisabled: true, message: null };
    }

    let hasAnyInput = (Number(produksiData.menggunakan_stok) || 0) > 0;
    const invalidStages: { label: string; reason: 'missing_dates' | 'invalid_range' | 'missing_qty' }[] = [];

    for (const stage of PROGRES_PRODUKSI_STAGES) {
      if (skippedFields[stage.key]) continue;

      const qty = Number((produksiData as any)[stage.key]) || 0;
      const tglMulai = (produksiData as any)[stage.mulaiKey]
        ? String((produksiData as any)[stage.mulaiKey]).slice(0, 10).trim()
        : '';
      const tglSelesai = (produksiData as any)[stage.selesaiKey]
        ? String((produksiData as any)[stage.selesaiKey]).slice(0, 10).trim()
        : '';

      const hasMulai = !!tglMulai;
      const hasSelesai = !!tglSelesai;

      if (qty > 0) {
        hasAnyInput = true;
        if (!hasMulai || !hasSelesai) {
          invalidStages.push({ label: stage.label, reason: 'missing_dates' });
        } else if (tglMulai > tglSelesai) {
          invalidStages.push({ label: stage.label, reason: 'invalid_range' });
        }
      } else {
        // qty === 0
        if (hasMulai || hasSelesai) {
          if (!hasMulai || !hasSelesai) {
            invalidStages.push({ label: stage.label, reason: 'missing_dates' });
          } else if (tglMulai > tglSelesai) {
            invalidStages.push({ label: stage.label, reason: 'invalid_range' });
          } else {
            invalidStages.push({ label: stage.label, reason: 'missing_qty' });
          }
        }
      }
    }

    if (invalidStages.length > 0) {
      const first = invalidStages[0];
      let msg = `Lengkapi tanggal mulai dan tanggal selesai pada tahapan ${first.label}`;
      if (first.reason === 'invalid_range') {
        msg = `Tanggal mulai tidak boleh melebihi tanggal selesai pada tahapan ${first.label}`;
      } else if (first.reason === 'missing_qty') {
        msg = `Isi jumlah item pada tahapan ${first.label} atau kosongkan tanggal`;
      }
      return { isDisabled: true, message: msg };
    }

    const isInitialZero =
      !produksiItem?.produksi ||
      (Number(produksiItem.produksi.persen) || 0) === 0;

    if (!hasAnyInput && isInitialZero) {
      return {
        isDisabled: true,
        message: 'Masukkan progres tahapan produksi atau stok terlebih dahulu',
      };
    }

    return { isDisabled: false, message: null };
  }, [produksiData, skippedFields, updateProduksiMutation.isPending, produksiItem]);

  const handleProduksiUpdate = () => {
    if (!produksiItem || produksiValidation.isDisabled) return;
    const skippedList = Object.keys(skippedFields).filter(
      (k) => skippedFields[k]
    );

    const isGroup = !!(produksiItem as any).groupedItems && (produksiItem as any).groupedItems.length > 1;
    const groupedItems = isGroup 
      ? (produksiItem as any).groupedItems as { id: number, jumlah: number }[] 
      : [{ id: produksiItem.id, jumlah: produksiItem.jumlah }];
    
    const fieldsToDistribute = [
      'menggunakan_stok', 'cold_press', 'running_saw', 'edging', 'cnc',
      'tukang_kayu', 'tukang_jok', 'finishing', 'rakit', 'quality_control', 'packing'
    ];

    const updates = groupedItems.map(gItem => {
      const itemData = { ...produksiData, jumlah_order: gItem.jumlah, skipped_fields: skippedList };
      return { id: gItem.id, data: itemData, capacity: gItem.jumlah };
    });

    fieldsToDistribute.forEach(field => {
      let remaining = (produksiData as any)[field] || 0;
      updates.forEach(update => {
        const allocate = Math.min(remaining, update.capacity);
        (update.data as any)[field] = allocate;
        remaining -= allocate;
      });
    });

    const activeStageKeys = [
      'cold_press', 'running_saw', 'edging', 'cnc',
      'tukang_kayu', 'tukang_jok', 'rakit', 'finishing'
    ];
    skippedList.forEach(field => {
      if (activeStageKeys.includes(field)) {
        updates.forEach(update => {
          (update.data as any)['tanggal_mulai_' + field] = null;
          (update.data as any)['tanggal_selesai_' + field] = null;
        });
      }
    });

    updateProduksiMutation.mutate({ items: updates.map(u => ({ id: u.id, data: u.data })) });
  };

  // Supplier Confirm State
  const [isSupplierConfirmOpen, setIsSupplierConfirmOpen] =
    React.useState(false);
  const [supplierConfirmItem, setSupplierConfirmItem] =
    React.useState<ProjectItemV2 | null>(null);

  const markAsSupplierMutation = useMutation({
    mutationFn: (itemId: number) => projectV2Service.markAsSupplier(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      setIsSupplierConfirmOpen(false);
      setIsProduksiDialogOpen(false);
      if (supplierConfirmItem) openBarangSupplierDialog(supplierConfirmItem);
    },
    onError: () => {
      toast.error('Gagal menandai sebagai barang supplier');
    },
  });

  // Barang Supplier State
  const [isBarangSupplierDialogOpen, setIsBarangSupplierDialogOpen] =
    React.useState(false);
  const [barangSupplierItem, setBarangSupplierItem] =
    React.useState<ProjectItemV2 | null>(null);
  const [barangSupplierData, setBarangSupplierData] = React.useState<
    Partial<BarangSupplier>
  >({});
  const [bsSkippedFields, setBsSkippedFields] = React.useState<
    Record<string, boolean>
  >({});

  const toggleBsSkipField = (field: string) => {
    setBsSkippedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const updateBarangSupplierMutation = useMutation({
    mutationFn: (payload: Partial<BarangSupplier>) =>
      projectV2Service.updateBarangSupplier(barangSupplierItem!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      queryClient.invalidateQueries({ queryKey: ['projects-v2', projectId] });
      toast.success('Barang Supplier updated');
      setIsBarangSupplierDialogOpen(false);
    },
    onError: () => {
      toast.error('Failed to update Barang Supplier');
    },
  });

  const cancelBarangSupplierMutation = useMutation({
    mutationFn: (itemId: number) => projectV2Service.cancelBarangSupplier(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-v2-items', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects-v2', projectId] });
      toast.success('Berhasil membatalkan sebagai barang supplier');
      setIsBarangSupplierDialogOpen(false);
    },
    onError: () => {
      toast.error('Gagal membatalkan sebagai barang supplier');
    },
  });

  const openBarangSupplierDialog = (item: ProjectItemV2) => {
    setBarangSupplierItem(item);
    setBarangSupplierData(
      item.barang_supplier || {
        jumlah_order: item.jumlah,
        barang_dipesan: 0,
        tanggal_barang_dipesan: null,
        barang_tersedia: 0,
        tanggal_barang_tersedia: null,
        rakit: 0,
        tanggal_rakit: null,
        packing: 0,
        tanggal_packing: null,
        persen: 0,
      }
    );
    const saved = item.barang_supplier?.skipped_fields ?? [];
    setBsSkippedFields(
      saved.reduce<Record<string, boolean>>((acc, f) => {
        acc[f] = true;
        return acc;
      }, {})
    );
    setIsProduksiDialogOpen(false);
    setIsBarangSupplierDialogOpen(true);
  };


  const barangSupplierValidation = React.useMemo(() => {
    if (updateBarangSupplierMutation.isPending) {
      return { isDisabled: true, message: null };
    }

    let hasAnyInput = false;
    const invalidStages: { label: string; reason: 'missing_date' | 'missing_qty' }[] = [];

    for (const stage of BARANG_SUPPLIER_STAGES) {
      if (bsSkippedFields[stage.key]) continue;

      const qty = Number(barangSupplierData[stage.key]) || 0;
      const tgl = barangSupplierData[stage.dateKey]
        ? String(barangSupplierData[stage.dateKey]).slice(0, 10).trim()
        : '';
      const hasDate = !!tgl;

      if (qty > 0) {
        hasAnyInput = true;
        if (!hasDate) {
          invalidStages.push({ label: stage.label, reason: 'missing_date' });
        }
      } else {
        // qty === 0
        if (hasDate) {
          invalidStages.push({ label: stage.label, reason: 'missing_qty' });
        }
      }
    }

    if (invalidStages.length > 0) {
      const first = invalidStages[0];
      let msg = `Lengkapi tanggal pada tahapan ${first.label}`;
      if (first.reason === 'missing_qty') {
        msg = `Isi jumlah item pada tahapan ${first.label} atau kosongkan tanggal`;
      }
      return { isDisabled: true, message: msg };
    }

    const isInitialZero =
      !barangSupplierItem?.barang_supplier ||
      (Number(barangSupplierItem.barang_supplier.persen) || 0) === 0;

    if (!hasAnyInput && isInitialZero) {
      return {
        isDisabled: true,
        message: 'Masukkan progres tahapan supplier terlebih dahulu',
      };
    }

    return { isDisabled: false, message: null };
  }, [barangSupplierData, bsSkippedFields, updateBarangSupplierMutation.isPending, barangSupplierItem]);

  const handleBarangSupplierUpdate = () => {
    if (!barangSupplierItem || barangSupplierValidation.isDisabled) return;
    const skippedList = Object.keys(bsSkippedFields).filter(
      (k) => bsSkippedFields[k]
    );
    updateBarangSupplierMutation.mutate({
      ...barangSupplierData,
      skipped_fields: skippedList,
    });
  };

  const openProduksiDialog = (item: ProjectItemV2) => {
    if (item.produksi?.is_supplier) {
      openBarangSupplierDialog(item);
      return;
    }
    setProduksiItem(item);
    setProduksiData(
      item.produksi || {
        jumlah_order: item.jumlah,
        menggunakan_stok: 0,
        cold_press: 0,
        tanggal_mulai_cold_press: null,
        tanggal_selesai_cold_press: null,
        running_saw: 0,
        tanggal_mulai_running_saw: null,
        tanggal_selesai_running_saw: null,
        edging: 0,
        tanggal_mulai_edging: null,
        tanggal_selesai_edging: null,
        cnc: 0,
        tanggal_mulai_cnc: null,
        tanggal_selesai_cnc: null,
        tukang_kayu: 0,
        tanggal_mulai_tukang_kayu: null,
        tanggal_selesai_tukang_kayu: null,
        tukang_jok: 0,
        tanggal_mulai_tukang_jok: null,
        tanggal_selesai_tukang_jok: null,
        finishing: 0,
        tanggal_mulai_finishing: null,
        tanggal_selesai_finishing: null,
        rakit: 0,
        tanggal_mulai_rakit: null,
        tanggal_selesai_rakit: null,
        quality_control: 0,
        packing: 0,
        persen: 0,
      }
    );
    if (produksiItem?.id !== item.id) {
      const saved = item.produksi?.skipped_fields ?? [];
      setSkippedFields(
        saved.reduce<Record<string, boolean>>((acc, field) => {
          acc[field] = true;
          return acc;
        }, {})
      );
    }
    setIsProduksiDialogOpen(true);
  };

  React.useEffect(() => {
    if (!isProduksiDialogOpen) return;

    const allFields = [
      'cold_press',
      'running_saw',
      'edging',
      'cnc',
      'tukang_kayu',
      'tukang_jok',
      'rakit',
      'finishing',
    ] as const;

    const activeFields = allFields.filter((f) => !skippedFields[f]);

    const totalSum = activeFields.reduce((sum, field) => {
      return sum + Number(produksiData[field] || 0);
    }, 0);

    const order = Number(produksiData.jumlah_order) || 1;
    const stok = Number(produksiData.menggunakan_stok) || 0;
    const persenStok = (stok / order) * 100;

    // Hitung persen: field yang dilewati tidak ikut kalkulasi
    const persenProduksi =
      activeFields.length === 0
        ? 0
        : (totalSum * 100) / (activeFields.length * order);

    const calculatedPersen = Math.min(
      Number((persenProduksi + persenStok).toFixed(2)),
      100
    );

    // Hindari re-render tidak perlu
    setProduksiData((prev) => {
      if (prev.persen === calculatedPersen) return prev;

      return {
        ...prev,
        persen: calculatedPersen,
      };
    });
  }, [
    isProduksiDialogOpen,
    produksiData.cold_press,
    produksiData.running_saw,
    produksiData.edging,
    produksiData.cnc,
    produksiData.tukang_kayu,
    produksiData.tukang_jok,
    produksiData.rakit,
    produksiData.finishing,
    produksiData.jumlah_order,
    produksiData.menggunakan_stok,
    skippedFields,
  ]);

  React.useEffect(() => {
    if (!isBarangSupplierDialogOpen) return;

    const allFields = [
      'barang_dipesan',
      'barang_tersedia',
      'rakit',
      'packing',
    ] as const;
    const activeFields = allFields.filter((f) => !bsSkippedFields[f]);
    const order = Number(barangSupplierData.jumlah_order) || 1;
    const totalSum = activeFields.reduce(
      (sum, f) => sum + Number(barangSupplierData[f] || 0),
      0
    );
    const calculated =
      activeFields.length === 0
        ? 0
        : Math.min(
            Number(
              ((totalSum * 100) / (activeFields.length * order)).toFixed(2)
            ),
            100
          );

    setBarangSupplierData((prev) => {
      if (prev.persen === calculated) return prev;
      return { ...prev, persen: calculated };
    });
  }, [
    isBarangSupplierDialogOpen,
    barangSupplierData.barang_dipesan,
    barangSupplierData.barang_tersedia,
    barangSupplierData.rakit,
    barangSupplierData.packing,
    barangSupplierData.jumlah_order,
    bsSkippedFields,
  ]);

  if (isLoadingProject) {
    return (
      <div className='flex h-[400px] items-center justify-center'>
        <Loader2 className='h-8 w-8 animate-spin text-neutral-400' />
      </div>
    );
  }

  if (!project) {
    return (
      <div className='p-8 text-center text-muted-foreground'>
        Project not found.
      </div>
    );
  }

  const flowSteps = [
    {
      id: 1,
      title: 'Order Produksi',
      description: 'Production Order',
      isCompleted: !!(
        project.order_produksi && project.order_produksi.length > 0
      ),
      isActive: true,
      icon: FileText,
      color: 'text-orange-600',
      bgColor: 'bg-orange-500',
      lightBg: 'bg-orange-50',
      borderColor: 'border-orange-200',
    },
    {
      id: 2,
      title: 'Progress Produksi',
      description: 'Production Progress',
      isCompleted: (project.progres_produksi ?? 0) >= 100,
      isActive: !!(project.order_produksi && project.order_produksi.length > 0),
      icon: BarChart3,
      color: 'text-blue-600',
      bgColor: 'bg-blue-500',
      lightBg: 'bg-blue-50',
      borderColor: 'border-blue-200',
    },
  ];

  const latestOrderProduksi =
    project.order_produksi && project.order_produksi.length > 0
      ? project.order_produksi[project.order_produksi.length - 1]
      : null;

  return (
    <div className='flex flex-col gap-6 p-6 max-w-[1600px] mx-auto w-full'>
      <div className='flex flex-col sm:flex-row sm:items-center gap-4'>
        <div className='flex items-start gap-4 shrink-0'>
          <Button
            variant='ghost'
            size='icon'
            onClick={() => router.back()}
            className='rounded-full hover:bg-neutral-100 mt-0.5'
          >
            <ArrowLeft className='h-5 w-5' />
          </Button>
          <div className='space-y-1.5'>
            <div>
              <h1 className='text-2xl font-bold tracking-tight text-neutral-900'>
                {project.name}
              </h1>
              <p className='text-xs text-muted-foreground'>
                Produksi View - Project Items Management
              </p>
            </div>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
              {project.client?.name && (
                <span className='flex items-center gap-1 text-xs text-neutral-600'>
                  <Building2 className='h-3 w-3 text-neutral-400' />
                  {project.client.name}
                </span>
              )}
              {(project.spk_number || project.spk?.nomor_spk) && (
                <span className='flex items-center gap-1 text-xs text-neutral-600'>
                  <FileText className='h-3 w-3 text-neutral-400' />
                  {project.spk_number || project.spk?.nomor_spk}
                </span>
              )}
              {project.deadline && (
                <span className='flex items-center gap-1 text-xs text-neutral-600'>
                  <Info className='h-3 w-3 text-neutral-400' />
                  Deadline: {format(new Date(project.deadline), 'MMM d, yyyy')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stepper Progress */}
        <div className='ml-auto overflow-x-auto hide-scrollbar shrink-0'>
          <div className='flex items-center gap-1 min-w-max'>
            {flowSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.id}>
                  <div
                    className={`flex items-center gap-1.5 transition-all duration-300 ${
                      step.isActive ? 'opacity-100' : 'opacity-40 grayscale'
                    }`}
                  >
                    <div
                      className={`h-6 w-6 rounded-full flex items-center justify-center border shadow-sm transition-all duration-500 shrink-0 ${
                        step.isCompleted
                          ? step.bgColor + ' border-transparent text-white'
                          : step.isActive
                          ? step.lightBg +
                            ' ' +
                            step.borderColor +
                            ' ' +
                            step.color
                          : 'bg-neutral-100 border-neutral-200 text-neutral-400'
                      }`}
                    >
                      {step.isCompleted ? (
                        <CheckCircle2 className='h-3 w-3' />
                      ) : (
                        <Icon className='h-3 w-3' />
                      )}
                    </div>
                    <div className='flex flex-col leading-none'>
                      <span
                        className={`text-[10px] font-bold whitespace-nowrap ${
                          step.isCompleted || step.isActive
                            ? 'text-neutral-800'
                            : 'text-neutral-400'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                  </div>
                  {index < flowSteps.length - 1 && (
                    <div className='w-6 h-[2px] rounded-full bg-neutral-200 overflow-hidden relative mx-0.5 shrink-0'>
                      <div
                        className={`absolute top-0 left-0 h-full w-full transition-transform duration-700 origin-left ${
                          step.isCompleted
                            ? step.bgColor + ' scale-x-100'
                            : 'scale-x-0'
                        }`}
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Document Section at Top */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-4 w-full'>
        {/* 1. ORDER PRODUKSI SECTION */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 ${
            flowSteps[0].isActive
              ? flowSteps[0].isCompleted
                ? 'border-orange-200 bg-white ring-1 ring-orange-100'
                : 'border-orange-300 bg-white ring-2 ring-orange-500 ring-offset-2'
              : 'border-neutral-200 bg-neutral-50/80 opacity-60 grayscale-[0.5]'
          }`}
        >
          {latestOrderProduksi && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <CheckCircle2 className='h-3 w-3 text-white' />
            </div>
          )}
          <CardHeader className='pb-3 flex flex-row items-center justify-between gap-3'>
            <button
              className='flex items-center gap-3 flex-1 text-left'
              onClick={() => setIsOrderCollapsed((v) => !v)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                  flowSteps[0].isActive
                    ? 'bg-orange-100 text-orange-600'
                    : 'bg-neutral-200 text-neutral-500'
                }`}
              >
                1
              </div>
              <div className='flex-1'>
                <CardTitle className='text-base text-neutral-800'>
                  Order Produksi
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider'>
                  Production Order
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 transition-transform duration-200 mr-1 ${
                  isOrderCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isOrderCollapsed && (
            <CardContent className='space-y-2'>
              {latestOrderProduksi ? (
                <div className='p-3 rounded-xl bg-orange-50/80 border border-orange-100 flex items-center justify-between shadow-sm'>
                  <div className='flex items-center gap-3'>
                    <div className='h-8 w-8 rounded-lg bg-white shadow-sm border border-orange-100 flex items-center justify-center text-orange-600'>
                      <FileText className='h-4 w-4' />
                    </div>
                    <div>
                      <p className='text-xs font-bold text-orange-900'>
                        Order Produksi
                      </p>
                      <p className='text-[10px] text-orange-600/80'>
                        Target:{' '}
                        {latestOrderProduksi.target_selesai
                          ? format(
                              new Date(latestOrderProduksi.target_selesai),
                              'MMM d, yyyy'
                            )
                          : '-'}
                      </p>
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8 text-orange-600 hover:bg-orange-200 bg-white shadow-sm border border-orange-100'
                      asChild
                    >
                      <a
                        href={`${(
                          process.env.NEXT_PUBLIC_API_URL ||
                          'http://localhost:8000'
                        ).replace('/api', '')}/storage/${
                          latestOrderProduksi.file
                        }`}
                        target='_blank'
                        rel='noopener noreferrer'
                      >
                        <FileDown className='h-4 w-4' />
                      </a>
                    </Button>
                  </div>
                </div>
              ) : (
                !project.dokubah?.file_rekap_dokubah && (
                  <p className='text-xs text-muted-foreground italic'>
                    Belum ada Order Produksi.
                  </p>
                )
              )}

              {project.dokubah?.file_rekap_dokubah && (
                <div className='p-3 rounded-xl bg-indigo-50/80 border border-indigo-100 flex items-center justify-between shadow-sm'>
                  <div className='flex items-center gap-3'>
                    <div className='h-8 w-8 rounded-lg bg-white shadow-sm border border-indigo-100 flex items-center justify-center text-indigo-600'>
                      <FileText className='h-4 w-4' />
                    </div>
                    <div>
                      <p className='text-xs font-bold text-indigo-900'>
                        Rekap Dokubah
                      </p>
                      <p
                        className='text-[10px] text-indigo-600/80 truncate max-w-[200px]'
                        title={project.dokubah.file_rekap_dokubah
                          .split('/')
                          .pop()}
                      >
                        {project.dokubah.file_rekap_dokubah.split('/').pop()}
                      </p>
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8 text-indigo-600 hover:bg-indigo-100 bg-white shadow-sm border border-indigo-100'
                      asChild
                    >
                      <a
                        href={
                          project.dokubah.file_rekap_dokubah.startsWith('http')
                            ? project.dokubah.file_rekap_dokubah
                            : `${(
                                process.env.NEXT_PUBLIC_API_URL ||
                                'http://localhost:8000'
                              ).replace('/api', '')}/storage/${
                                project.dokubah.file_rekap_dokubah
                              }`
                        }
                        target='_blank'
                        rel='noopener noreferrer'
                      >
                        <Eye className='h-4 w-4' />
                      </a>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {/* 2. PROGRESS PRODUKSI SECTION */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 ${
            (project.progres_produksi || 0) >= 100
              ? 'border-emerald-200 bg-white ring-1 ring-emerald-100'
              : 'border-blue-200 bg-white ring-1 ring-blue-100'
          }`}
        >
          {(project.progres_produksi || 0) >= 100 && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <CheckCircle2 className='h-3 w-3 text-white' />
            </div>
          )}
          <CardHeader className='pb-3 flex flex-row items-center justify-between gap-3'>
            <button
              className='flex items-center gap-3 flex-1 text-left'
              onClick={() => setIsProgressCollapsed((v) => !v)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold bg-blue-100 text-blue-600`}
              >
                2
              </div>
              <div className='flex-1'>
                <CardTitle className='text-base text-neutral-800'>
                  Progress Produksi
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider'>
                  Production Progress
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 transition-transform duration-200 mr-1 ${
                  isProgressCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isProgressCollapsed && (
            <CardContent className='pt-0'>
              <div className='h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden mt-4'>
                <div
                  className='h-full bg-blue-600 transition-all duration-500'
                  style={{ width: `${project.progres_produksi || 0}%` }}
                />
              </div>
              <div className='flex justify-between items-center mt-1'>
                <p className='text-[10px] font-bold text-neutral-700'>
                  Persentase per SPK
                </p>
                <p className='text-[10px] font-bold text-blue-600'>
                  {Number(project.progres_produksi || 0).toFixed(2)}%
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 3. DOKUMENTASI PROGRESS PRODUKSI SECTION */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 ${
            (produksiDocs?.data?.length || 0) > 0
              ? 'border-purple-200 bg-white ring-1 ring-purple-100'
              : 'border-orange-200 bg-white ring-1 ring-orange-100'
          }`}
        >
          {(produksiDocs?.data?.length || 0) > 0 && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <CheckCircle2 className='h-3 w-3 text-white' />
            </div>
          )}
          <CardHeader className='pb-3 flex flex-row items-center justify-between gap-3'>
            <button
              className='flex items-center gap-3 flex-1 text-left'
              onClick={() => setIsDocCollapsed((v) => !v)}
            >
              <div
                className='h-8 w-8 rounded-full flex items-center justify-center font-bold bg-purple-100 text-purple-700'
              >
                3
              </div>
              <div className='flex-1'>
                <CardTitle className='text-base text-neutral-800'>
                  Dokumentasi Progress Produksi
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider'>
                  Production Documentation
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 transition-transform duration-200 mr-1 ${
                  isDocCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
            <Button
              type='button'
              size='icon'
              variant='outline'
              onClick={(e) => {
                e.stopPropagation();
                setIsProduksiDocOpen(true);
              }}
              className='h-8 w-8 text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200 shadow-xs shrink-0'
              title='Buka Dokumentasi & Foto Progres'
            >
              <Camera className='h-4 w-4' />
            </Button>
          </CardHeader>
          {!isDocCollapsed && (
            <CardContent className='pt-0 space-y-3'>
              <div className='p-2.5 rounded-lg bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-2'>
                <Info className='h-4 w-4 text-amber-600 shrink-0 mt-0.5' />
                <p className='text-[11px] leading-relaxed font-medium'>
                  Untuk project gedung baru, silakan upload foto sample itemnya. Ketika progress produksi sudah 50% dan 80%
                </p>
              </div>

              <div className='flex items-center justify-between gap-2 pt-0.5'>
                <div className='text-[11px] text-muted-foreground flex items-center gap-1.5'>
                  <span className='font-semibold text-neutral-700'>
                    {produksiDocs?.data?.length || 0}
                  </span>
                  <span>dokumentasi diunggah</span>
                </div>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => setIsProduksiDocOpen(true)}
                  className='h-8 px-3 text-xs gap-1.5 bg-orange-600 hover:bg-orange-700 text-white font-medium shadow-sm transition-all'
                >
                  <Camera className='h-3.5 w-3.5' />
                  Dokumentasi Foto
                </Button>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Items Table Section */}
      <div className='space-y-4 pt-4 border-t'>
        <div className='flex justify-between items-center gap-4'>
          <h2 className='text-xl font-bold flex items-center gap-2'>
            <ListChecks className='h-5 w-5 text-neutral-400' />
            Project Items
            <Badge variant='outline' className='ml-2 bg-neutral-50 text-neutral-600 border-neutral-200'>{items?.length} Items</Badge>
          </h2>

          <div className='flex items-center gap-2'>
            {selectedItemIds.length > 0 && (
              <div className='flex items-center gap-2 pr-2 border-r border-neutral-200'>
                <span className='text-xs text-muted-foreground font-medium'>
                  {selectedItemIds.length} item dipilih
                </span>
                <Button
                  variant='outline'
                  onClick={openBulkProduksiDialog}
                  className='h-8 bg-white shadow-sm border-orange-200 text-orange-700 hover:bg-orange-50 font-medium text-xs'
                >
                  <BarChart3 className='w-4 h-4 mr-1.5' />
                  Set Persentase Produksi Massal
                </Button>
              </div>
            )}
            <Button
              variant='outline'
              onClick={handleExportExcel}
              className='shadow-sm h-8 text-xs gap-1.5 border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800'
            >
              <FileSpreadsheet className='w-4 h-4 text-emerald-600' />
              Export Excel
            </Button>
            <Button
              variant={isGrouped ? 'default' : 'outline'}
              onClick={() => {
                setIsGrouped(!isGrouped);
                setSelectedItemIds([]);
              }}
              className='shadow-sm h-8 text-xs'
            >
              <Package className='w-4 h-4 mr-2' />
              Kelompokkan Item
            </Button>
            <div className='relative w-64'>
              <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none' />
              <Input
                placeholder='Cari item, lantai, ruang...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='pl-8 h-8 text-xs'
              />
            </div>

            {selectedQrItemIds.length > 0 && (
              <Button
                size='sm'
                variant='default'
                className='gap-2 h-8 bg-blue-600 hover:bg-blue-700'
                onClick={openMassQrDialog}
              >
                <Printer className='h-4 w-4' />
                Print QR Massal ({selectedQrItemIds.length})
              </Button>
            )}
          </div>
        </div>

        <div className='rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-sm'>
          <Table className='min-w-max' containerClassName='max-h-[600px] overflow-auto'>
            <TableHeader className='bg-neutral-50 sticky top-0 z-10 shadow-sm shadow-neutral-200/50'>
              <TableRow>
                <TableHead className='w-[50px]'>#</TableHead>
                <TableHead className='w-[40px] text-center'>
                  <Checkbox
                    checked={
                      displayItems.length > 0 &&
                      displayItems.every((item) =>
                        isGrouped && (item as any).groupedItems
                          ? (item as any).groupedItems.every((g: any) => selectedItemIds.includes(g.id))
                          : selectedItemIds.includes(item.id)
                      )
                    }
                    onCheckedChange={(checked) => {
                      if (checked) {
                        const ids: number[] = [];
                        displayItems.forEach((item) => {
                          if (isGrouped && (item as any).groupedItems) {
                            (item as any).groupedItems.forEach((g: any) => ids.push(g.id));
                          } else {
                            ids.push(item.id);
                          }
                        });
                        setSelectedItemIds(Array.from(new Set(ids)));
                      } else {
                        setSelectedItemIds([]);
                      }
                    }}
                  />
                </TableHead>
                {/* <TableHead>Kode Barang</TableHead> */}
                <TableHead>Lantai | Ruang</TableHead>
                <TableHead>Nama Item | Deskripsi</TableHead>
                {/* <TableHead>Deskripsi</TableHead> */}
                <TableHead>Vol | Dimensi</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Satuan</TableHead>
                {/* <TableHead>GK MDL</TableHead> */}
                <TableHead>GK Custom</TableHead>
                <TableHead>PO Divisi</TableHead>
                <TableHead>
                  <div className='flex flex-col gap-0.5 align-center'>
                    <span className='text-[12px] font-bold text-neutral-800'>STOK</span>
                    <span className='text-[12px] font-bold text-neutral-800'>MATERIAL</span>
                  </div>
                </TableHead>
                <TableHead>Produksi</TableHead>
                <TableHead>QC Cek</TableHead>
                <TableHead>
                    <div className='flex flex-col gap-0.5 align-center'>
                      <span className='text-[12px] font-bold text-neutral-800'>Gudang</span>
                      <span className='text-[12px] font-bold text-neutral-800'>B Jadi</span>
                  </div>
                </TableHead>
                <TableHead>Terkirim</TableHead>
                <TableHead>Tersetting</TableHead>
                <TableHead className='text-center'>
                  {isGrouped ? (
                    <div className='text-center font-medium'>Aksi</div>
                  ) : (
                    <div className='flex items-center justify-center gap-2'>
                      <Checkbox
                        checked={
                          displayItems && displayItems.length > 0
                            ? displayItems.length === selectedQrItemIds.length && selectedQrItemIds.length > 0
                            : false
                        }
                        onCheckedChange={handleSelectAllQrItems}
                        className='bg-white'
                      />
                      Aksi
                    </div>
                  )}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingItems ? (
                <TableRow>
                  <TableCell
                    colSpan={19}
                    className='h-32 text-center text-muted-foreground'
                  >
                    <Loader2 className='h-6 w-6 animate-spin mx-auto' />
                  </TableCell>
                </TableRow>
              ) : displayItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={19}
                    className='h-32 text-center text-muted-foreground'
                  >
                    No items recorded for this project.
                  </TableCell>
                </TableRow>
              ) : (
                displayItems.map((item, index) => (
                  <TableRow
                    key={item.id}
                    className='hover:bg-neutral-50/50 transition-colors'
                  >
                    <TableCell className='text-muted-foreground font-medium'>
                      {index + 1}
                    </TableCell>
                    <TableCell className='text-center'>
                      <Checkbox
                        checked={
                          isGrouped && (item as any).groupedItems
                            ? (item as any).groupedItems.every((g: any) => selectedItemIds.includes(g.id))
                            : selectedItemIds.includes(item.id)
                        }
                        onCheckedChange={(checked) => {
                          const rowIds =
                            isGrouped && (item as any).groupedItems
                              ? (item as any).groupedItems.map((g: any) => g.id)
                              : [item.id];
                          if (checked) {
                            setSelectedItemIds((prev) => Array.from(new Set([...prev, ...rowIds])));
                          } else {
                            setSelectedItemIds((prev) => prev.filter((id) => !rowIds.includes(id)));
                          }
                        }}
                      />
                    </TableCell>
                    {/* <TableCell className='text-xs font-mono text-neutral-600'>
                      {item.mdl_item?.kode_barang || '-'}
                    </TableCell> */}
                    <TableCell>
                      <div className='flex flex-col gap-0.5'>
                        <span className='text-xs font-bold text-neutral-800'>{item.lantai || '-'}</span>
                        <span className='text-[9px] text-muted-foreground truncate max-w-[120px]'>{item.ruang || '-'}</span>
                      </div>
                    </TableCell>

                    {/* <TableCell className='font-bold text-neutral-800 text-sm max-w-[160px]'>
                      {item.item ? (
                        <span
                          className='line-clamp-2'
                          title={item.item}
                        >
                          {item.item}
                        </span>
                      ) : (
                        <span className='text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell className='text-sm text-neutral-600 max-w-[180px]'>
                      {item.keterangan ? (
                        <span
                          className='line-clamp-2'
                          title={item.keterangan}
                        >
                          {item.keterangan}
                        </span>
                      ) : (
                        <span className='text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell>   */}

                    <TableCell className="max-w-[300px] break-words">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-neutral-900 group-hover:text-blue-600 transition-colors">
                          {item.item}
                        </span>

                        <span className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {item.keterangan || "-"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className='flex flex-col gap-0.5'>
                        <span className='text-xs font-bold text-neutral-800'>{item.volume || '-'}</span>
                        <span className='text-[12px] text-muted-foreground truncate max-w-[120px]'>{item.panjang || '-'}x{item.lebar || '-'}x{item.tinggi || '-'}</span>
                      </div>
                    </TableCell>
                    <TableCell className='font-bold'>{item.jumlah}</TableCell>
                    <TableCell className='text-[10px] text-muted-foreground'>
                      {item.satuan}
                    </TableCell>
                    {/* <TableCell>
                      {item.mdl_item?.link_gambar_kerja ? (
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-6 w-6 text-blue-600'
                          asChild
                        >
                          <a
                            href={`${item.mdl_item.link_gambar_kerja}`}
                            target='_blank'
                            rel='noopener noreferrer'
                          >
                            <Eye className='h-3.5 w-3.5' />
                          </a>
                        </Button>
                      ) : (
                        <span className='text-[10px] text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell> */}
                    <TableCell>
                      {item.gambar_kerja?.file ? (
                        <div className='flex items-center gap-2'>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='h-6 w-6 text-blue-600'
                            asChild
                          >
                            <a
                              href={
                                item.gambar_kerja.file.startsWith('http') ||
                                item.gambar_kerja.file.startsWith('www')
                                  ? item.gambar_kerja.file
                                  : `${(
                                      process.env.NEXT_PUBLIC_API_URL ||
                                      'http://localhost:8000'
                                    ).replace('/api', '')}/storage/${
                                      item.gambar_kerja.file
                                    }`
                              }
                              target='_blank'
                              rel='noopener noreferrer'
                            >
                              <Eye className='h-3.5 w-3.5' />
                            </a>
                          </Button>
                        </div>
                      ) : item.gambar_kerja?.tanpa_gambar ? (
                        <Badge
                          variant='secondary'
                          className='text-[10px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200 whitespace-nowrap'
                        >
                          Tanpa Gambar
                        </Badge>
                      ) : (
                        <span className='text-[10px] text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {item.divisi ? (
                        <Badge
                          variant='outline'
                          className='bg-purple-50 text-purple-700 border-purple-200 font-bold'
                        >
                          {item.divisi.nama}
                        </Badge>
                      ) : (
                        <span className='text-[10px] text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {item.bahan_baku ? (
                        <div className='space-y-1 p-1'>
                          <Badge
                            variant='outline'
                            className={`font-bold ${
                              item.bahan_baku.ketersediaan_stok ===
                                'Tersedia' ||
                              item.bahan_baku.ketersediaan_stok === 'Lengkap'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : item.bahan_baku.ketersediaan_stok ===
                                    'Belum Tersedia' ||
                                  item.bahan_baku.ketersediaan_stok ===
                                    'Belum Lengkap'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {item.bahan_baku.ketersediaan_stok}
                          </Badge>
                          {item.bahan_baku.pic && (
                            <p className='text-[9px] text-muted-foreground'>
                              PIC: {item.bahan_baku.pic.nama}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className='text-[10px] text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div
                        className='cursor-pointer hover:bg-neutral-100 p-2 rounded-lg transition-colors group'
                        onClick={() => openProduksiDialog(item)}
                      >
                        <div className='flex items-center justify-between mb-1'>
                          <span className='text-[10px] font-bold text-neutral-600'>
                            {Math.round(item.produksi?.persen || 0)}%
                          </span>
                          <BarChart3 className='h-3 w-3 text-neutral-300 group-hover:text-orange-500' />
                        </div>
                        <Progress
                          value={item.produksi?.persen || 0}
                          className='h-1.5 bg-neutral-100'
                          indicatorClassName='bg-blue-600'
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      {isGrouped ? (
                        <span className='text-[10px] text-muted-foreground italic text-center block w-full'>
                          -
                        </span>
                      ) : (
                        <div
                          className='cursor-pointer hover:bg-neutral-100 p-2 rounded-lg transition-colors group flex items-center gap-2'
                          onClick={() => openQcView(item)}
                        >
                          {item.qc_cek ? (
                            <>
                              <span className='text-[10px] font-bold text-neutral-600'>
                                {item.qc_cek.qty} Unit
                              </span>
                              {item.qc_cek.file && (
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  className='h-6 w-6 text-blue-600'
                                  asChild
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <a
                                    href={`${(
                                      process.env.NEXT_PUBLIC_API_URL ||
                                      'http://localhost:8000'
                                    ).replace('/api', '')}/storage/${
                                      item.qc_cek.file
                                    }`}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                  >
                                    <Eye className='h-3.5 w-3.5' />
                                  </a>
                                </Button>
                              )}
                            </>
                          ) : (
                            <span className='text-[10px] text-muted-foreground italic'>
                              -
                            </span>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {isGrouped ? (
                        <span className='text-[10px] text-muted-foreground italic text-center block w-full'>
                          -
                        </span>
                      ) : item.barang_jadi_masuk &&
                        item.barang_jadi_masuk.length > 0 ? (
                        <div
                          className='cursor-pointer p-1 rounded transition-colors flex flex-col gap-0.5'
                          onClick={() => openBjDialog(item)}
                        >
                          <Badge className='bg-blue-600 text-white border-none font-bold text-[10px] h-5 px-1.5 shadow-sm w-fit'>
                            {item.barang_jadi_masuk.reduce(
                              (sum, bj) => sum + Number(bj.jumlah),
                              0
                            )}{' '}
                            / {item.jumlah}
                          </Badge>
                        </div>
                      ) : (
                        <span className='text-[10px] text-muted-foreground italic'>
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {isGrouped ? (
                        <span className='text-[10px] text-muted-foreground italic text-center block w-full'>
                          -
                        </span>
                      ) : (
                        (() => {
                          const total =
                            item.detail_pengiriman?.reduce(
                              (sum, d) => sum + Number(d.jumlah_keluar),
                              0
                            ) ?? 0;
                          return total > 0 ? (
                            <Badge className='bg-teal-600 text-white border-none font-bold text-[10px] h-5 px-1.5 shadow-sm'>
                              {total} / {item.jumlah}
                            </Badge>
                          ) : (
                            <span className='text-[9px] text-muted-foreground italic'>
                              -
                            </span>
                          );
                        })()
                      )}
                    </TableCell>
                    <TableCell>
                      {isGrouped ? (
                        <span className='text-[10px] text-muted-foreground italic text-center block w-full'>
                          -
                        </span>
                      ) : (
                        (() => {
                          const total =
                            item.detail_pengiriman?.reduce(
                              (sum, d) => sum + Number(d.jumlah_tersetting),
                              0
                            ) ?? 0;
                          return total > 0 ? (
                            <Badge className='bg-violet-600 text-white border-none font-bold text-[10px] h-5 px-1.5 shadow-sm'>
                              {total} / {item.jumlah}
                            </Badge>
                          ) : (
                            <span className='text-[9px] text-muted-foreground italic'>
                              -
                            </span>
                          );
                        })()
                      )}
                    </TableCell>
                    <TableCell className='text-center'>
                      {isGrouped ? (
                        <span className='text-[10px] text-muted-foreground italic text-center block w-full'>
                          -
                        </span>
                      ) : (
                        <div className='flex items-center justify-center gap-2'>
                          <Checkbox
                            checked={selectedQrItemIds.includes(item.id)}
                            onCheckedChange={() => toggleSelectQrItem(item.id)}
                          />
                          <Button
                            size='sm'
                            variant='outline'
                            className='h-7 px-2 gap-1.5 text-[11px]'
                            onClick={() => openItemQrDialog(item)}
                          >
                            <QrCode className='h-3.5 w-3.5' />
                            QR
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Produksi Update Dialog */}
      <AlertDialog
        open={isProduksiDialogOpen}
        onOpenChange={setIsProduksiDialogOpen}
      >
        <AlertDialogContent 
          className='mb-4 flex h-[90dvh] sm:h-[calc(80vh-2rem)] w-[95vw] sm:min-w-[calc(75vw-2rem)] sm:max-w-[calc(75vw-2rem)] flex-col justify-between gap-0 p-0'
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleProduksiUpdate();
            }
          }}
        >
          {/* Header */}
          <div className='bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0 shadow-sm z-10'>
            <div>
              <AlertDialogTitle className='flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-neutral-800'>
                <BarChart3 className='h-6 w-6 text-orange-500' />
                Update Progres Produksi
              </AlertDialogTitle>
              <AlertDialogDescription className='text-sm text-neutral-500 mt-1'>
                Input jumlah item yang telah selesai di setiap tahapan untuk:{' '}
                <strong>{produksiItem?.item}</strong>
              </AlertDialogDescription>
            </div>
            <Button
              variant='ghost'
              size='icon'
              onClick={() => setIsProduksiDialogOpen(false)}
              className='rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 shrink-0 h-10 w-10'
            >
              <X className='w-5 h-5' />
            </Button>
          </div>

          {/* Body */}
          <div className='flex-1 overflow-y-auto p-6 md:p-8 space-y-6'>
            {/* Top Center: Jumlah Order, Menggunakan Stok & Persen (%) */}
            <div className='flex justify-center'>
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 w-full sm:max-w-xl'>
                <div className='space-y-2 text-center'>
                  <Label className='text-sm font-bold'>Jumlah Order</Label>
                  <Input
                    type='number'
                    value={produksiData.jumlah_order || 0}
                    disabled
                    className='bg-neutral-50 font-bold text-center text-lg h-12 disabled:opacity-100'
                  />
                </div>
                <div className='space-y-2 text-center'>
                  <Label className='text-sm font-bold'>Menggunakan Stok</Label>
                  <Input
                    type='number'
                    min={0}
                    max={produksiData.jumlah_order}
                    onFocus={(e) => e.target.select()}
                    value={
                      produksiData.menggunakan_stok === 0
                        ? ''
                        : produksiData.menggunakan_stok || ''
                    }
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        menggunakan_stok: Math.min(
                          Math.max(parseInt(e.target.value) || 0, 0),
                          produksiData.jumlah_order ?? 0
                        ),
                      })
                    }
                    className='font-bold text-center text-lg h-12'
                  />
                </div>
                <div className='space-y-2 text-center'>
                  <Label className='text-sm font-bold'>Persen (%)</Label>
                  <Input
                    type='text'
                    value={
                      typeof produksiData.persen === 'number'
                        ? `${produksiData.persen.toFixed(2)}%`
                        : `${(Number(produksiData.persen) || 0).toFixed(2)}%`
                    }
                    disabled
                    className='bg-orange-50 font-bold text-orange-700 text-center text-lg h-12 disabled:opacity-100'
                  />
                </div>
              </div>
            </div>

            {/* Mesin Section */}
            <div className='space-y-3'>
              <h4 className='font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2'>
                Mesin
              </h4>
              <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
                {(
                  [
                    { key: 'cold_press', label: 'Cold Press', mulaiKey: 'tanggal_mulai_cold_press', selesaiKey: 'tanggal_selesai_cold_press' },
                    { key: 'running_saw', label: 'Running Saw', mulaiKey: 'tanggal_mulai_running_saw', selesaiKey: 'tanggal_selesai_running_saw' },
                    { key: 'edging', label: 'Edging', mulaiKey: 'tanggal_mulai_edging', selesaiKey: 'tanggal_selesai_edging' },
                    { key: 'cnc', label: 'CNC', mulaiKey: 'tanggal_mulai_cnc', selesaiKey: 'tanggal_selesai_cnc' },
                  ] as const
                ).map(({ key, label, mulaiKey, selesaiKey }) => {
                  const isSkipped = skippedFields[key];
                  const qty = Number((produksiData as any)[key]) || 0;
                  const tglMulai = (produksiData as any)[mulaiKey] ? String((produksiData as any)[mulaiKey]).slice(0, 10).trim() : '';
                  const tglSelesai = (produksiData as any)[selesaiKey] ? String((produksiData as any)[selesaiKey]).slice(0, 10).trim() : '';

                  const isMissingDates = !isSkipped && qty > 0 && (!tglMulai || !tglSelesai);
                  const isInvalidRange = !isSkipped && qty > 0 && tglMulai && tglSelesai && tglMulai > tglSelesai;
                  const isMissingQty = !isSkipped && qty === 0 && (tglMulai || tglSelesai);

                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-xl border bg-neutral-50/50 space-y-3 shadow-sm transition-colors ${
                        isMissingDates || isInvalidRange
                          ? 'border-red-300 bg-red-50/15'
                          : 'border-neutral-200'
                      }`}
                    >
                      <div className='flex items-center justify-between pb-2 border-b border-neutral-200'>
                        <Label className='font-bold text-sm text-neutral-800'>{label}</Label>
                        <Button
                          type='button'
                          variant={isSkipped ? 'default' : 'outline'}
                          size='sm'
                          className={`h-6 px-2 text-xs ${
                            isSkipped
                              ? 'bg-neutral-500 hover:bg-neutral-600'
                              : 'text-neutral-500'
                          }`}
                          onClick={() => toggleSkipField(key)}
                        >
                          {isSkipped ? 'Batalkan' : 'Lewati Proses'}
                        </Button>
                      </div>

                      <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                        <div className='space-y-1.5'>
                          <Label className='text-xs font-semibold text-neutral-600'>Jumlah</Label>
                          <Input
                            type='number'
                            min={0}
                            max={produksiData.jumlah_order}
                            disabled={isSkipped}
                            placeholder='0'
                            onFocus={(e) => e.target.select()}
                            value={
                              isSkipped
                                ? '-'
                                : (produksiData as any)[key] === 0
                                ? ''
                                : (produksiData as any)[key] || ''
                            }
                            onChange={(e) =>
                              setProduksiData((p) => ({
                                ...p,
                                [key]: Math.min(
                                  Math.max(parseInt(e.target.value) || 0, 0),
                                  p.jumlah_order ?? 0
                                ),
                              }))
                            }
                            className={`bg-white ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : ''
                            }`}
                          />
                        </div>

                        <div className='space-y-1.5'>
                          <div className='flex items-center justify-between'>
                            <Label className='text-xs font-semibold text-neutral-600'>Tanggal Mulai</Label>
                            {!isSkipped && qty > 0 && <span className='text-[10px] text-red-500 font-semibold'>*Wajib</span>}
                          </div>
                          <Input
                            type='date'
                            disabled={isSkipped}
                            value={
                              isSkipped
                                ? ''
                                : (produksiData as any)[mulaiKey]
                                ? String((produksiData as any)[mulaiKey]).slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              setProduksiData((p) => ({
                                ...p,
                                [mulaiKey]: e.target.value || null,
                              }))
                            }
                            className={`bg-white text-xs ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : !isSkipped && qty > 0 && !tglMulai
                                ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                : ''
                            }`}
                          />
                        </div>

                        <div className='space-y-1.5'>
                          <div className='flex items-center justify-between'>
                            <Label className='text-xs font-semibold text-neutral-600'>Tanggal Selesai</Label>
                            {!isSkipped && qty > 0 && <span className='text-[10px] text-red-500 font-semibold'>*Wajib</span>}
                          </div>
                          <Input
                            type='date'
                            disabled={isSkipped}
                            value={
                              isSkipped
                                ? ''
                                : (produksiData as any)[selesaiKey]
                                ? String((produksiData as any)[selesaiKey]).slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              setProduksiData((p) => ({
                                ...p,
                                [selesaiKey]: e.target.value || null,
                              }))
                            }
                            className={`bg-white text-xs ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : !isSkipped && qty > 0 && !tglSelesai
                                ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                : ''
                            }`}
                          />
                        </div>
                      </div>

                      {isMissingDates && (
                        <p className='text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Tanggal mulai dan tanggal selesai wajib diisi
                        </p>
                      )}
                      {isInvalidRange && (
                        <p className='text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Tanggal mulai tidak boleh melebihi tanggal selesai
                        </p>
                      )}
                      {isMissingQty && (
                        <p className='text-[11px] text-amber-600 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Isi jumlah item atau kosongkan tanggal
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Manual Section */}
            <div className='space-y-3'>
              <h4 className='font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2'>
                Manual
              </h4>
              <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
                {(
                  [
                    { key: 'tukang_kayu', label: 'Tukang Kayu', mulaiKey: 'tanggal_mulai_tukang_kayu', selesaiKey: 'tanggal_selesai_tukang_kayu' },
                    { key: 'tukang_jok', label: 'Tukang Jok', mulaiKey: 'tanggal_mulai_tukang_jok', selesaiKey: 'tanggal_selesai_tukang_jok' },
                    { key: 'rakit', label: 'Rakit', mulaiKey: 'tanggal_mulai_rakit', selesaiKey: 'tanggal_selesai_rakit' },
                    { key: 'finishing', label: 'Finishing', mulaiKey: 'tanggal_mulai_finishing', selesaiKey: 'tanggal_selesai_finishing' },
                  ] as const
                ).map(({ key, label, mulaiKey, selesaiKey }) => {
                  const isSkipped = skippedFields[key];
                  const qty = Number((produksiData as any)[key]) || 0;
                  const tglMulai = (produksiData as any)[mulaiKey] ? String((produksiData as any)[mulaiKey]).slice(0, 10).trim() : '';
                  const tglSelesai = (produksiData as any)[selesaiKey] ? String((produksiData as any)[selesaiKey]).slice(0, 10).trim() : '';

                  const isMissingDates = !isSkipped && qty > 0 && (!tglMulai || !tglSelesai);
                  const isInvalidRange = !isSkipped && qty > 0 && tglMulai && tglSelesai && tglMulai > tglSelesai;
                  const isMissingQty = !isSkipped && qty === 0 && (tglMulai || tglSelesai);

                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-xl border bg-neutral-50/50 space-y-3 shadow-sm transition-colors ${
                        isMissingDates || isInvalidRange
                          ? 'border-red-300 bg-red-50/15'
                          : 'border-neutral-200'
                      }`}
                    >
                      <div className='flex items-center justify-between pb-2 border-b border-neutral-200'>
                        <Label className='font-bold text-sm text-neutral-800'>{label}</Label>
                        <Button
                          type='button'
                          variant={isSkipped ? 'default' : 'outline'}
                          size='sm'
                          className={`h-6 px-2 text-xs ${
                            isSkipped
                              ? 'bg-neutral-500 hover:bg-neutral-600'
                              : 'text-neutral-500'
                          }`}
                          onClick={() => toggleSkipField(key)}
                        >
                          {isSkipped ? 'Batalkan' : 'Lewati Proses'}
                        </Button>
                      </div>

                      <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                        <div className='space-y-1.5'>
                          <Label className='text-xs font-semibold text-neutral-600'>Jumlah</Label>
                          <Input
                            type='number'
                            min={0}
                            max={produksiData.jumlah_order}
                            disabled={isSkipped}
                            placeholder='0'
                            onFocus={(e) => e.target.select()}
                            value={
                              isSkipped
                                ? '-'
                                : (produksiData as any)[key] === 0
                                ? ''
                                : (produksiData as any)[key] || ''
                            }
                            onChange={(e) =>
                              setProduksiData((p) => ({
                                ...p,
                                [key]: Math.min(
                                  Math.max(parseInt(e.target.value) || 0, 0),
                                  p.jumlah_order ?? 0
                                ),
                              }))
                            }
                            className={`bg-white ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : ''
                            }`}
                          />
                        </div>

                        <div className='space-y-1.5'>
                          <div className='flex items-center justify-between'>
                            <Label className='text-xs font-semibold text-neutral-600'>Tanggal Mulai</Label>
                            {!isSkipped && qty > 0 && <span className='text-[10px] text-red-500 font-semibold'>*Wajib</span>}
                          </div>
                          <Input
                            type='date'
                            disabled={isSkipped}
                            value={
                              isSkipped
                                ? ''
                                : (produksiData as any)[mulaiKey]
                                ? String((produksiData as any)[mulaiKey]).slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              setProduksiData((p) => ({
                                ...p,
                                [mulaiKey]: e.target.value || null,
                              }))
                            }
                            className={`bg-white text-xs ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : !isSkipped && qty > 0 && !tglMulai
                                ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                : ''
                            }`}
                          />
                        </div>

                        <div className='space-y-1.5'>
                          <div className='flex items-center justify-between'>
                            <Label className='text-xs font-semibold text-neutral-600'>Tanggal Selesai</Label>
                            {!isSkipped && qty > 0 && <span className='text-[10px] text-red-500 font-semibold'>*Wajib</span>}
                          </div>
                          <Input
                            type='date'
                            disabled={isSkipped}
                            value={
                              isSkipped
                                ? ''
                                : (produksiData as any)[selesaiKey]
                                ? String((produksiData as any)[selesaiKey]).slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              setProduksiData((p) => ({
                                ...p,
                                [selesaiKey]: e.target.value || null,
                              }))
                            }
                            className={`bg-white text-xs ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : !isSkipped && qty > 0 && !tglSelesai
                                ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                : ''
                            }`}
                          />
                        </div>
                      </div>

                      {isMissingDates && (
                        <p className='text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Tanggal mulai dan tanggal selesai wajib diisi
                        </p>
                      )}
                      {isInvalidRange && (
                        <p className='text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Tanggal mulai tidak boleh melebihi tanggal selesai
                        </p>
                      )}
                      {isMissingQty && (
                        <p className='text-[11px] text-amber-600 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Isi jumlah item atau kosongkan tanggal
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className='bg-white border-t px-4 sm:px-6 py-3 sm:py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 shrink-0 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-10'>
            <Button
              variant='outline'
              className='border-blue-200 text-blue-700 hover:bg-blue-50 rounded-full px-5 text-sm'
              onClick={() => {
                if (produksiItem) {
                  setSupplierConfirmItem(produksiItem);
                  setIsSupplierConfirmOpen(true);
                }
              }}
            >
              <Truck className='w-4 h-4 mr-2' />
              Tandai sebagai barang supplier
            </Button>
            <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4'>
              {produksiValidation.isDisabled && produksiValidation.message && !updateProduksiMutation.isPending && (
                <div className='flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200'>
                  <AlertCircle className='w-3.5 h-3.5 shrink-0 text-amber-600' />
                  <span>{produksiValidation.message}</span>
                </div>
              )}
              <div className='flex items-center gap-2 sm:gap-4 justify-end'>
                <AlertDialogCancel
                  onClick={() => setIsProduksiDialogOpen(false)}
                  className='px-6 rounded-full font-medium'
                >
                  Cancel
                </AlertDialogCancel>
                <Button
                  className='bg-orange-600 hover:bg-orange-700 text-white rounded-full px-6 disabled:opacity-50 disabled:cursor-not-allowed'
                  onClick={handleProduksiUpdate}
                  disabled={produksiValidation.isDisabled}
                >
                  {updateProduksiMutation.isPending ? (
                    <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                  ) : (
                    <CheckCircle2 className='w-4 h-4 mr-2' />
                  )}
                  Update Progres
                </Button>
              </div>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Supplier Confirmation Dialog */}
      <AlertDialog
        open={isSupplierConfirmOpen}
        onOpenChange={setIsSupplierConfirmOpen}
      >
        <AlertDialogContent className='max-w-sm'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <Truck className='h-5 w-5 text-blue-500' />
              Konfirmasi Barang Supplier
            </AlertDialogTitle>
            <AlertDialogDescription>
              Apakah benar <strong>{supplierConfirmItem?.item}</strong> adalah
              barang supplier?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsSupplierConfirmOpen(false)}>
              Tidak
            </AlertDialogCancel>
            <Button
              className='bg-blue-600 hover:bg-blue-700 text-white'
              onClick={() =>
                supplierConfirmItem &&
                markAsSupplierMutation.mutate(supplierConfirmItem.id)
              }
              disabled={markAsSupplierMutation.isPending}
            >
              {markAsSupplierMutation.isPending && (
                <Loader2 className='w-4 h-4 mr-2 animate-spin' />
              )}
              Ya
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Barang Supplier Dialog */}
      <AlertDialog
        open={isBarangSupplierDialogOpen}
        onOpenChange={setIsBarangSupplierDialogOpen}
      >
        <AlertDialogContent className='mb-4 flex h-[90dvh] sm:h-[calc(70vh-2rem)] w-[95vw] sm:min-w-[calc(60vw-2rem)] sm:max-w-[calc(60vw-2rem)] flex-col justify-between gap-0 p-0'>
          {/* Header */}
          <div className='bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0 shadow-sm z-10'>
            <div>
              <AlertDialogTitle className='flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-neutral-800'>
                <Truck className='h-6 w-6 text-blue-500' />
                Barang Supplier
              </AlertDialogTitle>
              <AlertDialogDescription className='text-sm text-neutral-500 mt-1'>
                Input progress untuk:{' '}
                <strong>{barangSupplierItem?.item}</strong>
              </AlertDialogDescription>
            </div>
            <Button
              variant='ghost'
              size='icon'
              onClick={() => setIsBarangSupplierDialogOpen(false)}
              className='rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 shrink-0 h-10 w-10'
            >
              <X className='w-5 h-5' />
            </Button>
          </div>

          {/* Body */}
          <div className='flex-1 overflow-y-auto p-6 md:p-8 space-y-6'>
            {/* Jumlah Order & Persen (%) */}
            <div className='flex justify-center'>
              <div className='grid grid-cols-2 gap-4 w-full sm:max-w-md'>
                <div className='space-y-2 text-center'>
                  <Label className='text-sm font-bold'>Jumlah Order</Label>
                  <Input
                    type='number'
                    value={barangSupplierData.jumlah_order || 0}
                    disabled
                    className='bg-neutral-50 font-bold text-center text-lg h-12'
                  />
                </div>
                <div className='space-y-2 text-center'>
                  <Label className='text-sm font-bold'>Persen (%)</Label>
                  <Input
                    type='text'
                    value={
                      typeof barangSupplierData.persen === 'number'
                        ? `${barangSupplierData.persen.toFixed(2)}%`
                        : `${(Number(barangSupplierData.persen) || 0).toFixed(2)}%`
                    }
                    disabled
                    className='bg-blue-50 font-bold text-blue-700 text-center text-lg h-12 disabled:opacity-100'
                  />
                </div>
              </div>
            </div>

            {/* Fields */}
            <div className='space-y-3'>
              <h4 className='font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2'>
                Progress Supplier
              </h4>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                {(
                  [
                    { key: 'barang_dipesan', dateKey: 'tanggal_barang_dipesan', label: 'Barang Dipesan' },
                    { key: 'barang_tersedia', dateKey: 'tanggal_barang_tersedia', label: 'Barang Tersedia' },
                    { key: 'rakit', dateKey: 'tanggal_rakit', label: 'Rakit' },
                    { key: 'packing', dateKey: 'tanggal_packing', label: 'Packing' },
                  ] as const
                ).map(({ key, dateKey, label }) => {
                  const isSkipped = bsSkippedFields[key];
                  const qty = Number(barangSupplierData[key]) || 0;
                  const tgl = barangSupplierData[dateKey] ? String(barangSupplierData[dateKey]).slice(0, 10).trim() : '';

                  const isMissingDate = !isSkipped && qty > 0 && !tgl;
                  const isMissingQty = !isSkipped && qty === 0 && !!tgl;

                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-xl border bg-neutral-50/50 space-y-3 shadow-sm transition-colors ${
                        isMissingDate
                          ? 'border-red-300 bg-red-50/15'
                          : 'border-neutral-200'
                      }`}
                    >
                      <div className='flex items-center justify-between pb-2 border-b border-neutral-200'>
                        <Label className='font-bold text-sm text-neutral-800'>{label}</Label>
                        <Button
                          type='button'
                          variant={isSkipped ? 'default' : 'outline'}
                          size='sm'
                          className={`h-6 px-2 text-xs ${
                            isSkipped
                              ? 'bg-neutral-500 hover:bg-neutral-600'
                              : 'text-neutral-500'
                          }`}
                          onClick={() => toggleBsSkipField(key)}
                        >
                          {isSkipped ? 'Batalkan' : 'Lewati Proses'}
                        </Button>
                      </div>

                      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                        <div className='space-y-1.5'>
                          <Label className='text-xs font-semibold text-neutral-600'>Jumlah</Label>
                          <Input
                            type='number'
                            min={0}
                            max={barangSupplierData.jumlah_order}
                            disabled={isSkipped}
                            placeholder='0'
                            onFocus={(e) => e.target.select()}
                            value={
                              isSkipped
                                ? '-'
                                : barangSupplierData[key] === 0
                                ? ''
                                : barangSupplierData[key] || ''
                            }
                            onChange={(e) =>
                              setBarangSupplierData((p) => ({
                                ...p,
                                [key]: Math.min(
                                  Math.max(parseInt(e.target.value) || 0, 0),
                                  p.jumlah_order ?? 0
                                ),
                              }))
                            }
                            className={`bg-white ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : ''
                            }`}
                          />
                        </div>

                        <div className='space-y-1.5'>
                          <div className='flex items-center justify-between'>
                            <Label className='text-xs font-semibold text-neutral-600'>Tanggal</Label>
                            {!isSkipped && qty > 0 && <span className='text-[10px] text-red-500 font-semibold'>*Wajib</span>}
                          </div>
                          <Input
                            type='date'
                            disabled={isSkipped}
                            value={
                              isSkipped
                                ? ''
                                : barangSupplierData[dateKey]
                                ? String(barangSupplierData[dateKey]).slice(0, 10)
                                : ''
                            }
                            onChange={(e) =>
                              setBarangSupplierData((p) => ({
                                ...p,
                                [dateKey]: e.target.value || null,
                              }))
                            }
                            className={`bg-white text-xs ${
                              isSkipped
                                ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                : !isSkipped && qty > 0 && !tgl
                                ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                : ''
                            }`}
                          />
                        </div>
                      </div>

                      {isMissingDate && (
                        <p className='text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Tanggal wajib diisi
                        </p>
                      )}
                      {isMissingQty && (
                        <p className='text-[11px] text-amber-600 font-medium flex items-center gap-1 pt-1'>
                          <AlertCircle className='w-3.5 h-3.5 shrink-0' />
                          Isi jumlah item atau kosongkan tanggal
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className='bg-white border-t px-4 sm:px-6 py-3 sm:py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 shrink-0 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-10'>
            <Button
              variant='destructive'
              className='rounded-full px-4 sm:px-6 font-medium text-xs sm:text-sm'
              onClick={() => barangSupplierItem && cancelBarangSupplierMutation.mutate(barangSupplierItem.id)}
              disabled={cancelBarangSupplierMutation.isPending}
            >
              {cancelBarangSupplierMutation.isPending ? (
                <Loader2 className='w-4 h-4 mr-2 animate-spin' />
              ) : null}
              Batalkan sebagai barang supplier
            </Button>
            <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4'>
              {barangSupplierValidation.isDisabled && barangSupplierValidation.message && !updateBarangSupplierMutation.isPending && (
                <div className='flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200'>
                  <AlertCircle className='w-3.5 h-3.5 shrink-0 text-amber-600' />
                  <span>{barangSupplierValidation.message}</span>
                </div>
              )}
              <div className='flex items-center gap-2 sm:gap-4 justify-end'>
                <Button
                  variant='outline'
                  className='rounded-full px-6 font-medium'
                  onClick={() => setIsBarangSupplierDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  className='bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6 disabled:opacity-50 disabled:cursor-not-allowed'
                  onClick={handleBarangSupplierUpdate}
                  disabled={barangSupplierValidation.isDisabled}
                >
                  {updateBarangSupplierMutation.isPending ? (
                    <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                  ) : (
                    <CheckCircle2 className='w-4 h-4 mr-2' />
                  )}
                  Simpan
                </Button>
              </div>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* QC Detail Dialog (View Only) */}
      <AlertDialog open={isQcViewOpen} onOpenChange={setIsQcViewOpen}>
        <AlertDialogContent className='max-w-md'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <ListChecks className='h-5 w-5 text-emerald-500' />
              Detail QC Check
            </AlertDialogTitle>
            <AlertDialogDescription>
              Hasil pengecekan kualitas untuk:{' '}
              <strong>{qcViewItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className='py-4 space-y-5'>
            {/* Detail Cards/Numbers */}
            <div className='grid grid-cols-2 gap-4'>
              <div className='bg-neutral-50 p-3 rounded-lg border border-neutral-100'>
                <span className='text-[10px] uppercase text-neutral-400 font-bold block'>
                  Jumlah Checked
                </span>
                <span className='text-lg font-bold text-neutral-800'>
                  {qcViewItem?.qc_cek?.qty || 0} / {qcViewItem?.jumlah || 0}{' '}
                  Unit
                </span>
              </div>
              <div className='bg-neutral-50 p-3 rounded-lg border border-neutral-100'>
                <span className='text-[10px] uppercase text-neutral-400 font-bold block'>
                  Status
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${
                    qcViewItem?.qc_cek?.status === 'Pass'
                      ? 'bg-emerald-100 text-emerald-700'
                      : qcViewItem?.qc_cek?.status === 'Repair'
                      ? 'bg-amber-100 text-amber-700'
                      : qcViewItem?.qc_cek?.status === 'Defect'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-neutral-100 text-neutral-700'
                  }`}
                >
                  {qcViewItem?.qc_cek?.status || '-'}
                </span>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-3 text-center'>
              <div className='bg-amber-50/50 p-3 rounded-lg border border-amber-100'>
                <span className='text-[10px] uppercase text-amber-600 font-bold block'>
                  Repair
                </span>
                <span className='text-lg font-black text-amber-700'>
                  {qcViewItem?.qc_cek?.repair || 0}
                </span>
              </div>
              <div className='bg-emerald-50/50 p-3 rounded-lg border border-emerald-100'>
                <span className='text-[10px] uppercase text-emerald-600 font-bold block'>
                  Pass
                </span>
                <span className='text-lg font-black text-emerald-700'>
                  {qcViewItem?.qc_cek?.pass || 0}
                </span>
              </div>
              <div className='bg-red-50/50 p-3 rounded-lg border border-red-100'>
                <span className='text-[10px] uppercase text-red-600 font-bold block'>
                  Afkir
                </span>
                <span className='text-lg font-black text-red-700'>
                  {qcViewItem?.qc_cek?.afkir || 0}
                </span>
              </div>
            </div>

            {/* Pass Rate Progress Bar */}
            {(() => {
              const qty = qcViewItem?.qc_cek?.qty || 1;
              const pass = qcViewItem?.qc_cek?.pass || 0;
              const persen = Math.min(Math.round((pass / qty) * 100), 100);
              return (
                <div className='bg-neutral-50 rounded-xl p-3 space-y-2 border border-neutral-100'>
                  <div className='flex items-center justify-between'>
                    <span className='text-xs font-semibold text-neutral-500'>
                      Pass Rate
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        persen >= 100
                          ? 'text-emerald-600'
                          : persen >= 80
                          ? 'text-amber-600'
                          : 'text-red-600'
                      }`}
                    >
                      {persen}%
                    </span>
                  </div>
                  <div className='h-2 bg-neutral-200 rounded-full overflow-hidden'>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        persen >= 100
                          ? 'bg-emerald-500'
                          : persen >= 80
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${persen}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            {qcViewItem?.qc_cek?.file && (
              <div className='space-y-1.5'>
                <span className='text-[10px] uppercase text-neutral-400 font-bold block'>
                  File QC
                </span>
                <a
                  href={`${(
                    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
                  ).replace('/api', '')}/storage/${qcViewItem.qc_cek.file}`}
                  target='_blank'
                  rel='noreferrer'
                  className='text-xs text-blue-600 hover:underline flex items-center gap-1'
                >
                  <Eye className='h-3 w-3' /> Lihat Berkas / Foto QC
                </a>
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              className='bg-neutral-100 hover:bg-neutral-200 border-none'
              onClick={() => setIsQcViewOpen(false)}
            >
              Tutup
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Barang Jadi Masuk Dialog (View Only) */}
      <AlertDialog open={isBjDialogOpen} onOpenChange={setIsBjDialogOpen}>
        <AlertDialogContent className='max-w-md'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <ListChecks className='h-5 w-5 text-blue-500' />
              Riwayat Barang Jadi Masuk
            </AlertDialogTitle>
            <AlertDialogDescription>
              Riwayat barang yang sudah masuk untuk item:{' '}
              <strong>{bjItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className='grid gap-4 py-4'>
            {bjItem?.barang_jadi_masuk &&
              bjItem.barang_jadi_masuk.length > 0 && (
                <div className='bg-neutral-50 rounded-lg p-3 border border-neutral-100'>
                  <Label className='text-[10px] uppercase text-neutral-500 font-bold mb-2 block'>
                    Riwayat Masuk
                  </Label>
                  <div className='space-y-2'>
                    {bjItem.barang_jadi_masuk.map((record, i) => (
                      <div
                        key={i}
                        className='flex justify-between items-center text-xs border-b border-neutral-100 last:border-0 pb-1 last:pb-0'
                      >
                        <span className='text-neutral-600'>
                          {format(new Date(record.tanggal), 'dd MMM yyyy')}
                        </span>
                        <div className='flex items-center gap-2'>
                          {record.file_setrim && (
                            <a
                              href={`${(
                                process.env.NEXT_PUBLIC_API_URL ||
                                'http://localhost:8000'
                              ).replace('/api', '')}/storage/${
                                record.file_setrim
                              }`}
                              target='_blank'
                              rel='noreferrer'
                              className='text-[10px] text-blue-600 hover:underline flex items-center gap-0.5'
                            >
                              <Eye className='h-3 w-3' /> File Setrim
                            </a>
                          )}
                          <span className='font-bold text-blue-600'>
                            +{record.jumlah}
                          </span>
                        </div>
                      </div>
                    ))}
                    <div className='flex justify-between text-xs pt-1 font-bold border-t border-neutral-200'>
                      <span>Total Saat Ini</span>
                      <span className='text-neutral-900'>
                        {bjItem.barang_jadi_masuk.reduce(
                          (sum, r) => sum + Number(r.jumlah),
                          0
                        )}{' '}
                        / {bjItem.jumlah}
                      </span>
                    </div>
                  </div>
                </div>
              )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsBjDialogOpen(false)}>
              Tutup
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* QR Code Print Dialog */}
      <AlertDialog open={isQrDialogOpen} onOpenChange={setIsQrDialogOpen}>
        <AlertDialogContent className='max-w-4xl max-h-[90vh] overflow-y-auto'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <QrCode className='h-5 w-5 text-blue-600' />
              QR Code — Project Items
            </AlertDialogTitle>
            <AlertDialogDescription>
              QR code berdasarkan kode barang setiap item. Klik{' '}
              <strong>Print</strong> untuk mencetak.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div ref={qrPrintRef}>
            <div
              id='qr-print-area'
              className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 py-4'
            >
              {items
                ?.filter((item) => item.mdl_item?.kode_barang)
                .map((item) => (
                  <div
                    key={item.id}
                    className='flex flex-col items-center gap-2 border border-neutral-200 rounded-lg p-3 text-center bg-white'
                  >
                    <QRCodeSVG
                      value={item.mdl_item!.kode_barang!}
                      size={110}
                      bgColor='#ffffff'
                      fgColor='#1a1a1a'
                      level='M'
                    />
                    <p className='text-[11px] font-mono font-bold text-neutral-800 leading-tight break-all'>
                      {item.mdl_item!.kode_barang}
                    </p>
                    <p className='text-[10px] text-muted-foreground leading-tight line-clamp-2'>
                      {item.item}
                    </p>
                    {item.lantai && (
                      <p className='text-[10px] text-neutral-400'>
                        Lt.{item.lantai} {item.ruang ? `— ${item.ruang}` : ''}
                      </p>
                    )}
                  </div>
                ))}
              {items?.every((item) => !item.mdl_item?.kode_barang) && (
                <p className='col-span-full text-center text-sm text-muted-foreground py-8'>
                  Tidak ada kode barang yang tersedia untuk di-generate QR.
                </p>
              )}
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsQrDialogOpen(false)}>
              Tutup
            </AlertDialogCancel>
            <Button
              className='bg-blue-600 hover:bg-blue-700 text-white gap-2'
              onClick={handlePrintQR}
            >
              <Printer className='h-4 w-4' />
              Print QR Codes
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Hidden QR Code for Mass Printing */}
      <div className='absolute -left-[9999px] top-0 opacity-0 pointer-events-none' aria-hidden='true'>
        <div ref={hiddenMassQrRef}>
          {items
            ?.filter(i => selectedQrItemIds.includes(i.id))
            .map((item) => (
              <div key={item.id} id={`qr-svg-${item.id}`}>
                <QRCodeSVG
                  value={item.id.toString()}
                  size={120}
                  bgColor='#ffffff'
                  fgColor='#000000'
                  level='M'
                  includeMargin={false}
                />
              </div>
            ))}
        </div>
      </div>

      {/* Mass QR Code Print Dialog */}
      <AlertDialog
        open={isMassQrDialogOpen}
        onOpenChange={setIsMassQrDialogOpen}
      >
        <AlertDialogContent className='min-w-[calc(60vw-2rem)] sm:max-w-2xl max-w-2xl'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2 text-base'>
              <Printer className='h-4 w-4 text-blue-600' />
              Print Massal Label Produksi
            </AlertDialogTitle>
            <AlertDialogDescription className='text-xs'>
              Atur Qty Cetak dan bagian per item untuk <strong>{selectedQrItemIds.length}</strong> item yang dipilih.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {/* Kop Surat Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-neutral-50 rounded-lg border border-neutral-200 mt-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-neutral-500 shrink-0" />
              <Label className="text-xs font-semibold text-neutral-700 whitespace-nowrap">Kop Surat Produksi:</Label>
              <Select
                value={selectedKop?.id ? String(selectedKop.id) : ''}
                onValueChange={(val) => setSelectedKopId(parseInt(val, 10))}
              >
                <SelectTrigger className="h-8 text-xs w-[280px] bg-white border-neutral-300">
                  <SelectValue placeholder="Pilih Kop Surat" />
                </SelectTrigger>
                <SelectContent>
                  {kopSuratList?.map((kop) => {
                    const isDivisiMatch = kop.divisi_id && projectDivisiIds.includes(Number(kop.divisi_id));
                    return (
                      <SelectItem key={kop.id} value={String(kop.id)} className="text-xs">
                        <span className="font-medium">{kop.nama_kop}</span>
                        {isDivisiMatch && (
                          <span className="ml-1 text-[10px] text-blue-600 font-semibold">(Sesuai Divisi Team)</span>
                        )}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            {selectedKop?.divisi?.nama && (
              <Badge variant="outline" className="text-[10px] text-blue-700 bg-blue-50 border-blue-200">
                Divisi: {selectedKop.divisi.nama}
              </Badge>
            )}
          </div>

          <div className='max-h-[60vh] overflow-y-auto border border-neutral-200 rounded-md mt-2'>
            <Table>
              <TableHeader className='bg-neutral-50'>
                <TableRow>
                  <TableHead className='text-xs'>Item</TableHead>
                  <TableHead className='text-xs text-center'>Qty</TableHead>
                  <TableHead className='text-xs text-center'>Qty Cetak</TableHead>
                  <TableHead className='text-xs text-center'>Bagian per Qty</TableHead>
                  <TableHead className='text-xs text-center'>Total Label</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items
                  ?.filter(i => selectedQrItemIds.includes(i.id))
                  .map(item => {
                    const qtyCetakText = massQrQtyConfig[item.id] ?? String(item.jumlah);
                    const qtyCetak = Math.max(1, parseInt(qtyCetakText, 10) || 1);
                    const parts = massQrPartsConfig[item.id] || 1;
                    return (
                      <TableRow key={item.id}>
                        <TableCell className='text-xs font-medium'>
                          {item.item}
                          <div className='text-[10px] text-muted-foreground'>
                            {item.panjang}x{item.lebar}x{item.tinggi}
                          </div>
                        </TableCell>
                        <TableCell className='text-xs text-center'>{item.jumlah}</TableCell>
                        <TableCell className='text-xs text-center'>
                          <Input
                            type='number'
                            min={1}
                            value={qtyCetakText}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setMassQrQtyConfig(prev => ({ ...prev, [item.id]: '' }));
                              } else {
                                const num = parseInt(val, 10);
                                if (!isNaN(num) && num > 0) {
                                  setMassQrQtyConfig(prev => ({ ...prev, [item.id]: String(num) }));
                                }
                              }
                            }}
                            className='h-7 w-16 text-xs mx-auto text-center font-semibold bg-blue-50/50 border-blue-200 text-blue-700'
                          />
                        </TableCell>
                        <TableCell className='text-xs text-center'>
                          <Input
                            type='number'
                            min={1}
                            value={parts}
                            onChange={(e) => {
                              const val = Math.max(1, parseInt(e.target.value) || 1);
                              setMassQrPartsConfig(prev => ({ ...prev, [item.id]: val }));
                            }}
                            className='h-7 w-16 text-xs mx-auto text-center'
                          />
                        </TableCell>
                        <TableCell className='text-xs text-center font-bold text-blue-600'>
                          {qtyCetak * parts}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>

          <AlertDialogFooter className='mt-4 flex items-center justify-between'>
            <div className='text-xs text-muted-foreground font-medium'>
              Total Label Keseluruhan: <span className='text-blue-600 font-bold'>
                {items
                  ?.filter(i => selectedQrItemIds.includes(i.id))
                  .reduce((sum, item) => {
                    const qtyCetak = Math.max(
                      1,
                      parseInt(massQrQtyConfig[item.id] ?? String(item.jumlah), 10) || 1
                    );
                    return sum + (qtyCetak * (massQrPartsConfig[item.id] || 1));
                  }, 0)}
              </span>
            </div>
            <div className='flex gap-2'>
              <AlertDialogCancel onClick={() => setIsMassQrDialogOpen(false)}>
                Batal
              </AlertDialogCancel>
              <Button
                className='bg-blue-600 hover:bg-blue-700 text-white gap-2'
                onClick={handlePrintMassQR}
              >
                <Printer className='h-4 w-4' />
                Print Massal
              </Button>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Per-Item QR Code Dialog - Label Format (Catalog-Modal Style with Adjustable Width) */}
      <Dialog
        open={isItemQrDialogOpen}
        onOpenChange={setIsItemQrDialogOpen}
      >
        <DialogContent
          showCloseButton={false}
          className={cn(
            'flex flex-col gap-0 p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-white transition-all duration-200',
            qrModalWidth === 'full'
              ? 'min-w-[calc(100vw-2rem)] w-[calc(100vw-2rem)] max-w-none h-[calc(100vh-2rem)]'
              : qrModalWidth === 'extra'
              ? 'w-[95vw] sm:max-w-7xl max-w-7xl h-[90vh]'
              : qrModalWidth === 'wide'
              ? 'w-[95vw] sm:max-w-5xl max-w-5xl h-[90vh]'
              : 'w-[95vw] sm:max-w-3xl max-w-3xl h-[90vh]'
          )}
        >
          {/* Header Bar */}
          <div className='bg-white border-b border-neutral-200/80 px-6 py-3.5 flex items-center justify-between shrink-0 z-10'>
            <div className='flex items-center gap-3.5 min-w-0'>
              <div className='h-10 w-10 rounded-2xl bg-blue-50 border border-blue-200/60 flex items-center justify-center shrink-0'>
                <QrCode className='h-5 w-5 text-blue-600' />
              </div>
              <div className='min-w-0'>
                <DialogTitle className='text-base sm:text-lg font-bold tracking-tight text-neutral-800 truncate'>
                  Label Produksi — {qrItem?.item}
                </DialogTitle>
                <DialogDescription className='text-xs text-neutral-400 font-normal truncate'>
                  Preview label cetak. Ukuran lebar modal dapat disesuaikan.
                </DialogDescription>
              </div>
            </div>

            <div className='flex items-center gap-2 sm:gap-3 shrink-0'>
              {/* Width Selector Buttons */}
              <div className='hidden sm:flex items-center bg-neutral-100 p-1 rounded-xl border border-neutral-200/80 gap-0.5 text-xs'>
                <span className='px-2 text-[11px] font-medium text-neutral-500 flex items-center gap-1'>
                  <SlidersHorizontal className='h-3 w-3' /> Lebar:
                </span>
                <button
                  type='button'
                  onClick={() => setQrModalWidth('normal')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-medium transition-all',
                    qrModalWidth === 'normal'
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60'
                  )}
                  title='Normal (3XL - 768px)'
                >
                  Normal
                </button>
                <button
                  type='button'
                  onClick={() => setQrModalWidth('wide')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-medium transition-all',
                    qrModalWidth === 'wide'
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60'
                  )}
                  title='Lebar (5XL - 1024px)'
                >
                  Lebar
                </button>
                <button
                  type='button'
                  onClick={() => setQrModalWidth('extra')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-medium transition-all',
                    qrModalWidth === 'extra'
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60'
                  )}
                  title='Ekstra Lebar (7XL - 1280px)'
                >
                  Ekstra
                </button>
                <button
                  type='button'
                  onClick={() => setQrModalWidth('full')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1',
                    qrModalWidth === 'full'
                      ? 'bg-white text-blue-700 shadow-xs font-semibold'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60'
                  )}
                  title='Penuh seperti Catalog Modal (100vw - 2rem)'
                >
                  <Maximize2 className='h-3 w-3' />
                  Penuh (Catalog)
                </button>
              </div>

              {/* Quick Toggle Fullscreen Button */}
              <button
                type='button'
                onClick={() => setQrModalWidth((w) => (w === 'full' ? 'wide' : 'full'))}
                title={qrModalWidth === 'full' ? 'Kecilkan Modal' : 'Maksimalkan Modal (Catalog Fullscreen)'}
                className='h-8 w-8 text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded-lg flex items-center justify-center transition-colors'
              >
                {qrModalWidth === 'full' ? (
                  <Minimize2 className='h-4 w-4' />
                ) : (
                  <Maximize2 className='h-4 w-4' />
                )}
              </button>

              {/* Close Button */}
              <button
                type='button'
                onClick={() => setIsItemQrDialogOpen(false)}
                className='h-8 w-8 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-full flex items-center justify-center transition-colors'
                title='Tutup Modal'
              >
                <X className='w-5 h-5' />
              </button>
            </div>
          </div>

          {/* Body Area */}
          <div className='flex-1 overflow-y-auto bg-neutral-50/70 p-4 sm:p-6'>
            <div
              className={cn(
                'mx-auto w-full gap-6',
                qrModalWidth === 'normal'
                  ? 'flex flex-col'
                  : 'flex flex-col lg:flex-row items-start'
              )}
            >
              {/* Left Panel: Configuration & Details */}
              <div
                className={cn(
                  'flex flex-col gap-4 w-full shrink-0',
                  qrModalWidth === 'normal'
                    ? 'w-full'
                    : 'lg:w-[360px] xl:w-[400px]'
                )}
              >
                {/* Kop Surat Card */}
                <div className='bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs space-y-3'>
                  <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                      <Building2 className='h-4 w-4 text-blue-600 shrink-0' />
                      <Label className='text-xs font-semibold text-neutral-800'>
                        Kop Surat Produksi
                      </Label>
                    </div>
                    {selectedKop?.divisi?.nama && (
                      <Badge
                        variant='outline'
                        className='text-[10px] text-blue-700 bg-blue-50 border-blue-200'
                      >
                        {selectedKop.divisi.nama}
                      </Badge>
                    )}
                  </div>

                  <Select
                    value={selectedKop?.id ? String(selectedKop.id) : ''}
                    onValueChange={(val) => setSelectedKopId(parseInt(val, 10))}
                  >
                    <SelectTrigger className='h-9 text-xs w-full bg-neutral-50 border-neutral-200 focus:bg-white'>
                      <SelectValue placeholder='Pilih Kop Surat' />
                    </SelectTrigger>
                    <SelectContent>
                      {kopSuratList?.map((kop) => {
                        const isDivisiMatch =
                          kop.divisi_id &&
                          projectDivisiIds.includes(Number(kop.divisi_id));
                        return (
                          <SelectItem
                            key={kop.id}
                            value={String(kop.id)}
                            className='text-xs'
                          >
                            <span className='font-medium'>{kop.nama_kop}</span>
                            {isDivisiMatch && (
                              <span className='ml-1 text-[10px] text-blue-600 font-semibold'>
                                (Sesuai Divisi Team)
                              </span>
                            )}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>

                  <div className='p-2.5 rounded-lg bg-neutral-50 border border-neutral-100 text-[11px] space-y-1 text-neutral-600'>
                    <p className='font-semibold text-neutral-800 truncate'>
                      {kopData.nama_perusahaan}
                    </p>
                    <p className='text-[10px] text-neutral-500 truncate'>
                      ISO: {kopData.nama_identitas_iso || 'PROD'} /{' '}
                      {kopData.nomor_identitas_iso || '003'} (Rev:{' '}
                      {kopData.revisi_ke || '00'})
                    </p>
                  </div>
                </div>

                {/* Print Configuration Card */}
                <div className='bg-white p-4 rounded-xl border border-neutral-200 shadow-2xs space-y-3'>
                  <Label className='text-xs font-semibold text-neutral-800 flex items-center gap-2'>
                    <Printer className='h-4 w-4 text-neutral-600' />
                    Pengaturan Cetak
                  </Label>

                  <div className='flex items-center justify-between gap-3 p-2.5 rounded-lg bg-neutral-50 border border-neutral-100'>
                    <div>
                      <p className='text-xs font-medium text-neutral-700'>
                        Qty Cetak:
                      </p>
                      <p className='text-[10px] text-neutral-500'>
                        Qty pesanan: {qrItem?.jumlah ?? 0}
                      </p>
                    </div>
                    <Input
                      type='number'
                      min={1}
                      value={qrPrintQty}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') {
                          setQrPrintQty('');
                        } else {
                          const num = parseInt(val, 10);
                          if (!isNaN(num) && num > 0) {
                            setQrPrintQty(String(num));
                          }
                        }
                      }}
                      className='h-8 w-16 text-xs text-center font-bold bg-blue-50/50 border-blue-200 text-blue-700'
                    />
                  </div>

                  <div className='flex items-center justify-between gap-3 p-2.5 rounded-lg bg-neutral-50 border border-neutral-100'>
                    <div>
                      <p className='text-xs font-medium text-neutral-700'>
                        Bagian per Qty:
                      </p>
                      <p className='text-[10px] text-neutral-500'>
                        Jumlah label part per item
                      </p>
                    </div>
                    <Input
                      type='number'
                      min={1}
                      value={qrParts}
                      onChange={(e) =>
                        setQrParts(Math.max(1, parseInt(e.target.value) || 1))
                      }
                      className='h-8 w-16 text-xs text-center font-bold bg-white'
                    />
                  </div>

                  {qrItem?.jumlah && (() => {
                    const qtyCetak = Math.max(1, parseInt(qrPrintQty, 10) || 1);
                    return (
                      <div className='p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-xs text-blue-800 space-y-0.5'>
                        <div className='flex justify-between font-medium'>
                          <span>Total Label:</span>
                          <span className='font-bold text-blue-900'>
                            {qtyCetak * qrParts} Label
                          </span>
                        </div>
                        <p className='text-[11px] text-blue-600'>
                          ({qtyCetak} Qty Cetak × {qrParts} Bagian)
                        </p>
                      </div>
                    );
                  })()}
                </div>


              </div>

              {/* Right Panel: Label Preview */}
              <div className='flex-1 flex flex-col min-w-0 w-full bg-white rounded-xl border border-neutral-200 shadow-2xs overflow-hidden'>
                {/* Preview Toolbar */}
                <div className='px-4 py-2.5 border-b border-neutral-100 bg-neutral-50/80 flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <span className='text-xs font-semibold text-neutral-700'>
                      Preview Tampilan Label
                    </span>
                    <Badge variant='outline' className='text-[10px] bg-white text-neutral-600'>
                      Format Cetak
                    </Badge>
                  </div>

                  {/* Zoom Controls */}
                  <div className='flex items-center gap-1.5'>
                    <button
                      type='button'
                      onClick={() => setQrLabelZoom((z) => Math.max(60, z - 10))}
                      className='h-7 w-7 rounded-md border border-neutral-200 bg-white hover:bg-neutral-100 flex items-center justify-center text-neutral-600 transition-colors'
                      title='Perkecil (-10%)'
                    >
                      <ZoomOut className='h-3.5 w-3.5' />
                    </button>
                    <span className='text-xs font-semibold text-neutral-700 min-w-[42px] text-center'>
                      {qrLabelZoom}%
                    </span>
                    <button
                      type='button'
                      onClick={() => setQrLabelZoom((z) => Math.min(150, z + 10))}
                      className='h-7 w-7 rounded-md border border-neutral-200 bg-white hover:bg-neutral-100 flex items-center justify-center text-neutral-600 transition-colors'
                      title='Perbesar (+10%)'
                    >
                      <ZoomIn className='h-3.5 w-3.5' />
                    </button>
                    <button
                      type='button'
                      onClick={() => setQrLabelZoom(100)}
                      className='h-7 w-7 rounded-md border border-neutral-200 bg-white hover:bg-neutral-100 flex items-center justify-center text-neutral-600 transition-colors ml-1'
                      title='Reset Ukuran 100%'
                    >
                      <RotateCcw className='h-3 w-3' />
                    </button>
                  </div>
                </div>

                {/* Preview Canvas */}
                <div className='p-4 sm:p-6 overflow-x-auto flex items-center justify-center bg-neutral-100/50 min-h-[350px]'>
                  <div
                    style={{
                      transform: qrLabelZoom !== 100 ? `scale(${qrLabelZoom / 100})` : undefined,
                      transformOrigin: 'top center',
                      transition: 'transform 0.15s ease-out',
                    }}
                    className='w-full max-w-[650px]'
                  >
                    <div
                      id='qr-item-print-area'
                      className='border border-black font-sans text-neutral-900 bg-white text-[11px] mx-auto shadow-md'
                    >
                      {/* ── Header ── */}
                      <div className='flex border-b border-black'>
                        {/* Logo */}
                        <div className='flex items-center justify-center p-2 border-r border-black w-20 shrink-0'>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={kopData.logo}
                            alt='Logo DPM'
                            className='w-14 h-14 object-contain'
                          />
                        </div>

                        {/* Company Info */}
                        <div className='flex-1 text-center py-2 px-3 border-r border-black flex flex-col justify-center'>
                          <p className='font-extrabold text-blue-700 text-[13px] tracking-wide uppercase leading-tight'>
                            {kopData.nama_perusahaan}
                          </p>
                          {kopData.jenis_usaha && (
                            <p className='italic text-[10px] text-neutral-600 mt-0.5 leading-tight'>
                              {kopData.jenis_usaha}
                            </p>
                          )}
                          {kopData.alamat && (
                            <p className='text-[10px] text-neutral-600 mt-0.5 leading-tight'>
                              {kopData.alamat}
                            </p>
                          )}
                          <p className='text-[10px] text-neutral-600 leading-tight mt-0.5'>
                            Telepon : {kopData.telepon || '-'}&nbsp;&nbsp;&nbsp;Fax : {kopData.fax || '-'}
                          </p>
                          <p className='text-[10px] text-neutral-600 leading-tight'>
                            E-mail : {kopData.email || '-'}&nbsp;&nbsp;Website : {kopData.website || '-'}
                          </p>
                        </div>

                        {/* Doc Code Box */}
                        <div className='w-24 shrink-0 flex flex-col text-[10px] text-center'>
                          <div className='border-b border-black py-0.5 px-1 font-bold bg-neutral-50/50'>
                            {kopData.nama_identitas_iso || 'PROD'}
                          </div>
                          <div className='border-b border-black py-0.5 px-1 font-bold text-[13px] bg-neutral-50/50'>
                            {kopData.nomor_identitas_iso || '003'}
                          </div>
                          <div className='flex flex-1'>
                            <div className='flex-1 border-r border-black py-0.5 px-1 flex items-center justify-center'>
                              Rev:{kopData.revisi_ke || '00'}
                            </div>
                            <div className='flex-1 py-0.5 px-1 leading-tight flex flex-col justify-center'>
                              <span>Terbit:</span>
                              <span>{kopData.terbit || '08/25'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* ── Info Fields + QR ── */}
                      <div className='flex'>
                        {/* Left: info rows */}
                        <div className='flex-1 border-r border-black'>
                          {[
                            {
                              label: 'NAMA ITEM',
                              value: qrItem?.item || '-',
                            },
                            {
                              label: 'UKURAN',
                              value: `${qrItem?.panjang || '-'} x ${
                                qrItem?.lebar || '-'
                              } x ${qrItem?.tinggi || '-'}`,
                            },
                            {
                              label: 'JUMLAH',
                              value: qrItem?.jumlah
                                ? `${qrItem.jumlah} ${qrItem.satuan || ''}`.trim()
                                : '-',
                            },
                            ...(qrParts > 1
                              ? [
                                  {
                                    label: 'BAGIAN',
                                    value: `1/${qrParts}`,
                                  },
                                ]
                              : []),
                            {
                              label: 'RUANG',
                              value: qrItem?.ruang || '-',
                            },
                            {
                              label: 'RUMAH SAKIT',
                              value: project?.client?.name || '-',
                            },
                            {
                              label: 'NO. SPK/TAHUN',
                              value: project?.spk?.nomor_spk || '-',
                            },
                          ].map((row) => (
                            <div
                              key={row.label}
                              className='flex border-b border-black last:border-b-0'
                            >
                              <div className='w-32 font-bold py-1.5 px-2 border-r border-black shrink-0 text-[11px]'>
                                {row.label}
                              </div>
                              <div className='w-5 text-center py-1.5 border-r border-black shrink-0 text-[11px]'>
                                :
                              </div>
                              <div className='flex-1 py-1.5 px-2 font-medium text-[11px] break-words'>
                                {row.value}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Right: QR code preview */}
                        <div className='w-32 shrink-0 flex flex-col items-center justify-center gap-1 p-2 bg-white'>
                          {qrItem?.id ? (
                            <>
                              <QRCodeSVG
                                value={String(qrItem.id)}
                                size={88}
                                bgColor='#ffffff'
                                fgColor='#000000'
                                level='M'
                              />
                              <p className='font-mono font-bold text-center break-all leading-tight text-[10px] text-neutral-800 mt-0.5'>
                                {qrItem.id}
                              </p>
                            </>
                          ) : (
                            <p className='text-neutral-400 italic text-center text-[10px]'>
                              Kode tidak tersedia
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Bar */}
          {(() => {
            const qtyCetak = Math.max(1, parseInt(qrPrintQty, 10) || 1);
            const totalLabels = qtyCetak * qrParts;
            return (
              <div className='bg-white border-t border-neutral-200/80 px-6 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 z-10'>
                <div className='flex items-center gap-3 flex-wrap text-xs text-neutral-600'>
                  <div className='flex items-center gap-2'>
                    <Label className='whitespace-nowrap font-medium text-neutral-700'>
                      Qty Cetak:
                    </Label>
                    <Input
                      type='number'
                      min={1}
                      value={qrPrintQty}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') {
                          setQrPrintQty('');
                        } else {
                          const num = parseInt(val, 10);
                          if (!isNaN(num) && num > 0) {
                            setQrPrintQty(String(num));
                          }
                        }
                      }}
                      className='h-8 w-16 text-xs text-center font-semibold bg-blue-50/50 border-blue-200 text-blue-700'
                    />
                  </div>
                  <div className='flex items-center gap-2'>
                    <Label className='whitespace-nowrap font-medium text-neutral-700'>
                      Bagian per Qty:
                    </Label>
                    <Input
                      type='number'
                      min={1}
                      value={qrParts}
                      onChange={(e) =>
                        setQrParts(Math.max(1, parseInt(e.target.value) || 1))
                      }
                      className='h-8 w-16 text-xs text-center font-semibold'
                    />
                  </div>
                  {qrItem?.jumlah && (
                    <span className='text-neutral-500 hidden sm:inline'>
                      (Akan mencetak{' '}
                      <strong className='text-blue-700'>
                        {totalLabels} label
                      </strong>
                      )
                    </span>
                  )}
                </div>

                <div className='flex items-center gap-2 justify-end'>
                  <Button
                    variant='outline'
                    onClick={() => setIsItemQrDialogOpen(false)}
                    className='h-9 px-4 text-xs font-medium border-neutral-300'
                  >
                    Tutup
                  </Button>
                  <Button
                    className='bg-blue-600 hover:bg-blue-700 text-white gap-2 h-9 px-5 text-xs font-medium shadow-xs'
                    onClick={handlePrintItemQR}
                  >
                    <Printer className='h-4 w-4' />
                    Print {qrItem?.jumlah ? totalLabels : ''} Label
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Hidden QR capture — rendered off-screen for SVG extraction before printing */}
      <div
        ref={hiddenQrRef}
        style={{
          position: 'fixed',
          left: '-9999px',
          visibility: 'hidden',
          pointerEvents: 'none',
        }}
        aria-hidden='true'
      >
        {qrItem && (
          <QRCodeSVG
            value={qrItem.id.toString()}
            size={128}
            bgColor='#ffffff'
            fgColor='#000000'
            level='M'
          />
        )}
      </div>

      {/* Packing Detail Dialog (View Only) */}
      <AlertDialog open={isPackingViewOpen} onOpenChange={setIsPackingViewOpen}>
        <AlertDialogContent className='max-w-md'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <Package className='h-5 w-5 text-orange-500' />
              Detail Packing
            </AlertDialogTitle>
            <AlertDialogDescription>
              Riwayat packing untuk item:{' '}
              <strong>{packingViewItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className='py-4 space-y-4'>
            {packingViewItem?.barang_jadi_terpacking &&
            packingViewItem.barang_jadi_terpacking.length > 0 ? (
              <div className='bg-neutral-50 rounded-lg p-3 border border-neutral-100'>
                <Label className='text-[10px] uppercase text-neutral-500 font-bold mb-2 block'>
                  Riwayat Packing
                </Label>
                <div className='space-y-2'>
                  {packingViewItem.barang_jadi_terpacking.map((record, i) => (
                    <div
                      key={i}
                      className='flex justify-between text-xs border-b border-neutral-100 last:border-0 pb-1 last:pb-0'
                    >
                      <span className='text-neutral-600'>
                        {format(new Date(record.tanggal), 'dd MMM yyyy')}
                      </span>
                      <span className='font-bold text-orange-600'>
                        +{record.jumlah}
                      </span>
                    </div>
                  ))}
                  <div className='flex justify-between text-xs pt-1 font-bold border-t border-neutral-200'>
                    <span>Total Packed</span>
                    <span className='text-neutral-900'>
                      {packingViewItem.barang_jadi_terpacking.reduce(
                        (sum, r) => sum + Number(r.jumlah),
                        0
                      )}{' '}
                      / {packingViewItem.jumlah}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className='text-xs text-neutral-500 italic text-center py-4'>
                Belum ada riwayat packing untuk item ini.
              </p>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel
              className='bg-neutral-100 hover:bg-neutral-200 border-none'
              onClick={() => setIsPackingViewOpen(false)}
            >
              Tutup
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Set Bulk Production Percentage Dialog */}
      <AlertDialog open={isBulkProduksiOpen} onOpenChange={setIsBulkProduksiOpen}>
        <AlertDialogContent className="mb-4 flex h-[90dvh] sm:h-[calc(80vh-2rem)] w-[95vw] sm:min-w-[calc(75vw-2rem)] sm:max-w-[calc(75vw-2rem)] flex-col justify-between gap-0 p-0">
          {/* Header */}
          <div className="bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0 shadow-sm z-10">
            <div>
              <AlertDialogTitle className="flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-neutral-800">
                <BarChart3 className="h-6 w-6 text-orange-500" />
                Update Progress Produksi Massal
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-neutral-500 mt-1">
                Input target progress produksi secara massal untuk <strong>{selectedItemIds.length}</strong> item terpilih.
              </AlertDialogDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsBulkProduksiOpen(false)}
              className="rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 shrink-0 h-10 w-10"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
            {/* Selected items list summary */}
            <div className="bg-neutral-50 rounded-lg p-3 border border-neutral-100 max-h-32 overflow-y-auto custom-scrollbar space-y-1.5">
              <Label className="text-[10px] uppercase text-neutral-500 font-bold block mb-1">
                Daftar Item Terpilih ({selectedItemIds.length}):
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedItemIds.map((itemId) => {
                  const item = items?.find((i) => i.id === itemId);
                  if (!item) return null;
                  return (
                    <div key={itemId} className="flex justify-between items-center text-xs bg-white p-1.5 rounded border border-neutral-200/60">
                      <span className="font-semibold text-neutral-700 truncate max-w-[200px]">
                        {item.item}
                      </span>
                      <Badge variant="outline" className="bg-neutral-100 text-neutral-600 border-none font-bold text-[9px] px-1">
                        {item.jumlah} pcs {item.produksi?.is_supplier ? '(Supplier)' : ''}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Center: Jumlah Order & Estimasi Persen (%) */}
            <div className="flex justify-center">
              <div
                className={`grid ${
                  allSelectedAreSupplier
                    ? 'grid-cols-2 sm:max-w-md'
                    : 'grid-cols-1 sm:grid-cols-3 sm:max-w-xl'
                } gap-4 w-full`}
              >
                <div className="space-y-2 text-center">
                  <Label className="text-sm font-bold">Jumlah Order</Label>
                  <Input
                    type="number"
                    value={totalQtySelected}
                    disabled
                    className="bg-neutral-50 font-bold text-center text-lg h-12 disabled:opacity-100"
                  />
                </div>
                {!allSelectedAreSupplier && (
                  <div className="space-y-2 text-center">
                    <Label className="text-sm font-bold">Menggunakan Stok (Qty)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={totalQtySelected}
                      value={
                        bulkProduksiData.menggunakan_stok === 0
                          ? ''
                          : bulkProduksiData.menggunakan_stok || ''
                      }
                      onChange={(e) => {
                        const val = Math.min(
                          Math.max(parseInt(e.target.value) || 0, 0),
                          totalQtySelected
                        );
                        setBulkProduksiData((prev) => ({
                          ...prev,
                          menggunakan_stok: val,
                        }));
                      }}
                      className="font-bold text-center text-lg h-12"
                    />
                  </div>
                )}
                <div className="space-y-2 text-center">
                  <Label className="text-sm font-bold">Estimasi Persen (%)</Label>
                  <Input
                    type="text"
                    value={`${bulkEstimatedPersen.toFixed(2)}%`}
                    disabled
                    className={`${
                      allSelectedAreSupplier
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-orange-50 text-orange-700'
                    } font-bold text-center text-lg h-12 disabled:opacity-100`}
                  />
                </div>
              </div>
            </div>

            {/* Stages Form Inputs */}
            {!allSelectedAreSupplier ? (
              <>
                {/* Mesin Section */}
                <div className="space-y-3 pt-4 border-t">
                  <h4 className="font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2">
                    Mesin
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {(
                      [
                        { key: 'cold_press', label: 'Cold Press', mulaiKey: 'tanggal_mulai_cold_press', selesaiKey: 'tanggal_selesai_cold_press' },
                        { key: 'running_saw', label: 'Running Saw', mulaiKey: 'tanggal_mulai_running_saw', selesaiKey: 'tanggal_selesai_running_saw' },
                        { key: 'edging', label: 'Edging', mulaiKey: 'tanggal_mulai_edging', selesaiKey: 'tanggal_selesai_edging' },
                        { key: 'cnc', label: 'CNC', mulaiKey: 'tanggal_mulai_cnc', selesaiKey: 'tanggal_selesai_cnc' },
                      ] as const
                    ).map(({ key, label, mulaiKey, selesaiKey }) => {
                      const isSkipped = bulkSkippedFields[key];
                      const qty = Number(bulkProduksiData[key]) || 0;
                      const tglMulai = bulkProduksiDates[mulaiKey] ? String(bulkProduksiDates[mulaiKey]).slice(0, 10).trim() : '';
                      const tglSelesai = bulkProduksiDates[selesaiKey] ? String(bulkProduksiDates[selesaiKey]).slice(0, 10).trim() : '';

                      const isMissingDates = !isSkipped && qty > 0 && (!tglMulai || !tglSelesai);
                      const isInvalidRange = !isSkipped && qty > 0 && tglMulai && tglSelesai && tglMulai > tglSelesai;
                      const isMissingQty = !isSkipped && qty === 0 && (tglMulai || tglSelesai);

                      return (
                        <div
                          key={key}
                          className={`p-4 rounded-xl border bg-neutral-50/50 space-y-3 shadow-sm transition-colors ${
                            isMissingDates || isInvalidRange
                              ? 'border-red-300 bg-red-50/15'
                              : 'border-neutral-200'
                          }`}
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                            <Label className="font-bold text-sm text-neutral-800">{label}</Label>
                            <Button
                              type="button"
                              variant={isSkipped ? 'default' : 'outline'}
                              size="sm"
                              className={`h-6 px-2 text-xs ${
                                isSkipped ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'
                              }`}
                              onClick={() => toggleBulkSkipField(key)}
                            >
                              {isSkipped ? 'Batalkan' : 'Lewati Proses'}
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-xs font-semibold text-neutral-600">Jumlah</Label>
                              <Input
                                type="number"
                                min={0}
                                max={totalQtySelected}
                                disabled={isSkipped}
                                placeholder="0"
                                value={
                                  isSkipped
                                    ? '-'
                                    : bulkProduksiData[key] === 0
                                    ? ''
                                    : bulkProduksiData[key] || ''
                                }
                                onChange={(e) => {
                                  const val = Math.min(Math.max(parseInt(e.target.value) || 0, 0), totalQtySelected);
                                  setBulkProduksiData((prev) => ({
                                    ...prev,
                                    [key]: val,
                                  }));
                                }}
                                className={`bg-white ${
                                  isSkipped ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                                }`}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold text-neutral-600">Tanggal Mulai</Label>
                                {!isSkipped && qty > 0 && <span className="text-[10px] text-red-500 font-semibold">*Wajib</span>}
                              </div>
                              <Input
                                type="date"
                                disabled={isSkipped}
                                value={
                                  isSkipped
                                    ? ''
                                    : bulkProduksiDates[mulaiKey]
                                    ? String(bulkProduksiDates[mulaiKey]).slice(0, 10)
                                    : ''
                                }
                                onChange={(e) => {
                                  setBulkProduksiDates((prev) => ({
                                    ...prev,
                                    [mulaiKey]: e.target.value || null,
                                  }));
                                }}
                                className={`bg-white text-xs ${
                                  isSkipped
                                    ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                    : !isSkipped && qty > 0 && !tglMulai
                                    ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                    : ''
                                }`}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold text-neutral-600">Tanggal Selesai</Label>
                                {!isSkipped && qty > 0 && <span className="text-[10px] text-red-500 font-semibold">*Wajib</span>}
                              </div>
                              <Input
                                type="date"
                                disabled={isSkipped}
                                value={
                                  isSkipped
                                    ? ''
                                    : bulkProduksiDates[selesaiKey]
                                    ? String(bulkProduksiDates[selesaiKey]).slice(0, 10)
                                    : ''
                                }
                                onChange={(e) => {
                                  setBulkProduksiDates((prev) => ({
                                    ...prev,
                                    [selesaiKey]: e.target.value || null,
                                  }));
                                }}
                                className={`bg-white text-xs ${
                                  isSkipped
                                    ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                    : !isSkipped && qty > 0 && !tglSelesai
                                    ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                    : ''
                                }`}
                              />
                            </div>
                          </div>

                          {isMissingDates && (
                            <p className="text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Tanggal mulai dan tanggal selesai wajib diisi
                            </p>
                          )}
                          {isInvalidRange && (
                            <p className="text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Tanggal mulai tidak boleh melebihi tanggal selesai
                            </p>
                          )}
                          {isMissingQty && (
                            <p className="text-[11px] text-amber-600 font-medium flex items-center gap-1 pt-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Isi jumlah item atau kosongkan tanggal
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Manual Section */}
                <div className="space-y-3 pt-4 border-t">
                  <h4 className="font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2">
                    Manual
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {(
                      [
                        { key: 'tukang_kayu', label: 'Tukang Kayu', mulaiKey: 'tanggal_mulai_tukang_kayu', selesaiKey: 'tanggal_selesai_tukang_kayu' },
                        { key: 'tukang_jok', label: 'Tukang Jok', mulaiKey: 'tanggal_mulai_tukang_jok', selesaiKey: 'tanggal_selesai_tukang_jok' },
                        { key: 'rakit', label: 'Rakit', mulaiKey: 'tanggal_mulai_rakit', selesaiKey: 'tanggal_selesai_rakit' },
                        { key: 'finishing', label: 'Finishing', mulaiKey: 'tanggal_mulai_finishing', selesaiKey: 'tanggal_selesai_finishing' },
                      ] as const
                    ).map(({ key, label, mulaiKey, selesaiKey }) => {
                      const isSkipped = bulkSkippedFields[key];
                      const qty = Number(bulkProduksiData[key]) || 0;
                      const tglMulai = bulkProduksiDates[mulaiKey] ? String(bulkProduksiDates[mulaiKey]).slice(0, 10).trim() : '';
                      const tglSelesai = bulkProduksiDates[selesaiKey] ? String(bulkProduksiDates[selesaiKey]).slice(0, 10).trim() : '';

                      const isMissingDates = !isSkipped && qty > 0 && (!tglMulai || !tglSelesai);
                      const isInvalidRange = !isSkipped && qty > 0 && tglMulai && tglSelesai && tglMulai > tglSelesai;
                      const isMissingQty = !isSkipped && qty === 0 && (tglMulai || tglSelesai);

                      return (
                        <div
                          key={key}
                          className={`p-4 rounded-xl border bg-neutral-50/50 space-y-3 shadow-sm transition-colors ${
                            isMissingDates || isInvalidRange
                              ? 'border-red-300 bg-red-50/15'
                              : 'border-neutral-200'
                          }`}
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                            <Label className="font-bold text-sm text-neutral-800">{label}</Label>
                            <Button
                              type="button"
                              variant={isSkipped ? 'default' : 'outline'}
                              size="sm"
                              className={`h-6 px-2 text-xs ${
                                isSkipped ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'
                              }`}
                              onClick={() => toggleBulkSkipField(key)}
                            >
                              {isSkipped ? 'Batalkan' : 'Lewati Proses'}
                            </Button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-xs font-semibold text-neutral-600">Jumlah</Label>
                              <Input
                                type="number"
                                min={0}
                                max={totalQtySelected}
                                disabled={isSkipped}
                                placeholder="0"
                                value={
                                  isSkipped
                                    ? '-'
                                    : bulkProduksiData[key] === 0
                                    ? ''
                                    : bulkProduksiData[key] || ''
                                }
                                onChange={(e) => {
                                  const val = Math.min(Math.max(parseInt(e.target.value) || 0, 0), totalQtySelected);
                                  setBulkProduksiData((prev) => ({
                                    ...prev,
                                    [key]: val,
                                  }));
                                }}
                                className={`bg-white ${
                                  isSkipped ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                                }`}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold text-neutral-600">Tanggal Mulai</Label>
                                {!isSkipped && qty > 0 && <span className="text-[10px] text-red-500 font-semibold">*Wajib</span>}
                              </div>
                              <Input
                                type="date"
                                disabled={isSkipped}
                                value={
                                  isSkipped
                                    ? ''
                                    : bulkProduksiDates[mulaiKey]
                                    ? String(bulkProduksiDates[mulaiKey]).slice(0, 10)
                                    : ''
                                }
                                onChange={(e) => {
                                  setBulkProduksiDates((prev) => ({
                                    ...prev,
                                    [mulaiKey]: e.target.value || null,
                                  }));
                                }}
                                className={`bg-white text-xs ${
                                  isSkipped
                                    ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                    : !isSkipped && qty > 0 && !tglMulai
                                    ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                    : ''
                                }`}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold text-neutral-600">Tanggal Selesai</Label>
                                {!isSkipped && qty > 0 && <span className="text-[10px] text-red-500 font-semibold">*Wajib</span>}
                              </div>
                              <Input
                                type="date"
                                disabled={isSkipped}
                                value={
                                  isSkipped
                                    ? ''
                                    : bulkProduksiDates[selesaiKey]
                                    ? String(bulkProduksiDates[selesaiKey]).slice(0, 10)
                                    : ''
                                }
                                onChange={(e) => {
                                  setBulkProduksiDates((prev) => ({
                                    ...prev,
                                    [selesaiKey]: e.target.value || null,
                                  }));
                                }}
                                className={`bg-white text-xs ${
                                  isSkipped
                                    ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                    : !isSkipped && qty > 0 && !tglSelesai
                                    ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                    : ''
                                }`}
                              />
                            </div>
                          </div>

                          {isMissingDates && (
                            <p className="text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Tanggal mulai dan tanggal selesai wajib diisi
                            </p>
                          )}
                          {isInvalidRange && (
                            <p className="text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Tanggal mulai tidak boleh melebihi tanggal selesai
                            </p>
                          )}
                          {isMissingQty && (
                            <p className="text-[11px] text-amber-600 font-medium flex items-center gap-1 pt-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              Isi jumlah item atau kosongkan tanggal
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* Supplier Section */
              <div className="space-y-3 pt-4 border-t">
                <h4 className="font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2">
                  Tahapan Supplier
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(
                    [
                      { key: 'barang_dipesan', dateKey: 'tanggal_barang_dipesan', label: 'Barang Dipesan' },
                      { key: 'barang_tersedia', dateKey: 'tanggal_barang_tersedia', label: 'Barang Tersedia' },
                      { key: 'rakit', dateKey: 'tanggal_rakit', label: 'Rakit' },
                      { key: 'packing', dateKey: 'tanggal_packing', label: 'Packing' },
                    ] as const
                  ).map(({ key, dateKey, label }) => {
                    const isSkipped = bulkSkippedFields[key];
                    const qty = Number(bulkSupplierData[key]) || 0;
                    const tgl = bulkSupplierDates[dateKey] ? String(bulkSupplierDates[dateKey]).slice(0, 10).trim() : '';

                    const isMissingDate = !isSkipped && qty > 0 && !tgl;
                    const isMissingQty = !isSkipped && qty === 0 && !!tgl;

                    return (
                      <div
                        key={key}
                        className={`p-4 rounded-xl border bg-neutral-50/50 space-y-3 shadow-sm transition-colors ${
                          isMissingDate
                            ? 'border-red-300 bg-red-50/15'
                            : 'border-neutral-200'
                        }`}
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                          <Label className="font-bold text-sm text-neutral-800">{label}</Label>
                          <Button
                            type="button"
                            variant={isSkipped ? 'default' : 'outline'}
                            size="sm"
                            className={`h-6 px-2 text-xs ${
                              isSkipped ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'
                            }`}
                            onClick={() => toggleBulkSkipField(key)}
                          >
                            {isSkipped ? 'Batalkan' : 'Lewati Proses'}
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold text-neutral-600">Jumlah</Label>
                            <Input
                              type="number"
                              min={0}
                              max={totalQtySelected}
                              disabled={isSkipped}
                              placeholder="0"
                              value={
                                isSkipped
                                  ? '-'
                                  : bulkSupplierData[key] === 0
                                  ? ''
                                  : bulkSupplierData[key] || ''
                              }
                              onChange={(e) => {
                                const val = Math.min(Math.max(parseInt(e.target.value) || 0, 0), totalQtySelected);
                                setBulkSupplierData((prev) => ({
                                  ...prev,
                                  [key]: val,
                                }));
                              }}
                              className={`bg-white ${
                                isSkipped ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                              }`}
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <Label className="text-xs font-semibold text-neutral-600">Tanggal</Label>
                              {!isSkipped && qty > 0 && <span className="text-[10px] text-red-500 font-semibold">*Wajib</span>}
                            </div>
                            <Input
                              type="date"
                              disabled={isSkipped}
                              value={
                                isSkipped
                                  ? ''
                                  : bulkSupplierDates[dateKey]
                                  ? String(bulkSupplierDates[dateKey]).slice(0, 10)
                                  : ''
                              }
                              onChange={(e) => {
                                setBulkSupplierDates((prev) => ({
                                  ...prev,
                                  [dateKey]: e.target.value || null,
                                }));
                              }}
                              className={`bg-white text-xs ${
                                isSkipped
                                  ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100'
                                  : !isSkipped && qty > 0 && !tgl
                                  ? 'border-red-400 focus-visible:ring-red-400 bg-red-50/20'
                                  : ''
                              }`}
                            />
                          </div>
                        </div>

                        {isMissingDate && (
                          <p className="text-[11px] text-red-500 font-medium flex items-center gap-1 pt-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            Tanggal wajib diisi
                          </p>
                        )}
                        {isMissingQty && (
                          <p className="text-[11px] text-amber-600 font-medium flex items-center gap-1 pt-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            Isi jumlah item atau kosongkan tanggal
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="bg-white border-t px-4 sm:px-6 py-3 sm:py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 shrink-0 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-10">
            {allSelectedAreSupplier ? (
              <Button
                variant="outline"
                className="border-red-200 text-red-700 hover:bg-red-50 rounded-full px-5 text-sm"
                onClick={() => bulkCancelSupplierMutation.mutate()}
                disabled={bulkCancelSupplierMutation.isPending}
              >
                {bulkCancelSupplierMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <X className="w-4 h-4 mr-2" />
                )}
                Batalkan sebagai barang supplier
              </Button>
            ) : (
              <Button
                variant="outline"
                className="border-blue-200 text-blue-700 hover:bg-blue-50 rounded-full px-5 text-sm"
                onClick={() => bulkMarkAsSupplierMutation.mutate()}
                disabled={bulkMarkAsSupplierMutation.isPending}
              >
                {bulkMarkAsSupplierMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Truck className="w-4 h-4 mr-2" />
                )}
                Tandai sebagai barang supplier
              </Button>
            )}
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
              {bulkProduksiValidation.isDisabled && bulkProduksiValidation.message && !bulkUpdateProduksiMutation.isPending && (
                <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  <span>{bulkProduksiValidation.message}</span>
                </div>
              )}
              <div className="flex items-center gap-2 sm:gap-4 justify-end">
                <AlertDialogCancel
                  onClick={() => setIsBulkProduksiOpen(false)}
                  className="px-6 rounded-full font-medium"
                >
                  Batal
                </AlertDialogCancel>
                <Button
                  className="bg-orange-600 hover:bg-orange-700 text-white rounded-full px-6 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleBulkUpdateProduksi}
                  disabled={bulkProduksiValidation.isDisabled}
                >
                  {bulkUpdateProduksiMutation.isPending ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  )}
                  Terapkan Progress
                </Button>
              </div>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <ProduksiDocumentationDialog
        projectId={projectId}
        isOpen={isProduksiDocOpen}
        onClose={() => setIsProduksiDocOpen(false)}
        projectName={project?.name}
        clientName={project?.client?.name}
        spkNumber={
          project?.spk_number ||
          (project as any)?.spk?.nomor_spk ||
          undefined
        }
        deadline={project?.deadline}
        currentProgres={project?.progres_produksi ?? 0}
      />
    </div>
  );
}
