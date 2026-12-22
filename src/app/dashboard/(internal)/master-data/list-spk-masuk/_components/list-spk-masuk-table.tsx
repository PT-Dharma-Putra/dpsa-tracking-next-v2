"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    ColumnDef,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from "@tanstack/react-table";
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
    ChevronDown,
    Columns3,
    Calendar,
    AlertCircle,
    MoreHorizontal,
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
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

interface SpkColumnMeta {
    label: string;
    headerClassName?: string;
    cellClassName?: string;
    skeletonCellClassName?: string;
    skeletonRender?: () => React.ReactNode;
}

const COLUMN_VISIBILITY_STORAGE_KEY = "list-spk-masuk-column-visibility";
const LOCKED_COLUMNS = new Set(["no", "no_spk", "actions"]);

export function ListSpkMasukTable() {
    const queryClient = useQueryClient();

    // Filters and pagination state
    const [page, setPage] = React.useState(1);
    const [perPage, setPerPage] = React.useState(10);
    const [search, setSearch] = React.useState("");
    const [debouncedSearch, setDebouncedSearch] = React.useState("");
    const [marketingFilter, setMarketingFilter] = React.useState<string>("all");
    const [uploadFilter, setUploadFilter] = React.useState<string>("all");

    // Column visibility state (persisted to localStorage safely after mount)
    const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
    const [isVisibilityHydrated, setIsVisibilityHydrated] = React.useState(false);

    React.useEffect(() => {
        try {
            const saved = window.localStorage.getItem(COLUMN_VISIBILITY_STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved) as VisibilityState;
                if (parsed && typeof parsed === "object") {
                    const sanitized: VisibilityState = {};
                    for (const [key, value] of Object.entries(parsed)) {
                        if (!LOCKED_COLUMNS.has(key) && typeof value === "boolean") {
                            sanitized[key] = value;
                        }
                    }
                    setColumnVisibility(sanitized);
                }
            }
        } catch {
            // Ignore malformed storage values
        } finally {
            setIsVisibilityHydrated(true);
        }
    }, []);

    React.useEffect(() => {
        if (!isVisibilityHydrated) return;
        try {
            window.localStorage.setItem(
                COLUMN_VISIBILITY_STORAGE_KEY,
                JSON.stringify(columnVisibility)
            );
        } catch {
            // Ignore storage write errors
        }
    }, [columnVisibility, isVisibilityHydrated]);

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

    const handleEdit = React.useCallback((item: ListSpkMasuk) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    }, []);

    const handleDelete = React.useCallback((item: ListSpkMasuk) => {
        setItemToDelete(item);
        setIsDeleteDialogOpen(true);
    }, []);

    const formatDateSafe = React.useCallback((dateString?: string | null) => {
        if (!dateString) return "-";
        try {
            const parsed = parseISO(dateString);
            return format(parsed, "dd MMM yyyy", { locale: localeId });
        } catch {
            return dateString;
        }
    }, []);

    const items = React.useMemo(() => response?.data || [], [response?.data]);
    const meta = React.useMemo(
        () =>
            response?.meta || {
                current_page: 1,
                last_page: 1,
                per_page: perPage,
                total: 0,
                from: 0,
                to: 0,
            },
        [response?.meta, perPage]
    );
    const stats = response?.stats || {
        total: meta.total || 0,
        uploaded: 0,
        not_uploaded: 0,
    };

    const columns = React.useMemo<ColumnDef<ListSpkMasuk>[]>(
        () => [
            {
                id: "no",
                header: "No",
                enableHiding: false,
                meta: {
                    label: "No",
                    headerClassName:
                        "w-[52px] text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 first:pl-4",
                    cellClassName:
                        "py-2.5 first:pl-4 text-center font-medium text-neutral-400 text-xs",
                    skeletonCellClassName: "py-3 first:pl-4 text-center",
                    skeletonRender: () => (
                        <div className="h-3 w-5 bg-neutral-100 rounded animate-pulse mx-auto" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) => (meta.current_page - 1) * meta.per_page + row.index + 1,
            },
            {
                id: "tanggal_spk_masuk",
                accessorKey: "tanggal_spk_masuk",
                header: "Tgl Masuk",
                enableHiding: true,
                meta: {
                    label: "Tgl Masuk",
                    headerClassName:
                        "min-w-[115px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName:
                        "py-2.5 font-medium whitespace-nowrap text-xs text-neutral-600",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <Calendar className="h-3 w-3 text-neutral-400 shrink-0" />
                        <span>{formatDateSafe(row.original.tanggal_spk_masuk)}</span>
                    </div>
                ),
            },
            {
                id: "no_spk",
                accessorKey: "no_spk",
                header: "No. SPK",
                enableHiding: false,
                meta: {
                    label: "No. SPK",
                    headerClassName:
                        "min-w-[155px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName:
                        "py-2.5 text-[13px] font-semibold text-neutral-900 group-hover:text-orange-600 transition-colors",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-3.5 w-32 bg-neutral-100 rounded animate-pulse" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) => row.original.no_spk,
            },
            {
                id: "nama_projek",
                accessorKey: "nama_projek",
                header: "Nama Projek",
                enableHiding: true,
                meta: {
                    label: "Nama Projek",
                    headerClassName:
                        "min-w-[200px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName:
                        "py-2.5 text-neutral-700 text-xs font-medium max-w-[240px] truncate",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-3.5 w-40 bg-neutral-100 rounded animate-pulse" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) => (
                    <span className="block truncate" title={row.original.nama_projek}>
                        {row.original.nama_projek}
                    </span>
                ),
            },
            {
                id: "client",
                accessorFn: (row) => row.client?.name ?? "",
                header: "Client",
                enableHiding: true,
                meta: {
                    label: "Client",
                    headerClassName:
                        "min-w-[160px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName: "py-2.5 text-xs",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-3.5 w-28 bg-neutral-100 rounded animate-pulse" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                        <span
                            className="font-medium text-neutral-700 truncate max-w-[170px]"
                            title={row.original.client?.name}
                        >
                            {row.original.client?.name || "-"}
                        </span>
                    </div>
                ),
            },
            {
                id: "marketing",
                accessorFn: (row) => row.marketing?.name ?? "",
                header: "Marketing",
                enableHiding: true,
                meta: {
                    label: "Marketing",
                    headerClassName:
                        "min-w-[135px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName: "py-2.5 text-xs",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-3 w-24 bg-neutral-100 rounded animate-pulse" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) =>
                    row.original.marketing ? (
                        <div className="flex items-center gap-1.5">
                            <UserIcon className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                            <span className="text-neutral-700 font-medium">
                                {row.original.marketing.name}
                            </span>
                        </div>
                    ) : (
                        <span className="text-neutral-300">-</span>
                    ),
            },
            {
                id: "is_uploaded",
                accessorKey: "is_uploaded",
                header: "Status Upload",
                enableHiding: true,
                meta: {
                    label: "Status Upload",
                    headerClassName:
                        "text-center h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName: "py-2.5 text-center",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-5 w-24 bg-neutral-100 rounded-full animate-pulse mx-auto" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) =>
                    row.original.is_uploaded ? (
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
                    ),
            },
            {
                id: "tanggal_upload",
                accessorKey: "tanggal_upload",
                header: "Tgl Upload",
                enableHiding: true,
                meta: {
                    label: "Tgl Upload",
                    headerClassName:
                        "min-w-[115px] h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500",
                    cellClassName: "py-2.5 text-xs text-neutral-500 whitespace-nowrap",
                    skeletonCellClassName: "py-3",
                    skeletonRender: () => (
                        <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) =>
                    row.original.tanggal_upload ? (
                        formatDateSafe(row.original.tanggal_upload)
                    ) : (
                        <span className="text-neutral-300">-</span>
                    ),
            },
            {
                id: "actions",
                header: "Aksi",
                enableHiding: false,
                meta: {
                    label: "Aksi",
                    headerClassName:
                        "w-[68px] text-right h-9 text-[11px] font-bold uppercase tracking-wider text-neutral-500 last:pr-4",
                    cellClassName: "py-2.5 last:pr-4 text-right",
                    skeletonCellClassName: "py-3 last:pr-4",
                    skeletonRender: () => (
                        <div className="flex justify-end">
                            <div className="h-7 w-7 bg-neutral-100 rounded-md animate-pulse" />
                        </div>
                    ),
                } satisfies SpkColumnMeta,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 p-0 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 data-[state=open]:bg-neutral-100"
                                >
                                    <span className="sr-only">Buka menu aksi</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-36">
                                <DropdownMenuLabel className="text-xs font-semibold text-neutral-600">
                                    Aksi
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => handleEdit(row.original)}
                                    className="text-xs cursor-pointer"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => handleDelete(row.original)}
                                    className="text-xs cursor-pointer"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Hapus
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                ),
            },
        ],
        [meta.current_page, meta.per_page, formatDateSafe, handleEdit, handleDelete]
    );

    const table = useReactTable({
        data: items,
        columns,
        getCoreRowModel: getCoreRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        state: {
            columnVisibility,
        },
        getRowId: (row) => String(row.id),
    });

    const visibleColumns = table.getVisibleLeafColumns();
    const visibleColumnCount = visibleColumns.length;
    const hideableColumns = table
        .getAllColumns()
        .filter((column) => column.getCanHide());
    const hiddenColumnCount = hideableColumns.filter(
        (column) => !column.getIsVisible()
    ).length;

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

                        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50 text-xs font-medium shrink-0"
                                    >
                                        <Columns3 className="mr-1.5 h-3.5 w-3.5 text-neutral-500" />
                                        Customize Columns
                                        {hiddenColumnCount > 0 && (
                                            <Badge
                                                variant="secondary"
                                                className="ml-1.5 h-4 px-1.5 text-[10px] font-semibold bg-orange-100 text-orange-700 hover:bg-orange-100"
                                            >
                                                {hideableColumns.length - hiddenColumnCount}/{hideableColumns.length}
                                            </Badge>
                                        )}
                                        <ChevronDown className="ml-1.5 h-3.5 w-3.5 text-neutral-400" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuLabel className="text-xs font-semibold text-neutral-600">
                                        Tampilkan Kolom
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {hideableColumns.map((column) => {
                                        const colMeta = column.columnDef.meta as
                                            | SpkColumnMeta
                                            | undefined;
                                        return (
                                            <DropdownMenuCheckboxItem
                                                key={column.id}
                                                className="text-xs cursor-pointer"
                                                checked={column.getIsVisible()}
                                                onCheckedChange={(value) =>
                                                    column.toggleVisibility(!!value)
                                                }
                                                onSelect={(e) => e.preventDefault()}
                                            >
                                                {colMeta?.label ?? column.id}
                                            </DropdownMenuCheckboxItem>
                                        );
                                    })}
                                    {hiddenColumnCount > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => table.resetColumnVisibility()}
                                                className="text-xs justify-center text-orange-600 focus:text-orange-700 font-medium cursor-pointer"
                                            >
                                                Reset Default
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <Button
                                onClick={handleCreate}
                                size="sm"
                                className="h-8 bg-orange-600 hover:bg-orange-700 text-white shadow-sm text-xs font-semibold shrink-0"
                            >
                                <Plus className="mr-1.5 h-3.5 w-3.5" />
                                Tambah Data
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Main Table */}
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader className="bg-neutral-50/60">
                            {table.getHeaderGroups().map((headerGroup) => (
                                <TableRow
                                    key={headerGroup.id}
                                    className="border-b border-neutral-100 hover:bg-transparent"
                                >
                                    {headerGroup.headers.map((header) => {
                                        const colMeta = header.column.columnDef.meta as
                                            | SpkColumnMeta
                                            | undefined;
                                        return (
                                            <TableHead
                                                key={header.id}
                                                className={colMeta?.headerClassName}
                                            >
                                                {header.isPlaceholder
                                                    ? null
                                                    : flexRender(
                                                          header.column.columnDef.header,
                                                          header.getContext()
                                                      )}
                                            </TableHead>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <TableRow
                                        key={i}
                                        className="border-b border-neutral-100 hover:bg-transparent"
                                    >
                                        {visibleColumns.map((column) => {
                                            const colMeta = column.columnDef.meta as
                                                | SpkColumnMeta
                                                | undefined;
                                            return (
                                                <TableCell
                                                    key={column.id}
                                                    className={
                                                        colMeta?.skeletonCellClassName ?? "py-3"
                                                    }
                                                >
                                                    {colMeta?.skeletonRender ? (
                                                        colMeta.skeletonRender()
                                                    ) : (
                                                        <div className="h-3 w-24 bg-neutral-100 rounded animate-pulse" />
                                                    )}
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                ))
                            ) : isError ? (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell
                                        colSpan={visibleColumnCount}
                                        className="h-48 text-center"
                                    >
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
                            ) : table.getRowModel().rows.length === 0 ? (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell
                                        colSpan={visibleColumnCount}
                                        className="h-48 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center py-6">
                                            <div className="h-11 w-11 rounded-full bg-neutral-50 border border-neutral-100 flex items-center justify-center mb-2.5">
                                                <FileText className="h-5 w-5 text-neutral-300" />
                                            </div>
                                            <p className="text-sm font-semibold text-neutral-700 mb-0.5">
                                                Belum ada data SPK Masuk
                                            </p>
                                            <p className="text-xs text-neutral-400">
                                                Klik tombol &quot;Tambah Data&quot; untuk mencatat data baru.
                                            </p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow
                                        key={row.id}
                                        className="group hover:bg-orange-50/30 border-b border-neutral-100 transition-colors"
                                    >
                                        {row.getVisibleCells().map((cell) => {
                                            const colMeta = cell.column.columnDef.meta as
                                                | SpkColumnMeta
                                                | undefined;
                                            return (
                                                <TableCell
                                                    key={cell.id}
                                                    className={colMeta?.cellClassName}
                                                >
                                                    {flexRender(
                                                        cell.column.columnDef.cell,
                                                        cell.getContext()
                                                    )}
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                ))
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
