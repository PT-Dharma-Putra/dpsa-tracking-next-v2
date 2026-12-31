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
  Check,
  Plus,
  Pencil,
  X,
  Truck,
  Search,
} from 'lucide-react';
import { format } from 'date-fns';

import { PengirimanService } from '@/features/pengiriman/services/pengiriman-service';
import { PengirimanPerSpkFormDialog } from '@/app/dashboard/(internal)/projects-v2/pengiriman/_components/pengiriman-per-spk-form-dialog';

import { Checkbox } from '@/components/ui/checkbox';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

import {
  projectV2Service,
  ProjectItemV2,
  Produksi,
  BarangSupplier,
} from '@/features/projects/services/project-v2-service';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export default function PurchasingDetailPage() {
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

  const spkId = project?.spk?.id;
  const { data: pengirimanPerSpkData } = useQuery({
    queryKey: ['pengiriman-per-spk', spkId],
    queryFn: () =>
      PengirimanService.getPengiriman({ spk_id: spkId, per_page: 100 }),
    enabled: !!spkId,
  });

  const totalQtyOrder = items?.reduce((sum, i) => sum + i.jumlah, 0) || 0;
  const totalQtyMasuk =
    items?.reduce(
      (sum, i) =>
        sum + (i.barang_jadi_masuk?.reduce((s, bj) => s + bj.jumlah, 0) || 0),
      0
    ) || 0;
  const totalQtyKeluar =
    pengirimanPerSpkData?.data.reduce(
      (sum, p) =>
        sum +
        (p.details?.reduce((s, d) => s + Number(d.jumlah_keluar), 0) ?? 0),
      0
    ) ?? 0;
  const totalQtySetting =
    pengirimanPerSpkData?.data.reduce(
      (sum, p) =>
        sum +
        (p.details?.reduce((s, d) => s + Number(d.jumlah_tersetting), 0) ?? 0),
      0
    ) ?? 0;
  const totalQtyBelumSetting = totalQtyKeluar - totalQtySetting;

  // Search State
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isGrouped, setIsGrouped] = React.useState(false);

  const filteredItems = React.useMemo(() => {
    if (!items) return [];
    if (!searchQuery) return items;
    const query = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        item.item.toLowerCase().includes(query) ||
        (item.ruang && item.ruang.toLowerCase().includes(query)) ||
        (item.lantai && item.lantai.toLowerCase().includes(query)) ||
        (item.keterangan && item.keterangan.toLowerCase().includes(query))
    );
  }, [items, searchQuery]);

  const displayItems = React.useMemo(() => {
    if (!isGrouped) return filteredItems;
    
    const grouped = new Map<string, ProjectItemV2 & { groupedItems?: { id: number, jumlah: number }[] }>();
    
    filteredItems.forEach(item => {
      const key = item.item.toLowerCase();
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
  const [bulkPercent, setBulkPercent] = React.useState<number>(0);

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
    setBulkSupplierData(initialSupplierData);
    setBulkSupplierDates(initialSupplierDates);
    setBulkSkippedFields(initialSkippedFields);
    setIsBulkProduksiOpen(true);
  };

  const toggleBulkSkipField = (field: string) => {
    setBulkSkippedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  // Produksi State
  const [isProduksiDialogOpen, setIsProduksiDialogOpen] = React.useState(false);
  const [produksiItem, setProduksiItem] = React.useState<ProjectItemV2 | null>(
    null
  );
  const [produksiData, setProduksiData] = React.useState<Partial<Produksi>>({});
  const [skippedFields, setSkippedFields] = React.useState<Record<string, boolean>>({});
  const [isProgressCollapsed, setIsProgressCollapsed] = React.useState(false);
  const [isSphCollapsed, setIsSphCollapsed] = React.useState(false);
  const [isBjCollapsed, setIsBjCollapsed] = React.useState(false);
  const [isShipCollapsed, setIsShipCollapsed] = React.useState(false);
  const [isKeluarCollapsed, setIsKeluarCollapsed] = React.useState(false);
  const [isBelumSettingCollapsed, setIsBelumSettingCollapsed] = React.useState(false);
  const [isSettingCollapsed, setIsSettingCollapsed] = React.useState(false);

  // Pengiriman State
  const [isPengirimanPerSpkDialogOpen, setIsPengirimanPerSpkDialogOpen] = React.useState(false);
  const [editingPengirimanPerSpk, setEditingPengirimanPerSpk] = React.useState<any>(null);
  const [suratJalanDialogOpen, setSuratJalanDialogOpen] = React.useState(false);
  const [suratJalanPengirimanId, setSuratJalanPengirimanId] = React.useState<number | null>(null);
  const [suratJalanFile, setSuratJalanFile] = React.useState<File | null>(null);
  const [setrimDialogOpen, setSetrimDialogOpen] = React.useState(false);
  const [setrimPengirimanId, setSetrimPengirimanId] = React.useState<number | null>(null);
  const [setrimFile, setSetrimFile] = React.useState<File | null>(null);

  // Preview Dialogs for SJ & Setrim
  const [previewSjDialogOpen, setPreviewSjDialogOpen] = React.useState(false);
  const [previewSjUrl, setPreviewSjUrl] = React.useState<string | null>(null);
  const [previewSjPengirimanId, setPreviewSjPengirimanId] = React.useState<number | null>(null);
  const [previewSetrimDialogOpen, setPreviewSetrimDialogOpen] = React.useState(false);
  const [previewSetrimUrl, setPreviewSetrimUrl] = React.useState<string | null>(null);
  const [previewSetrimPengirimanId, setPreviewSetrimPengirimanId] = React.useState<number | null>(null);

  const updateSuratJalanMutation = useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) =>
      PengirimanService.updateSuratJalan(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['pengiriman-per-spk', spkId],
      });
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      toast.success('Surat jalan berhasil disimpan');
      setSuratJalanDialogOpen(false);
      setSuratJalanFile(null);
    },
    onError: () => {
      toast.error('Gagal mengupload surat jalan');
    },
  });

  const updateSetrimMutation = useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) =>
      PengirimanService.updateSetrim(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pengiriman'] });
      queryClient.invalidateQueries({
        queryKey: ['pengiriman-per-spk', spkId],
      });
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      toast.success('Setrim berhasil disimpan');
      setSetrimDialogOpen(false);
      setSetrimFile(null);
    },
    onError: () => {
      toast.error('Gagal mengupload setrim');
    },
  });
  
  // QC View State
  const [isQcViewOpen, setIsQcViewOpen] = React.useState(false);
  const [qcViewItem, setQcViewItem] = React.useState<ProjectItemV2 | null>(null);

  const openQcView = (item: ProjectItemV2) => {
    setQcViewItem(item);
    setIsQcViewOpen(true);
  };

  // Barang Jadi Masuk State
  const [isBjDialogOpen, setIsBjDialogOpen] = React.useState(false);
  const [bjItem, setBjItem] = React.useState<ProjectItemV2 | null>(null);
  const [bjTanggal, setBjTanggal] = React.useState<string>(
    format(new Date(), 'yyyy-MM-dd')
  );
  const [bjJumlah, setBjJumlah] = React.useState<number>(0);
  const [isBjDirectDelivery, setIsBjDirectDelivery] = React.useState(false);
  const [bjKeterangan, setBjKeterangan] = React.useState('');

  const updateBjMutation = useMutation({
    mutationFn: (payload: {
      tanggal: string;
      jumlah: number;
      is_direct_delivery?: boolean;
      keterangan?: string | null;
    }) => projectV2Service.updateBarangJadiMasuk(bjItem!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['project-v2-items', projectId],
      });
      queryClient.invalidateQueries({ queryKey: ['projects-v2', projectId] });
      toast.success('Barang Masuk recorded');
      setIsBjDialogOpen(false);
      setBjJumlah(0);
      setIsBjDirectDelivery(false);
      setBjKeterangan('');
    },
    onError: () => {
      toast.error('Failed to record Barang Masuk');
    },
  });

  const handleBjUpdate = () => {
    if (!bjItem) return;

    const currentTotal =
      bjItem.barang_jadi_masuk?.reduce((sum, bj) => sum + Number(bj.jumlah), 0) || 0;
    if (currentTotal + bjJumlah > bjItem.jumlah) {
      toast.error(
        `Total barang (${
          currentTotal + bjJumlah
        }) tidak boleh melebihi jumlah order (${bjItem.jumlah})`
      );
      return;
    }

    updateBjMutation.mutate({
      tanggal: isBjDirectDelivery ? format(new Date(), 'yyyy-MM-dd') : bjTanggal,
      jumlah: bjJumlah,
      is_direct_delivery: isBjDirectDelivery,
      keterangan: bjKeterangan,
    });
  };

  const openBjDialog = (item: ProjectItemV2) => {
    setBjItem(item);
    setBjJumlah(0);
    setIsBjDirectDelivery(false);
    setBjKeterangan('');
    setIsBjDialogOpen(true);
  };

  // Packing View State (View Only)
  const [isPackingViewOpen, setIsPackingViewOpen] = React.useState(false);
  const [packingViewItem, setPackingViewItem] = React.useState<ProjectItemV2 | null>(null);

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

  const handleProduksiUpdate = () => {
    if (!produksiItem) return;
    const skippedList = Object.keys(skippedFields).filter((k) => skippedFields[k]);
    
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

    updateProduksiMutation.mutate({ items: updates.map(u => ({ id: u.id, data: u.data })) });
  };

  // Supplier Confirm State
  const [isSupplierConfirmOpen, setIsSupplierConfirmOpen] = React.useState(false);
  const [supplierConfirmItem, setSupplierConfirmItem] = React.useState<ProjectItemV2 | null>(null);

  const markAsSupplierMutation = useMutation({
    mutationFn: (itemId: number) => projectV2Service.markAsSupplier(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-v2-items', projectId] });
      setIsSupplierConfirmOpen(false);
      setIsProduksiDialogOpen(false);
      if (supplierConfirmItem) openBarangSupplierDialog(supplierConfirmItem);
    },
    onError: () => {
      toast.error('Gagal menandai sebagai barang supplier');
    },
  });

  // Barang Supplier State
  const [isBarangSupplierDialogOpen, setIsBarangSupplierDialogOpen] = React.useState(false);
  const [barangSupplierItem, setBarangSupplierItem] = React.useState<ProjectItemV2 | null>(null);
  const [barangSupplierData, setBarangSupplierData] = React.useState<Partial<BarangSupplier>>({});
  const [bsSkippedFields, setBsSkippedFields] = React.useState<Record<string, boolean>>({});

  const toggleBsSkipField = (field: string) => {
    setBsSkippedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const updateBarangSupplierMutation = useMutation({
    mutationFn: (payload: Partial<BarangSupplier>) =>
      projectV2Service.updateBarangSupplier(barangSupplierItem!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-v2-items', projectId] });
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
      saved.reduce<Record<string, boolean>>((acc, f) => { acc[f] = true; return acc; }, {})
    );
    setIsProduksiDialogOpen(false);
    setIsBarangSupplierDialogOpen(true);
  };

  const handleBarangSupplierUpdate = () => {
    if (!barangSupplierItem) return;
    const skippedList = Object.keys(bsSkippedFields).filter((k) => bsSkippedFields[k]);
    updateBarangSupplierMutation.mutate({ ...barangSupplierData, skipped_fields: skippedList });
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
        running_saw: 0,
        edging: 0,
        cnc: 0,
        tukang_kayu: 0,
        tukang_jok: 0,
        finishing: 0,
        rakit: 0,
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

    const allFields = ['barang_dipesan', 'barang_tersedia', 'rakit', 'packing'] as const;
    const activeFields = allFields.filter((f) => !bsSkippedFields[f]);
    const order = Number(barangSupplierData.jumlah_order) || 1;
    const totalSum = activeFields.reduce((sum, f) => sum + Number(barangSupplierData[f] || 0), 0);
    const calculated = activeFields.length === 0
      ? 0
      : Math.min(Number(((totalSum * 100) / (activeFields.length * order)).toFixed(2)), 100);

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
      isCompleted: !!(project.order_produksi && project.order_produksi.length > 0),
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

  const latestOrderProduksi = project.order_produksi && project.order_produksi.length > 0 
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
              <p className='text-xs text-muted-foreground'>Produksi View - Project Items Management</p>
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

      {/* Summary Cards Grid */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7 gap-4 w-full'>
        {/* 1. SPH & SPK */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            !!project.spk?.file || !!project.spk?.spk_signed_file
              ? 'border-purple-200 bg-white ring-1 ring-purple-100'
              : 'border-neutral-200 bg-white'
          }`}
        >
          {project.sph?.file &&
            (project.spk?.file || project.spk?.spk_signed_file) && (
              <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
                <Check className='h-3 w-3 text-white' strokeWidth={3} />
              </div>
            )}
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() => setIsSphCollapsed(!isSphCollapsed)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  !!project.spk?.file || !!project.spk?.spk_signed_file
                    ? 'bg-purple-100 text-purple-600'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                1
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  SPH & SPK
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Documents
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isSphCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isSphCollapsed && (
            <CardContent className='pt-0 space-y-2.5'>
              <div className='grid grid-cols-2 gap-2 border-t border-neutral-100 pt-2.5'>
                {/* SPH Block */}
                <div className='flex items-center justify-between bg-neutral-50/50 p-1.5 rounded border border-neutral-100 min-w-0'>
                  <div className='flex flex-col gap-0.5 min-w-0 flex-1 mr-1'>
                    <span className='text-[9px] text-neutral-400 font-bold uppercase tracking-wider leading-none'>
                      Nomor SPH
                    </span>
                    <span
                      className={`text-[10px] font-extrabold truncate ${
                        project.sph?.nomor_sph
                          ? 'text-emerald-600'
                          : 'text-red-500'
                      }`}
                      title={project.sph?.nomor_sph || undefined}
                    >
                      {project.sph?.nomor_sph || '-'}
                    </span>
                  </div>
                  {(() => {
                    const sphFile = project.sph?.file;
                    if (!sphFile) return null;
                    return (
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-6 w-6 text-blue-600 hover:bg-blue-100 shrink-0'
                        asChild
                        title='Lihat SPH'
                      >
                        <a
                          href={
                            sphFile.startsWith('http')
                              ? sphFile
                              : `${(
                                  process.env.NEXT_PUBLIC_API_URL ||
                                  'http://localhost:8000'
                                ).replace('/api', '')}/storage/${sphFile}`
                          }
                          target='_blank'
                          rel='noopener noreferrer'
                        >
                          <Eye className='h-3.5 w-3.5' />
                        </a>
                      </Button>
                    );
                  })()}
                </div>

                {/* SPK Block */}
                <div className='flex items-center justify-between bg-neutral-50/50 p-1.5 rounded border border-neutral-100 min-w-0'>
                  <div className='flex flex-col gap-0.5 min-w-0 flex-1 mr-1'>
                    <span className='text-[9px] text-neutral-400 font-bold uppercase tracking-wider leading-none'>
                      Nomor SPK
                    </span>
                    <span
                      className={`text-[10px] font-extrabold truncate ${
                        project.spk?.nomor_spk
                          ? 'text-emerald-600'
                          : 'text-red-500'
                      }`}
                      title={project.spk?.nomor_spk || undefined}
                    >
                      {project.spk?.nomor_spk || '-'}
                    </span>
                  </div>
                  {(() => {
                    const spkFile =
                      project.spk?.spk_signed_file || project.spk?.file;
                    if (!spkFile) return null;
                    return (
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-6 w-6 text-blue-600 hover:bg-blue-100 shrink-0'
                        asChild
                        title='Lihat SPK'
                      >
                        <a
                          href={
                            spkFile.startsWith('http')
                              ? spkFile
                              : `${(
                                  process.env.NEXT_PUBLIC_API_URL ||
                                  'http://localhost:8000'
                                ).replace('/api', '')}/storage/${spkFile}`
                          }
                          target='_blank'
                          rel='noopener noreferrer'
                        >
                          <Eye className='h-3.5 w-3.5' />
                        </a>
                      </Button>
                    );
                  })()}
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 2. Progress Produksi */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            (project.progres_produksi || 0) >= 100
              ? 'border-emerald-200 bg-white ring-1 ring-emerald-100'
              : 'border-blue-200 bg-white ring-1 ring-blue-100'
          }`}
        >
          {(project.progres_produksi || 0) >= 100 && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <Check className='h-3 w-3 text-white' strokeWidth={3} />
            </div>
          )}
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() => setIsProgressCollapsed((v) => !v)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  (project.progres_produksi || 0) >= 100
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-blue-100 text-blue-600'
                }`}
              >
                2
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  Progress Produksi
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Production Progress
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isProgressCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isProgressCollapsed && (
            <CardContent className='pt-0 space-y-4'>
              <div className='space-y-1.5 border-t border-neutral-100 pt-2.5'>
                <div className='flex justify-between items-center'>
                  <p className='text-[10px] font-bold text-neutral-500 uppercase tracking-wider'>
                    Persentase per SPK
                  </p>
                  <p className='text-[10px] font-bold text-blue-600'>
                    {Number(project.progres_produksi || 0).toFixed(2)}%
                  </p>
                </div>
                <div className='h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden'>
                  <div
                    className='h-full bg-blue-600 transition-all duration-500'
                    style={{ width: `${project.progres_produksi || 0}%` }}
                  />
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 3. Gudang Barang Jadi */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            totalQtyMasuk >= totalQtyOrder && totalQtyOrder > 0
              ? 'border-emerald-200 bg-white ring-1 ring-emerald-100'
              : 'border-neutral-200 bg-white'
          }`}
        >
          {totalQtyMasuk >= totalQtyOrder && totalQtyOrder > 0 && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <Check className='h-3 w-3 text-white' strokeWidth={3} />
            </div>
          )}
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() => setIsBjCollapsed(!isBjCollapsed)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  totalQtyMasuk > 0
                    ? totalQtyMasuk >= totalQtyOrder
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-blue-100 text-blue-600'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                3
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  Gudang Barang Jadi
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Finished Goods
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isBjCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isBjCollapsed && (
            <CardContent className='pt-0 space-y-4'>
              <div className='space-y-1.5 border-t border-neutral-100 pt-2.5'>
                <div className='flex justify-between items-center'>
                  <p className='text-[10px] font-bold text-neutral-500 uppercase tracking-wider'>
                    Barang Masuk
                  </p>
                  <p
                    className={`text-[10px] font-bold ${
                      totalQtyMasuk >= totalQtyOrder
                        ? 'text-emerald-600'
                        : 'text-blue-600'
                    }`}
                  >
                    {Math.round(
                      totalQtyOrder ? (totalQtyMasuk / totalQtyOrder) * 100 : 0
                    )}
                    %
                  </p>
                </div>
                <div className='h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden'>
                  <div
                    className={`h-full transition-all duration-500 ${
                      totalQtyMasuk >= totalQtyOrder
                        ? 'bg-emerald-600'
                        : 'bg-blue-600'
                    }`}
                    style={{
                      width: `${
                        totalQtyOrder
                          ? (totalQtyMasuk / totalQtyOrder) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className='text-[10px] font-bold text-neutral-600'>
                  {totalQtyMasuk} / {totalQtyOrder} Items
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 4. Pengiriman */}
        <Card className='border border-neutral-200/60 shadow-sm bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md'>
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() => setIsShipCollapsed(!isShipCollapsed)}
            >
              <div className='h-8 w-8 rounded-full flex items-center justify-center font-bold bg-neutral-100 text-neutral-500 shrink-0'>
                4
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  Pengiriman
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Logistics
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isShipCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isShipCollapsed && (
            <CardContent className='pt-0'>
              <div className='border-t border-neutral-100 pt-2.5 space-y-2'>
                <Button
                  variant='outline'
                  size='sm'
                  className='h-7 w-full text-[10px] border-violet-200 text-violet-600 hover:bg-violet-50 gap-1.5 bg-violet-50/30 font-bold'
                  onClick={() => {
                    setEditingPengirimanPerSpk(null);
                    setIsPengirimanPerSpkDialogOpen(true);
                  }}
                >
                  <Plus className='h-3 w-3' />
                  Tambah Pengiriman per SPK
                </Button>

                {/* List pengiriman per SPK */}
                {pengirimanPerSpkData &&
                  pengirimanPerSpkData.data.length > 0 && (
                    <div className='space-y-1.5 pt-1 border-t border-neutral-100 max-h-[180px] overflow-y-auto pr-1'>
                      {[...pengirimanPerSpkData.data]
                        .sort(
                          (a, b) =>
                            new Date(a.tanggal).getTime() -
                            new Date(b.tanggal).getTime()
                        )
                        .map((p) => {
                          const totalKeluar =
                            p.details?.reduce(
                              (s, d) => s + Number(d.jumlah_keluar),
                              0
                            ) ?? 0;
                          const totalTersetting =
                            p.details?.reduce(
                              (s, d) => s + Number(d.jumlah_tersetting),
                              0
                            ) ?? 0;
                          return (
                            <div
                              key={p.id}
                              className='p-2 rounded-md bg-violet-50/60 border border-violet-100 space-y-1'
                            >
                              <div className='flex items-center justify-between gap-1'>
                                <span className='text-[10px] font-bold text-violet-800 truncate'>
                                  {format(new Date(p.tanggal), 'dd MMM yyyy')}
                                </span>
                              </div>
                              <div className='flex items-center gap-2 text-[9px] text-neutral-600 font-medium'>
                                {p.supir && (
                                  <span className='truncate'>
                                    Supir: {p.supir}
                                  </span>
                                )}
                              </div>
                              <div className='flex items-center gap-2 flex-wrap'>
                                {totalKeluar > 0 && (
                                  <span className='text-[9px] font-bold bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded'>
                                    Keluar: {totalKeluar}
                                  </span>
                                )}
                                {p.surat_jalan ? (
                                  <button
                                    onClick={() => {
                                      setPreviewSjUrl(
                                        `${(
                                          process.env.NEXT_PUBLIC_API_URL ||
                                          'http://localhost:8000'
                                        ).replace('/api', '')}/storage/${
                                          p.surat_jalan
                                        }`
                                      );
                                      setPreviewSjPengirimanId(p.id);
                                      setPreviewSjDialogOpen(true);
                                    }}
                                    className='text-[9px] font-semibold text-neutral-600 bg-neutral-100 px-1.5 py-0.5 rounded hover:bg-neutral-200 flex items-center gap-0.5'
                                  >
                                    <Eye className='h-2.5 w-2.5' /> Lihat SJ
                                  </button>
                                ) : (
                                  <button
                                    className='text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded hover:bg-amber-100 transition-colors'
                                    onClick={() => {
                                      setSuratJalanPengirimanId(p.id);
                                      setSuratJalanFile(null);
                                      setSuratJalanDialogOpen(true);
                                    }}
                                  >
                                    + Surat Jalan
                                  </button>
                                )}
                                {p.setrim ? (
                                  <button
                                    onClick={() => {
                                      setPreviewSetrimUrl(
                                        `${(
                                          process.env.NEXT_PUBLIC_API_URL ||
                                          'http://localhost:8000'
                                        ).replace('/api', '')}/storage/${
                                          p.setrim
                                        }`
                                      );
                                      setPreviewSetrimPengirimanId(p.id);
                                      setPreviewSetrimDialogOpen(true);
                                    }}
                                    className='text-[9px] font-semibold text-neutral-600 bg-neutral-100 px-1.5 py-0.5 rounded hover:bg-neutral-200 flex items-center gap-0.5'
                                  >
                                    <Eye className='h-2.5 w-2.5' /> Lihat Setrim
                                  </button>
                                ) : (
                                  <button
                                    className='text-[9px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded hover:bg-blue-100 transition-colors'
                                    onClick={() => {
                                      setSetrimPengirimanId(p.id);
                                      setSetrimFile(null);
                                      setSetrimDialogOpen(true);
                                    }}
                                  >
                                    + Setrim
                                  </button>
                                )}
                                {totalTersetting > 0 && (
                                  <span className='text-[9px] font-bold bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded'>
                                    Setting: {totalTersetting}
                                  </span>
                                )}
                                <button
                                  className='text-[9px] font-bold text-neutral-500 bg-neutral-50 border border-neutral-200 px-1.5 py-0.5 rounded hover:bg-neutral-100 transition-colors flex items-center gap-0.5 ml-auto'
                                  onClick={() => {
                                    setEditingPengirimanPerSpk(p);
                                    setIsPengirimanPerSpkDialogOpen(true);
                                  }}
                                >
                                  <Pencil className='h-2.5 w-2.5' /> Edit
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
              </div>
            </CardContent>
          )}
        </Card>

        {/* 5. Barang Terkirim */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            totalQtyKeluar >= totalQtyOrder && totalQtyOrder > 0
              ? 'border-emerald-200 bg-white ring-1 ring-emerald-100'
              : 'border-neutral-200 bg-white'
          }`}
        >
          {totalQtyKeluar >= totalQtyOrder && totalQtyOrder > 0 && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <Check className='h-3 w-3 text-white' strokeWidth={3} />
            </div>
          )}
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() => setIsKeluarCollapsed(!isKeluarCollapsed)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  totalQtyKeluar > 0
                    ? totalQtyKeluar >= totalQtyOrder
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-blue-100 text-blue-600'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                5
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  Barang Terkirim
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Delivered Items
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isKeluarCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isKeluarCollapsed && (
            <CardContent className='pt-0'>
              <div className='space-y-2 border-t border-neutral-100 pt-2.5'>
                <div className='flex justify-between items-center'>
                  <p className='text-[10px] font-bold text-neutral-500 uppercase tracking-wider'>
                    Terkirim
                  </p>
                  <p
                    className={`text-[10px] font-bold ${
                      totalQtyKeluar >= totalQtyOrder
                        ? 'text-emerald-600'
                        : 'text-blue-600'
                    }`}
                  >
                    {Math.round(
                      totalQtyOrder ? (totalQtyKeluar / totalQtyOrder) * 100 : 0
                    )}
                    %
                  </p>
                </div>
                <div className='h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden'>
                  <div
                    className={`h-full transition-all duration-500 ${
                      totalQtyKeluar >= totalQtyOrder
                        ? 'bg-emerald-600'
                        : 'bg-blue-600'
                    }`}
                    style={{
                      width: `${
                        totalQtyOrder
                          ? (totalQtyKeluar / totalQtyOrder) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className='text-[10px] font-bold text-neutral-600'>
                  {totalQtyKeluar} / {totalQtyOrder} Items
                </p>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 6. Barang Terkirim Belum Tersetting */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            totalQtyBelumSetting > 0
              ? 'border-amber-200 bg-white ring-1 ring-amber-100'
              : 'border-neutral-200 bg-white'
          }`}
        >
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() =>
                setIsBelumSettingCollapsed(!isBelumSettingCollapsed)
              }
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  totalQtyBelumSetting > 0
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                6
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  Belum Tersetting
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Pending Installation
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isBelumSettingCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isBelumSettingCollapsed && (
            <CardContent className='pt-0'>
              <div className='space-y-2 border-t border-neutral-100 pt-2.5'>
                <div className='flex justify-between items-center'>
                  <p className='text-[10px] font-bold text-neutral-500 uppercase tracking-wider'>
                    Outstanding
                  </p>
                  <p className='text-[10px] font-bold text-amber-600'>
                    {totalQtyBelumSetting} Items
                  </p>
                </div>
                <div className='h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden'>
                  <div
                    className='h-full bg-amber-500 transition-all duration-500'
                    style={{
                      width: `${
                        totalQtyKeluar
                          ? (totalQtyBelumSetting / totalQtyKeluar) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 7. Barang Sudah Tersetting */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
            totalQtySetting >= totalQtyOrder && totalQtyOrder > 0
              ? 'border-emerald-200 bg-white ring-1 ring-emerald-100'
              : 'border-neutral-200 bg-white'
          }`}
        >
          {totalQtySetting >= totalQtyOrder && totalQtyOrder > 0 && (
            <div className='absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300'>
              <Check className='h-3 w-3 text-white' strokeWidth={3} />
            </div>
          )}
          <CardHeader className='pb-2 flex flex-row items-center justify-between gap-3 min-w-0'>
            <button
              className='flex items-center gap-3 flex-1 text-left min-w-0'
              onClick={() => setIsSettingCollapsed(!isSettingCollapsed)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  totalQtySetting > 0
                    ? totalQtySetting >= totalQtyOrder
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-blue-100 text-blue-600'
                    : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                7
              </div>
              <div className='flex-1 min-w-0'>
                <CardTitle className='text-sm text-neutral-800 font-bold leading-snug break-words whitespace-normal'>
                  Barang Tersetting
                </CardTitle>
                <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold leading-tight break-words whitespace-normal mt-0.5'>
                  Installed Items
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 shrink-0 transition-transform duration-200 ${
                  isSettingCollapsed ? '-rotate-90' : ''
                }`}
              />
            </button>
          </CardHeader>
          {!isSettingCollapsed && (
            <CardContent className='pt-0'>
              <div className='space-y-2 border-t border-neutral-100 pt-2.5'>
                <div className='flex justify-between items-center'>
                  <p className='text-[10px] font-bold text-neutral-500 uppercase tracking-wider'>
                    Tersetting
                  </p>
                  <p
                    className={`text-[10px] font-bold ${
                      totalQtySetting >= totalQtyOrder
                        ? 'text-emerald-600'
                        : 'text-blue-600'
                    }`}
                  >
                    {Math.round(
                      totalQtyOrder
                        ? (totalQtySetting / totalQtyOrder) * 100
                        : 0
                    )}
                    %
                  </p>
                </div>
                <div className='h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden'>
                  <div
                    className={`h-full transition-all duration-500 ${
                      totalQtySetting >= totalQtyOrder
                        ? 'bg-emerald-600'
                        : 'bg-blue-600'
                    }`}
                    style={{
                      width: `${
                        totalQtyOrder
                          ? (totalQtySetting / totalQtyOrder) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <p className='text-[10px] font-bold text-neutral-600'>
                  {totalQtySetting} / {totalQtyOrder} Items
                </p>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Items Table Section */}
      <div className='space-y-4 pt-4 border-t'>
        <div className='flex justify-between items-center'>
          <h2 className='text-xl font-bold flex items-center gap-2'>
            <ListChecks className='h-5 w-5 text-neutral-400' />
            Project Items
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
                  className='h-9 bg-white shadow-sm border-orange-200 text-orange-700 hover:bg-orange-50 font-medium'
                >
                  <BarChart3 className='w-4 h-4 mr-2' />
                  Set Persentase Produksi Massal
                </Button>
              </div>
            )}
            <Button
              variant={isGrouped ? 'default' : 'outline'}
              onClick={() => {
                setIsGrouped(!isGrouped);
                setSelectedItemIds([]);
              }}
              className='shadow-sm'
            >
              <Package className='w-4 h-4 mr-2' />
              Kelompokkan Item
            </Button>
            <div className='relative w-64'>
              <Search className='absolute left-2.5 top-2.5 h-4 w-4 text-neutral-500' />
              <Input
                placeholder='Cari item, ruang, atau lantai...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='pl-9 bg-white shadow-sm'
              />
            </div>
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
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>Lantai | Ruang</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>Nama Item</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>Dimensi</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>Volume</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>Qty</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>Satuan</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>GK Custom</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>PO Divisi</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>
                    <div className='flex flex-col gap-0.5 align-center'>
                      <span className='text-[12px] font-bold text-neutral-800'>PROGRESS</span>
                      <span className='text-[12px] font-bold text-neutral-800'>SUPPLIER</span>
                    </div>
                </TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>
                    <div className='flex flex-col gap-0.5 align-center'>
                      <span className='text-[12px] font-bold text-neutral-800'>GUDANG</span>
                      <span className='text-[12px] font-bold text-neutral-800'>B. JADI</span>
                    </div>
                </TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>TERKIRIM</TableHead>
                <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>B TERSETTING</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingItems ? (
                <TableRow>
                  <TableCell
                    colSpan={15}
                    className='h-32 text-center text-muted-foreground'
                  >
                    <Loader2 className='h-6 w-6 animate-spin mx-auto' />
                  </TableCell>
                </TableRow>
              ) : displayItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={15}
                    className='h-32 text-center text-muted-foreground'
                  >
                    No items found.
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
                    
                    <TableCell>
                      <div className='flex flex-col gap-0.5'>
                        <span className='text-xs font-bold text-neutral-800'>{item.lantai || '-'}</span>
                        <span className='text-[12px] text-muted-foreground truncate max-w-[120px]' title={item.ruang}>{item.ruang || '-'}</span>
                      </div>
                    </TableCell>
                    
                     <TableCell>
                      {item.keterangan ? (
                        <TooltipProvider delayDuration={200}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className='flex flex-col gap-0.5'>
                                <span className='text-sm font-bold text-neutral-900 group-hover:text-blue-600 transition-colors'>{item.item}</span>
                                  <span className='text-sm text-muted-foreground truncate max-w-[200px]'>{item.keterangan || '-'}</span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-[300px] break-words">
                              <p className="text-xs">{item.keterangan}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <div className='flex flex-col gap-0.5'>
                          <span className='text-xs font-bold text-neutral-900 group-hover:text-blue-600 transition-colors'>{item.item}</span>
                        </div>
                      )}
                    </TableCell>

                    <TableCell className='text-xs text-muted-foreground'>
                      {item.panjang || '-'}x{item.lebar || '-'}x
                      {item.tinggi || '-'}
                    </TableCell>

                    <TableCell className='font-bold text-blue-600 text-xs'>
                      {item.volume || '-'}
                    </TableCell>
                    <TableCell className='font-bold'>{item.jumlah}</TableCell>
                    <TableCell className='text-[10px] text-muted-foreground'>
                      {item.satuan}
                    </TableCell>

                    <TableCell>
                      {item.gambar_kerja?.file ? (
                        <div className='flex items-center gap-2'>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='h-6 w-6 text-blue-600 hover:bg-blue-50'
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
                          className='cursor-pointer p-1 rounded transition-colors flex flex-col gap-0.5'
                          onClick={() => openBjDialog(item)}
                        >
                          {item.barang_jadi_masuk &&
                          item.barang_jadi_masuk.length > 0 ? (
                            (() => {
                              const totalMasuk = item.barang_jadi_masuk.reduce(
                                (sum, bj) => sum + Number(bj.jumlah),
                                0
                              );
                              const hasDirect = item.barang_jadi_masuk.some(
                                (bj) => bj.is_direct_delivery
                              );
                              return (
                                <Badge
                                  className={`${
                                    hasDirect
                                      ? 'bg-emerald-600 hover:bg-emerald-700'
                                      : 'bg-blue-600 hover:bg-blue-700'
                                  } text-white border-none font-bold text-[10px] h-5 px-1.5 shadow-sm w-fit flex items-center gap-1`}
                                  title={hasDirect ? 'Terdapat barang langsung kirim / bypass gudang' : 'Barang masuk gudang'}
                                >
                                  {hasDirect && <Truck className='h-3 w-3' />}
                                  {totalMasuk} / {item.jumlah}
                                  {hasDirect && (
                                    <span className='text-[9px] font-normal opacity-90'>(Direct)</span>
                                  )}
                                </Badge>
                              );
                            })()
                          ) : (
                            <span className='inline-flex items-center justify-center rounded border border-neutral-300 bg-white text-[10px] font-semibold text-neutral-600 hover:text-blue-600 hover:border-blue-300 hover:bg-neutral-50 px-2 py-0.5 h-5 shadow-xs transition-colors w-fit'>
                              Record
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
        <AlertDialogContent className="mb-4 flex h-[90dvh] sm:h-[calc(70vh-2rem)] w-[95vw] sm:min-w-[calc(70vw-2rem)] sm:max-w-[calc(70vw-2rem)] flex-col justify-between gap-0 p-0">
          {/* Header */}
          <div className="bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0 shadow-sm z-10">
            <div>
              <AlertDialogTitle className="flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-neutral-800">
                <BarChart3 className="h-6 w-6 text-orange-500" />
                Update Progress Produksi
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-neutral-500 mt-1">
                Input jumlah item yang telah selesai di setiap tahapan untuk:{' '}
                <strong>{produksiItem?.item}</strong>
              </AlertDialogDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsProduksiDialogOpen(false)}
              className="rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 shrink-0 h-10 w-10"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
            {/* Jumlah Order - Top Center */}
            <div className="flex justify-center">
              <div className="w-1/2 sm:w-1/3 space-y-2 text-center">
                <Label className="text-sm font-bold">Jumlah Order</Label>
                <Input
                  type="number"
                  value={produksiData.jumlah_order || 0}
                  onChange={(e) =>
                    setProduksiData({
                      ...produksiData,
                      jumlah_order: parseInt(e.target.value),
                    })
                  }
                  disabled
                  className="bg-neutral-50 font-bold text-center text-lg h-12"
                />
              </div>
            </div>

            {/* Mesin Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2">
                Mesin
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Cold Press</Label>
                    <Button
                      type="button"
                      variant={skippedFields.cold_press ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.cold_press ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('cold_press')}
                    >
                      {skippedFields.cold_press ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.cold_press}
                    value={skippedFields.cold_press ? '-' : produksiData.cold_press === 0 ? '' : produksiData.cold_press || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        cold_press: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.cold_press ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Running Saw</Label>
                    <Button
                      type="button"
                      variant={skippedFields.running_saw ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.running_saw ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('running_saw')}
                    >
                      {skippedFields.running_saw ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.running_saw}
                    value={skippedFields.running_saw ? '-' : produksiData.running_saw === 0 ? '' : produksiData.running_saw || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        running_saw: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.running_saw ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Edging</Label>
                    <Button
                      type="button"
                      variant={skippedFields.edging ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.edging ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('edging')}
                    >
                      {skippedFields.edging ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.edging}
                    value={skippedFields.edging ? '-' : produksiData.edging === 0 ? '' : produksiData.edging || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        edging: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.edging ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>CNC</Label>
                    <Button
                      type="button"
                      variant={skippedFields.cnc ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.cnc ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('cnc')}
                    >
                      {skippedFields.cnc ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.cnc}
                    value={skippedFields.cnc ? '-' : produksiData.cnc === 0 ? '' : produksiData.cnc || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        cnc: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.cnc ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
              </div>
            </div>

            {/* Manual Section */}
            <div className="space-y-3">
              <h4 className="font-semibold text-sm text-neutral-500 uppercase tracking-wider border-b pb-2">
                Manual
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Tukang Kayu</Label>
                    <Button
                      type="button"
                      variant={skippedFields.tukang_kayu ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.tukang_kayu ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('tukang_kayu')}
                    >
                      {skippedFields.tukang_kayu ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.tukang_kayu}
                    value={skippedFields.tukang_kayu ? '-' : produksiData.tukang_kayu === 0 ? '' : produksiData.tukang_kayu || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        tukang_kayu: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.tukang_kayu ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Tukang Jok</Label>
                    <Button
                      type="button"
                      variant={skippedFields.tukang_jok ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.tukang_jok ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('tukang_jok')}
                    >
                      {skippedFields.tukang_jok ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.tukang_jok}
                    value={skippedFields.tukang_jok ? '-' : produksiData.tukang_jok === 0 ? '' : produksiData.tukang_jok || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        tukang_jok: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.tukang_jok ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Rakit</Label>
                    <Button
                      type="button"
                      variant={skippedFields.rakit ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.rakit ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('rakit')}
                    >
                      {skippedFields.rakit ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.rakit}
                    value={skippedFields.rakit ? '-' : produksiData.rakit === 0 ? '' : produksiData.rakit || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        rakit: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.rakit ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Finishing</Label>
                    <Button
                      type="button"
                      variant={skippedFields.finishing ? 'default' : 'outline'}
                      size="sm"
                      className={`h-6 px-2 text-xs ${skippedFields.finishing ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                      onClick={() => toggleSkipField('finishing')}
                    >
                      {skippedFields.finishing ? 'Batalkan' : 'Lewati Proses'}
                    </Button>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={produksiData.jumlah_order}
                    disabled={skippedFields.finishing}
                    value={skippedFields.finishing ? '-' : produksiData.finishing === 0 ? '' : produksiData.finishing || ''}
                    onChange={(e) =>
                      setProduksiData({
                        ...produksiData,
                        finishing: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                      })
                    }
                    className={skippedFields.finishing ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}
                  />
                </div>
              </div>
            </div>

            {/* Menggunakan Stok & Persen Section */}
            <div className="pt-4 border-t flex flex-col sm:flex-row justify-center gap-4 sm:gap-8">
              <div className="space-y-2 w-full sm:w-[200px] text-center">
                <Label className="text-sm font-bold">Menggunakan Stok</Label>
                <Input
                  type="number"
                  min={0}
                  max={produksiData.jumlah_order}
                  value={produksiData.menggunakan_stok === 0 ? '' : produksiData.menggunakan_stok || ''}
                  onChange={(e) =>
                    setProduksiData({
                      ...produksiData,
                      menggunakan_stok: Math.min(Math.max(parseInt(e.target.value) || 0, 0), produksiData.jumlah_order ?? 0),
                    })
                  }
                  className="font-bold text-center text-lg h-12"
                />
              </div>
              <div className="space-y-2 w-full sm:w-[200px] text-center">
                <Label className="text-sm font-bold">Persen (%)</Label>
                <Input
                  type="text"
                  value={
                    typeof produksiData.persen === 'number'
                      ? produksiData.persen.toFixed(2)
                      : (Number(produksiData.persen) || 0).toFixed(2)
                  }
                  disabled
                  className="bg-orange-50 font-bold text-orange-700 text-center text-lg h-12 disabled:opacity-100"
                />
              </div>
            </div>
          </div>
          
          <div className="bg-white border-t px-4 sm:px-6 py-3 sm:py-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-4 shrink-0 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-10">
            <Button
              variant="outline"
              className="border-blue-200 text-blue-700 hover:bg-blue-50 rounded-full px-5 text-sm"
              onClick={() => {
                if (produksiItem) {
                  setSupplierConfirmItem(produksiItem);
                  setIsSupplierConfirmOpen(true);
                }
              }}
            >
              <Truck className="w-4 h-4 mr-2" />
              Tandai sebagai barang supplier
            </Button>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
              <AlertDialogCancel
                onClick={() => setIsProduksiDialogOpen(false)}
                className="px-6 rounded-full font-medium"
              >
                Cancel
              </AlertDialogCancel>
              <Button
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-full px-6"
                onClick={handleProduksiUpdate}
                disabled={updateProduksiMutation.isPending}
              >
                {updateProduksiMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                )}
                Update Progress
              </Button>
            </div>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* Supplier Confirmation Dialog */}
      <AlertDialog open={isSupplierConfirmOpen} onOpenChange={setIsSupplierConfirmOpen}>
        <AlertDialogContent className='max-w-sm'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <Truck className='h-5 w-5 text-blue-500' />
              Konfirmasi Barang Supplier
            </AlertDialogTitle>
            <AlertDialogDescription>
              Apakah benar <strong>{supplierConfirmItem?.item}</strong> adalah barang supplier?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsSupplierConfirmOpen(false)}>
              Tidak
            </AlertDialogCancel>
            <Button
              className='bg-blue-600 hover:bg-blue-700 text-white'
              onClick={() => supplierConfirmItem && markAsSupplierMutation.mutate(supplierConfirmItem.id)}
              disabled={markAsSupplierMutation.isPending}
            >
              {markAsSupplierMutation.isPending && <Loader2 className='w-4 h-4 mr-2 animate-spin' />}
              Ya
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Barang Supplier Dialog */}
      <AlertDialog open={isBarangSupplierDialogOpen} onOpenChange={setIsBarangSupplierDialogOpen}>
        <AlertDialogContent className='mb-4 flex h-[90dvh] sm:h-[calc(70vh-2rem)] w-[95vw] sm:min-w-[calc(60vw-2rem)] sm:max-w-[calc(60vw-2rem)] flex-col justify-between gap-0 p-0'>
          {/* Header */}
          <div className='bg-white border-b px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0 shadow-sm z-10'>
            <div>
              <AlertDialogTitle className='flex items-center gap-2 text-lg sm:text-2xl font-bold tracking-tight text-neutral-800'>
                <Truck className='h-6 w-6 text-blue-500' />
                Barang Supplier
              </AlertDialogTitle>
              <AlertDialogDescription className='text-sm text-neutral-500 mt-1'>
                Input progress untuk: <strong>{barangSupplierItem?.item}</strong>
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
                ).map(({ key, dateKey, label }) => (
                  <div key={key} className='p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3 shadow-sm'>
                    <div className='flex items-center justify-between pb-2 border-b border-neutral-200'>
                      <Label className='font-bold text-sm text-neutral-800'>{label}</Label>
                      <Button
                        type='button'
                        variant={bsSkippedFields[key] ? 'default' : 'outline'}
                        size='sm'
                        className={`h-6 px-2 text-xs ${bsSkippedFields[key] ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'}`}
                        onClick={() => toggleBsSkipField(key)}
                      >
                        {bsSkippedFields[key] ? 'Batalkan' : 'Lewati Proses'}
                      </Button>
                    </div>

                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                      <div className='space-y-1.5'>
                        <Label className='text-xs font-semibold text-neutral-600'>Jumlah</Label>
                        <Input
                          type='number'
                          min={0}
                          max={barangSupplierData.jumlah_order}
                          disabled={bsSkippedFields[key]}
                          placeholder='0'
                          value={bsSkippedFields[key] ? '-' : barangSupplierData[key] === 0 ? '' : barangSupplierData[key] || ''}
                          onChange={(e) =>
                            setBarangSupplierData((p) => ({
                              ...p,
                              [key]: Math.min(Math.max(parseInt(e.target.value) || 0, 0), p.jumlah_order ?? 0),
                            }))
                          }
                          className={`bg-white ${bsSkippedFields[key] ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}`}
                        />
                      </div>

                      <div className='space-y-1.5'>
                        <Label className='text-xs font-semibold text-neutral-600'>Tanggal</Label>
                        <Input
                          type='date'
                          disabled={bsSkippedFields[key]}
                          value={bsSkippedFields[key] ? '' : (barangSupplierData[dateKey] ? String(barangSupplierData[dateKey]).slice(0, 10) : '')}
                          onChange={(e) =>
                            setBarangSupplierData((p) => ({
                              ...p,
                              [dateKey]: e.target.value || null,
                            }))
                          }
                          className={`bg-white text-xs ${bsSkippedFields[key] ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''}`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className='bg-white border-t px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 shrink-0 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-10'>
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
            <div className='flex items-center gap-4'>
              <Button variant='outline' className='rounded-full px-6 font-medium' onClick={() => setIsBarangSupplierDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                className='bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6'
                onClick={handleBarangSupplierUpdate}
                disabled={updateBarangSupplierMutation.isPending}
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
              Hasil pengecekan kualitas untuk: <strong>{qcViewItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className='py-4 space-y-5'>
            {/* Detail Cards/Numbers */}
            <div className='grid grid-cols-2 gap-4'>
              <div className='bg-neutral-50 p-3 rounded-lg border border-neutral-100'>
                <span className='text-[10px] uppercase text-neutral-400 font-bold block'>Jumlah Checked</span>
                <span className='text-lg font-bold text-neutral-800'>{qcViewItem?.qc_cek?.qty || 0} / {qcViewItem?.jumlah || 0} Unit</span>
              </div>
              <div className='bg-neutral-50 p-3 rounded-lg border border-neutral-100'>
                <span className='text-[10px] uppercase text-neutral-400 font-bold block'>Status</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${
                  qcViewItem?.qc_cek?.status === 'Pass' ? 'bg-emerald-100 text-emerald-700' :
                  qcViewItem?.qc_cek?.status === 'Repair' ? 'bg-amber-100 text-amber-700' :
                  qcViewItem?.qc_cek?.status === 'Defect' ? 'bg-red-100 text-red-700' :
                  'bg-neutral-100 text-neutral-700'
                }`}>
                  {qcViewItem?.qc_cek?.status || '-'}
                </span>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-3 text-center'>
              <div className='bg-amber-50/50 p-3 rounded-lg border border-amber-100'>
                <span className='text-[10px] uppercase text-amber-600 font-bold block'>Repair</span>
                <span className='text-lg font-black text-amber-700'>{qcViewItem?.qc_cek?.repair || 0}</span>
              </div>
              <div className='bg-emerald-50/50 p-3 rounded-lg border border-emerald-100'>
                <span className='text-[10px] uppercase text-emerald-600 font-bold block'>Pass</span>
                <span className='text-lg font-black text-emerald-700'>{qcViewItem?.qc_cek?.pass || 0}</span>
              </div>
              <div className='bg-red-50/50 p-3 rounded-lg border border-red-100'>
                <span className='text-[10px] uppercase text-red-600 font-bold block'>Afkir</span>
                <span className='text-lg font-black text-red-700'>{qcViewItem?.qc_cek?.afkir || 0}</span>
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
                    <span className='text-xs font-semibold text-neutral-500'>Pass Rate</span>
                    <span className={`text-sm font-bold ${
                      persen >= 100 ? 'text-emerald-600' : persen >= 80 ? 'text-amber-600' : 'text-red-600'
                    }`}>{persen}%</span>
                  </div>
                  <div className='h-2 bg-neutral-200 rounded-full overflow-hidden'>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        persen >= 100 ? 'bg-emerald-500' : persen >= 80 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${persen}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            {qcViewItem?.qc_cek?.file && (
              <div className='space-y-1.5'>
                <span className='text-[10px] uppercase text-neutral-400 font-bold block'>File QC</span>
                <a 
                  href={`${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace('/api', '')}/storage/${qcViewItem.qc_cek.file}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                >
                  <Eye className="h-3 w-3" /> Lihat Berkas / Foto QC
                </a>
              </div>
            )}
          </div>
          
          <AlertDialogFooter>
            <AlertDialogCancel className='bg-neutral-100 hover:bg-neutral-200 border-none' onClick={() => setIsQcViewOpen(false)}>
              Tutup
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Barang Jadi Masuk Dialog */}
      <AlertDialog open={isBjDialogOpen} onOpenChange={setIsBjDialogOpen}>
        <AlertDialogContent className='max-w-md max-h-[90vh] flex flex-col overflow-hidden'>
          <AlertDialogHeader className='shrink-0'>
            <AlertDialogTitle className='flex items-center gap-2'>
              <ListChecks className='h-5 w-5 text-blue-500' />
              Record Barang Masuk Lengkap
            </AlertDialogTitle>
            <AlertDialogDescription>
              Catat barang yang sudah masuk lengkap untuk item:{' '}
              <strong>{bjItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className='flex flex-col gap-4 py-4 overflow-y-auto flex-1 pr-1'>
            {bjItem?.barang_jadi_masuk &&
              bjItem.barang_jadi_masuk.length > 0 && (
                <div className='bg-neutral-50 rounded-lg p-3 border border-neutral-100 mb-2'>
                  <Label className='text-[10px] uppercase text-neutral-500 font-bold mb-2 block'>
                    Riwayat Masuk Sebelumnya
                  </Label>
                  <div className='max-h-48 overflow-y-auto space-y-2 pr-1'>
                    {bjItem.barang_jadi_masuk.map((record, i) => (
                      <div
                        key={i}
                        className='flex justify-between items-center text-xs border-b border-neutral-100 last:border-0 pb-1 last:pb-0'
                      >
                        <div className='flex items-center gap-1.5'>
                          <span className='text-neutral-600'>
                            {format(new Date(record.tanggal), 'dd MMM yyyy')}
                          </span>
                          {record.is_direct_delivery ? (
                            <Badge variant='outline' className='bg-emerald-50 text-emerald-700 border-emerald-200 text-[9px] px-1.5 py-0'>
                              Direct to Site
                            </Badge>
                          ) : (
                            <Badge variant='outline' className='bg-blue-50 text-blue-700 border-blue-200 text-[9px] px-1.5 py-0'>
                              Gudang
                            </Badge>
                          )}
                        </div>
                        <div className='flex items-center gap-2'>
                          {record.keterangan && (
                            <span className='text-[10px] text-muted-foreground truncate max-w-[120px]' title={record.keterangan}>
                              {record.keterangan}
                            </span>
                          )}
                          <span className='font-bold text-blue-600'>
                            +{record.jumlah}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className='flex justify-between text-xs pt-2 mt-2 font-bold border-t border-neutral-200'>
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
              )}

            {/* Checkbox Bypass Gudang BJ (Direct Delivery) */}
            <div className='flex items-start space-x-3 p-3 rounded-lg border border-neutral-200 bg-neutral-50/70'>
              <Checkbox
                id='isDirectDelivery'
                checked={isBjDirectDelivery}
                onCheckedChange={(checked) => setIsBjDirectDelivery(Boolean(checked))}
                className='mt-0.5'
              />
              <div className='space-y-1'>
                <Label
                  htmlFor='isDirectDelivery'
                  className='text-xs font-bold text-neutral-800 cursor-pointer flex items-center gap-1.5'
                >
                  <Truck className='h-3.5 w-3.5 text-emerald-600' />
                  Barang Langsung Dikirim ke Lokasi (Bypass Gudang BJ)
                </Label>
                <p className='text-[11px] text-muted-foreground leading-relaxed'>
                  Centang jika barang langsung dikirim ke lokasi/site tanpa masuk ke gudang fisik. Persentase Gudang BJ tetap bertambah 100%. Data pengiriman tetap diinput di menu Pengiriman.
                </p>
              </div>
            </div>

            {!isBjDirectDelivery && (
              <div className='space-y-2'>
                <Label className='text-xs font-semibold'>Tanggal Masuk</Label>
                <Input
                  type='date'
                  value={bjTanggal}
                  onChange={(e) => setBjTanggal(e.target.value)}
                  className='text-xs'
                />
              </div>
            )}

            <div className='space-y-2'>
              <Label className='text-xs font-semibold'>Jumlah Barang</Label>
              <div className='flex items-center gap-4'>
                <Input
                  type='number'
                  value={bjJumlah === 0 ? '' : bjJumlah}
                  onChange={(e) => setBjJumlah(parseInt(e.target.value) || 0)}
                  className='font-bold'
                  max={
                    bjItem
                      ? bjItem.jumlah -
                        (bjItem.barang_jadi_masuk?.reduce(
                          (sum, bj) => sum + Number(bj.jumlah),
                          0
                        ) || 0)
                      : undefined
                  }
                />
                <span className='text-sm text-muted-foreground whitespace-nowrap'>
                  Sisa:{' '}
                  {(bjItem?.jumlah || 0) -
                    (bjItem?.barang_jadi_masuk?.reduce(
                      (sum, bj) => sum + Number(bj.jumlah),
                      0
                    ) || 0)}
                </span>
              </div>
            </div>

            <div className='space-y-2'>
              <Label className='text-xs font-semibold'>Keterangan / Catatan (Opsional)</Label>
              <Input
                type='text'
                placeholder={isBjDirectDelivery ? 'Contoh: Dikirim langsung oleh vendor via ekspedisi...' : 'Catatan barang masuk...'}
                value={bjKeterangan}
                onChange={(e) => setBjKeterangan(e.target.value)}
                className='text-xs'
              />
            </div>
          </div>
          <AlertDialogFooter className='shrink-0'>
            <AlertDialogCancel onClick={() => setIsBjDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <Button
              className={`${
                isBjDirectDelivery ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
              } text-white`}
              onClick={handleBjUpdate}
              disabled={
                updateBjMutation.isPending ||
                bjJumlah < 1 ||
                bjJumlah >
                  (bjItem?.jumlah || 0) -
                    (bjItem?.barang_jadi_masuk?.reduce(
                      (sum, bj) => sum + Number(bj.jumlah),
                      0
                    ) || 0)
              }
            >
              {updateBjMutation.isPending ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : (
                <CheckCircle2 className='mr-2 h-4 w-4' />
              )}
              {isBjDirectDelivery ? 'Record Direct Delivery' : 'Record Barang'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Packing Detail Dialog (View Only) */}
      <AlertDialog open={isPackingViewOpen} onOpenChange={setIsPackingViewOpen}>
        <AlertDialogContent className='max-w-md'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <Package className='h-5 w-5 text-orange-500' />
              Detail Packing
            </AlertDialogTitle>
            <AlertDialogDescription>
              Riwayat packing untuk item: <strong>{packingViewItem?.item}</strong>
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
            <AlertDialogCancel className='bg-neutral-100 hover:bg-neutral-200 border-none' onClick={() => setIsPackingViewOpen(false)}>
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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {['cold_press', 'running_saw', 'edging', 'cnc'].map((field) => {
                      const labelMap: Record<string, string> = {
                        cold_press: 'Cold Press',
                        running_saw: 'Running Saw',
                        edging: 'Edging',
                        cnc: 'CNC',
                      };
                      return (
                        <div key={field} className="space-y-2">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <Label className="text-xs font-semibold">{labelMap[field]}</Label>
                            <Button
                              type="button"
                              variant={bulkSkippedFields[field] ? 'default' : 'outline'}
                              size="sm"
                              className={`h-5 px-1.5 text-[10px] ${
                                bulkSkippedFields[field] ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'
                              }`}
                              onClick={() => toggleBulkSkipField(field)}
                            >
                              {bulkSkippedFields[field] ? 'Batalkan' : 'Lewati'}
                            </Button>
                          </div>
                          <div>
                            <Input
                              type="number"
                              min={0}
                              max={totalQtySelected}
                              disabled={bulkSkippedFields[field]}
                              value={
                                bulkSkippedFields[field]
                                  ? '-'
                                  : bulkProduksiData[field] === 0
                                  ? ''
                                  : bulkProduksiData[field] || ''
                              }
                              onChange={(e) => {
                                const val = Math.min(Math.max(parseInt(e.target.value) || 0, 0), totalQtySelected);
                                setBulkProduksiData((prev) => ({
                                  ...prev,
                                  [field]: val,
                                }));
                              }}
                              className={`${
                                bulkSkippedFields[field] ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                              } text-sm`}
                            />
                          </div>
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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {['tukang_kayu', 'tukang_jok', 'rakit', 'finishing'].map((field) => {
                      const labelMap: Record<string, string> = {
                        tukang_kayu: 'Tukang Kayu',
                        tukang_jok: 'Tukang Jok',
                        rakit: 'Rakit',
                        finishing: 'Finishing',
                      };
                      return (
                        <div key={field} className="space-y-2">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <Label className="text-xs font-semibold">{labelMap[field]}</Label>
                            <Button
                              type="button"
                              variant={bulkSkippedFields[field] ? 'default' : 'outline'}
                              size="sm"
                              className={`h-5 px-1.5 text-[10px] ${
                                bulkSkippedFields[field] ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'
                              }`}
                              onClick={() => toggleBulkSkipField(field)}
                            >
                              {bulkSkippedFields[field] ? 'Batalkan' : 'Lewati'}
                            </Button>
                          </div>
                          <div>
                            <Input
                              type="number"
                              min={0}
                              max={totalQtySelected}
                              disabled={bulkSkippedFields[field]}
                              value={
                                bulkSkippedFields[field]
                                  ? '-'
                                  : bulkProduksiData[field] === 0
                                  ? ''
                                  : bulkProduksiData[field] || ''
                              }
                              onChange={(e) => {
                                const val = Math.min(Math.max(parseInt(e.target.value) || 0, 0), totalQtySelected);
                                setBulkProduksiData((prev) => ({
                                  ...prev,
                                  [field]: val,
                                }));
                              }}
                              className={`${
                                bulkSkippedFields[field] ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                              } text-sm`}
                            />
                          </div>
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
                  ).map(({ key, dateKey, label }) => (
                    <div key={key} className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3 shadow-sm">
                      <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                        <Label className="font-bold text-sm text-neutral-800">{label}</Label>
                        <Button
                          type="button"
                          variant={bulkSkippedFields[key] ? 'default' : 'outline'}
                          size="sm"
                          className={`h-6 px-2 text-xs ${
                            bulkSkippedFields[key] ? 'bg-neutral-500 hover:bg-neutral-600' : 'text-neutral-500'
                          }`}
                          onClick={() => toggleBulkSkipField(key)}
                        >
                          {bulkSkippedFields[key] ? 'Batalkan' : 'Lewati Proses'}
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-neutral-600">Jumlah</Label>
                          <Input
                            type="number"
                            min={0}
                            max={totalQtySelected}
                            disabled={bulkSkippedFields[key]}
                            placeholder="0"
                            value={
                              bulkSkippedFields[key]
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
                              bulkSkippedFields[key] ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                            }`}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold text-neutral-600">Tanggal</Label>
                          <Input
                            type="date"
                            disabled={bulkSkippedFields[key]}
                            value={
                              bulkSkippedFields[key]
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
                              bulkSkippedFields[key] ? 'bg-neutral-100 text-neutral-400 disabled:opacity-100' : ''
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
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
            
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
              <AlertDialogCancel
                onClick={() => setIsBulkProduksiOpen(false)}
                className="px-6 rounded-full font-medium"
              >
                Batal
              </AlertDialogCancel>
              <Button
                className="bg-orange-600 hover:bg-orange-700 text-white rounded-full px-6"
                onClick={() => bulkUpdateProduksiMutation.mutate()}
                disabled={bulkUpdateProduksiMutation.isPending}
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
        </AlertDialogContent>
      </AlertDialog>

      {/* Tambah / Edit Pengiriman per SPK Dialog */}
      <PengirimanPerSpkFormDialog
        open={isPengirimanPerSpkDialogOpen}
        onOpenChange={setIsPengirimanPerSpkDialogOpen}
        pengiriman={editingPengirimanPerSpk}
        projectId={projectId}
        clientId={project?.client_id}
        clientName={project?.client?.name}
        spkId={project?.spk?.id}
        onSaved={() => {
          queryClient.invalidateQueries({
            queryKey: ['pengiriman-per-spk', spkId],
          });
          queryClient.invalidateQueries({
            queryKey: ['project-v2-items', projectId],
          });
        }}
      />

      {/* Preview Surat Jalan Dialog */}
      <AlertDialog
        open={previewSjDialogOpen}
        onOpenChange={setPreviewSjDialogOpen}
      >
        <AlertDialogContent className='max-w-4xl'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center justify-between gap-2 w-full pr-4'>
              <div className='flex items-center gap-2'>
                <FileText className='h-5 w-5 text-amber-500' />
                Preview Surat Jalan
              </div>
              <Button
                variant='outline'
                size='sm'
                className='gap-2 h-8'
                onClick={() => {
                  setPreviewSjDialogOpen(false);
                  setSuratJalanPengirimanId(previewSjPengirimanId);
                  setSuratJalanFile(null);
                  setSuratJalanDialogOpen(true);
                }}
              >
                <Pencil className='h-3.5 w-3.5' /> Edit Dokumen
              </Button>
            </AlertDialogTitle>
          </AlertDialogHeader>
          <div className='py-4 min-h-[60vh]'>
            {previewSjUrl && (
              <iframe
                src={previewSjUrl}
                className='w-full h-[60vh] border rounded-md'
                title='Preview Surat Jalan'
              />
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setPreviewSjDialogOpen(false);
                setPreviewSjUrl(null);
                setPreviewSjPengirimanId(null);
              }}
            >
              Tutup
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upload Surat Jalan Dialog */}
      <AlertDialog
        open={suratJalanDialogOpen}
        onOpenChange={setSuratJalanDialogOpen}
      >
        <AlertDialogContent className='max-w-sm'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <FileText className='h-5 w-5 text-amber-500' />
              Upload Surat Jalan
            </AlertDialogTitle>
            <AlertDialogDescription>
              Masukkan nomor surat jalan untuk pengiriman ini.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className='py-4'>
            <div className='space-y-2'>
              <Label htmlFor='surat-jalan-input'>File Surat Jalan</Label>
              <Input
                id='surat-jalan-input'
                type='file'
                accept='.pdf,.jpg,.jpeg,.png,.doc,.docx'
                onChange={(e) => setSuratJalanFile(e.target.files?.[0] || null)}
                className='text-xs'
              />
              <p className='text-[10px] text-muted-foreground'>
                Format: PDF, JPG, PNG, DOC (Max 10MB)
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setSuratJalanDialogOpen(false);
                setSuratJalanFile(null);
              }}
            >
              Batal
            </AlertDialogCancel>
            <Button
              className='bg-amber-500 hover:bg-amber-600 text-white'
              disabled={!suratJalanFile || updateSuratJalanMutation.isPending}
              onClick={() => {
                if (suratJalanPengirimanId && suratJalanFile) {
                  updateSuratJalanMutation.mutate({
                    id: suratJalanPengirimanId,
                    file: suratJalanFile,
                  });
                }
              }}
            >
              {updateSuratJalanMutation.isPending ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : (
                <CheckCircle2 className='mr-2 h-4 w-4' />
              )}
              Simpan
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Preview Setrim Dialog */}
      <AlertDialog
        open={previewSetrimDialogOpen}
        onOpenChange={setPreviewSetrimDialogOpen}
      >
        <AlertDialogContent className='max-w-4xl'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center justify-between gap-2 w-full pr-4'>
              <div className='flex items-center gap-2'>
                <FileText className='h-5 w-5 text-blue-500' />
                Preview Setrim
              </div>
              <Button
                variant='outline'
                size='sm'
                className='gap-2 h-8'
                onClick={() => {
                  setPreviewSetrimDialogOpen(false);
                  setSetrimPengirimanId(previewSetrimPengirimanId);
                  setSetrimFile(null);
                  setSetrimDialogOpen(true);
                }}
              >
                <Pencil className='h-3.5 w-3.5' /> Edit Dokumen
              </Button>
            </AlertDialogTitle>
          </AlertDialogHeader>
          <div className='py-4 min-h-[60vh]'>
            {previewSetrimUrl && (
              <iframe
                src={previewSetrimUrl}
                className='w-full h-[60vh] border rounded-md'
                title='Preview Setrim'
              />
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setPreviewSetrimDialogOpen(false);
                setPreviewSetrimUrl(null);
                setPreviewSetrimPengirimanId(null);
              }}
            >
              Tutup
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upload Setrim Dialog */}
      <AlertDialog open={setrimDialogOpen} onOpenChange={setSetrimDialogOpen}>
        <AlertDialogContent className='max-w-sm'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2'>
              <FileText className='h-5 w-5 text-blue-500' />
              Upload Setrim
            </AlertDialogTitle>
            <AlertDialogDescription>
              Upload file setrim untuk pengiriman ini.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className='py-4'>
            <div className='space-y-2'>
              <Label htmlFor='setrim-input'>File Setrim</Label>
              <Input
                id='setrim-input'
                type='file'
                accept='.pdf,.jpg,.jpeg,.png,.doc,.docx'
                onChange={(e) => setSetrimFile(e.target.files?.[0] || null)}
                className='text-xs'
              />
              <p className='text-[10px] text-muted-foreground'>
                Format: PDF, JPG, PNG, DOC (Max 10MB)
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setSetrimDialogOpen(false);
                setSetrimFile(null);
              }}
            >
              Batal
            </AlertDialogCancel>
            <Button
              className='bg-blue-500 hover:bg-blue-600 text-white'
              disabled={!setrimFile || updateSetrimMutation.isPending}
              onClick={() => {
                if (setrimPengirimanId && setrimFile) {
                  updateSetrimMutation.mutate({
                    id: setrimPengirimanId,
                    file: setrimFile,
                  });
                }
              }}
            >
              {updateSetrimMutation.isPending ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : (
                <CheckCircle2 className='mr-2 h-4 w-4' />
              )}
              Simpan
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
