'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Package, ListChecks, CheckCircle2, Box, Layers, Building2, Calendar, ClipboardCheck, FileText, FileDown, BarChart3, Activity, User, Truck, Search, Eye } from 'lucide-react';
import { format } from 'date-fns';
import * as XLSX from 'xlsx-js-style';
import { toast } from 'sonner';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress';

import {
  projectV2Service,
  ProjectItemV2,
} from '@/features/projects/services/project-v2-service';
import { PengirimanService } from '@/features/pengiriman/services/pengiriman-service';

// --- Custom Chart Components ---

const RingChart = ({ percentage, color, label, subLabel }: { percentage: number, color: string, label: string, subLabel: string }) => {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-20 h-20">
        {/* Background circle */}
        <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke="#f3f4f6"
            strokeWidth="8"
          />
          {/* Progress circle */}
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            style={{
              strokeDasharray: circumference,
              strokeDashoffset: isNaN(strokeDashoffset) ? circumference : strokeDashoffset,
              transition: 'stroke-dashoffset 1s ease-in-out',
            }}
          />
        </svg>
      </div>
      <div className="mt-2 text-center">
        <div className="text-xl font-bold text-neutral-800">{isNaN(percentage) ? '0' : Math.round(percentage)}%</div>
        <div className="text-[10px] text-muted-foreground">{label}</div>
        <div className="text-[10px] font-medium text-neutral-500 mt-1">{subLabel}</div>
      </div>
    </div>
  );
};

const HorizontalProgressBar = ({ label, percentage, color, bgLight }: { label: string, percentage: number, color: string, bgLight: string }) => {
  const safePercentage = isNaN(percentage) ? 0 : percentage;
  return (
    <div className="flex items-center gap-4 py-2">
      <span className="w-24 text-xs font-medium text-neutral-600">{label}</span>
      <div className="flex-1">
        <div className={`h-2 w-full ${bgLight} rounded-full overflow-hidden`}>
          <div
            className={`h-full rounded-full transition-all duration-1000 ${color}`}
            style={{ width: `${safePercentage}%` }}
          />
        </div>
      </div>
      <span className="w-12 text-right text-xs font-bold text-neutral-800">{Math.round(safePercentage)}%</span>
    </div>
  );
};

const DonutChart = ({ total, data }: { total: number, data: { value: number, color: string, label: string }[] }) => {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let currentOffset = 0;

  return (
    <div className="relative w-40 h-40 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        {data.map((item, index) => {
          if (item.value === 0) return null;
          const strokeDasharray = `${(item.value / total) * circumference} ${circumference}`;
          const strokeDashoffset = -currentOffset;
          currentOffset += (item.value / total) * circumference;

          return (
            <circle
              key={index}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth="20"
              style={{
                strokeDasharray,
                strokeDashoffset,
                transition: 'all 1s ease-in-out',
              }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-black text-neutral-800">{total}</span>
        <span className="text-[10px] text-muted-foreground font-medium">Total Item</span>
      </div>
    </div>
  );
};

export default function PerencanaanRekapPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = parseInt(params.id as string);

  // --- Data Fetching ---
  const { data: project, isLoading: isLoadingProject } = useQuery({
    queryKey: ['projects-v2', projectId],
    queryFn: () => projectV2Service.getProject(projectId),
  });

  const [isProduksiViewOpen, setIsProduksiViewOpen] = React.useState(false);
  const [produksiViewItem, setProduksiViewItem] = React.useState<ProjectItemV2 | null>(null);
  const [isSupplierViewOpen, setIsSupplierViewOpen] = React.useState(false);
  const [supplierViewItem, setSupplierViewItem] = React.useState<ProjectItemV2 | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');

  const formatTgl = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      const cleanStr = String(dateStr).slice(0, 10);
      const parts = cleanStr.split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) {
          return format(d, 'dd MMM yyyy');
        }
      }
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? '-' : format(d, 'dd MMM yyyy');
    } catch {
      return '-';
    }
  };

  const produksiOverallDates = React.useMemo(() => {
    const prod = produksiViewItem?.produksi;
    if (!prod) return { start: null, end: null };
    const stageKeys = [
      'cold_press',
      'running_saw',
      'edging',
      'cnc',
      'tukang_kayu',
      'tukang_jok',
      'rakit',
      'finishing',
    ] as const;

    const startDates: string[] = [];
    const endDates: string[] = [];

    stageKeys.forEach((key) => {
      if (prod.skipped_fields?.includes(key)) return;
      const start = (prod as any)[`tanggal_mulai_${key}`];
      const end = (prod as any)[`tanggal_selesai_${key}`];
      if (start) startDates.push(String(start).slice(0, 10));
      if (end) endDates.push(String(end).slice(0, 10));
    });

    startDates.sort();
    endDates.sort();

    return {
      start: startDates.length > 0 ? startDates[0] : null,
      end: endDates.length > 0 ? endDates[endDates.length - 1] : null,
    };
  }, [produksiViewItem]);

  const openProduksiView = (item: ProjectItemV2) => {
    if (item.produksi?.is_supplier) {
      setSupplierViewItem(item);
      setIsSupplierViewOpen(true);
    } else {
      setProduksiViewItem(item);
      setIsProduksiViewOpen(true);
    }
  };

  const { data: items, isLoading: isLoadingItems } = useQuery({
    queryKey: ['project-v2-items', projectId],
    queryFn: () => projectV2Service.getProjectItems(projectId),
  });

  const spkId = project?.spk?.id;

  const { data: pengirimanPerSpkData, isLoading: isLoadingPengiriman } = useQuery({
    queryKey: ['pengiriman-per-spk', spkId],
    queryFn: () => PengirimanService.getPengiriman({ spk_id: spkId, per_page: 100 }),
    enabled: !!spkId,
  });

  const isLoading = isLoadingProject || isLoadingItems || isLoadingPengiriman;

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!project || !items) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Project not found or failed to load data.
      </div>
    );
  }

  // --- Calculations ---
  const totalItemsCount = items.length;
  const totalQtyOrder = items.reduce((sum, i) => sum + i.jumlah, 0);

  // Status counters
  let itemsSelesai = 0;
  let itemsSebagian = 0;
  let itemsBelum = 0;
  let itemsBelumAdaData = 0;

  let qtySelesai = 0;
  let qtySebagian = 0;
  let qtyBelum = 0;

  // Averages calculations
  let totalProduksiProgress = 0;
  let totalPackingProgress = 0;
  let totalTerkirimProgress = 0;
  let totalTersettingProgress = 0;

  // Total Qty progress calculations (Metode Total Qty seperti Monitoring)
  let totalQtyProduksi = 0;
  let totalQtyBarangJadi = 0;
  let totalQtyTerkirim = 0;
  let totalQtyTersetting = 0;

  let itemsProduksiCount = 0;
  let itemsPackingCount = 0;
  let itemsTerkirimCount = 0;
  let itemsBelumTersettingCount = 0;
  let itemsTersettingCount = 0;

  const tableData = items.map((item, index) => {
    const qty = item.jumlah;

    // Produksi
    const isSupplier = item.produksi?.is_supplier;
    const progressProduksi = isSupplier 
      ? Number(item.barang_supplier?.persen) || 0
      : Number(item.produksi?.persen) || 0;
    if (progressProduksi > 0) itemsProduksiCount++;
    totalProduksiProgress += progressProduksi;
    totalQtyProduksi += qty * (progressProduksi / 100);

    // Barang Jadi (previously Packing)
    const qtyBarangJadi = item.barang_jadi_masuk?.reduce((sum, bj) => sum + Number(bj.jumlah), 0) || 0;
    const progressBarangJadi = qty > 0 ? Math.min(100, (qtyBarangJadi / qty) * 100) : 0;
    if (qtyBarangJadi > 0) itemsPackingCount++;
    totalPackingProgress += progressBarangJadi;
    totalQtyBarangJadi += qtyBarangJadi;

    // Terkirim & Tersetting from Pengiriman
    const qtyTerkirimPengiriman = item.detail_pengiriman?.reduce(
      (sum, dp) => sum + Number(dp.jumlah_keluar || 0),
      0
    ) || 0;
    const qtyTerkirimSupplier = Number(item.barang_supplier?.terkirim || 0);
    const qtyTerkirim = qtyTerkirimPengiriman + qtyTerkirimSupplier;
    const progressTerkirim = qty > 0 ? Math.min(100, (qtyTerkirim / qty) * 100) : 0;
    if (qtyTerkirim > 0) itemsTerkirimCount++;
    totalTerkirimProgress += progressTerkirim;
    totalQtyTerkirim += qtyTerkirim;

    const qtyTersetting = item.detail_pengiriman?.reduce(
      (sum, dp) => sum + Number(dp.jumlah_tersetting || 0),
      0
    ) || 0;
    const progressTersetting = qty > 0 ? Math.min(100, (qtyTersetting / qty) * 100) : 0;
    totalTersettingProgress += progressTersetting;
    if (qtyTersetting > 0) itemsTersettingCount++;
    totalQtyTersetting += qtyTersetting;

    const qtyBelumTersetting = qtyTerkirim - qtyTersetting;
    if (qtyBelumTersetting > 0) itemsBelumTersettingCount++;

    // Status Akhir
    let statusAkhir = 'Belum Ada Data';
    if (qtyTersetting >= qty && qty > 0) {
      statusAkhir = 'Selesai';
      itemsSelesai++;
      qtySelesai += qty;
    } else if (progressProduksi > 0 || qtyBarangJadi > 0 || qtyTerkirim > 0 || qtyTersetting > 0) {
      statusAkhir = 'Sebagian';
      itemsSebagian++;
      qtySebagian += qty;
    } else if (qty > 0) {
      statusAkhir = 'Belum';
      itemsBelum++;
      qtyBelum += qty;
    } else {
      itemsBelumAdaData++;
    }

    return {
      no: index + 1,
      name: item.item || '-',
      volDim: {
        volume: item.volume,
        dim: `${item.panjang || '-'}x${item.lebar || '-'}x${item.tinggi || '-'}`,
        satuan: item.satuan,
      },
      qty,
      poDivisi: item.divisi?.nama || '-',
      produksi: { progress: progressProduksi, text: progressProduksi > 0 ? `${progressProduksi}%` : '' },
      packing: { progress: progressBarangJadi, text: qtyBarangJadi > 0 ? `${qtyBarangJadi}/${qty}` : '-' },
      terkirim: { progress: progressTerkirim, text: qtyTerkirim > 0 ? `${qtyTerkirim}/${qty}` : '-' },
      tersetting: { progress: progressTersetting, text: qtyTersetting > 0 ? `${qtyTersetting}/${qty}` : '-' },
      statusAkhir,
      originalItem: item,
    };
  });

  // Perhitungan Progres berbasis Metode Total Qty (seperti Monitoring)
  const avgProduksi = totalQtyOrder > 0 ? Math.min(100, (totalQtyProduksi / totalQtyOrder) * 100) : 0;
  const avgPacking = totalQtyOrder > 0 ? Math.min(100, (totalQtyBarangJadi / totalQtyOrder) * 100) : 0;
  const avgTerkirim = totalQtyOrder > 0 ? Math.min(100, (totalQtyTerkirim / totalQtyOrder) * 100) : 0;
  const avgTersetting = totalQtyOrder > 0 ? Math.min(100, (totalQtyTersetting / totalQtyOrder) * 100) : 0;

  const filteredTableData = tableData.filter((row) => {
    if (!searchQuery) return true;
    const lowerQuery = searchQuery.toLowerCase();
    return row.name.toLowerCase().includes(lowerQuery) || 
           (row.originalItem?.keterangan || '').toLowerCase().includes(lowerQuery) ||
           (row.originalItem?.lantai || '').toLowerCase().includes(lowerQuery) ||
           (row.originalItem?.ruang || '').toLowerCase().includes(lowerQuery);
  });

  const donutData = [
    { value: itemsSelesai, color: '#3b82f6', label: 'Selesai' }, // blue-500
    { value: itemsSebagian, color: '#22c55e', label: 'Sebagian' }, // green-500
    { value: itemsBelum, color: '#eab308', label: 'Belum' }, // yellow-500
  ];

  const handleExportExcel = () => {
    try {
      const wb = XLSX.utils.book_new();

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

      const headerStyle = {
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

      const dataStyleCenter = {
        font: { sz: 10 },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        },
      };

      const dataStyleLeft = {
        font: { sz: 10 },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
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
          { v: 'NO', t: 's', s: headerStyle },
          { v: 'ITEM NAME', t: 's', s: headerStyle },
          { v: 'VOL/DIM', t: 's', s: headerStyle },
          { v: 'QTY', t: 's', s: headerStyle },
          { v: 'PO DIVISI', t: 's', s: headerStyle },
          { v: 'GAMBAR CUSTOM', t: 's', s: headerStyle },
          { v: 'PRODUKSI', t: 's', s: headerStyle },
          { v: 'BARANG JADI', t: 's', s: headerStyle },
          { v: 'TERKIRIM', t: 's', s: headerStyle },
          { v: 'TERSETTING', t: 's', s: headerStyle },
          { v: 'STATUS AKHIR', t: 's', s: headerStyle },
        ]
      ];

      tableData.forEach((row) => {
        wsData.push([
          { v: row.no, t: 'n', s: dataStyleCenter },
          { v: row.name || '-', t: 's', s: dataStyleLeft },
          { v: `${row.volDim.volume} (${row.volDim.dim} ${row.volDim.satuan})`, t: 's', s: dataStyleCenter },
          { v: row.qty, t: 'n', s: dataStyleCenter },
          { v: row.poDivisi, t: 's', s: dataStyleCenter },
          { v: row.originalItem.gambar_kerja?.file ? 'Ada' : row.originalItem.gambar_kerja?.tanpa_gambar ? 'Tanpa Gambar' : '-', t: 's', s: dataStyleCenter },
          { v: row.produksi.text || '0%', t: 's', s: dataStyleCenter },
          { v: row.packing.text === '-' ? '-' : row.packing.text, t: 's', s: dataStyleCenter },
          { v: row.terkirim.text, t: 's', s: dataStyleCenter },
          { v: row.tersetting.text, t: 's', s: dataStyleCenter },
          { v: row.statusAkhir, t: 's', s: dataStyleCenter },
        ]);
      });

      // Tambahkan baris summary rata-rata persentase di paling bawah
      wsData.push([
        { v: '', t: 's', s: headerStyle },
        { v: 'TOTAL PROGRESS (QTY)', t: 's', s: headerStyle },
        { v: '', t: 's', s: headerStyle },
        { v: '', t: 's', s: headerStyle },
        { v: '', t: 's', s: headerStyle },
        { v: '', t: 's', s: headerStyle },
        { v: `${Math.round(avgProduksi)}%`, t: 's', s: headerStyle },
        { v: `${Math.round(avgPacking)}%`, t: 's', s: headerStyle },
        { v: `${Math.round(avgTerkirim)}%`, t: 's', s: headerStyle },
        { v: `${Math.round(avgTersetting)}%`, t: 's', s: headerStyle },
        { v: '', t: 's', s: headerStyle },
      ]);

      const ws = XLSX.utils.aoa_to_sheet(wsData);

      ws['!cols'] = [
        { wch: 5 }, // NO
        { wch: 35 }, // ITEM NAME
        { wch: 20 }, // VOL/DIM
        { wch: 10 }, // QTY
        { wch: 20 }, // PO DIVISI
        { wch: 15 }, // GAMBAR CUSTOM
        { wch: 15 }, // PRODUKSI
        { wch: 15 }, // BARANG JADI
        { wch: 15 }, // TERKIRIM
        { wch: 15 }, // TERSETTING
        { wch: 15 }, // STATUS AKHIR
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'Rekap Perencanaan');
      const safeProjectName = project?.name?.replace(/[^a-zA-Z0-9 _-]/g, '') || 'Project';
      const fileName = `Rekap_Perencanaan_${safeProjectName}`.trim() + '.xlsx';
      XLSX.writeFile(wb, fileName);
      
      toast.success('Berhasil export data ke Excel!');
    } catch (error) {
      console.error('Error exporting excel', error);
      toast.error('Gagal export excel');
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6 max-w-[1600px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-4 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="rounded-full hover:bg-neutral-100 mt-0.5"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="space-y-1.5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                {project.name}
              </h1>
              <p className="text-xs text-muted-foreground italic">
                Perencanaan Rekap (Summary View)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {project.client?.name && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <Building2 className="h-3 w-3 text-neutral-400" />
                  {project.client.name}
                </span>
              )}
              {project.sph?.nomor_sph && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <FileText className="h-3 w-3 text-neutral-400" />
                  SPH: {project.sph.nomor_sph}
                </span>
              )}
              {(project.spk_number || project.spk?.nomor_spk) && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <ClipboardCheck className="h-3 w-3 text-neutral-400" />
                  SPK: {project.spk_number || project.spk?.nomor_spk}
                </span>
              )}
              {project.deadline && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <Calendar className="h-3 w-3 text-neutral-400" />
                  {format(new Date(project.deadline), 'MMM d, yyyy')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Top Cards Row */}
        {/* <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="text-xs font-bold text-neutral-800">Total Item</div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex flex-col">
                  <span className="text-3xl font-black text-neutral-900">{totalItemsCount}</span>
                  <span className="text-xs text-muted-foreground font-medium">Item</span>
                </div>
                <div className="h-10 w-10 bg-blue-50 rounded-full flex items-center justify-center">
                  <Layers className="h-5 w-5 text-blue-500" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="text-xs font-bold text-neutral-800">Total QTY</div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex flex-col">
                  <span className="text-3xl font-black text-neutral-900">{totalQtyOrder}</span>
                  <span className="text-xs text-muted-foreground font-medium">UNIT</span>
                </div>
                <div className="h-10 w-10 bg-purple-50 rounded-full flex items-center justify-center">
                  <ListChecks className="h-5 w-5 text-purple-500" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex items-center justify-between h-full">
              <div className="text-xs font-bold text-blue-600 self-start">Produksi</div>
              <RingChart
                percentage={avgProduksi}
                color="#3b82f6" // blue-500
                label="Rata-rata"
                subLabel={`${itemsProduksiCount} / ${totalItemsCount} item`}
              />
            </CardContent>
          </Card>
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex items-center justify-between h-full">
              <div className="text-xs font-bold text-emerald-600 self-start">Barang Jadi</div>
              <RingChart
                percentage={avgPacking}
                color="#10b981" // emerald-500
                label="Rata-rata"
                subLabel={`${itemsPackingCount} / ${totalItemsCount} item`}
              />
            </CardContent>
          </Card>
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex items-center justify-between h-full">
              <div className="text-xs font-bold text-emerald-600 self-start">Terkirim</div>
              <RingChart
                percentage={avgTerkirim}
                color="#10b981" // emerald-500
                label="Rata-rata"
                subLabel={`${itemsTerkirimCount} / ${totalItemsCount} item`}
              />
            </CardContent>
          </Card>
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex items-center justify-between h-full">
              <div className="text-xs font-bold text-orange-600 self-start">Belum Tersetting</div>
              <RingChart
                percentage={totalItemsCount > 0 ? (itemsBelumTersettingCount / totalItemsCount) * 100 : 0}
                color="#f97316" // orange-500
                label="Rata-rata"
                subLabel={`${itemsBelumTersettingCount} / ${totalItemsCount} item`}
              />
            </CardContent>
          </Card>
          <Card className="shadow-sm border-neutral-100">
            <CardContent className="p-4 flex items-center justify-between h-full">
              <div className="text-xs font-bold text-emerald-600 self-start">Tersetting</div>
              <RingChart
                percentage={avgTersetting}
                color="#10b981" // emerald-500
                label="Rata-rata"
                subLabel={`${itemsTersettingCount} / ${totalItemsCount} item`}
              />
            </CardContent>
          </Card>
        </div> */}

      {/* Middle Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Progres per Tahap */}
        <Card className="shadow-sm border-neutral-100">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-neutral-800">Progres per Tahap</CardTitle>
              <span className="text-[10px] text-muted-foreground font-medium">Total Qty</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <HorizontalProgressBar label="Produksi" percentage={avgProduksi} color="bg-blue-500" bgLight="bg-blue-50" />
            <HorizontalProgressBar label="Barang Jadi" percentage={avgPacking} color="bg-blue-500" bgLight="bg-blue-50" />
            <HorizontalProgressBar label="Terkirim" percentage={avgTerkirim} color="bg-emerald-500" bgLight="bg-emerald-50" />
            <HorizontalProgressBar label="Tersetting" percentage={avgTersetting} color="bg-orange-500" bgLight="bg-orange-50" />
            
            {/* Legend for Donut */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
               <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500"></div><span className="text-[10px] text-neutral-600">Selesai</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500"></div><span className="text-[10px] text-neutral-600">Sebagian</span></div>
                  <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-yellow-500"></div><span className="text-[10px] text-neutral-600">Belum</span></div>
               </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Item */}
        <Card className="shadow-sm border-neutral-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-neutral-800">Status Item</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between px-8">
            <DonutChart total={totalItemsCount} data={donutData} />
            <div className="flex flex-col gap-3">
              {donutData.map((d, i) => (
                <div key={i} className="flex items-center justify-between gap-8">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}></div>
                    <span className="text-xs font-medium text-neutral-700">{d.label}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{d.value} item ({totalItemsCount > 0 ? ((d.value / totalItemsCount) * 100).toFixed(1) : 0}%)</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Ringkasan Quantity */}
        <Card className="shadow-sm border-neutral-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-neutral-800">Ringkasan Quantity (QTY)</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-neutral-50/50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs font-bold text-neutral-700 h-9">Kategori</TableHead>
                  <TableHead className="text-xs font-bold text-neutral-700 h-9 text-center">Total QTY</TableHead>
                  <TableHead className="text-xs font-bold text-neutral-700 h-9 text-right pr-4">Persentase</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-xs text-neutral-600 py-2">Selesai</TableCell>
                  <TableCell className="text-xs text-center py-2">
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">{qtySelesai}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-right pr-4 py-2">{totalQtyOrder > 0 ? ((qtySelesai / totalQtyOrder) * 100).toFixed(1) : 0}%</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs text-neutral-600 py-2">Sebagian</TableCell>
                  <TableCell className="text-xs text-center py-2">
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">{qtySebagian}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-right pr-4 py-2">{totalQtyOrder > 0 ? ((qtySebagian / totalQtyOrder) * 100).toFixed(1) : 0}%</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs text-neutral-600 py-2">Belum</TableCell>
                  <TableCell className="text-xs text-center py-2">
                    <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">{qtyBelum}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-right pr-4 py-2">{totalQtyOrder > 0 ? ((qtyBelum / totalQtyOrder) * 100).toFixed(1) : 0}%</TableCell>
                </TableRow>
                <TableRow className="bg-neutral-50/50 font-bold">
                  <TableCell className="text-xs text-neutral-900 py-3 border-t">Total</TableCell>
                  <TableCell className="text-xs text-center text-neutral-900 py-3 border-t">{totalQtyOrder}</TableCell>
                  <TableCell className="text-xs text-right pr-4 text-neutral-900 py-3 border-t">100%</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Detail Table */}
      <Card className="shadow-sm border-neutral-100 overflow-hidden">
        <CardHeader className="pb-4 pt-4 px-4 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-neutral-100/60 gap-4">
          <CardTitle className="text-sm font-bold text-neutral-800">Ringkasan Item per Tahap</CardTitle>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs font-semibold text-emerald-600 border-emerald-200 hover:bg-emerald-50 shrink-0"
              onClick={handleExportExcel}
            >
              <FileDown className="h-3.5 w-3.5 mr-1.5" />
              Export XLS
            </Button>

            <div className='relative w-full sm:w-64'>
              <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none' />
              <Input
                placeholder='Cari item, lantai, ruang...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='pl-8 h-8 text-xs'
              />
            </div>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-neutral-50/80">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 text-center text-[10px] font-bold text-neutral-500 tracking-wider">#</TableHead>
                <TableHead className="text-[10px] font-bold text-neutral-500 tracking-wider min-w-[200px]">ITEM NAME</TableHead>
                <TableHead className="text-[10px] font-bold text-neutral-500 tracking-wider min-w-[120px]">VOL/DIM</TableHead>
                <TableHead className="w-16 text-center text-[10px] font-bold text-neutral-500 tracking-wider">QTY</TableHead>
                <TableHead className="text-[10px] font-bold text-neutral-500 tracking-wider">PO DIVISI</TableHead>
                <TableHead className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                  <div className="flex flex-col">
                    <span>Gambar</span>
                    <span>Custom</span>
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-neutral-500 tracking-wider">PRODUKSI</span>
                    <span className="text-[9px] text-muted-foreground font-normal mt-0.5">Progress</span>
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-neutral-500 tracking-wider">BARANG JADI</span>
                    <span className="text-[9px] text-muted-foreground font-normal mt-0.5">Progress</span>
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-neutral-500 tracking-wider">TERKIRIM</span>
                    <span className="text-[9px] text-muted-foreground font-normal mt-0.5">Progress</span>
                  </div>
                </TableHead>
                <TableHead className="text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-neutral-500 tracking-wider">TERSETTING</span>
                    <span className="text-[9px] text-muted-foreground font-normal mt-0.5">Progress</span>
                  </div>
                </TableHead>
                <TableHead className="text-center text-[10px] font-bold text-neutral-500 tracking-wider min-w-[100px]">STATUS AKHIR</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTableData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-sm text-muted-foreground h-24">
                    No items found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredTableData.map((row, i) => (
                  <TableRow key={i} className="hover:bg-neutral-50/50">
                    <TableCell className="text-center text-xs text-neutral-500">{row.no}</TableCell>
                    <TableCell>
                      <span className="text-xs font-bold text-neutral-800">{row.name}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-blue-600">{row.volDim.volume}</span>
                        <span className="text-[10px] text-muted-foreground">{row.volDim.dim} {row.volDim.satuan}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="text-xs font-bold text-neutral-900">{row.qty}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-medium text-emerald-600 uppercase">{row.poDivisi}</span>
                    </TableCell>
                    {/* Gambar Custom */}
                    <TableCell>
                      {row.originalItem.gambar_kerja?.file ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-blue-600 hover:bg-blue-50"
                            asChild
                          >
                            <a
                              href={row.originalItem.gambar_kerja.file.startsWith('http') || row.originalItem.gambar_kerja.file.startsWith('www')
                                ? row.originalItem.gambar_kerja.file
                                : `${(
                                  process.env.NEXT_PUBLIC_API_URL ||
                                  'http://localhost:8000'
                                ).replace('/api', '')}/storage/${
                                  row.originalItem.gambar_kerja.file
                                }`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        </div>
                      ) : row.originalItem.gambar_kerja?.tanpa_gambar ? (
                        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200 whitespace-nowrap">
                          Tanpa Gambar
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground italic">-</span>
                        </div>
                      )}
                    </TableCell>
                    {/* Produksi Progress */}
                    <TableCell>
                      <div 
                        className="flex items-center gap-2 min-w-[120px] cursor-pointer group hover:bg-blue-50 p-1.5 -ml-1.5 rounded-md transition-colors" 
                        onClick={() => openProduksiView(row.originalItem)}
                      >
                        <span className="text-xs font-bold text-neutral-700 w-8 text-right group-hover:text-blue-700 transition-colors">{Math.round(row.produksi.progress)}%</span>
                        <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden group-hover:bg-blue-100 transition-colors">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${row.produksi.progress}%` }} />
                        </div>
                      </div>
                    </TableCell>
                    {/* Packing Progress */}
                    <TableCell className="text-center">
                      {row.packing.text === '-' && row.packing.progress === 0 ? (
                        <span className="text-[10px] text-neutral-400">-</span>
                      ) : row.packing.text ? (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 px-2 py-0 h-5 text-[10px]">{row.packing.text}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    {/* Terkirim Progress */}
                    <TableCell className="text-center">
                      {row.terkirim.text && row.terkirim.text !== '-' ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 px-2 py-0 h-5 text-[10px]">{row.terkirim.text}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    {/* Tersetting Progress */}
                    <TableCell className="text-center">
                      {row.tersetting.text && row.tersetting.text !== '-' ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 px-2 py-0 h-5 text-[10px]">{row.tersetting.text}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "px-2 py-0.5 h-6 text-[10px] font-bold w-16 justify-center",
                          row.statusAkhir === 'Selesai' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                          row.statusAkhir === 'Sebagian' ? "bg-blue-50 text-blue-700 border-blue-200" :
                          row.statusAkhir === 'Belum' ? "bg-orange-50 text-orange-700 border-orange-200" :
                          "bg-neutral-100 text-neutral-500 border-neutral-200"
                        )}
                      >
                        {row.statusAkhir}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* View Produksi Progress Dialog */}
      <AlertDialog open={isProduksiViewOpen} onOpenChange={setIsProduksiViewOpen}>
        <AlertDialogContent className='max-w-3xl max-h-[90vh] overflow-y-auto'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2 text-lg font-bold'>
              <BarChart3 className='h-5 w-5 text-orange-500' />
              Detail Progres Produksi
            </AlertDialogTitle>
            <AlertDialogDescription>
              Melihat progress produksi untuk item: <strong>{produksiViewItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <div className='py-4 space-y-6'>
            {/* Summary Cards */}
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
              <div className='space-y-1 text-center p-3 bg-neutral-50 rounded-xl border border-neutral-100 flex flex-col justify-center'>
                <span className='text-[10px] font-bold text-neutral-500 uppercase tracking-wider'>Jumlah Order</span>
                <div className='text-2xl font-black text-neutral-800'>
                  {produksiViewItem?.jumlah || 0}
                </div>
              </div>
              <div className='space-y-1 text-center p-3 bg-indigo-50 rounded-xl border border-indigo-100 flex flex-col justify-center'>
                <span className='text-[10px] font-bold text-indigo-800 uppercase tracking-wider'>Menggunakan Stok</span>
                <div className='text-2xl font-black text-indigo-600'>
                  {produksiViewItem?.produksi?.menggunakan_stok || 0}
                </div>
              </div>
              <div className='space-y-1 text-center p-3 bg-blue-50/70 rounded-xl border border-blue-100 flex flex-col justify-center'>
                <span className='text-[10px] font-bold text-blue-800 uppercase tracking-wider'>Tanggal Mulai</span>
                <div className='text-xs sm:text-sm font-bold text-blue-700 truncate'>
                  {formatTgl(produksiOverallDates.start)}
                </div>
              </div>
              <div className='space-y-1 text-center p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 flex flex-col justify-center'>
                <span className='text-[10px] font-bold text-emerald-800 uppercase tracking-wider'>Tanggal Selesai</span>
                <div className='text-xs sm:text-sm font-bold text-emerald-700 truncate'>
                  {formatTgl(produksiOverallDates.end)}
                </div>
              </div>
            </div>

            {/* Total Progress Bar */}
            <div className='space-y-1.5 p-3.5 bg-orange-50/70 rounded-xl border border-orange-100'>
              <div className='flex items-center justify-between text-xs'>
                <span className='font-bold text-orange-900 uppercase tracking-wider'>Total Progress Produksi</span>
                <div className='flex items-baseline gap-1'>
                  <span className='text-xl font-black text-orange-600'>{Math.round(produksiViewItem?.produksi?.persen || 0)}</span>
                  <span className='text-xs font-bold text-orange-400'>%</span>
                </div>
              </div>
              <Progress value={produksiViewItem?.produksi?.persen || 0} className='h-2 bg-orange-200/50 w-full' />
            </div>

            {/* Mesin & Manual Grid */}
            <div className='grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6'>
              {/* Mesin Section */}
              <div className='space-y-3'>
                <h4 className='font-bold text-xs text-neutral-500 uppercase tracking-widest border-b pb-2 flex items-center gap-2'>
                  <Activity className='h-3.5 w-3.5 text-orange-500' />
                  Tahapan Mesin
                </h4>
                <div className='space-y-2.5'>
                  {[
                    {
                      label: 'Cold Press',
                      value: produksiViewItem?.produksi?.cold_press,
                      key: 'cold_press' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_cold_press,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_cold_press,
                    },
                    {
                      label: 'Running Saw',
                      value: produksiViewItem?.produksi?.running_saw,
                      key: 'running_saw' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_running_saw,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_running_saw,
                    },
                    {
                      label: 'Edging',
                      value: produksiViewItem?.produksi?.edging,
                      key: 'edging' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_edging,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_edging,
                    },
                    {
                      label: 'CNC',
                      value: produksiViewItem?.produksi?.cnc,
                      key: 'cnc' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_cnc,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_cnc,
                    },
                  ].map((field) => {
                    const isSkipped = produksiViewItem?.produksi?.skipped_fields?.includes(field.key);
                    return (
                      <div
                        key={field.key}
                        className={`p-3 rounded-xl border transition-colors ${
                          isSkipped
                            ? 'bg-neutral-50/70 border-neutral-200/70 opacity-70'
                            : 'bg-neutral-50/40 border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className='flex items-center justify-between mb-1.5'>
                          <span className='text-xs font-bold text-neutral-800'>{field.label}</span>
                          {isSkipped ? (
                            <Badge variant='secondary' className='text-[9px] bg-neutral-200 text-neutral-500 border-none font-medium'>SKIPPED</Badge>
                          ) : (
                            <span className='text-xs font-bold text-neutral-900'>
                              {field.value || 0} <span className='text-[10px] text-neutral-400 font-normal'>/ {produksiViewItem?.jumlah}</span>
                            </span>
                          )}
                        </div>

                        {!isSkipped ? (
                          <div className='grid grid-cols-2 gap-2 pt-2 border-t border-neutral-200/60 text-[11px]'>
                            <div className='flex flex-col'>
                              <span className='text-[10px] text-neutral-400 font-medium flex items-center gap-1'>
                                <Calendar className='h-3 w-3 text-neutral-400' />
                                Mulai:
                              </span>
                              <span className='font-medium text-neutral-700 truncate'>
                                {formatTgl(field.mulai)}
                              </span>
                            </div>
                            <div className='flex flex-col'>
                              <span className='text-[10px] text-neutral-400 font-medium flex items-center gap-1'>
                                <Calendar className='h-3 w-3 text-neutral-400' />
                                Selesai:
                              </span>
                              <span className='font-medium text-neutral-700 truncate'>
                                {formatTgl(field.selesai)}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <p className='text-[10px] text-neutral-400 italic pt-1 border-t border-neutral-200/60'>
                            Tahapan dilewati
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Manual Section */}
              <div className='space-y-3'>
                <h4 className='font-bold text-xs text-neutral-500 uppercase tracking-widest border-b pb-2 flex items-center gap-2'>
                  <User className='h-3.5 w-3.5 text-blue-500' />
                  Tahapan Manual
                </h4>
                <div className='space-y-2.5'>
                  {[
                    {
                      label: 'Tukang Kayu',
                      value: produksiViewItem?.produksi?.tukang_kayu,
                      key: 'tukang_kayu' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_tukang_kayu,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_tukang_kayu,
                    },
                    {
                      label: 'Tukang Jok',
                      value: produksiViewItem?.produksi?.tukang_jok,
                      key: 'tukang_jok' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_tukang_jok,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_tukang_jok,
                    },
                    {
                      label: 'Rakit',
                      value: produksiViewItem?.produksi?.rakit,
                      key: 'rakit' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_rakit,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_rakit,
                    },
                    {
                      label: 'Finishing',
                      value: produksiViewItem?.produksi?.finishing,
                      key: 'finishing' as const,
                      mulai: produksiViewItem?.produksi?.tanggal_mulai_finishing,
                      selesai: produksiViewItem?.produksi?.tanggal_selesai_finishing,
                    },
                  ].map((field) => {
                    const isSkipped = produksiViewItem?.produksi?.skipped_fields?.includes(field.key);
                    return (
                      <div
                        key={field.key}
                        className={`p-3 rounded-xl border transition-colors ${
                          isSkipped
                            ? 'bg-neutral-50/70 border-neutral-200/70 opacity-70'
                            : 'bg-neutral-50/40 border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className='flex items-center justify-between mb-1.5'>
                          <span className='text-xs font-bold text-neutral-800'>{field.label}</span>
                          {isSkipped ? (
                            <Badge variant='secondary' className='text-[9px] bg-neutral-200 text-neutral-500 border-none font-medium'>SKIPPED</Badge>
                          ) : (
                            <span className='text-xs font-bold text-neutral-900'>
                              {field.value || 0} <span className='text-[10px] text-neutral-400 font-normal'>/ {produksiViewItem?.jumlah}</span>
                            </span>
                          )}
                        </div>

                        {!isSkipped ? (
                          <div className='grid grid-cols-2 gap-2 pt-2 border-t border-neutral-200/60 text-[11px]'>
                            <div className='flex flex-col'>
                              <span className='text-[10px] text-neutral-400 font-medium flex items-center gap-1'>
                                <Calendar className='h-3 w-3 text-neutral-400' />
                                Mulai:
                              </span>
                              <span className='font-medium text-neutral-700 truncate'>
                                {formatTgl(field.mulai)}
                              </span>
                            </div>
                            <div className='flex flex-col'>
                              <span className='text-[10px] text-neutral-400 font-medium flex items-center gap-1'>
                                <Calendar className='h-3 w-3 text-neutral-400' />
                                Selesai:
                              </span>
                              <span className='font-medium text-neutral-700 truncate'>
                                {formatTgl(field.selesai)}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <p className='text-[10px] text-neutral-400 italic pt-1 border-t border-neutral-200/60'>
                            Tahapan dilewati
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <AlertDialogFooter className='border-t pt-4'>
            <AlertDialogCancel className='bg-neutral-100 hover:bg-neutral-200 border-none'>Tutup</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Barang Supplier Progress Dialog */}
      <AlertDialog
        open={isSupplierViewOpen}
        onOpenChange={setIsSupplierViewOpen}
      >
        <AlertDialogContent className='max-w-xl'>
          <AlertDialogHeader>
            <AlertDialogTitle className='flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-neutral-800'>
              <Truck className='h-6 w-6 text-blue-500' />
              Detail Progres Supplier
            </AlertDialogTitle>
            <AlertDialogDescription className='text-sm text-neutral-500 mt-1'>
              Melihat progress supplier untuk item: <strong>{supplierViewItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className='py-4 space-y-6'>
            {/* Jumlah Order & Persen */}
            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-2 text-center p-4 bg-neutral-50 rounded-xl border border-neutral-100'>
                <span className='text-xs font-bold text-neutral-500 uppercase tracking-wider'>Jumlah Order</span>
                <div className='text-3xl font-black text-neutral-800'>
                  {supplierViewItem?.barang_supplier?.jumlah_order || supplierViewItem?.jumlah || 0}
                </div>
              </div>
              <div className='space-y-2 text-center p-4 bg-blue-50 rounded-xl border border-blue-100'>
                <span className='text-xs font-bold text-blue-800 uppercase tracking-wider'>Total Progress</span>
                <div className='flex items-baseline justify-center gap-1'>
                  <span className='text-3xl font-black text-blue-600'>
                    {typeof supplierViewItem?.barang_supplier?.persen === 'number'
                      ? supplierViewItem.barang_supplier.persen.toFixed(0)
                      : (Number(supplierViewItem?.barang_supplier?.persen) || 0).toFixed(0)}
                  </span>
                  <span className='text-xl font-bold text-blue-400'>%</span>
                </div>
              </div>
            </div>

            {/* Fields */}
            <div className='space-y-3'>
              <h4 className='font-bold text-xs text-neutral-500 uppercase tracking-widest border-b pb-2 flex items-center gap-2'>
                <Truck className='h-3.5 w-3.5 text-blue-500' />
                Tahapan Supplier
              </h4>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                {(
                  [
                    {
                      key: 'barang_dipesan' as const,
                      label: 'Barang Dipesan',
                      val: supplierViewItem?.barang_supplier?.barang_dipesan,
                      tanggal: supplierViewItem?.barang_supplier?.tanggal_barang_dipesan,
                    },
                    {
                      key: 'barang_tersedia' as const,
                      label: 'Barang Tersedia',
                      val: supplierViewItem?.barang_supplier?.barang_tersedia,
                      tanggal: supplierViewItem?.barang_supplier?.tanggal_barang_tersedia,
                    },
                    {
                      key: 'rakit' as const,
                      label: 'Rakit',
                      val: supplierViewItem?.barang_supplier?.rakit,
                      tanggal: supplierViewItem?.barang_supplier?.tanggal_rakit,
                    },
                    {
                      key: 'packing' as const,
                      label: 'Packing',
                      val: supplierViewItem?.barang_supplier?.packing,
                      tanggal: supplierViewItem?.barang_supplier?.tanggal_packing,
                    },
                  ]
                ).map(({ key, label, val, tanggal }) => {
                  const isSkipped = supplierViewItem?.barang_supplier?.skipped_fields?.includes(key);
                  const order = supplierViewItem?.barang_supplier?.jumlah_order || supplierViewItem?.jumlah || 0;
                  return (
                    <div
                      key={key}
                      className={`p-3 rounded-xl border transition-colors ${
                        isSkipped
                          ? 'bg-neutral-50/70 border-neutral-200/70 opacity-70'
                          : 'bg-neutral-50/40 border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className='flex items-center justify-between mb-1.5'>
                        <span className='text-xs font-bold text-neutral-800'>{label}</span>
                        {isSkipped ? (
                          <Badge variant='secondary' className='text-[9px] bg-neutral-200 text-neutral-500 border-none font-medium'>
                            SKIPPED
                          </Badge>
                        ) : (
                          <span className='text-xs font-bold text-neutral-900'>
                            {Number(val) || 0} <span className='text-[10px] text-neutral-400 font-normal'>/ {order}</span>
                          </span>
                        )}
                      </div>

                      {!isSkipped ? (
                        <div className='pt-2 border-t border-neutral-200/60 text-[11px]'>
                          <div className='flex items-center justify-between'>
                            <span className='text-[10px] text-neutral-400 font-medium flex items-center gap-1'>
                              <Calendar className='h-3 w-3 text-neutral-400' />
                              Tanggal:
                            </span>
                            <span className='font-semibold text-neutral-700 truncate'>
                              {formatTgl(tanggal)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className='text-[10px] text-neutral-400 italic pt-1 border-t border-neutral-200/60'>
                          Tahapan dilewati
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <AlertDialogFooter className='border-t pt-4'>
            <AlertDialogCancel className='bg-neutral-100 hover:bg-neutral-200 border-none'>Tutup</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
