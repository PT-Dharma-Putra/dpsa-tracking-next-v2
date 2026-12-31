"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  MoreHorizontal,
  Loader2,
  ArrowLeft,
  Building2,
  User,
  Calendar,
  FileText,
  Activity,
  ListChecks,
  CheckCircle2,
  Clock,
  Eye,
  ImageIcon,
  Upload,
  Package,
  ClipboardCheck,
  ChevronDown,
  Info,
  FileDown,
  Check,
  ChevronsUpDown,
  Copy,
  Search,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { format, differenceInDays } from "date-fns";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

import {
  projectV2Service,
  ProjectItemV2,
  TahapDesign,
  DesignProgres,
} from "@/features/projects/services/project-v2-service";
import { ProjectItemFormDialog } from "../../../_components/project-item-form-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const DEFAULT_LINK_GAMBAR_KERJA =
  "https://drive.google.com/drive/folders/12bicpEkDijxxBN2EWOvO8DFLocjCvfaX?usp=sharing";

const FORBIDDEN_DRIVE_FOLDER_ID = "12bicpEkDijxxBN2EWOvO8DFLocjCvfaX";

const isForbiddenGkUrl = (url: string): boolean => {
  const trimmed = url.trim();
  return (
    trimmed === DEFAULT_LINK_GAMBAR_KERJA ||
    trimmed.includes(FORBIDDEN_DRIVE_FOLDER_ID)
  );
};

function CopyableCode({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <span className="inline-flex items-center gap-1 group/copy">
      <span className="font-mono text-xs text-neutral-700">{code}</span>
      <button
        onClick={handleCopy}
        title="Salin kode barang"
        className="opacity-0 group-hover/copy:opacity-100 transition-opacity text-neutral-400 hover:text-blue-600 focus:opacity-100"
      >
        {copied ? (
          <Check className="h-3 w-3 text-emerald-500" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </button>
    </span>
  );
}

function CopyButton({ text, tooltip }: { text: string; tooltip?: string }) {
  const [copied, setCopied] = React.useState(false);
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success("Nomor SPK berhasil disalin!");
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      onClick={handleCopy}
      title={tooltip || "Salin"}
      className="text-neutral-400 hover:text-neutral-600 transition-colors inline-flex items-center justify-center p-0.5 rounded hover:bg-neutral-100"
    >
      {copied ? (
        <Check className="h-3 w-3 text-emerald-500" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}

export default function EngineerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const projectId = parseInt(params.id as string);

  const [isItemFormOpen, setIsItemFormOpen] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState<ProjectItemV2 | null>(
    null,
  );
  const [isItemDeleteDialogOpen, setIsItemDeleteDialogOpen] =
    React.useState(false);
  const [itemToDelete, setItemToDelete] = React.useState<ProjectItemV2 | null>(
    null,
  );
  const [openPicPopover, setOpenPicPopover] = React.useState<number | null>(
    null,
  );
  const [selectedItemIds, setSelectedItemIds] = React.useState<number[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [picFilter, setPicFilter] = React.useState<string>("all");
  const [onlyNotUploadedGk, setOnlyNotUploadedGk] = React.useState(false);
  const [sortConfig, setSortConfig] = React.useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);

  const handleSort = (key: string) => {
    setSortConfig((current) => {
      if (!current || current.key !== key) {
        return { key, direction: "asc" };
      }
      if (current.direction === "asc") {
        return { key, direction: "desc" };
      }
      return null;
    });
  };

  // Quick PIC Creation States
  const [isNewPicDialogOpen, setIsNewPicDialogOpen] = React.useState(false);
  const [newPicName, setNewPicName] = React.useState("");
  const [newPicEmail, setNewPicEmail] = React.useState("");
  const [newPicDivisiId, setNewPicDivisiId] = React.useState<string>("");

  // Data Queries
  const { data: project, isLoading: isLoadingProject } = useQuery({
    queryKey: ["projects-v2", projectId],
    queryFn: () => projectV2Service.getProject(projectId),
  });

  const designId = project?.designs?.[0]?.id;

  const { data: items, isLoading: isLoadingItems } = useQuery({
    queryKey: ["project-v2-items", projectId],
    queryFn: () => projectV2Service.getProjectItems(projectId),
  });

  const { picOptions, unassignedPicCount } = React.useMemo(() => {
    if (!items) return { picOptions: [], unassignedPicCount: 0 };
    const picMap = new Map<number, { id: number; name: string; count: number }>();
    let unassigned = 0;

    for (const item of items) {
      if (item.pic_engineer_id && item.pic_engineer?.name) {
        const existing = picMap.get(item.pic_engineer_id);
        if (existing) {
          existing.count += 1;
        } else {
          picMap.set(item.pic_engineer_id, {
            id: item.pic_engineer_id,
            name: item.pic_engineer.name,
            count: 1,
          });
        }
      } else {
        unassigned += 1;
      }
    }

    const sorted = Array.from(picMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    return { picOptions: sorted, unassignedPicCount: unassigned };
  }, [items]);

  React.useEffect(() => {
    if (
      picFilter !== "all" &&
      picFilter !== "unassigned" &&
      !picOptions.some((pic) => String(pic.id) === picFilter)
    ) {
      setPicFilter("all");
    }
  }, [picFilter, picOptions]);

  const notUploadedGkCount = React.useMemo(() => {
    if (!items) return 0;
    let base = items;
    if (picFilter === "unassigned") {
      base = base.filter((item) => !item.pic_engineer_id);
    } else if (picFilter !== "all") {
      const picId = Number(picFilter);
      base = base.filter((item) => item.pic_engineer_id === picId);
    }
    return base.filter(
      (item) => !item.gambar_kerja?.file && !item.gambar_kerja?.tanpa_gambar,
    ).length;
  }, [items, picFilter]);

  const filteredItems = React.useMemo(() => {
    if (!items) return [];

    let result = items;

    if (picFilter === "unassigned") {
      result = result.filter((item) => !item.pic_engineer_id);
    } else if (picFilter !== "all") {
      const picId = Number(picFilter);
      result = result.filter((item) => item.pic_engineer_id === picId);
    }

    if (onlyNotUploadedGk) {
      result = result.filter(
        (item) => !item.gambar_kerja?.file && !item.gambar_kerja?.tanpa_gambar,
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (item) =>
          item.item?.toLowerCase().includes(q) ||
          (item.ruang && item.ruang.toLowerCase().includes(q)) ||
          (item.lantai && item.lantai.toLowerCase().includes(q)) ||
          (item.keterangan && item.keterangan.toLowerCase().includes(q)) ||
          (item.mdl_item?.kode_barang &&
            item.mdl_item.kode_barang.toLowerCase().includes(q)),
      );
    }

    if (sortConfig) {
      result = [...result].sort((a, b) => {
        let aValue = "";
        let bValue = "";
        if (sortConfig.key === "divisi") {
          aValue = a.divisi?.nama || "";
          bValue = b.divisi?.nama || "";
        } else if (sortConfig.key === "pic") {
          aValue = a.pic_engineer?.name || "";
          bValue = b.pic_engineer?.name || "";
        }
        if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [items, picFilter, onlyNotUploadedGk, searchQuery, sortConfig]);

  const rowIsGrayList = React.useMemo(() => {
    let isGray = false;
    let prevRuang: string | null = null;
    return filteredItems.map((item) => {
      const raw = item.ruang?.trim().toLowerCase() || "";
      const currentRuang = raw === "-" ? "" : raw;
      if (prevRuang !== null && currentRuang !== prevRuang) {
        isGray = !isGray;
      }
      prevRuang = currentRuang;
      return isGray;
    });
  }, [filteredItems]);

  const { data: stages, isLoading: isLoadingStages } = useQuery({
    queryKey: ["design-stages"],
    queryFn: () => projectV2Service.getDesignStages(),
  });

  const { data: designers } = useQuery({
    queryKey: ["engineers"],
    queryFn: () => projectV2Service.getEngineers(),
  });

  const { data: progress, isLoading: isLoadingProgress } = useQuery({
    queryKey: ["design-progress", designId],
    queryFn: () =>
      designId
        ? projectV2Service.getDesignProgress(designId)
        : Promise.resolve([]),
    enabled: !!designId,
  });

  // Mutations
  const deleteItemMutation = useMutation({
    mutationFn: (id: number) => projectV2Service.deleteProjectItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-v2-items", projectId],
      });
      toast.success("Item deleted successfully");
      setIsItemDeleteDialogOpen(false);
    },
    onError: () => {
      toast.error("Failed to delete item");
    },
  });

  const addStageMutation = useMutation({
    mutationFn: (nama: string) => projectV2Service.addDesignStage(nama),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["design-stages"] });
      toast.success("Design stage added");
    },
  });

  const updateProgressMutation = useMutation({
    mutationFn: (payload: {
      tahap_design_id: number;
      tanggal_mulai?: string | null;
      tanggal_selesai?: string | null;
      catatan?: string | null;
      file?: File | null;
    }) => projectV2Service.updateDesignProgress(designId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects-v2", projectId] });
      queryClient.invalidateQueries({
        queryKey: ["design-progress", designId],
      });
      toast.success("Progress updated");
      setProgressFile(null);
      setProgressNote("");
    },
  });

  const deleteProgressMutation = useMutation({
    mutationFn: (id: number) => projectV2Service.deleteDesignProgress(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects-v2", projectId] });
      queryClient.invalidateQueries({
        queryKey: ["design-progress", designId],
      });
      toast.success("Progress milestone removed");
    },
  });

  const updatePicMutation = useMutation({
    mutationFn: ({ itemId, picId }: { itemId: number; picId: number }) =>
      projectV2Service.updateProjectItemPic(itemId, picId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-v2-items", projectId],
      });
      toast.success("PIC updated");
      setOpenPicPopover(null);
    },
    onError: () => {
      toast.error("Failed to update PIC");
    },
  });

  const [isBulkPicPopoverOpen, setIsBulkPicPopoverOpen] = React.useState(false);

  const bulkUpdatePicMutation = useMutation({
    mutationFn: async (picId: number) => {
      await projectV2Service.bulkUpdateItemPic(selectedItemIds, picId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-v2-items", projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["projects-v2", projectId],
      });
      toast.success("PIC berhasil diupdate untuk item yang dipilih");
      setSelectedItemIds([]);
      setIsBulkPicPopoverOpen(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || "Gagal mengupdate PIC massal";
      toast.error(errorMsg);
    },
  });

  const { data: divisions } = useQuery({
    queryKey: ["divisions"],
    queryFn: () => projectV2Service.getDivisions(),
  });

  const createPicMutation = useMutation({
    mutationFn: (payload: { name: string; email: string; divisi_id: number }) =>
      projectV2Service.createDesigner(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["designers"] });
      toast.success("PIC berhasil ditambahkan");
      setIsNewPicDialogOpen(false);
      setNewPicName("");
      setNewPicEmail("");
      setNewPicDivisiId("");
    },
    onError: (error: any) => {
      const errorMsg = error.response?.data?.message || "Gagal menambahkan PIC";
      toast.error(errorMsg);
    },
  });

  const handleCreatePic = () => {
    if (!newPicName || !newPicEmail || !newPicDivisiId) {
      toast.error("Semua field harus diisi");
      return;
    }
    createPicMutation.mutate({
      name: newPicName,
      email: newPicEmail,
      divisi_id: parseInt(newPicDivisiId),
    });
  };

  // Local States for Progress Form
  const [newStageName, setNewStageName] = React.useState("");
  const [selectedStageId, setSelectedStageId] = React.useState<string>("");
  const [startDate, setStartDate] = React.useState<string>(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [completionDate, setCompletionDate] = React.useState<string>(
    format(new Date(), "yyyy-MM-dd"),
  );
  const [progressNote, setProgressNote] = React.useState<string>("");
  const [progressFile, setProgressFile] = React.useState<File | null>(null);

  const handleAddStage = () => {
    if (!newStageName) return;
    addStageMutation.mutate(newStageName);
    setNewStageName("");
  };

  const handleUpdateProgress = () => {
    if (!selectedStageId) {
      toast.error("Please select a stage");
      return;
    }
    updateProgressMutation.mutate({
      tahap_design_id: parseInt(selectedStageId),
      tanggal_mulai: startDate || null,
      tanggal_selesai: completionDate || null,
      catatan: progressNote || null,
      file: progressFile || null,
    });
  };

  // List Furnitur State
  const [lfFile, setLfFile] = React.useState<File | null>(null);
  const [lfStart, setLfStart] = React.useState<string>("");
  const [lfEnd, setLfEnd] = React.useState<string>("");

  const uploadLfMutation = useMutation({
    mutationFn: (payload: {
      file?: File;
      tanggal_mulai?: string;
      tanggal_selesai?: string;
    }) => projectV2Service.uploadListFurnitur(projectId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects-v2", projectId] });
      toast.success("List Furnitur updated");
      setLfFile(null);
    },
    onError: () => {
      toast.error("Failed to update List Furnitur");
    },
  });

  const handleLfUpload = () => {
    uploadLfMutation.mutate({
      file: lfFile || undefined,
      tanggal_mulai: lfStart || undefined,
      tanggal_selesai: lfEnd || undefined,
    });
  };

  // Gambar Kerja State
  const [isGkDialogOpen, setIsGkDialogOpen] = React.useState(false);
  const [gkItem, setGkItem] = React.useState<ProjectItemV2 | null>(null);
  const [gkFile, setGkFile] = React.useState<File | string | null>(null);
  const [gkStart, setGkStart] = React.useState<string>("");
  const [gkEnd, setGkEnd] = React.useState<string>("");
  const [gkInputType, setGkInputType] = React.useState<
    "url" | "file" | "tanpa_gambar"
  >("url");

  const uploadGkMutation = useMutation({
    mutationFn: (payload: {
      file?: File | string;
      tanpa_gambar?: boolean;
      tanggal_mulai?: string;
      tanggal_selesai?: string;
    }) => projectV2Service.uploadGambarKerja(gkItem!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-v2-items", projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["projects-v2", projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["order-gambar-kerja"],
      });
      queryClient.invalidateQueries({
        queryKey: ["order-gambar-kerja-stats"],
      });
      toast.success("Gambar Kerja updated");
      setIsGkDialogOpen(false);
      setGkFile(null);
    },
    onError: () => {
      toast.error("Failed to update Gambar Kerja");
    },
  });

  // Bulk Gambar Kerja State
  const [isBulkGkDialogOpen, setIsBulkGkDialogOpen] = React.useState(false);
  const [bulkGkFile, setBulkGkFile] = React.useState<File | string | null>(
    null,
  );
  const [bulkGkStart, setBulkGkStart] = React.useState<string>("");
  const [bulkGkEnd, setBulkGkEnd] = React.useState<string>("");
  const [bulkGkInputType, setBulkGkInputType] = React.useState<
    "url" | "file" | "tanpa_gambar"
  >("url");

  const bulkUploadGkMutation = useMutation({
    mutationFn: async (payload: {
      file?: File | string;
      tanpa_gambar?: boolean;
      tanggal_mulai?: string;
      tanggal_selesai?: string;
    }) => {
      await projectV2Service.bulkUploadGambarKerja(selectedItemIds, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project-v2-items", projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["projects-v2", projectId],
      });
      queryClient.invalidateQueries({
        queryKey: ["order-gambar-kerja"],
      });
      queryClient.invalidateQueries({
        queryKey: ["order-gambar-kerja-stats"],
      });
      toast.success("Gambar Kerja massal berhasil diupdate");
      setIsBulkGkDialogOpen(false);
      setBulkGkFile(null);
      setBulkGkStart("");
      setBulkGkEnd("");
      setSelectedItemIds([]);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || "Gagal mengupdate Gambar Kerja massal";
      toast.error(errorMsg);
    },
  });

  // Signed Order Gambar Kerja State
  const [isSignedOrderGkDialogOpen, setIsSignedOrderGkDialogOpen] =
    React.useState(false);
  const [signedOrderGkFile, setSignedOrderGkFile] = React.useState<File | null>(
    null,
  );

  const uploadSignedOrderGkMutation = useMutation({
    mutationFn: (file: File) =>
      projectV2Service.uploadSignedOrderGambarKerja(projectId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects-v2", projectId] });
      toast.success("Order Gambar Kerja Tertanda Tangan berhasil diupload");
      setIsSignedOrderGkDialogOpen(false);
      setSignedOrderGkFile(null);
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.message ||
        "Gagal mengupload Order Gambar Kerja Tertanda Tangan";
      toast.error(errorMsg);
    },
  });

  const handleSignedOrderGkUpload = () => {
    if (!signedOrderGkFile) {
      toast.error("File Order Gambar Kerja harus dipilih");
      return;
    }
    uploadSignedOrderGkMutation.mutate(signedOrderGkFile);
  };

  const handleGkUpload = () => {
    if (!gkItem) return;
    if (gkInputType === "tanpa_gambar") {
      uploadGkMutation.mutate({
        tanpa_gambar: true,
        tanggal_mulai: gkStart || undefined,
        tanggal_selesai: gkEnd || undefined,
      });
      return;
    }
    if (gkInputType === "url") {
      if (typeof gkFile !== "string" || !gkFile.trim()) {
        toast.error("Link gambar kerja wajib diisi");
        return;
      }
      if (isForbiddenGkUrl(gkFile)) {
        toast.error(
          "Link default tidak diperbolehkan. Silakan ganti dengan link gambar kerja yang sesuai.",
        );
        return;
      }
    }
    if (gkInputType === "file" && gkFile instanceof File) {
      const isPdf =
        gkFile.type === "application/pdf" ||
        gkFile.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        toast.error("File gambar kerja harus berupa file PDF (.pdf)");
        return;
      }
    }
    uploadGkMutation.mutate({
      tanpa_gambar: false,
      file:
        typeof gkFile === "string"
          ? gkFile.trim() || undefined
          : gkFile || undefined,
      tanggal_mulai: gkStart || undefined,
      tanggal_selesai: gkEnd || undefined,
    });
  };

  const openGkUpload = (item: ProjectItemV2) => {
    setGkItem(item);
    setGkStart(item.gambar_kerja?.tanggal_mulai || "");
    setGkEnd(item.gambar_kerja?.tanggal_selesai || "");
    const fileValue = item.gambar_kerja?.file || null;

    if (item.gambar_kerja?.tanpa_gambar) {
      setGkInputType("tanpa_gambar");
      setGkFile(null);
    } else if (fileValue && !fileValue.startsWith("http")) {
      setGkInputType("file");
      setGkFile(fileValue);
    } else {
      setGkInputType("url");
      setGkFile(fileValue || DEFAULT_LINK_GAMBAR_KERJA);
    }

    setIsGkDialogOpen(true);
  };

  const [isSpdCollapsed, setIsSpdCollapsed] = React.useState(false);
  const [isAccCollapsed, setIsAccCollapsed] = React.useState(true);
  const [isProgressCollapsed, setIsProgressCollapsed] = React.useState(true);
  const [isLfCollapsed, setIsLfCollapsed] = React.useState(true);
  const [isSpkCollapsed, setIsSpkCollapsed] = React.useState(false);

  const orderGk = project?.order_gambar_kerja?.[0];
  const existingSpd = project?.designs?.[0];
  const existingAcc = existingSpd?.acc_design;
  const hasProgress = (existingSpd?.design_progres?.length || 0) > 0;

  const totalItems = items?.length || 0;
  const gambarKerjaCount =
    items?.filter(
      (item) =>
        item.gambar_kerja?.file ||
        item.gambar_kerja?.tanpa_gambar ||
        item.mdl_item?.link_gambar_kerja,
    ).length || 0;

  React.useEffect(() => {
    if (project?.list_furnitur) {
      if (project.list_furnitur.tanggal_mulai)
        setLfStart(project.list_furnitur.tanggal_mulai);
      if (project.list_furnitur.tanggal_selesai)
        setLfEnd(project.list_furnitur.tanggal_selesai);
    }
  }, [project?.list_furnitur]);

  React.useEffect(() => {
    if (orderGk) {
      setIsProgressCollapsed(false);
    } else {
      setIsProgressCollapsed(true);
    }
  }, [orderGk]);

  if (isLoadingProject) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Project not found.
      </div>
    );
  }

  const flowSteps = [
    {
      id: 1,
      title: "SPK",
      description: "Surat Perintah Kerja",
      isCompleted: !!project.spk?.file || !!project.spk?.spk_signed_file,
      isActive: true,
      icon: FileText,
      color: "text-purple-600",
      bgColor: "bg-purple-500",
      lightBg: "bg-purple-50",
      borderColor: "border-purple-200",
    },
    {
      id: 2,
      title: "Order Gambar Kerja",
      description: "Engineering Order",
      isCompleted: !!orderGk,
      isActive: !!project.spk?.file || !!project.spk?.spk_signed_file || !!project.spk_number,
      icon: FileText,
      color: "text-orange-600",
      bgColor: "bg-orange-500",
      lightBg: "bg-orange-50",
      borderColor: "border-orange-200",
    },
    {
      id: 3,
      title: "Gambar Kerja",
      description: "Technical Drawings",
      isCompleted: hasProgress,
      isActive: !!orderGk,
      icon: ImageIcon,
      color: "text-blue-600",
      bgColor: "bg-blue-500",
      lightBg: "bg-blue-50",
      borderColor: "border-blue-200",
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6 max-w-[1600px] mx-auto w-full">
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
              <p className="text-xs text-muted-foreground">
                Engineer View - Design Progress Tracking
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {project.client?.name && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <Building2 className="h-3 w-3 text-neutral-400" />
                  {project.client.name}
                </span>
              )}
              {(project.spk_number || project.spk?.nomor_spk) && (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <FileText className="h-3 w-3 text-neutral-400" />
                  {project.spk_number || project.spk?.nomor_spk}
                  <CopyButton
                     text={
                      (project.spk_number || project.spk?.nomor_spk) as string
                    }
                    tooltip="Salin Nomor SPK"
                  />
                </span>
              )}
              {project.need_design ? (
                <span className="flex items-center gap-1 text-xs text-emerald-600">
                  <Info className="h-3 w-3 text-emerald-500" />
                  Perlu Desain
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-neutral-600">
                  <Info className="h-3 w-3 text-neutral-400" />
                  Tidak Perlu Desain
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stepper Progress */}
        <div className="ml-auto overflow-x-auto hide-scrollbar shrink-0">
          <div className="flex items-center gap-1 min-w-max">
            {flowSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <React.Fragment key={step.id}>
                  <div
                    className={`flex items-center gap-1.5 transition-all duration-300 ${
                      step.isActive ? "opacity-100" : "opacity-40 grayscale"
                    }`}
                  >
                    <div
                      className={`h-6 w-6 rounded-full flex items-center justify-center border shadow-sm transition-all duration-500 shrink-0 ${
                        step.isCompleted
                          ? step.bgColor + " border-transparent text-white"
                          : step.isActive
                            ? step.lightBg +
                              " " +
                              step.borderColor +
                              " " +
                              step.color
                            : "bg-neutral-100 border-neutral-200 text-neutral-400"
                      }`}
                    >
                      {step.isCompleted ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Icon className="h-3 w-3" />
                      )}
                    </div>
                    <div className="flex flex-col leading-none">
                      <span
                        className={`text-[10px] font-bold whitespace-nowrap ${
                          step.isCompleted || step.isActive
                            ? "text-neutral-800"
                            : "text-neutral-400"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                  </div>
                  {index < flowSteps.length - 1 && (
                    <div className="w-6 h-[2px] rounded-full bg-neutral-200 overflow-hidden relative mx-0.5 shrink-0">
                      <div
                        className={`absolute top-0 left-0 h-full w-full transition-transform duration-700 origin-left ${
                          step.isCompleted
                            ? step.bgColor + " scale-x-100"
                            : "scale-x-0"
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        {/* 1. SPK SECTION */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 ${
            project.spk?.file || project.spk?.spk_signed_file
              ? "border-purple-200 bg-white ring-1 ring-purple-100"
              : "border-neutral-200 bg-neutral-50/80 opacity-60 grayscale-[0.5]"
          }`}
        >
          {(project.spk?.file || project.spk?.spk_signed_file) && (
            <div className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300">
              <CheckCircle2 className="h-3 w-3 text-white" />
            </div>
          )}
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
            <button
              className="flex items-center gap-3 flex-1 text-left"
              onClick={() => setIsSpkCollapsed((v) => !v)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  project.spk?.file || project.spk?.spk_signed_file
                    ? "bg-purple-100 text-purple-600"
                    : "bg-neutral-200 text-neutral-500"
                }`}
              >
                1
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base text-neutral-800 truncate">
                  SPK
                </CardTitle>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider truncate">
                  Surat Perintah Kerja
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 transition-transform duration-200 mr-1 ${
                  isSpkCollapsed ? "-rotate-90" : ""
                }`}
              />
            </button>
          </CardHeader>
          {!isSpkCollapsed && (
            <CardContent>
              {project.spk?.file || project.spk?.spk_signed_file ? (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-purple-50/80 border border-purple-100 flex items-center justify-between shadow-sm gap-2">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-8 w-8 rounded-lg bg-white shadow-sm border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-purple-900 truncate">
                          {project.spk.nomor_spk || "File SPK"}
                        </p>
                        {project.spk.tanggal_spk && (
                          <p className="text-[10px] text-purple-600/80 truncate">
                            Tanggal SPK:{" "}
                            {format(new Date(project.spk.tanggal_spk), "MMM d, yyyy")}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-purple-600 hover:bg-purple-200 bg-white shadow-sm border border-purple-100"
                        asChild
                      >
                        <a
                          href={(() => {
                            const file = project.spk.spk_signed_file || project.spk.file;
                            return file?.startsWith("http")
                              ? file
                              : `${(
                                  process.env.NEXT_PUBLIC_API_URL ||
                                  "http://localhost:8000"
                                ).replace("/api", "")}/storage/${file}`;
                          })()}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                        >
                          <FileDown className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-red-50/80 border border-red-100 text-center text-xs font-semibold text-red-600 animate-pulse">
                  blm ada spk
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {/* 2. ORDER GAMBAR KERJA SECTION */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 ${
            flowSteps[1].isActive
              ? flowSteps[1].isCompleted
                ? "border-orange-200 bg-white ring-1 ring-orange-100"
                : "border-orange-300 bg-white ring-2 ring-orange-500 ring-offset-2"
              : "border-neutral-200 bg-neutral-50/80 opacity-60 grayscale-[0.5]"
          }`}
        >
          {orderGk && (
            <div className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300">
              <CheckCircle2 className="h-3 w-3 text-white" />
            </div>
          )}
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
            <button
              className="flex items-center gap-3 flex-1 text-left"
              onClick={() => setIsSpdCollapsed((v) => !v)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                  flowSteps[1].isActive
                    ? "bg-orange-100 text-orange-600"
                    : "bg-neutral-200 text-neutral-500"
                }`}
              >
                2
              </div>
              <div className="flex-1">
                <CardTitle className="text-base text-neutral-800">
                  Order Gambar Kerja
                </CardTitle>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Engineering Order
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 transition-transform duration-200 mr-1 ${
                  isSpdCollapsed ? "-rotate-90" : ""
                }`}
              />
            </button>
          </CardHeader>
          {!isSpdCollapsed && (
            <CardContent>
              {orderGk ? (
                <div className="space-y-3">
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-0.5">
                    {project.order_gambar_kerja &&
                    project.order_gambar_kerja.length > 0 ? (
                      project.order_gambar_kerja.map((order, idx) => {
                        const orderDate =
                          order.tanggal_order || order.created_at;
                        return (
                          <div
                            key={order.id || idx}
                            className="p-3 rounded-xl bg-orange-50/80 border border-orange-100 shadow-sm space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="h-8 w-8 rounded-lg bg-white shadow-sm border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                                  <FileText className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-xs font-bold text-orange-900 truncate">
                                      {order.no_order || "Order Gambar"}
                                    </p>
                                    {order.prioritas === "2" ? (
                                      <span className="text-[9px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded shrink-0">
                                        Mendesak
                                      </span>
                                    ) : order.prioritas === "1" ? (
                                      <span className="text-[9px] bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded shrink-0">
                                        Biasa
                                      </span>
                                    ) : null}
                                    <span
                                      className={cn(
                                        "text-[9px] font-semibold px-1.5 py-0.5 rounded shrink-0",
                                        order.pakai_gambar === 0
                                          ? "bg-neutral-100 text-neutral-600 border border-neutral-200"
                                          : "bg-orange-100 text-orange-700 border border-orange-200",
                                      )}
                                    >
                                      {order.pakai_gambar === 0
                                        ? "Tanpa Gambar"
                                        : "Pakai Gambar"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[10px] text-orange-600/80 mt-0.5 flex-wrap">
                                    <span>
                                      Tanggal:{" "}
                                      {orderDate
                                        ? format(
                                            new Date(orderDate),
                                            "d MMM yyyy",
                                          )
                                        : "-"}
                                    </span>
                                    {order.target_selesai && (
                                      <>
                                        <span>•</span>
                                        <span>
                                          Target:{" "}
                                          {format(
                                            new Date(order.target_selesai),
                                            "d MMM yyyy",
                                          )}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {order.file ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-orange-600 hover:bg-orange-200 bg-white shadow-sm border border-orange-100 shrink-0"
                                  asChild
                                >
                                  <a
                                    href={`${(
                                      process.env.NEXT_PUBLIC_API_URL ||
                                      "http://localhost:8000"
                                    ).replace("/api", "")}/storage/${order.file}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Download File Lampiran"
                                  >
                                    <FileDown className="h-4 w-4" />
                                  </a>
                                </Button>
                              ) : (
                                <span className="text-[9px] text-neutral-400 bg-white/80 border border-neutral-200 px-1.5 py-1 rounded shrink-0 italic">
                                  Tanpa File
                                </span>
                              )}
                            </div>

                            {order.detail_pekerjaan && (
                              <div className="text-[11px] text-neutral-600 bg-white/80 p-2 rounded-lg border border-orange-100/60 leading-relaxed break-words">
                                <span className="font-semibold text-neutral-700">
                                  Detail:{" "}
                                </span>
                                {order.detail_pekerjaan}
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : null}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-7 text-[10px] text-orange-600 border-orange-200 hover:bg-orange-50 gap-2 font-bold"
                    onClick={() => setIsSignedOrderGkDialogOpen(true)}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {orderGk?.tertanda_tangan_lengkap === 1
                      ? "Re-upload"
                      : "Upload"}{" "}
                    Order Gambar Tertanda Tangan Engineer
                    {orderGk?.tertanda_tangan_lengkap === 1 && (
                      <Check className="h-3 w-3 text-emerald-600 ml-auto animate-in zoom-in" />
                    )}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  Belum ada Order Gambar Kerja.
                </p>
              )}
            </CardContent>
          )}
        </Card>

        {/* 3. DESIGN PROGRESS SECTION */}
        <Card
          className={`relative border shadow-sm transition-all duration-300 ${
            gambarKerjaCount === totalItems && totalItems > 0
              ? "border-emerald-200 bg-white ring-1 ring-emerald-100"
              : designId
                ? "border-blue-200 bg-white ring-1 ring-blue-100"
                : "border-neutral-200 bg-neutral-50/80 opacity-60 grayscale-[0.5]"
          }`}
        >
          {gambarKerjaCount === totalItems && totalItems > 0 && (
            <div className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm z-10 animate-in zoom-in duration-300">
              <CheckCircle2 className="h-3 w-3 text-white" />
            </div>
          )}
          <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
            <button
              className="flex items-center gap-3 flex-1 text-left"
              onClick={() => setIsProgressCollapsed((v) => !v)}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold ${
                  designId
                    ? "bg-blue-100 text-blue-600"
                    : "bg-neutral-200 text-neutral-500"
                }`}
              >
                3
              </div>
              <div className="flex-1">
                <CardTitle className="text-base text-neutral-800">
                  Gambar Kerja
                </CardTitle>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  Technical Drawings
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-neutral-400 transition-transform duration-200 mr-1 ${
                  isProgressCollapsed ? "-rotate-90" : ""
                }`}
              />
            </button>
          </CardHeader>
          {!isProgressCollapsed && (
            <CardContent className="pt-0">
              <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-orange-500 transition-all duration-500"
                  style={{
                    width: `${
                      totalItems ? (gambarKerjaCount / totalItems) * 100 : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex justify-between items-center mt-1">
                <p className="text-[10px] font-bold text-neutral-700">
                  {gambarKerjaCount} / {totalItems} Drawings Uploaded
                </p>
                <p className="text-[10px] font-bold text-orange-600">
                  {Math.round(
                    totalItems ? (gambarKerjaCount / totalItems) * 100 : 0,
                  )}
                  %
                </p>
              </div>

              <div className="pt-2 space-y-2 border-t border-neutral-100 mt-2">
                {project.order_gambar_kerja &&
                project.order_gambar_kerja.length > 0 ? (
                  <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                    {project.order_gambar_kerja.map((order, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-1.5 bg-neutral-50 p-2 rounded border border-neutral-100"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[10px] text-orange-700 bg-orange-100 px-1.5 py-0.5 rounded">
                              Target:{" "}
                              {order.target_selesai
                                ? format(
                                    new Date(order.target_selesai),
                                    "dd MMM yyyy",
                                  )
                                : "-"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[9px] text-muted-foreground italic text-center py-1">
                    No orders yet
                  </p>
                )}
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Items Table */}
      <Card className="border shadow-sm overflow-hidden">
        <CardHeader className="pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-2 bg-neutral-50/50 border-b">
          <div className="py-4 px-2 flex flex-col sm:flex-row sm:items-center gap-4 w-full lg:w-auto">
            <div>
              <CardTitle className="text-lg font-bold text-neutral-800 flex items-center gap-2">
                <Package className="h-5 w-5 text-orange-500" />
                Project Items
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Manage items and technical drawings
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-2 lg:pl-0 lg:pr-2 flex-wrap justify-start lg:justify-end w-full lg:w-auto pb-4 lg:pb-0">
            {selectedItemIds.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground font-medium whitespace-nowrap">
                  {selectedItemIds.length} item dipilih
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 bg-white text-xs"
                  disabled={bulkUploadGkMutation.isPending}
                  onClick={() => {
                    setBulkGkInputType("url");
                    setBulkGkFile(DEFAULT_LINK_GAMBAR_KERJA);
                    setIsBulkGkDialogOpen(true);
                  }}
                >
                  {bulkUploadGkMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Set GK Massal
                </Button>
                <Popover
                  open={isBulkPicPopoverOpen}
                  onOpenChange={setIsBulkPicPopoverOpen}
                >
                  <PopoverTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 bg-white text-xs"
                      disabled={bulkUpdatePicMutation.isPending}
                    >
                      {bulkUpdatePicMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <User className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Set PIC Massal
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Cari engineer..." />
                      <CommandList>
                        <CommandEmpty>No engineer found.</CommandEmpty>
                        <CommandGroup>
                          {designers?.map((pic) => (
                            <CommandItem
                              key={pic.id}
                              onSelect={() => {
                                setIsBulkPicPopoverOpen(false);
                                bulkUpdatePicMutation.mutate(pic.id);
                              }}
                            >
                              <User className="h-4 w-4 mr-2 text-muted-foreground" />
                              {pic.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setOnlyNotUploadedGk((prev) => !prev);
                setSelectedItemIds([]);
              }}
              className={cn(
                "h-8 text-xs font-medium shrink-0 transition-colors",
                onlyNotUploadedGk
                  ? "bg-orange-50 text-orange-700 border-orange-300 hover:bg-orange-100 hover:text-orange-800"
                  : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50",
              )}
            >
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Belum Upload GK
              <Badge
                variant="secondary"
                className={cn(
                  "ml-1.5 h-4 px-1.5 text-[10px] font-semibold",
                  onlyNotUploadedGk
                    ? "bg-orange-200/80 text-orange-800 hover:bg-orange-200/80"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-100",
                )}
              >
                {notUploadedGkCount}
              </Badge>
            </Button>
            <div className="w-full sm:w-[190px] shrink-0">
              <Select
                value={picFilter}
                onValueChange={(value) => {
                  setPicFilter(value);
                  setSelectedItemIds([]);
                }}
              >
                <SelectTrigger className="h-8 bg-white text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <User className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                    <SelectValue placeholder="Semua PIC" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">
                    Semua PIC ({items?.length || 0})
                  </SelectItem>
                  {(unassignedPicCount > 0 || picFilter === "unassigned") && (
                    <SelectItem value="unassigned" className="text-xs">
                      Belum ada PIC ({unassignedPicCount})
                    </SelectItem>
                  )}
                  {picOptions.map((pic) => (
                    <SelectItem
                      key={pic.id}
                      value={String(pic.id)}
                      className="text-xs"
                    >
                      {pic.name} ({pic.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
              <Input
                placeholder="Cari item, lantai, ruang..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-white"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table
              className="min-w-max"
              containerClassName="max-h-[600px] overflow-auto"
            >
              <TableHeader className="bg-neutral-50 sticky top-0 z-10 shadow-sm shadow-neutral-200/50">
                <TableRow>
                  <TableHead className="w-[60px] text-center">#</TableHead>
                  {/* <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Kode Barang
                  </TableHead> */}
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Lantai | Ruang
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Nama Item | Deskripsi
                  </TableHead>
                  <TableHead className="text-[12px] text-center font-bold text-neutral-500">
                    <div className="flex flex-col items-center gap-0.5">
                      <span>UKURAN</span>
                      <span>(P x L x T) (M)</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Volume
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Qty
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Satuan
                  </TableHead>
                  <TableHead
                    className="text-[12px] uppercase font-bold text-neutral-500 cursor-pointer hover:bg-neutral-100 transition-colors select-none"
                    onClick={() => handleSort("divisi")}
                  >
                    <div className="flex items-center gap-1">
                      PO Divisi
                      {sortConfig?.key === "divisi" ? (
                        sortConfig.direction === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead className="w-[40px] text-center">
                    <Checkbox
                      checked={
                        !!filteredItems &&
                        filteredItems.length > 0 &&
                        selectedItemIds.length === filteredItems.length
                      }
                      onCheckedChange={(checked) => {
                        if (checked && filteredItems) {
                          setSelectedItemIds(filteredItems.map((i) => i.id));
                        } else {
                          setSelectedItemIds([]);
                        }
                      }}
                    />
                  </TableHead>
                  <TableHead
                    className="text-[12px] uppercase font-bold text-neutral-500 cursor-pointer hover:bg-neutral-100 transition-colors select-none"
                    onClick={() => handleSort("pic")}
                  >
                    <div className="flex items-center gap-1">
                      PIC
                      {sortConfig?.key === "pic" ? (
                        sortConfig.direction === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ChevronsUpDown className="h-3.5 w-3.5 opacity-50" />
                      )}
                    </div>
                  </TableHead>
                  {/* <TableHead className='text-[12px] uppercase font-bold text-neutral-500'>GK MDL</TableHead> */}
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    <div className="flex flex-col items-center gap-0.5">
                      <span>GAMBAR</span>
                      <span>KERJA</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Submit
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    Timeline
                  </TableHead>
                  <TableHead className="text-[12px] uppercase font-bold text-neutral-500">
                    <div className="flex flex-col items-center gap-0.5">
                      <span>TEPAT</span>
                      <span>WAKTU</span>
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingItems ? (
                  <TableRow>
                    <TableCell colSpan={19} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-neutral-300" />
                    </TableCell>
                  </TableRow>
                ) : filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={19}
                      className="h-32 text-center text-muted-foreground italic"
                    >
                      No items found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItems.map((item, index) => {
                    const isGray = rowIsGrayList[index];
                    return (
                      <TableRow
                        key={item.id}
                        className={cn(
                          "group transition-colors",
                          selectedItemIds.includes(item.id)
                            ? "bg-orange-50/70 hover:bg-orange-100/70"
                            : isGray
                            ? "bg-neutral-100/80 hover:bg-neutral-200/50"
                            : "bg-white hover:bg-neutral-50"
                        )}
                      >
                      <TableCell className="text-center font-medium text-neutral-400">
                        {index + 1}
                      </TableCell>
                      {/* <TableCell className="text-xs text-neutral-500 font-mono">
                        {item.mdl_item?.kode_barang ? (
                          <CopyableCode code={item.mdl_item.kode_barang} />
                        ) : (
                          <span className="text-muted-foreground italic">
                            -
                          </span>
                        )}
                      </TableCell> */}
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-bold text-neutral-800">
                            {item.lantai || "-"}
                          </span>
                          
                          <span
                            className="text-[12px] text-muted-foreground truncate max-w-[120px]"
                            title={item.ruang}
                          >
                            {item.ruang || "-"}
                          </span>
                        </div>
                      </TableCell>

                      {/* <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-bold text-neutral-900 group-hover:text-blue-600 transition-colors">
                            {item.item}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="max-w-[300px] break-words">
                        <span className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {item.keterangan || "-"}
                        </span>
                      </TableCell> */ }
                      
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

                      <TableCell className="text-center text-sm tabular-nums text-neutral-600">
                        {item.panjang || 0} x {item.lebar || 0} x{" "}
                        {item.tinggi || 0}
                      </TableCell>
                      <TableCell className="text-center text-sm tabular-nums text-neutral-600">
                        {item.volume || "-"}
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className="font-bold tabular-nums"
                        >
                          {item.jumlah}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-center text-sm tabular-nums text-neutral-600">
                        {item.satuan}
                      </TableCell>

                      <TableCell>
                        {item.divisi ? (
                          <Badge
                            variant="outline"
                            className="bg-purple-50 text-purple-700 border-purple-200 text-[10px] h-5"
                          >
                            {item.divisi.nama}
                          </Badge>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">
                            -
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Checkbox
                          checked={selectedItemIds.includes(item.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedItemIds((prev) => [...prev, item.id]);
                            } else {
                              setSelectedItemIds((prev) =>
                                prev.filter((id) => id !== item.id),
                              );
                            }
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Popover
                          open={openPicPopover === item.id}
                          onOpenChange={(open) =>
                            setOpenPicPopover(open ? item.id : null)
                          }
                        >
                          <PopoverTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={cn(
                                "h-8 justify-start text-left font-normal px-2 hover:bg-neutral-100",
                                !item.pic_engineer &&
                                  "text-muted-foreground italic",
                              )}
                            >
                              <User className="mr-2 h-3 w-3 text-neutral-400" />
                              <span className="truncate max-w-[100px]">
                                {item.pic_engineer?.name || "Set PIC..."}
                              </span>
                              <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent
                            className="w-[200px] p-0"
                            align="start"
                          >
                            <Command>
                              <CommandInput placeholder="Search engineer..." />
                              <CommandList>
                                <CommandEmpty className="p-3 text-center flex flex-col items-center gap-2">
                                  <span className="text-xs text-muted-foreground">
                                    No engineer found.
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="w-full text-[11px] h-7 gap-1"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setOpenPicPopover(null);
                                      setIsNewPicDialogOpen(true);
                                    }}
                                  >
                                    <Plus className="h-3 w-3" /> Tambah PIC
                                  </Button>
                                </CommandEmpty>
                                <CommandGroup>
                                  {designers?.map((designer) => (
                                    <CommandItem
                                      key={designer.id}
                                      value={designer.name}
                                      onSelect={() => {
                                        updatePicMutation.mutate({
                                          itemId: item.id,
                                          picId: designer.id,
                                        });
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          item.pic_engineer_id === designer.id
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                      {designer.name}
                                    </CommandItem>
                                  ))}
                                  <CommandItem
                                    onSelect={() => {
                                      setOpenPicPopover(null);
                                      setIsNewPicDialogOpen(true);
                                    }}
                                    className="text-orange-600 font-semibold focus:text-orange-700 cursor-pointer flex items-center justify-start py-2 border-t border-neutral-100 mt-1"
                                  >
                                    <Plus className="mr-2 h-3.5 w-3.5" />
                                    Tambah PIC Baru...
                                  </CommandItem>
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </TableCell>
                      {/* <TableCell>
                        {!item.custom ? (
                          item.mdl_item?.link_gambar_kerja ? (
                            <Button
                              variant='ghost'
                              size='icon'
                              className='h-7 w-7 text-blue-600'
                              asChild
                            >
                              <a
                                href={item.mdl_item.link_gambar_kerja}
                                target='_blank'
                                  rel='noopener noreferrer'
                                >
                                  <Eye className='h-4 w-4' />
                                </a>
                              </Button>
                            ) : (
                              <Button
                                variant='outline'
                                size='sm'
                                className='h-6 text-[9px] border-blue-200 text-blue-600 hover:bg-blue-50 px-2'
                                asChild
                              >
                                <a href='/dashboard/mdl'>Upload</a>
                              </Button>
                            )
                          ) : (
                            <span className='text-[10px] text-muted-foreground italic'>
                              -
                            </span>
                          )}
                        </TableCell> */}
                      <TableCell>
                        {item.gambar_kerja?.file ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                              asChild
                              title="Buka Gambar Kerja"
                            >
                              <a
                                href={
                                  item.gambar_kerja.file.startsWith("http")
                                    ? item.gambar_kerja.file
                                    : `${(
                                        process.env.NEXT_PUBLIC_API_URL ||
                                        "http://localhost:8000"
                                      ).replace("/api", "")}/storage/${
                                        item.gambar_kerja.file
                                      }`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-orange-600 hover:bg-orange-50"
                              onClick={() => openGkUpload(item)}
                              title="Edit Gambar Kerja"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : item.gambar_kerja?.tanpa_gambar ? (
                          <div className="flex items-center gap-1">
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-semibold bg-neutral-100 text-neutral-600 border border-neutral-200 whitespace-nowrap"
                            >
                              Tanpa Gambar
                            </Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-orange-600 hover:bg-orange-50"
                              onClick={() => openGkUpload(item)}
                              title="Edit Gambar Kerja"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-[10px] text-orange-600 hover:bg-orange-50 gap-1"
                            onClick={() => openGkUpload(item)}
                          >
                            <Upload className="h-3 w-3" />
                            Upload GK
                          </Button>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-neutral-600">
                        {item.gambar_kerja?.tanggal_selesai
                          ? format(
                              new Date(item.gambar_kerja.tanggal_selesai),
                              "MMM d, yyyy",
                            )
                          : "-"}
                      </TableCell>
                      <TableCell>
                        {item.gambar_kerja?.tanggal_mulai ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] text-neutral-600 flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5 text-neutral-400" />
                              {format(
                                new Date(item.gambar_kerja.tanggal_mulai),
                                "MMM d",
                              )}{" "}
                              -{" "}
                              {item.gambar_kerja.tanggal_selesai
                                ? format(
                                    new Date(item.gambar_kerja.tanggal_selesai),
                                    "MMM d",
                                  )
                                : "?"}
                            </span>
                            <Button
                              variant="link"
                              className="h-auto p-0 text-[9px] text-muted-foreground w-fit hover:text-orange-600"
                              onClick={() => openGkUpload(item)}
                            >
                              Edit Timeline
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">
                            Not set
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {(() => {
                          const target =
                            project?.order_gambar_kerja?.[0]?.target_selesai;
                          const submit = item.gambar_kerja?.tanggal_selesai;
                          if (!target || !submit)
                            return (
                              <span className="text-[10px] text-muted-foreground italic">
                                -
                              </span>
                            );

                          const isOnTime = new Date(submit) <= new Date(target);
                          return (
                            <Badge
                              variant="outline"
                              className={cn(
                                "font-bold text-[10px]",
                                isOnTime
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-red-50 text-red-700 border-red-200",
                              )}
                            >
                              {isOnTime ? "Ya" : "Tidak"}
                            </Badge>
                          );
                        })()}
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

      {/* Gambar Kerja Upload Dialog */}
      <AlertDialog open={isGkDialogOpen} onOpenChange={setIsGkDialogOpen}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-orange-500" />
              Upload Gambar Kerja
            </AlertDialogTitle>
            <AlertDialogDescription>
              Upload technical drawing for <strong>{gkItem?.item}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={gkStart}
                  onChange={(e) => setGkStart(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-2">
                <Label>Tanggal Selesai</Label>
                <Input
                  type="date"
                  value={gkEnd}
                  onChange={(e) => setGkEnd(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Metode Input</Label>
              <div className="flex gap-2 p-1 bg-neutral-100 rounded-md w-full">
                <button
                  type="button"
                  className={`flex-1 text-xs py-1.5 rounded-sm transition-colors ${gkInputType === "url" ? "bg-white shadow-sm font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-700"}`}
                  onClick={() => {
                    setGkInputType("url");
                    setGkFile(
                      typeof gkFile === "string" && gkFile
                        ? gkFile
                        : (gkItem?.gambar_kerja?.file?.startsWith("http")
                            ? gkItem.gambar_kerja.file
                            : DEFAULT_LINK_GAMBAR_KERJA)
                    );
                  }}
                >
                  URL Tautan
                </button>
                <button
                  type="button"
                  className={`flex-1 text-xs py-1.5 rounded-sm transition-colors ${gkInputType === "file" ? "bg-white shadow-sm font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-700"}`}
                  onClick={() => {
                    setGkInputType("file");
                    setGkFile(null);
                  }}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  className={`flex-1 text-xs py-1.5 rounded-sm transition-colors ${gkInputType === "tanpa_gambar" ? "bg-white shadow-sm font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-700"}`}
                  onClick={() => {
                    setGkInputType("tanpa_gambar");
                    setGkFile(null);
                  }}
                >
                  Tanpa Gambar
                </button>
              </div>
            </div>
            {gkInputType === "tanpa_gambar" ? (
              <div
                key="tanpa-gambar-info"
                className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs text-neutral-600 leading-relaxed"
              >
                Item ini akan ditandai sebagai{" "}
                <strong className="text-neutral-800">Tanpa Gambar</strong>{" "}
                (tidak memerlukan gambar kerja) dan otomatis terhitung selesai
                pada progres gambar kerja. Tanggal mulai &amp; selesai bersifat
                opsional.
              </div>
            ) : gkInputType === "url" ? (
              <div key="url-input" className="space-y-2">
                <Label>Link Gambar Kerja</Label>
                <Input
                  type="text"
                  value={typeof gkFile === "string" ? gkFile : ""}
                  onChange={(e) => setGkFile(e.target.value)}
                  placeholder="Paste link here..."
                  className={cn(
                    "text-xs",
                    typeof gkFile === "string" &&
                      isForbiddenGkUrl(gkFile) &&
                      "border-red-500 focus-visible:ring-red-500",
                  )}
                />
                {typeof gkFile === "string" && isForbiddenGkUrl(gkFile) && (
                  <p className="text-[11px] text-red-600 leading-snug">
                    Link default tidak dapat digunakan. Silakan ganti dengan
                    link gambar kerja yang sesuai.
                  </p>
                )}
              </div>
            ) : (
              <div key="file-input" className="space-y-2">
                <Label>File Gambar Kerja</Label>
                <div className="relative group border-2 border-dashed border-neutral-300 rounded-lg p-6 hover:bg-orange-50/50 hover:border-orange-500 transition-colors flex flex-col items-center justify-center gap-1 text-center">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file) {
                        const isPdf =
                          file.type === "application/pdf" ||
                          file.name.toLowerCase().endsWith(".pdf");
                        if (!isPdf) {
                          toast.error("File gambar kerja harus berupa file PDF (.pdf)");
                          e.target.value = "";
                          setGkFile(null);
                          return;
                        }
                        setGkFile(file);
                      } else {
                        setGkFile(null);
                      }
                    }}
                  />
                  <Upload className="h-8 w-8 text-neutral-400 group-hover:text-orange-500 transition-colors mb-2" />
                  {gkFile && typeof gkFile !== "string" ? (
                    <>
                      <div className="text-sm font-semibold text-neutral-900 truncate max-w-[280px]">
                        {gkFile.name}
                      </div>
                      <div className="text-xs text-neutral-500">
                        {(gkFile.size / 1024 / 1024).toFixed(2)} MB (PDF)
                      </div>
                    </>
                  ) : gkFile && typeof gkFile === "string" ? (
                    <>
                      <div className="text-sm font-semibold text-neutral-900 truncate max-w-[280px]">
                        {gkFile.split("/").pop()}
                      </div>
                      <div className="text-xs text-emerald-600 font-medium">
                        File PDF tersimpan (Klik atau drag file PDF baru untuk mengganti)
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-sm font-medium text-neutral-700">
                        Klik atau drag file ke area ini
                      </div>
                      <div className="text-xs text-neutral-500">
                        Hanya file PDF (.pdf) yang diperbolehkan
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsGkDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <Button
              className="bg-orange-600 hover:bg-orange-700"
              onClick={handleGkUpload}
              disabled={
                uploadGkMutation.isPending ||
                (gkInputType !== "tanpa_gambar" &&
                  (!gkStart ||
                    !gkEnd ||
                    !gkFile ||
                    (gkInputType === "url" &&
                      (typeof gkFile !== "string" ||
                        !gkFile.trim() ||
                        isForbiddenGkUrl(gkFile)))))
              }
            >
              {uploadGkMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Drawings
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Gambar Kerja Upload Dialog */}
      <AlertDialog
        open={isBulkGkDialogOpen}
        onOpenChange={setIsBulkGkDialogOpen}
      >
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-orange-500" />
              Upload Gambar Kerja Massal
            </AlertDialogTitle>
            <AlertDialogDescription>
              Upload technical drawing untuk{" "}
              <strong>{selectedItemIds.length} item yang dipilih</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={bulkGkStart}
                  onChange={(e) => setBulkGkStart(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-2">
                <Label>Tanggal Selesai</Label>
                <Input
                  type="date"
                  value={bulkGkEnd}
                  onChange={(e) => setBulkGkEnd(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Metode Input</Label>
              <div className="flex gap-2 p-1 bg-neutral-100 rounded-md w-full">
                <button
                  type="button"
                  className={`flex-1 text-xs py-1.5 rounded-sm transition-colors ${bulkGkInputType === "url" ? "bg-white shadow-sm font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-700"}`}
                  onClick={() => {
                    setBulkGkInputType("url");
                    setBulkGkFile(
                      typeof bulkGkFile === "string" && bulkGkFile
                        ? bulkGkFile
                        : DEFAULT_LINK_GAMBAR_KERJA
                    );
                  }}
                >
                  URL Tautan
                </button>
                <button
                  type="button"
                  className={`flex-1 text-xs py-1.5 rounded-sm transition-colors ${bulkGkInputType === "file" ? "bg-white shadow-sm font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-700"}`}
                  onClick={() => {
                    setBulkGkInputType("file");
                    setBulkGkFile(null);
                  }}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  className={`flex-1 text-xs py-1.5 rounded-sm transition-colors ${bulkGkInputType === "tanpa_gambar" ? "bg-white shadow-sm font-semibold text-neutral-900" : "text-neutral-500 hover:text-neutral-700"}`}
                  onClick={() => {
                    setBulkGkInputType("tanpa_gambar");
                    setBulkGkFile(null);
                  }}
                >
                  Tanpa Gambar
                </button>
              </div>
            </div>
            {bulkGkInputType === "tanpa_gambar" ? (
              <div
                key="bulk-tanpa-gambar-info"
                className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs text-neutral-600 leading-relaxed"
              >
                Seluruh{" "}
                <strong className="text-neutral-800">
                  {selectedItemIds.length} item terpilih
                </strong>{" "}
                akan ditandai sebagai{" "}
                <strong className="text-neutral-800">Tanpa Gambar</strong> dan
                otomatis terhitung selesai pada progres gambar kerja. Tanggal
                mulai &amp; selesai bersifat opsional.
              </div>
            ) : bulkGkInputType === "url" ? (
              <div key="bulk-url-input" className="space-y-2">
                <Label>Link Gambar Kerja</Label>
                <Input
                  type="text"
                  value={typeof bulkGkFile === "string" ? bulkGkFile : ""}
                  onChange={(e) => setBulkGkFile(e.target.value)}
                  placeholder="Paste link here..."
                  className={cn(
                    "text-xs",
                    typeof bulkGkFile === "string" &&
                      isForbiddenGkUrl(bulkGkFile) &&
                      "border-red-500 focus-visible:ring-red-500",
                  )}
                />
                {typeof bulkGkFile === "string" &&
                  isForbiddenGkUrl(bulkGkFile) && (
                    <p className="text-[11px] text-red-600 leading-snug">
                      Link default tidak dapat digunakan. Silakan ganti dengan
                      link gambar kerja yang sesuai.
                    </p>
                  )}
              </div>
            ) : (
              <div key="bulk-file-input" className="space-y-2">
                <Label>File Gambar Kerja</Label>
                <div className="relative group border-2 border-dashed border-neutral-300 rounded-lg p-6 hover:bg-orange-50/50 hover:border-orange-500 transition-colors flex flex-col items-center justify-center gap-1 text-center">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file) {
                        const isPdf =
                          file.type === "application/pdf" ||
                          file.name.toLowerCase().endsWith(".pdf");
                        if (!isPdf) {
                          toast.error("File gambar kerja harus berupa file PDF (.pdf)");
                          e.target.value = "";
                          setBulkGkFile(null);
                          return;
                        }
                        setBulkGkFile(file);
                      } else {
                        setBulkGkFile(null);
                      }
                    }}
                  />
                  <Upload className="h-8 w-8 text-neutral-400 group-hover:text-orange-500 transition-colors mb-2" />
                  {bulkGkFile && typeof bulkGkFile !== "string" ? (
                    <>
                      <div className="text-sm font-semibold text-neutral-900 truncate max-w-[280px]">
                        {bulkGkFile.name}
                      </div>
                      <div className="text-xs text-neutral-500">
                        {(bulkGkFile.size / 1024 / 1024).toFixed(2)} MB (PDF)
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-sm font-medium text-neutral-700">
                        Klik atau drag file ke area ini
                      </div>
                      <div className="text-xs text-neutral-500">
                        Hanya file PDF (.pdf) yang diperbolehkan
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsBulkGkDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <Button
              className="bg-orange-600 hover:bg-orange-700"
              onClick={() => {
                if (bulkGkInputType === "tanpa_gambar") {
                  bulkUploadGkMutation.mutate({
                    tanpa_gambar: true,
                    tanggal_mulai: bulkGkStart || undefined,
                    tanggal_selesai: bulkGkEnd || undefined,
                  });
                  return;
                }
                if (bulkGkInputType === "url") {
                  if (typeof bulkGkFile !== "string" || !bulkGkFile.trim()) {
                    toast.error("Link gambar kerja wajib diisi");
                    return;
                  }
                  if (isForbiddenGkUrl(bulkGkFile)) {
                    toast.error(
                      "Link default tidak diperbolehkan. Silakan ganti dengan link gambar kerja yang sesuai.",
                    );
                    return;
                  }
                }
                if (bulkGkInputType === "file" && bulkGkFile instanceof File) {
                  const isPdf =
                    bulkGkFile.type === "application/pdf" ||
                    bulkGkFile.name.toLowerCase().endsWith(".pdf");
                  if (!isPdf) {
                    toast.error("File gambar kerja harus berupa file PDF (.pdf)");
                    return;
                  }
                }
                bulkUploadGkMutation.mutate({
                  tanpa_gambar: false,
                  file:
                    typeof bulkGkFile === "string"
                      ? bulkGkFile.trim() || undefined
                      : bulkGkFile || undefined,
                  tanggal_mulai: bulkGkStart || undefined,
                  tanggal_selesai: bulkGkEnd || undefined,
                });
              }}
              disabled={
                bulkUploadGkMutation.isPending ||
                (bulkGkInputType !== "tanpa_gambar" &&
                  (!bulkGkStart ||
                    !bulkGkEnd ||
                    !bulkGkFile ||
                    (bulkGkInputType === "url" &&
                      (typeof bulkGkFile !== "string" ||
                        !bulkGkFile.trim() ||
                        isForbiddenGkUrl(bulkGkFile)))))
              }
            >
              {bulkUploadGkMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Drawings
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Signed Order Gambar Kerja Dialog */}
      <AlertDialog
        open={isSignedOrderGkDialogOpen}
        onOpenChange={setIsSignedOrderGkDialogOpen}
      >
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-orange-500" />
              Upload Order Gambar Tertanda Tangan
            </AlertDialogTitle>
            <AlertDialogDescription>
              Upload file Order Gambar Kerja yang sudah ditandatangani oleh
              Engineer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>File Order Gambar</Label>
              <Input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setSignedOrderGkFile(e.target.files[0]);
                  }
                }}
                className="text-xs"
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setIsSignedOrderGkDialogOpen(false)}
            >
              Cancel
            </AlertDialogCancel>
            <Button
              className="bg-orange-600 hover:bg-orange-700"
              onClick={handleSignedOrderGkUpload}
              disabled={uploadSignedOrderGkMutation.isPending}
            >
              {uploadSignedOrderGkMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Submit
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Quick Add PIC Dialog */}
      <Dialog open={isNewPicDialogOpen} onOpenChange={setIsNewPicDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-orange-500" />
              Tambah PIC Baru
            </DialogTitle>
            <DialogDescription>
              Tambah user PIC baru ke dalam sistem. Password default untuk user
              baru adalah{" "}
              <strong className="text-orange-600 font-bold bg-orange-50 px-1.5 py-0.5 rounded border border-orange-100">
                trackingDPSA88
              </strong>
              .
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pic-name">Nama PIC</Label>
              <Input
                id="pic-name"
                type="text"
                value={newPicName}
                onChange={(e) => setNewPicName(e.target.value)}
                placeholder="Masukkan nama lengkap..."
                className="text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pic-email">Email</Label>
              <Input
                id="pic-email"
                type="email"
                value={newPicEmail}
                onChange={(e) => setNewPicEmail(e.target.value)}
                placeholder="Masukkan alamat email..."
                className="text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pic-divisi">Divisi</Label>
              <Select value={newPicDivisiId} onValueChange={setNewPicDivisiId}>
                <SelectTrigger id="pic-divisi" className="text-xs">
                  <SelectValue placeholder="Pilih Divisi..." />
                </SelectTrigger>
                <SelectContent>
                  {divisions
                    ? [...divisions]
                        .sort((a, b) => a.nama.localeCompare(b.nama))
                        .map((div: any) => (
                          <SelectItem
                            key={div.id}
                            value={div.id.toString()}
                            className="text-xs"
                          >
                            {div.nama}
                          </SelectItem>
                        ))
                    : null}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsNewPicDialogOpen(false)}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-xs"
              onClick={handleCreatePic}
              disabled={createPicMutation.isPending}
            >
              {createPicMutation.isPending && (
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
              )}
              Tambah PIC
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
