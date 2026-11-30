'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
} from 'lucide-react';
import { toast } from 'sonner';

import {
  parentProjectService,
  ParentProject,
  OrderDesainItem,
} from '@/features/projects/services/parent-project-service';
import { orderDesainService } from '@/features/projects/services/order-desain-service';
import { projectV2Service } from '@/features/projects/services/project-v2-service';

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
import { cn } from '@/lib/utils';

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

  // Fetch all projects (for linking existing project)
  const { data: allProjectsData } = useQuery({
    queryKey: ['all-projects-unassigned'],
    queryFn: () => projectV2Service.getProjects({}),
    enabled: !!parentId,
  });
  const unassignedProjects = (allProjectsData?.data || []).filter(
    (p: any) => !p.parent_project_id || p.parent_project_id === parentId
  );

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

  // Add Project Dialog State
  const [isAddProjectOpen, setIsAddProjectOpen] = React.useState(false);
  const [addProjectType, setAddProjectType] = React.useState<'new' | 'existing'>('new');
  const [newProjectName, setNewProjectName] = React.useState('');
  const [newProjectPrioritas, setNewProjectPrioritas] = React.useState<'Normal' | 'Urgent'>('Normal');
  const [newProjectCatatan, setNewProjectCatatan] = React.useState('');
  const [selectedExistingProjectId, setSelectedExistingProjectId] = React.useState<string>('');

  // Upload SPH / SPK / BAST Dialog States per Child Project
  const [activeUploadModal, setActiveUploadModal] = React.useState<{
    type: 'sph' | 'spk' | 'bast';
    projectId: number;
    projectName: string;
  } | null>(null);
  const [uploadFileTarget, setUploadFileTarget] = React.useState<File | null>(null);
  const [uploadNomorDoc, setUploadNomorDoc] = React.useState('');
  const [uploadTanggalDoc, setUploadTanggalDoc] = React.useState('');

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
          prioritas: newProjectPrioritas,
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
      return projectV2Service.uploadSPH(activeUploadModal.projectId, uploadFileTarget, nomor);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      toast.success('File SPH berhasil diunggah');
      setActiveUploadModal(null);
      setUploadFileTarget(null);
      setUploadNomorDoc('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengunggah SPH');
    },
  });

  // Mutation: Upload SPK
  const uploadSpkMutation = useMutation({
    mutationFn: async () => {
      if (!activeUploadModal || !uploadFileTarget) throw new Error('Pilih file SPK');
      if (!uploadNomorDoc.trim()) throw new Error('Nomor SPK wajib diisi');
      return projectV2Service.uploadSPK(activeUploadModal.projectId, uploadFileTarget, uploadNomorDoc.trim(), 'Normal');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-project', parentId] });
      toast.success('File SPK berhasil diunggah');
      setActiveUploadModal(null);
      setUploadFileTarget(null);
      setUploadNomorDoc('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mengunggah SPK');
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
  const isChargeEligible = orderDesain?.is_charge_eligible || (orderDesain?.revisi_count || 0) >= 3;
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
                  {isChargeNotified ? 'Pemberitahuan Charge Desain Telah Terkirim' : 'Batas Revisi Desain (3x) Telah Tercapai'}
                </h4>
                <p className={cn(
                  "text-xs mt-0.5",
                  isChargeNotified ? "text-purple-700" : "text-amber-700"
                )}>
                  {isChargeNotified
                    ? `Surat pemberitahuan charge desain telah diunggah pada ${orderDesain?.tanggal_charge_desain ? format(new Date(orderDesain.tanggal_charge_desain), 'dd MMM yyyy HH:mm', { locale: localeId }) : '-'}.`
                    : 'Desain pada parent project ini telah melewati 3 kali revisi. Marketing dapat mengunggah file PDF pemberitahuan charge desain kepada klien.'}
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
                        {orderDesain.prioritas === '2' ? 'Mendesak (Urgent)' : 'Biasa (Normal)'}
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
                      Pengerjaan progres dan upload revisi dilakukan di modul Studio.
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader className="bg-slate-50">
                        <TableRow>
                          <TableHead className="w-[140px] text-xs font-bold text-slate-700">Tahap</TableHead>
                          <TableHead className="w-[180px] text-xs font-bold text-slate-700">Periode</TableHead>
                          <TableHead className="text-xs font-bold text-slate-700">Hasil Desain</TableHead>
                          <TableHead className="text-xs font-bold text-slate-700">File Revisi (PDF)</TableHead>
                          <TableHead className="text-xs font-bold text-slate-700">Keterangan Studio</TableHead>
                          <TableHead className="w-[120px] text-xs font-bold text-slate-700">Pengunggah</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {!orderDesain.progres || orderDesain.progres.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-6 text-xs text-slate-400">
                              Belum ada progres desain yang diunggah oleh tim Studio.
                            </TableCell>
                          </TableRow>
                        ) : (
                          orderDesain.progres.map((p) => (
                            <TableRow key={p.id} className="text-xs">
                              <TableCell className="font-semibold text-slate-800">
                                <Badge variant="outline" className={cn(
                                  "font-semibold text-xs",
                                  p.tahap === 1 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-blue-50 text-blue-700 border-blue-200"
                                )}>
                                  {p.nama_tahap}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-slate-600">
                                {p.tanggal_mulai ? format(new Date(p.tanggal_mulai), 'dd/MM/yyyy') : '-'}
                                {' s/d '}
                                {p.tanggal_selesai ? format(new Date(p.tanggal_selesai), 'dd/MM/yyyy') : '-'}
                              </TableCell>
                              <TableCell>
                                {p.upload_file_url ? (
                                  <a
                                    href={p.upload_file_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-indigo-600 hover:text-indigo-800 font-semibold hover:underline inline-flex items-center gap-1"
                                  >
                                    <Download className="h-3 w-3" />
                                    Unduh Hasil
                                  </a>
                                ) : (
                                  <span className="text-slate-400 italic">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {p.file_revisi_url ? (
                                  <a
                                    href={p.file_revisi_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-rose-600 hover:text-rose-800 font-semibold hover:underline inline-flex items-center gap-1"
                                  >
                                    <FileText className="h-3 w-3" />
                                    PDF Revisi
                                  </a>
                                ) : (
                                  <span className="text-slate-400 italic">Tidak ada revisi</span>
                                )}
                              </TableCell>
                              <TableCell className="text-slate-600 max-w-[200px] truncate" title={p.keterangan || ''}>
                                {p.keterangan || '-'}
                              </TableCell>
                              <TableCell className="text-slate-500">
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
                  Setiap sub-projek mengelola upload SPH, SPK, import item, serta upload BAST.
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
                  <TableHead className="min-w-[140px] font-bold text-slate-700 text-xs text-center">BAST</TableHead>
                  <TableHead className="w-[120px] font-bold text-slate-700 text-xs text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {childProjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-slate-500">
                      <Layers className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-700">Belum ada sub-projek</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Klik tombol "Tambah Projek ke Parent" untuk menambahkan atau mengaitkan projek.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  childProjects.map((cp, idx) => {
                    const hasSpk = !!cp.spk?.nomor_spk || !!cp.spk_number;
                    const hasSph = !!cp.sphs && cp.sphs.length > 0;
                    const hasBast = !!cp.basts && cp.basts.length > 0;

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

                        {/* BAST */}
                        <TableCell className="text-center">
                          {hasBast ? (
                            <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[10px]">
                              BAST Selesai
                            </Badge>
                          ) : (
                            <Link href={`/dashboard/projects-v2/marketing/bast`}>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-[11px] px-2 text-purple-600 border-purple-200 hover:bg-purple-50"
                              >
                                <FileCheck className="h-3 w-3 mr-1" />
                                Kelola BAST
                              </Button>
                            </Link>
                          )}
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
                <Label className="text-xs font-semibold">Prioritas</Label>
                <Select value={newProjectPrioritas} onValueChange={(val: any) => setNewProjectPrioritas(val)}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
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
                <Select value={selectedExistingProjectId} onValueChange={setSelectedExistingProjectId}>
                  <SelectTrigger className="text-sm">
                    <SelectValue placeholder="Pilih projek eksisting..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {unassignedProjects.map((p: any) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name} {p.client?.name ? `(${p.client.name})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-slate-400">
                  Hanya menampilkan projek yang belum terafiliasi dengan parent project lain.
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
      <Dialog open={activeUploadModal !== null} onOpenChange={(open) => !open && setActiveUploadModal(null)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              {activeUploadModal?.type === 'sph' ? 'Upload Surat Penawaran Harga (SPH)' : 'Upload Surat Perintah Kerja (SPK)'}
            </DialogTitle>
            <DialogDescription>
              Projek: <span className="font-semibold text-slate-800">{activeUploadModal?.projectName}</span>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            <div className="space-y-1.5">
              <Label htmlFor="doc-nomor" className="text-xs font-semibold">
                {activeUploadModal?.type === 'spk' ? 'Nomor SPK' : 'Nomor SPH'} <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="doc-nomor"
                placeholder={activeUploadModal?.type === 'spk' ? 'Misal: SPK/2026/XI/001' : 'Misal: SPH/2026/XI/001'}
                value={uploadNomorDoc}
                onChange={(e) => setUploadNomorDoc(e.target.value)}
                className="text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-file" className="text-xs font-semibold">
                File Dokumen <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="doc-file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={(e) => setUploadFileTarget(e.target.files?.[0] || null)}
                className="text-xs file:text-xs"
              />
              <p className="text-[11px] text-slate-400">PDF atau Gambar (Maks. 10MB)</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setActiveUploadModal(null)}>
              Batal
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={() => {
                if (activeUploadModal?.type === 'sph') {
                  uploadSphMutation.mutate();
                } else if (activeUploadModal?.type === 'spk') {
                  uploadSpkMutation.mutate();
                }
              }}
              disabled={!uploadFileTarget || !uploadNomorDoc.trim()}
            >
              Simpan & Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
