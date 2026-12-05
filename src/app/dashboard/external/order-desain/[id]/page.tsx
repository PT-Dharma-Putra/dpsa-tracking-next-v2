'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  FileCheck,
  FileText,
  Paperclip,
  RefreshCw,
  Layers,
  ExternalLink,
} from 'lucide-react';

import { ClientOrderDesainService } from '@/features/dashboard/services/client-order-desain-service';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export default function ExternalOrderDesainDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = Number(params?.id);

  const { data: order, isLoading, isError } = useQuery({
    queryKey: ['external-order-desain-detail', orderId],
    queryFn: () => ClientOrderDesainService.getDetail(orderId),
    enabled: !!orderId,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-neutral-500">
        <RefreshCw className="h-8 w-8 animate-spin text-orange-600" />
        <p className="text-sm font-medium">Memuat detail Order Desain...</p>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-neutral-500">
        <AlertCircle className="h-10 w-10 text-rose-500" />
        <p className="text-base font-semibold text-neutral-800">
          Order Desain tidak ditemukan atau tidak termasuk dalam cakupan akses Anda
        </p>
        <Link href="/dashboard/external/order-desain">
          <Button variant="outline" size="sm">
            Kembali ke Daftar Order Desain
          </Button>
        </Link>
      </div>
    );
  }

  const parentProject = order.parent_project;
  const client = parentProject?.client;
  const historyList = order.progres || [];
  const subProjects = order.sub_projects || [];

  return (
    <div className="space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-neutral-200">
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push('/dashboard/external/order-desain')}
            className="rounded-full hover:bg-neutral-100 mt-0.5 shrink-0"
            title="Kembali ke Daftar Order Desain"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                {parentProject?.nama || 'Order Desain'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
              {client?.name && (
                <Badge
                  variant="outline"
                  className="bg-orange-50 text-orange-700 border-orange-200 text-xs font-semibold px-2 py-0.5 inline-flex items-center gap-1"
                >
                  <Building2 className="h-3 w-3 text-orange-600 shrink-0" />
                  <span>{client.name}</span>
                </Badge>
              )}

              <span className="flex items-center gap-1.5 text-xs text-neutral-600">
                <Clock className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                <span>
                  Target Selesai:{' '}
                  {order.target_selesai
                    ? format(new Date(order.target_selesai), 'dd MMMM yyyy', { locale: localeId })
                    : 'Belum ditentukan'}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2 ml-11 lg:ml-0 shrink-0">
          {order.jenis_order && (
            <>
              {order.jenis_order.includes('1') && (
                <Badge
                  variant="outline"
                  className="text-xs font-semibold bg-indigo-50/60 border-indigo-200 text-indigo-700"
                >
                  Desain Interior
                </Badge>
              )}
              {order.jenis_order.includes('2') && (
                <Badge
                  variant="outline"
                  className="text-xs font-semibold bg-purple-50/60 border-purple-200 text-purple-700"
                >
                  Desain Furniture
                </Badge>
              )}
            </>
          )}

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
            {order.status === 'Selesai' ? 'Selesai (ACC)' : order.status}
          </Badge>
        </div>
      </div>

      {/* ACC Final Highlight Banner (if already ACC) */}
      {order.status === 'Selesai' && order.acc_file_url && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50/60">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-900">Desain Telah Disetujui (ACC)</h3>
              <p className="text-xs text-emerald-700 mt-0.5">
                {order.acc_tanggal
                  ? `Tanggal ACC: ${format(new Date(order.acc_tanggal), 'dd MMMM yyyy', { locale: localeId })}`
                  : 'Dokumen desain bertanda tangan ACC tersedia untuk diunduh.'}
              </p>
            </div>
          </div>
          <a
            href={order.acc_file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700 bg-white border border-emerald-300 hover:bg-emerald-50 px-3.5 py-2 rounded-lg transition-colors shadow-xs shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Lihat / Unduh File ACC
          </a>
        </div>
      )}

      {/* Brief Attachment */}
      {order.file_url && (
        <div className="flex items-center justify-between p-3.5 bg-orange-50/50 rounded-lg border border-orange-100 text-xs">
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-orange-600 shrink-0" />
            <span className="text-neutral-700 font-medium">Dokumen Acuan / Brief Klien</span>
          </div>
          <a
            href={order.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-orange-600 hover:text-orange-800 font-semibold hover:underline inline-flex items-center gap-1"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh Lampiran Brief
          </a>
        </div>
      )}

      {/* Table: History Progres Desain (Read-Only) */}
      <Card className="border-neutral-200 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-neutral-50/70 border-b border-neutral-100 py-3.5 px-6">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-orange-600" />
            <div>
              <CardTitle className="text-base font-bold text-neutral-800">
                History Progres Desain ({historyList.length})
              </CardTitle>
              <CardDescription className="text-xs text-neutral-500">
                Rekam jejak tahapan desain, dokumen hasil desain, serta status review (Revisi / ACC).
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-neutral-50/50">
                <TableRow className="border-b border-neutral-200">
                  <TableHead className="w-[50px] text-center font-bold text-neutral-700 text-xs">
                    No
                  </TableHead>
                  <TableHead className="min-w-[130px] font-bold text-neutral-700 text-xs">
                    Tahap
                  </TableHead>
                  <TableHead className="min-w-[120px] font-bold text-neutral-700 text-xs">
                    File Desain
                  </TableHead>
                  <TableHead className="min-w-[130px] font-bold text-neutral-700 text-xs">
                    Tanggal Submit
                  </TableHead>
                  <TableHead className="min-w-[110px] font-bold text-neutral-700 text-xs">
                    Lama Review
                  </TableHead>
                  <TableHead className="min-w-[140px] font-bold text-neutral-700 text-xs">
                    Status Approval
                  </TableHead>
                  <TableHead className="min-w-[170px] font-bold text-neutral-700 text-xs">
                    Berkas Bukti (Revisi / ACC)
                  </TableHead>
                  <TableHead className="min-w-[200px] font-bold text-neutral-700 text-xs">
                    Keterangan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historyList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-neutral-400 text-xs">
                      Belum ada history progres desain yang diunggah oleh tim Studio.
                    </TableCell>
                  </TableRow>
                ) : (
                  historyList.map((item, idx) => (
                    <TableRow
                      key={item.id}
                      className="border-b border-neutral-100 hover:bg-neutral-50/60 transition-colors text-xs"
                    >
                      <TableCell className="text-center font-medium text-neutral-500">
                        {idx + 1}
                      </TableCell>

                      {/* Tahap */}
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            'font-bold text-xs whitespace-nowrap',
                            item.tahap === 1
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          )}
                        >
                          {item.nama_tahap}
                        </Badge>
                      </TableCell>

                      {/* File Desain */}
                      <TableCell>
                        {item.upload_file_url ? (
                          <a
                            href={item.upload_file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-orange-600 hover:text-orange-800 font-semibold hover:underline whitespace-nowrap"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Unduh File
                          </a>
                        ) : (
                          <span className="text-neutral-400 italic">Tidak ada file</span>
                        )}
                      </TableCell>

                      {/* Tanggal Submit */}
                      <TableCell className="text-neutral-600 whitespace-nowrap">
                        {item.tanggal_submit ? (
                          <span className="font-medium text-neutral-700">
                            {format(new Date(`${item.tanggal_submit}T00:00:00`), 'dd MMM yyyy', { locale: localeId })}
                          </span>
                        ) : item.created_at ? (
                          <div className="space-y-0.5">
                            <p className="font-medium text-neutral-700">
                              {format(new Date(item.created_at), 'dd MMM yyyy', {
                                locale: localeId,
                              })}
                            </p>
                            <p className="text-[10px] text-neutral-400">
                              {format(new Date(item.created_at), 'HH:mm')} WIB
                            </p>
                          </div>
                        ) : (
                          <span className="text-neutral-400 italic">-</span>
                        )}
                      </TableCell>

                      {/* Lama Review */}
                      <TableCell>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 border border-neutral-200 whitespace-nowrap">
                          <Clock className="h-3 w-3 text-neutral-500" />
                          <span>{item.lama_hari_review ?? 0} Hari</span>
                        </div>
                      </TableCell>

                      {/* Status Approval + Tanggal dibawah badge */}
                      <TableCell>
                        {item.status_approval === 'acc' ? (
                          <div className="space-y-1">
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold text-xs flex items-center gap-1 w-fit whitespace-nowrap">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              ACC
                            </Badge>
                            {item.tanggal_approval && (
                              <p className="text-[11px] text-neutral-500 flex items-center gap-1 whitespace-nowrap">
                                <Calendar className="h-3 w-3 text-emerald-600 shrink-0" />
                                <span>
                                  {format(new Date(item.tanggal_approval), 'dd MMM yyyy', {
                                    locale: localeId,
                                  })}
                                </span>
                              </p>
                            )}
                          </div>
                        ) : item.status_approval === 'revisi' ? (
                          <div className="space-y-1">
                            <Badge className="bg-rose-50 text-rose-700 border-rose-300 font-semibold text-xs flex items-center gap-1 w-fit whitespace-nowrap">
                              <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                              Revisi
                            </Badge>
                            {item.tanggal_approval && (
                              <p className="text-[11px] text-neutral-500 flex items-center gap-1 whitespace-nowrap">
                                <Calendar className="h-3 w-3 text-rose-500 shrink-0" />
                                <span>
                                  {format(new Date(item.tanggal_approval), 'dd MMM yyyy', {
                                    locale: localeId,
                                  })}
                                </span>
                              </p>
                            )}
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-amber-50 text-amber-700 border-amber-300 font-medium text-xs flex items-center gap-1 w-fit whitespace-nowrap"
                          >
                            <Clock className="h-3.5 w-3.5 text-amber-600" />
                            Sedang di Review
                          </Badge>
                        )}
                      </TableCell>

                      {/* Berkas Bukti (Read-Only) */}
                      <TableCell>
                        {item.status_approval === 'acc' ? (
                          item.file_acc_url ? (
                            <a
                              href={item.file_acc_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-semibold hover:underline text-xs whitespace-nowrap"
                            >
                              <FileCheck className="h-3.5 w-3.5 text-emerald-600" />
                              Lihat File ACC
                            </a>
                          ) : (
                            <span className="text-neutral-400 italic">Belum ada file ACC</span>
                          )
                        ) : item.status_approval === 'revisi' ? (
                          item.file_revisi_url ? (
                            <a
                              href={item.file_revisi_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold hover:underline text-xs whitespace-nowrap"
                            >
                              <FileText className="h-3.5 w-3.5 text-rose-600" />
                              Lihat PDF Revisi
                            </a>
                          ) : (
                            <span className="text-neutral-400 italic">Belum ada PDF revisi</span>
                          )
                        ) : item.file_revisi_url ? (
                          <a
                            href={item.file_revisi_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold hover:underline text-xs whitespace-nowrap"
                          >
                            <FileText className="h-3.5 w-3.5 text-rose-600" />
                            Lihat PDF Revisi
                          </a>
                        ) : (
                          <span className="text-neutral-400 italic">Menunggu review</span>
                        )}
                      </TableCell>

                      {/* Keterangan */}
                      <TableCell className="max-w-[240px] text-neutral-700">
                        <div className="space-y-1">
                          {item.keterangan ? (
                            <p className="line-clamp-2" title={item.keterangan}>
                              {item.keterangan}
                            </p>
                          ) : (
                            <span className="text-neutral-400 italic">-</span>
                          )}
                          {item.catatan_approval && (
                            <div className="text-[11px] text-neutral-500 bg-neutral-50 p-1.5 rounded border border-neutral-200">
                              <span className="font-semibold text-neutral-700">
                                Catatan Review:
                              </span>{' '}
                              {item.catatan_approval}
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Linked Sub-Projects / SPK */}
      {subProjects.length > 0 && (
        <Card className="border-neutral-200 shadow-sm bg-white overflow-hidden">
          <CardHeader className="bg-neutral-50/70 border-b border-neutral-100 py-3.5 px-6">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-orange-600" />
              <div>
                <CardTitle className="text-base font-bold text-neutral-800">
                  Projek / SPK Terkait ({subProjects.length})
                </CardTitle>
                <CardDescription className="text-xs text-neutral-500">
                  Daftar projek pelaksanaan (SPK) yang terhubung dengan order desain ini.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {subProjects.map((sp) => (
                <div
                  key={sp.id}
                  className="p-3.5 rounded-lg border border-neutral-200 bg-neutral-50/40 flex items-center justify-between gap-3 hover:border-orange-200 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-neutral-900 truncate">{sp.name}</p>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-neutral-500">
                      {sp.nomor_spk ? (
                        <Badge
                          variant="outline"
                          className="bg-white border-neutral-200 text-neutral-700 text-[10px] font-mono"
                        >
                          SPK: {sp.nomor_spk}
                        </Badge>
                      ) : (
                        <span className="italic text-[11px]">Belum ada SPK</span>
                      )}
                      <Badge variant="secondary" className="text-[10px]">
                        {sp.status}
                      </Badge>
                    </div>
                  </div>
                  <Link href={`/dashboard/external/projects/${sp.id}`} className="shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs border-orange-200 text-orange-700 hover:bg-orange-50"
                    >
                      View Details
                      <ExternalLink className="h-3 w-3 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
