"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    Plus,
    Pencil,
    Trash2,
    Loader2,
    Search,
    FileText,
    CheckCircle2,
    Clock,
    User as UserIcon,
    Building2,
    ChevronLeft,
    ChevronRight,
    Calendar,
    AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import {
    ListSpkMasuk,
    ListSpkMasukService,
} from "@/features/list-spk-masuk/services/list-spk-masuk-service";
import { ListSpkMasukFormDialog } from "./list-spk-masuk-form-dialog";

export function ListSpkMasukTable() {
    const queryClient = useQueryClient();

    // Filters and pagination state
    const [page, setPage] = React.useState(1);
    const [perPage, setPerPage] = React.useState(10);
    const [search, setSearch] = React.useState("");
    const [debouncedSearch, setDebouncedSearch] = React.useState("");
    const [marketingFilter, setMarketingFilter] = React.useState<string>("all");
    const [uploadFilter, setUploadFilter] = React.useState<string>("all");

    // Modal state
    const [isFormOpen, setIsFormOpen] = React.useState(false);
    const [selectedItem, setSelectedItem] = React.useState<ListSpkMasuk | null>(null);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [itemToDelete, setItemToDelete] = React.useState<ListSpkMasuk | null>(null);

    // Debounce search input
    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 350);
        return () => clearTimeout(timer);
    }, [search]);

    // Query Data
    const { data: response, isLoading, isError, refetch } = useQuery({
        queryKey: ["list-spk-masuk", page, perPage, debouncedSearch, marketingFilter, uploadFilter],
        queryFn: () =>
            ListSpkMasukService.getAll({
                page,
                per_page: perPage,
                search: debouncedSearch || undefined,
                marketing_id: marketingFilter !== "all" ? Number(marketingFilter) : undefined,
                is_uploaded:
                    uploadFilter === "uploaded"
                        ? true
                        : uploadFilter === "not_uploaded"
                        ? false
                        : undefined,
            }),
    });

    // Query marketing list for filter
    const { data: marketings = [] } = useQuery({
        queryKey: ["marketing-users-list"],
        queryFn: ListSpkMasukService.getMarketings,
    });

    // Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: (id: number) => ListSpkMasukService.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["list-spk-masuk"] });
            toast.success("Data SPK Masuk berhasil dihapus");
            setIsDeleteDialogOpen(false);
            setItemToDelete(null);
        },
        onError: (err: any) => {
            const errorMsg = err?.response?.data?.message || "Gagal menghapus data";
            toast.error(errorMsg);
        },
    });

    const handleCreate = () => {
        setSelectedItem(null);
        setIsFormOpen(true);
    };

    const handleEdit = (item: ListSpkMasuk) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    };

    const handleDelete = (item: ListSpkMasuk) => {
        setItemToDelete(item);
        setIsDeleteDialogOpen(true);
    };

    const formatDateSafe = (dateString?: string | null) => {
        if (!dateString) return "-";
        try {
            const parsed = parseISO(dateString);
            return format(parsed, "dd MMM yyyy", { locale: localeId });
        } catch {
            return dateString;
        }
    };

    const items = response?.data || [];
    const meta = response?.meta || {
        current_page: 1,
        last_page: 1,
        per_page: perPage,
        total: 0,
        from: 0,
        to: 0,
    };
    const stats = response?.stats || {
        total: meta.total || 0,
        uploaded: 0,
        not_uploaded: 0,
    };

    const statCards = [
        {
            key: "all",
            label: "Total SPK Masuk",
            value: stats.total,
            icon: FileText,
            color: "text-orange-600",
            bg: "bg-orange-50",
            border: "border-orange-100",
            activeClass: "border-orange-300 ring-1 ring-orange-200 bg-orange-50/20",
        },
        {
            key: "uploaded",
            label: "Sudah Upload",
            value: stats.uploaded,
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            border: "border-emerald-100",
            activeClass: "border-emerald-300 ring-1 ring-emerald-200 bg-emerald-50/20",
        },
        {
            key: "not_uploaded",
            label: "Belum Upload",
            value: stats.not_uploaded,
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50",
            border: "border-amber-100",
            activeClass: "border-amber-300 ring-1 ring-amber-200 bg-amber-50/20",
        },
    ] as const;

    return (
        <div className="flex flex-col gap-3 pt-3 md:pt-4 pb-4 font-sans">
            {/* Compact Page Header - Dashboard Style */}
            <div>
                <h1 className="text-xl font-bold tracking-tight text-neutral-900 leading-none">
                    List SPK Masuk
                </h1>
                <p className="text-neutral-500 font-medium mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span>Pencatatan dan pengelolaan surat perintah kerja yang diterima dari klien.</span>
                </p>
            </div>

            {/* Compact KPI Stats Row (Interactive Filter) - Dashboard StatsOverview Style */}
            {isLoading && !response ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-[68px] rounded-xl border border-neutral-100 bg-white animate-pulse">
                            <div className="p-3 flex items-center gap-3">
                                <div className="h-9 w-9 rounded-lg bg-neutral-100" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-2.5 w-20 bg-neutral-100 rounded" />
                                    <div className="h-5 w-10 bg-neutral-100 rounded" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {statCards.map((stat) => {
                        const isActive = uploadFilter === stat.key;
                        return (
                            <button
                                key={stat.key}
                                type="button"
                                onClick={() => {
                                    setUploadFilter(
                                        stat.key === "all"
                                            ? "all"
                                            : uploadFilter === stat.key
                                            ? "all"
                                            : stat.key
                                    );
                                    setPage(1);
                                }}
                                className={cn(
                                    "rounded-xl border bg-white p-3 transition-all hover:shadow-sm text-left cursor-pointer select-none",
                                    isActive ? stat.activeClass : stat.border
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <div
                                        className={cn(
                                            "h-9 w-9 rounded-lg flex items-center justify-center shrink-0",
                                            stat.bg
                                        )}
                                    >
                                        <stat.icon className={cn("h-4 w-4", stat.color)} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider truncate">
                                            {stat.label}
                                        </p>
                                        <p className={cn("text-xl font-bold leading-tight", stat.color)}>
                                            {stat.value}
                                        </p>
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Main Table Card - Flush Edge-to-Edge */}
            <div className="rounded-xl border border-neutral-200 shadow-sm bg-white overflow-hidden">
                {/* Card Header & Toolbar */}
                <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/30 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4 text-orange-600" />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-neutral-800 leading-none">
                                Daftar SPK Masuk
                            </h2>
                            <p className="text-[10px] text-neutral-500 mt-0.5">
                                {meta.total} Data Ditemukan
                            </p>
                        </div>
                    </div>

                    {/* Search, Marketing Filter & Tambah SPK Masuk */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
                                <Input
                                    placeholder="Cari No SPK, Projek, Client..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-8 h-8 text-xs bg-white border-neutral-200 focus-visible:ring-orange-500/20 focus-visible:border-orange-400"
                                />
                            </div>

                            <div className="w-full sm:w-[175px] shrink-0">
                                <Select
                                    value={marketingFilter}
                                    onValueChange={(val) => {
                                        setMarketingFilter(val);
                                        setPage(1);
                                    }}
                                >
                                    <SelectTrigger className="h-8 bg-white border-neutral-200 text-xs">
                                        <SelectValue placeholder="Semua Marketing" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all" className="text-xs">Semua Marketing</SelectItem>
                                        {marketings.map((m) => (
                                            <SelectItem key={m.id} value={String(m.id)} className="text-xs">
                                                {m.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <Button
                            onClick={handleCreate}
                            size="sm"
                            className="h-8 bg-orange-600 hover:bg-orange-700 text-white shadow-sm text-xs font-semibold shrink-0 self-start md:self-auto"
                        >
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            Tambah Data
                        </Button>
                    </div>
                </div>

                {/* Main Table */}
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-neutral-50/60">
                            <TableRow className="border-b border-neutral-100 hover:bg-transparent">
                                <TableHead className="w-[52px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 first:pl-4">
                                    No
                                </TableHead>
                                <TableHead className="min-w-[115px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    Tgl Masuk
                                </TableHead>
                                <TableHead className="min-w-[155px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    No. SPK
                                </TableHead>
                                <TableHead className="min-w-[200px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    Nama Projek
                                </TableHead>
                                <TableHead className="min-w-[160px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    Client
                                </TableHead>
                                <TableHead className="min-w-[135px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    Marketing
                                </TableHead>
                                <TableHead className="text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    Status Upload
                                </TableHead>
                                <TableHead className="min-w-[115px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                                    Tgl Upload
                                </TableHead>
                                <TableHead className="w-[90px] text-right h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 last:pr-4">
                                    Aksi
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow key={i} className="border-b border-neutral-100 hover:bg-transparent">
                                        <TableCell className="py-3 first:pl-4 text-center">
                                            <div className="h-3 w-5 bg-neutral-100 rounded animate-pulse mx-auto" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-3.5 w-32 bg-neutral-100 rounded animate-pulse" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-3.5 w-40 bg-neutral-100 rounded animate-pulse" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-3.5 w-28 bg-neutral-100 rounded animate-pulse" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-3 w-24 bg-neutral-100 rounded animate-pulse" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-5 w-24 bg-neutral-100 rounded-full animate-pulse mx-auto" />
                                        </TableCell>
                                        <TableCell className="py-3">
                                            <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                                        </TableCell>
                                        <TableCell className="py-3 last:pr-4">
                                            <div className="flex justify-end gap-1">
                                                <div className="h-7 w-7 bg-neutral-100 rounded-md animate-pulse" />
                                                <div className="h-7 w-7 bg-neutral-100 rounded-md animate-pulse" />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : isError ? (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell colSpan={9} className="h-48 text-center">
                                        <div className="flex flex-col items-center justify-center py-6">
                                            <div className="h-11 w-11 rounded-full bg-red-50 flex items-center justify-center mb-2.5">
                                                <AlertCircle className="h-5 w-5 text-red-500" />
                                            </div>
                                            <p className="text-sm font-semibold text-neutral-800 mb-0.5">
                                                Gagal memuat data SPK Masuk
                                            </p>
                                            <p className="text-xs text-neutral-500 mb-3">
                                                Terjadi kesalahan saat mengambil data dari server.
                                            </p>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => refetch()}
                                                className="h-8 text-xs border-neutral-200"
                                            >
                                                Coba Lagi
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : items.length === 0 ? (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell colSpan={9} className="h-48 text-center">
                                        <div className="flex flex-col items-center justify-center py-6">
                                            <div className="h-11 w-11 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center mb-2.5">
                                                <FileText className="h-5 w-5 text-neutral-300" />
                                            </div>
                                            <p className="text-sm font-semibold text-neutral-700 mb-0.5">
                                                Belum ada data SPK Masuk
                                            </p>
                                            <p className="text-xs text-neutral-400">
                                                Klik tombol &quot;Tambah SPK Masuk&quot; untuk mencatat data baru.
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                items.map((item, index) => {
                                    const rowNumber = (meta.current_page - 1) * meta.per_page + index + 1;
                                    return (
                                        <TableRow
                                            key={item.id}
                                            className="group hover:bg-orange-50/30 border-b border-neutral-100 transition-colors"
                                        >
                                            <TableCell className="py-2.5 first:pl-4 text-center font-medium text-neutral-400 text-xs">
                                                {rowNumber}
                                            </TableCell>
                                            <TableCell className="py-2.5 font-medium whitespace-nowrap text-xs text-neutral-600">
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar className="h-3 w-3 text-neutral-400 shrink-0" />
                                                    <span>{formatDateSafe(item.tanggal_spk_masuk)}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-2.5 text-[13px] font-semibold text-neutral-900 group-hover:text-orange-600 transition-colors">
                                                {item.no_spk}
                                            </TableCell>
                                            <TableCell
                                                className="py-2.5 text-neutral-700 text-xs font-medium max-w-[240px] truncate"
                                                title={item.nama_projek}
                                            >
                                                {item.nama_projek}
                                            </TableCell>
                                            <TableCell className="py-2.5 text-xs">
                                                <div className="flex items-center gap-1.5">
                                                    <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                                                    <span
                                                        className="font-medium text-neutral-700 truncate max-w-[170px]"
                                                        title={item.client?.name}
                                                    >
                                                        {item.client?.name || "-"}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-2.5 text-xs">
                                                {item.marketing ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <UserIcon className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                                                        <span className="text-neutral-700 font-medium">
                                                            {item.marketing.name}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-neutral-300">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-2.5 text-center">
                                                {item.is_uploaded ? (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none border bg-emerald-50 text-emerald-700 border-emerald-200"
                                                    >
                                                        <span className="w-1.5 h-1.5 rounded-full mr-1 bg-emerald-500" />
                                                        Sudah Upload
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="outline"
                                                        className="text-[10px] px-2 py-0 h-5 font-semibold shadow-none border bg-amber-50 text-amber-700 border-amber-200"
                                                    >
                                                        <span className="w-1.5 h-1.5 rounded-full mr-1 bg-amber-500" />
                                                        Belum Upload
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-2.5 text-xs text-neutral-500 whitespace-nowrap">
                                                {item.tanggal_upload ? (
                                                    formatDateSafe(item.tanggal_upload)
                                                ) : (
                                                    <span className="text-neutral-300">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-2.5 last:pr-4 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleEdit(item)}
                                                        className="h-7 w-7 text-neutral-500 hover:text-orange-600 hover:bg-orange-50"
                                                        title="Edit Data"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDelete(item)}
                                                        className="h-7 w-7 text-neutral-500 hover:text-red-600 hover:bg-red-50"
                                                        title="Hapus Data"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Pagination Footer - Flush */}
                {meta.total > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 border-t border-neutral-100 bg-neutral-50/30 text-xs text-neutral-500">
                        <p>
                            Menampilkan <span className="font-semibold text-neutral-800">{meta.from || 0}</span> -{" "}
                            <span className="font-semibold text-neutral-800">{meta.to || 0}</span> dari{" "}
                            <span className="font-semibold text-neutral-800">{meta.total}</span> data
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1.5">
                                <span className="text-neutral-500">Baris:</span>
                                <Select
                                    value={perPage.toString()}
                                    onValueChange={(val) => {
                                        setPerPage(Number(val));
                                        setPage(1);
                                    }}
                                >
                                    <SelectTrigger className="h-7 w-[70px] text-xs bg-white border-neutral-200">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">10</SelectItem>
                                        <SelectItem value="50">50</SelectItem>
                                        <SelectItem value="100">100</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page <= 1 || isLoading}
                                    className="h-7 px-2 text-xs bg-white border-neutral-200"
                                >
                                    <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                                    Sebelumnya
                                </Button>
                                <span className="px-2 text-xs font-medium text-neutral-700">
                                    Hal. {meta.current_page} / {meta.last_page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                                    disabled={page >= meta.last_page || isLoading}
                                    className="h-7 px-2 text-xs bg-white border-neutral-200"
                                >
                                    Berikutnya
                                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Form Dialog for Create and Edit */}
            <ListSpkMasukFormDialog
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                item={selectedItem}
            />

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Konfirmasi Hapus</AlertDialogTitle>
                        <AlertDialogDescription>
                            Apakah Anda yakin ingin menghapus data SPK Masuk{" "}
                            <span className="font-semibold text-neutral-800">
                                {itemToDelete?.no_spk} ({itemToDelete?.nama_projek})
                            </span>
                            ? Data yang dihapus tidak akan ditampilkan lagi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteMutation.isPending}>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => itemToDelete && deleteMutation.mutate(itemToDelete.id)}
                            disabled={deleteMutation.isPending}
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
