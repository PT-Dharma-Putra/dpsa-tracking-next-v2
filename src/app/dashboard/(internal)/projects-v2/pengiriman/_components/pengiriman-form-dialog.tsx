"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarIcon, Loader2, Check, ChevronsUpDown, ArrowRight, ArrowLeft, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { format } from "date-fns"
import { Label } from "@/components/ui/label"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { ClientService } from "@/features/clients/services/client-service"
import { PengirimanService, Pengiriman } from "@/features/pengiriman/services/pengiriman-service"
import { projectV2Service } from "@/features/projects/services/project-v2-service"

const formSchema = z.object({
  tanggal: z.date({
    message: "Tanggal pengiriman wajib diisi",
  }),
  client_id: z.string().min(1, "Client wajib dipilih"),
  surat_jalan: z.string().optional().nullable(),
  setrim: z.string().optional().nullable(),
  tanggal_mulai_setting: z.date().optional().nullable(),
  tanggal_selesai_setting: z.date().optional().nullable(),
  koor_setting: z.string().optional().nullable(),
  no_kendaraan: z.string().optional().nullable(),
  supir: z.string().optional().nullable(),
})

type FormValues = z.infer<typeof formSchema>

interface SelectedItem {
  project_item_id: number;
  item_name: string;
  po_divisi?: string | null;
  lantai?: string | null;
  ruang?: string | null;
  deskripsi?: string | null;
  panjang?: number | null;
  lebar?: number | null;
  tinggi?: number | null;
  satuan?: string | null;
  project_name: string;
  spk_number: string;
  spk_id?: number | null;
  jumlah: number;
  jumlah_keluar_total: number;
  jumlah_tersetting_total: number;
  jumlah_keluar: number;
  jumlah_tersetting: number;
  keterangan: string;
  selected: boolean;
}

interface PengirimanFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pengiriman?: Pengiriman | null
}

export function PengirimanFormDialog({ open, onOpenChange, pengiriman }: PengirimanFormDialogProps) {
  const queryClient = useQueryClient()
  const isEdit = !!pengiriman

  const [clientPopoverOpen, setClientPopoverOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [selectedItems, setSelectedItems] = React.useState<SelectedItem[]>([])
  const [poDivisiSortOrder, setPoDivisiSortOrder] = React.useState<'asc' | 'desc' | null>(null)

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch Clients
  const {
    data: clientsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingClients,
  } = useInfiniteQuery({
    queryKey: ["clients", debouncedSearch],
    queryFn: ({ pageParam = 1 }) => ClientService.getClients({ page: pageParam, search: debouncedSearch }),
    getNextPageParam: (lastPage: any) => {
      const current_page = lastPage.meta?.current_page;
      const last_page = lastPage.meta?.last_page;
      return current_page < last_page ? current_page + 1 : undefined;
    },
    initialPageParam: 1,
  })

  const clientsRaw = clientsData?.pages.flatMap((page) => page.data) || []
  const clients = Array.from(new Map(clientsRaw.map((c: any) => [c.id, c])).values())

  const observerRef = React.useRef<IntersectionObserver>(null)
  const loadMoreRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      if (isFetchingNextPage) return
      if (observerRef.current) observerRef.current.disconnect()

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextPage) {
          fetchNextPage()
        }
      })

      if (node) observerRef.current.observe(node)
    },
    [isFetchingNextPage, hasNextPage, fetchNextPage]
  )

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      tanggal: new Date(),
      client_id: "",
      surat_jalan: "",
      setrim: "",
      tanggal_mulai_setting: null,
      tanggal_selesai_setting: null,
      koor_setting: "",
      no_kendaraan: "",
      supir: "",
    },
  })

  const selectedClientId = form.watch("client_id")

  // Fetch Client Project Items
  const { data: clientItems, isLoading: isLoadingItems } = useQuery({
    queryKey: ["client-items", selectedClientId],
    queryFn: () => PengirimanService.getClientProjectItems(parseInt(selectedClientId)),
    enabled: !!selectedClientId,
  })

  // Sync selectedItems and reset state when opening/editing
  React.useEffect(() => {
    if (open) {
      setPoDivisiSortOrder(null)
      if (pengiriman) {
        form.reset({
          tanggal: new Date(pengiriman.tanggal),
          client_id: pengiriman.client_id.toString(),
          surat_jalan: pengiriman.surat_jalan || "",
          setrim: pengiriman.setrim || "",
          tanggal_mulai_setting: pengiriman.tanggal_mulai_setting ? new Date(pengiriman.tanggal_mulai_setting) : null,
          tanggal_selesai_setting: pengiriman.tanggal_selesai_setting ? new Date(pengiriman.tanggal_selesai_setting) : null,
          koor_setting: pengiriman.koor_setting || "",
          no_kendaraan: pengiriman.no_kendaraan || "",
          supir: pengiriman.supir || "",
        })
      } else {
        form.reset({
          tanggal: new Date(),
          client_id: "",
          surat_jalan: "",
          setrim: "",
          tanggal_mulai_setting: null,
          tanggal_selesai_setting: null,
          koor_setting: "",
          no_kendaraan: "",
          supir: "",
        })
        setSelectedItems([])
      }
    }
  }, [open, pengiriman, form])

  // Fetch divisions for name fallback
  const { data: divisions } = useQuery({
    queryKey: ["divisions"],
    queryFn: () => projectV2Service.getDivisions(),
  })

  // Sync selected items when clientItems load (both for Add and Edit mode)
  React.useEffect(() => {
    if (!clientItems) return

    const items = clientItems.map((item) => {
      const detail = pengiriman?.details?.find(d => d.project_item_id === item.id)
      const currentKeluar = detail ? detail.jumlah_keluar : Math.max(0, item.jumlah - item.jumlah_keluar_total)
      const currentTersetting = detail ? detail.jumlah_tersetting : 0
      const isSelected = !!detail
      const keterangan = detail ? detail.keterangan || "" : ""

      // Compute past stats (excluding current shipment quantities)
      const pastKeluar = detail ? item.jumlah_keluar_total - detail.jumlah_keluar : item.jumlah_keluar_total
      const pastTersetting = detail ? item.jumlah_tersetting_total - detail.jumlah_tersetting : item.jumlah_tersetting_total

      const rawDivisi = item.divisi ?? detail?.project_item?.divisi ?? item.po_divisi
      let poDivisiStr = "-"
      if (typeof rawDivisi === "object" && rawDivisi !== null) {
        poDivisiStr = rawDivisi.nama || rawDivisi.name || "-"
      } else if (typeof rawDivisi === "string" && rawDivisi.trim() !== "" && rawDivisi !== "-") {
        poDivisiStr = rawDivisi
      } else {
        const divId = item.divisi_id ?? detail?.project_item?.divisi_id
        if (divId && divisions) {
          const matched = divisions.find(d => d.id === divId)
          if (matched) poDivisiStr = matched.nama
        }
      }

      return {
        project_item_id: item.id,
        item_name: item.item,
        po_divisi: poDivisiStr,
        lantai: item.lantai ?? detail?.project_item?.lantai ?? null,
        ruang: item.ruang ?? detail?.project_item?.ruang ?? null,
        deskripsi: item.keterangan ?? item.deskripsi ?? detail?.project_item?.keterangan ?? detail?.project_item?.deskripsi ?? null,
        panjang: item.panjang ?? detail?.project_item?.panjang ?? null,
        lebar: item.lebar ?? detail?.project_item?.lebar ?? null,
        tinggi: item.tinggi ?? detail?.project_item?.tinggi ?? null,
        satuan: item.satuan ?? detail?.project_item?.satuan ?? null,
        project_name: item.project?.name || "-",
        spk_number: item.spk_number || "-",
        spk_id: item.spk_id ?? detail?.spk_id ?? null,
        jumlah: item.jumlah,
        jumlah_keluar_total: Math.max(0, pastKeluar),
        jumlah_tersetting_total: Math.max(0, pastTersetting),
        jumlah_keluar: currentKeluar,
        jumlah_tersetting: currentTersetting,
        keterangan: keterangan,
        selected: isSelected,
      }
    })

    setSelectedItems(items)
  }, [clientItems, isEdit, pengiriman, divisions])

  const toggleSelect = (itemId: number) => {
    setSelectedItems(prev => prev.map(item => {
      if (item.project_item_id === itemId) {
        const newSelected = !item.selected
        return {
          ...item,
          selected: newSelected,
          jumlah_keluar: newSelected ? (item.jumlah_keluar || Math.max(0, item.jumlah - item.jumlah_keluar_total)) : 0,
          jumlah_tersetting: newSelected ? item.jumlah_tersetting : 0,
        }
      }
      return item
    }))
  }

  const handleQtyChange = (itemId: number, field: "jumlah_keluar" | "jumlah_tersetting", value: number) => {
    setSelectedItems(prev => prev.map(item => {
      if (item.project_item_id === itemId) {
        const autoSelected = value > 0 ? true : item.selected
        return { 
          ...item, 
          [field]: value,
          selected: autoSelected
        }
      }
      return item
    }))
  }

  const handleKeteranganChange = (itemId: number, value: string) => {
    setSelectedItems(prev => prev.map(item => {
      if (item.project_item_id === itemId) {
        return {
          ...item,
          keterangan: value
        }
      }
      return item
    }))
  }

  const isAllSelected = selectedItems.length > 0 && selectedItems.every(item => item.selected)
  const isSomeSelected = selectedItems.length > 0 && selectedItems.some(item => item.selected) && !isAllSelected

  const handleSelectAllToggle = () => {
    const nextSelected = !isAllSelected
    setSelectedItems(prev => prev.map(item => ({
      ...item,
      selected: nextSelected,
      jumlah_keluar: nextSelected ? (item.jumlah_keluar || Math.max(0, item.jumlah - item.jumlah_keluar_total)) : 0,
      jumlah_tersetting: nextSelected ? item.jumlah_tersetting : 0,
    })))
  }

  const handleTogglePoDivisiSort = () => {
    setPoDivisiSortOrder((prev) => {
      if (prev === null) return "asc"
      if (prev === "asc") return "desc"
      return null
    })
  }

  const displayedItems = React.useMemo(() => {
    if (!poDivisiSortOrder) return selectedItems
    return [...selectedItems].sort((a, b) => {
      const valA = (a.po_divisi || "").toString().trim()
      const valB = (b.po_divisi || "").toString().trim()
      const comp = valA.localeCompare(valB, "id", { numeric: true, sensitivity: "base" })
      return poDivisiSortOrder === "asc" ? comp : -comp
    })
  }, [selectedItems, poDivisiSortOrder])

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const activeDetails = selectedItems
        .filter(item => item.selected && (item.jumlah_keluar > 0 || item.jumlah_tersetting > 0))
        .map(item => ({
          project_item_id: item.project_item_id,
          jumlah_keluar: item.jumlah_keluar,
          jumlah_tersetting: item.jumlah_tersetting,
          keterangan: item.keterangan || null,
          spk_id: item.spk_id ?? null,
        }))

      const payload = {
        tanggal: format(values.tanggal, "yyyy-MM-dd"),
        client_id: parseInt(values.client_id),
        surat_jalan: null,
        tanggal_mulai_setting: values.tanggal_mulai_setting ? format(values.tanggal_mulai_setting, "yyyy-MM-dd") : null,
        tanggal_selesai_setting: values.tanggal_selesai_setting ? format(values.tanggal_selesai_setting, "yyyy-MM-dd") : null,
        koor_setting: values.koor_setting || null,
        no_kendaraan: values.no_kendaraan || null,
        supir: values.supir || null,
        details: activeDetails,
      }

      if (isEdit && pengiriman) {
        return PengirimanService.updatePengiriman(pengiriman.id, payload)
      } else {
        return PengirimanService.createPengiriman(payload)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pengiriman-list"] })
      queryClient.invalidateQueries({ queryKey: ["pengiriman"] })
      toast.success(isEdit ? "Pengiriman berhasil diubah" : "Pengiriman berhasil disimpan")
      onOpenChange(false)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || error.message || "Gagal menyimpan pengiriman")
      console.error(error)
    }
  })

  const onSubmit = (values: FormValues) => {
    // Validate if at least 1 item is selected with qty > 0
    const activeDetails = selectedItems.filter(item => item.selected && (item.jumlah_keluar > 0 || item.jumlah_tersetting > 0))
    if (activeDetails.length === 0) {
      toast.error("Paling tidak harus ada 1 item yang dipilih dengan jumlah kirim atau tersetting lebih dari 0")
      return
    }

    saveMutation.mutate(values)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="min-w-[calc(100vw-2rem)] h-[calc(100vh-2rem)] max-h-[calc(100vh-2rem)] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle>{isEdit ? "Edit Pengiriman" : "Tambah Pengiriman Baru"}</DialogTitle>
          <DialogDescription>
            Isi informasi pengiriman dan pilih item proyek yang akan dikirim.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 space-y-6 overflow-hidden">
            
            {/* Metadata Fields in One Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3 bg-muted/20 p-4 rounded-lg border shrink-0 items-end">
              
              {/* 1. Client Selector */}
              <FormField
                control={form.control}
                name="client_id"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-xs font-semibold">Client</FormLabel>
                    <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between h-9 text-xs font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                            disabled={isEdit}
                          >
                            {field.value && clients.length > 0
                              ? clients.find(
                                  (client) => client.id.toString() === field.value
                                )?.name || "Pilih Client"
                              : "Pilih Client"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0" align="start">
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Cari client..."
                            value={searchQuery}
                            onValueChange={setSearchQuery}
                          />
                          <CommandList>
                            <CommandEmpty>
                              {isLoadingClients ? 'Memuat client...' : 'Client tidak ditemukan.'}
                            </CommandEmpty>
                            <CommandGroup>
                              {clients.map((client) => (
                                <CommandItem
                                  value={client.id.toString()}
                                  key={client.id}
                                  onSelect={() => {
                                    field.onChange(client.id.toString());
                                    setClientPopoverOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      client.id.toString() === field.value
                                        ? "opacity-100"
                                        : "opacity-0"
                                    )}
                                  />
                                  {client.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                            {hasNextPage && (
                              <div ref={loadMoreRef} className="py-4 flex justify-center items-center">
                                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                <span className="ml-2 text-xs text-muted-foreground">Memuat lebih banyak...</span>
                              </div>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 2. Tanggal */}
              <FormField
                control={form.control}
                name="tanggal"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-xs font-semibold">Tanggal Kirim</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal h-9 text-xs",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "dd/MM/yyyy")
                            ) : (
                              <span>Pilih Tanggal</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 3. Supir */}
              <FormField
                control={form.control}
                name="supir"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">Supir</FormLabel>
                    <FormControl>
                      <Input placeholder="Nama supir" {...field} value={field.value || ""} className="h-9 text-xs" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 4. No Kendaraan */}
              <FormField
                control={form.control}
                name="no_kendaraan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">No. Kendaraan</FormLabel>
                    <FormControl>
                      <Input placeholder="B 1234 CD" {...field} value={field.value || ""} className="h-9 text-xs" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 5. Koordinator Setting */}
              <FormField
                control={form.control}
                name="koor_setting"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold">Koor. Setting</FormLabel>
                    <FormControl>
                      <Input placeholder="Nama koordinator" {...field} value={field.value || ""} className="h-9 text-xs" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 6. Mulai Setting */}
              <FormField
                control={form.control}
                name="tanggal_mulai_setting"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-xs font-semibold">Mulai Setting</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal text-xs h-9",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "dd/MM/yyyy")
                            ) : (
                              <span>Pilih Tanggal</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value || undefined}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 7. Selesai Setting */}
              <FormField
                control={form.control}
                name="tanggal_selesai_setting"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel className="text-xs font-semibold">Selesai Setting</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal text-xs h-9",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "dd/MM/yyyy")
                            ) : (
                              <span>Pilih Tanggal</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value || undefined}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

            </div>

            {/* Item Selection Section (Takes remaining height and scrolls internally) */}
            <div className="flex-1 min-h-0 flex flex-col space-y-2 overflow-hidden">
              <div className="shrink-0 flex items-end justify-between">
                <div>
                  <Label className="text-sm font-semibold">Pilih Item Proyek yang Dikirim</Label>
                  <p className="text-xs text-muted-foreground">
                    Masukkan kuantitas barang yang dikirim pada kolom Kirim Sekarang. Item dengan kuantitas lebih dari 0 akan masuk ke pengiriman ini.
                  </p>
                </div>
                {selectedItems.length > 0 && (
                  <div className="flex items-center gap-1.5 bg-neutral-100 px-3 py-1.5 rounded-md border text-xs shrink-0">
                    <span className="text-muted-foreground font-medium">No. SPK:</span>
                    <span className="font-bold text-neutral-900">
                      {Array.from(new Set(selectedItems.map(i => i.spk_number).filter(Boolean))).join(", ") || "—"}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="flex-1 min-h-0 overflow-y-auto border rounded-md">
                {isLoadingItems ? (
                  <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    Memuat item proyek client...
                  </div>
                ) : selectedClientId && selectedItems.length === 0 ? (
                  <div className="border border-dashed rounded-lg p-12 text-center text-muted-foreground text-sm">
                    Client tidak memiliki item proyek.
                  </div>
                ) : !selectedClientId ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                    Silakan pilih Client terlebih dahulu untuk memuat daftar item proyek.
                  </div>
                ) : (
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-muted/50 border-b text-muted-foreground font-medium text-xs uppercase tracking-wider sticky top-0 bg-white z-10">
                        <th className="p-3 text-center w-12">
                          <input
                            type="checkbox"
                            checked={isAllSelected}
                            ref={(el) => {
                              if (el) {
                                el.indeterminate = isSomeSelected
                              }
                            }}
                            onChange={handleSelectAllToggle}
                            className="h-4 w-4 rounded border-neutral-300 text-primary focus:ring-primary cursor-pointer"
                          />
                        </th>
                        <th
                          className="p-3 cursor-pointer select-none hover:bg-neutral-100/80 transition-colors"
                          onClick={handleTogglePoDivisiSort}
                          title={
                            poDivisiSortOrder === "asc"
                              ? "Urutan: Ascending (klik untuk Descending)"
                              : poDivisiSortOrder === "desc"
                              ? "Urutan: Descending (klik untuk reset)"
                              : "Klik untuk mengurutkan PO Divisi (Ascending)"
                          }
                        >
                          <div className="flex items-center gap-1.5">
                            <span>PO Divisi</span>
                            {poDivisiSortOrder === "asc" ? (
                              <ArrowUp className="h-3.5 w-3.5 text-primary" />
                            ) : poDivisiSortOrder === "desc" ? (
                              <ArrowDown className="h-3.5 w-3.5 text-primary" />
                            ) : (
                              <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400 opacity-60" />
                            )}
                          </div>
                        </th>
                        <th className="p-3">Lantai</th>
                        <th className="p-3">Ruang</th>
                        <th className="p-3">Item Proyek</th>
                        <th className="p-3">Deskripsi</th>
                        <th className="p-3 text-center">Panjang</th>
                        <th className="p-3 text-center">Lebar</th>
                        <th className="p-3 text-center">Tinggi</th>
                        <th className="p-3 text-center">Satuan</th>
                        <th className="p-3 text-center leading-tight">Jumlah<br />Order</th>
                        <th className="p-3 text-center leading-tight">Terkirim<br />(Sebelumnya)</th>
                        <th className="p-3 text-center leading-tight">Kirim<br />Sekarang</th>
                        <th className="p-3">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {displayedItems.map((item) => {
                        return (
                          <tr key={item.project_item_id} className={cn("hover:bg-muted/10 transition-colors", !item.selected && "opacity-75")}>
                            <td className="p-3 text-center">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                onChange={() => toggleSelect(item.project_item_id)}
                                className="h-4 w-4 rounded border-neutral-300 text-primary focus:ring-primary cursor-pointer"
                              />
                            </td>
                            <td className="p-3 text-xs font-medium text-neutral-700">{item.po_divisi || "-"}</td>
                            <td className="p-3 text-xs">{item.lantai || "-"}</td>
                            <td className="p-3 text-xs">{item.ruang || "-"}</td>
                            <td className="p-3 max-w-[350px] truncate">
                              <span className="font-semibold">{item.item_name}</span>
                            </td>
                            <td className="p-3 text-xs max-w-[200px] truncate text-muted-foreground">{item.deskripsi || "-"}</td>
                            <td className="p-3 text-center text-xs">{item.panjang ?? "-"}</td>
                            <td className="p-3 text-center text-xs">{item.lebar ?? "-"}</td>
                            <td className="p-3 text-center text-xs">{item.tinggi ?? "-"}</td>
                            <td className="p-3 text-center text-xs">{item.satuan ?? "-"}</td>
                            <td className="p-3 text-center font-bold text-muted-foreground">{item.jumlah}</td>
                            <td className="p-3 text-center">
                              <span className="text-xs text-muted-foreground">{item.jumlah_keluar_total} / {item.jumlah}</span>
                            </td>
                             <td className="p-3">
                              <div className="flex flex-col items-center">
                                <Input
                                  type="number"
                                  min="0"
                                  value={item.jumlah_keluar}
                                  onChange={(e) => handleQtyChange(item.project_item_id, "jumlah_keluar", parseInt(e.target.value) || 0)}
                                  disabled={!item.selected}
                                  className="w-24 text-center h-8 text-xs"
                                />
                              </div>
                            </td>
                            <td className="p-3">
                              <Input
                                type="text"
                                placeholder="Keterangan item (opsional)"
                                value={item.keterangan || ""}
                                onChange={(e) => handleKeteranganChange(item.project_item_id, e.target.value)}
                                disabled={!item.selected}
                                className="w-full h-8 text-xs"
                              />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Dialog Footer */}
            <DialogFooter className="shrink-0 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saveMutation.isPending} className="font-semibold">
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Simpan Pengiriman
              </Button>
            </DialogFooter>

          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
