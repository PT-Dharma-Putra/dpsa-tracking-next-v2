import { axiosInstance as apiClient } from "@/lib/axios";

export interface DetailPengiriman {
  id?: number;
  pengiriman_id?: number;
  spk_id?: number | null;
  project_item_id: number;
  jumlah_keluar: number;
  jumlah_tersetting: number;
  nomor_pack?: string | null;
  keterangan?: string | null;
  project_item?: {
    id: number;
    item: string;
    jumlah: number;
    divisi_id?: number | null;
    divisi?: {
      id: number;
      nama?: string | null;
      name?: string | null;
    } | string | null;
    po_divisi?: string | null;
    lantai?: string | null;
    ruang?: string | null;
    keterangan?: string | null;
    deskripsi?: string | null;
    panjang?: number | null;
    lebar?: number | null;
    tinggi?: number | null;
    volume?: number | null;
    satuan?: string | null;
    project?: {
      id: number;
      name: string;
      spk_number?: string | null;
    };
  };
}

export interface PengirimanDokumentasi {
  id: number;
  pengiriman_id: number;
  kategori: 'loading' | 'unloading';
  file_path: string;
  file_name?: string | null;
  file_size?: number | null;
  keterangan?: string | null;
  user_id?: number | null;
  created_at?: string;
  url?: string;
  user?: {
    id: number;
    name: string;
  };
}

export interface Pengiriman {
  id: number;
  tanggal: string;
  tanggal_unloading?: string | null;
  client_id: number;
  user_id?: number | null;
  surat_jalan?: string | null;
  setrim?: string | null;
  tanggal_mulai_setting?: string | null;
  tanggal_selesai_setting?: string | null;
  koor_setting?: string | null;
  no_kendaraan?: string | null;
  supir?: string | null;
  no_hp?: string | null;
  created_at?: string;
  details?: DetailPengiriman[];
  details_count?: number;
  dokumentasi?: PengirimanDokumentasi[];
  client?: {
    id: number;
    name: string;
    address?: string | null;
  };
  user?: {
    id: number;
    name: string;
    email?: string | null;
  };
}

export interface ProjectItemWithShipmentStats {
  id: number;
  item: string;
  divisi_id?: number | null;
  divisi?: {
    id: number;
    nama?: string | null;
    name?: string | null;
  } | string | null;
  po_divisi?: string | null;
  lantai?: string | null;
  ruang?: string | null;
  keterangan?: string | null;
  deskripsi?: string | null;
  jumlah: number;
  panjang?: number | null;
  lebar?: number | null;
  tinggi?: number | null;
  satuan?: string | null;
  project_id: number;
  project?: {
    id: number;
    name: string;
  };
  jumlah_keluar_total: number;
  jumlah_tersetting_total: number;
  spk_number?: string | null;
  spk_id?: number | null;
}

export const PengirimanService = {
  getPengiriman: async (params?: {
    page?: number;
    search?: string;
    client_id?: string;
    spk_id?: number | string;
    project_id?: number | string;
    per_page?: number;
    setrim_status?: 'all' | 'missing';
    month?: number;
    year?: number;
    sort_by?: 'tanggal' | 'created_at';
    sort_order?: 'asc' | 'desc';
  }): Promise<{
    data: Pengiriman[];
    current_page: number;
    last_page: number;
    total: number;
    missing_setrim_count?: number;
    available_years?: number[];
  }> => {
    const response = await apiClient.get("/pengiriman", { params });
    // Laravel paginated response returns { data, current_page, last_page, total }
    return response.data;
  },

  getPengirimanById: async (id: number): Promise<Pengiriman> => {
    const response = await apiClient.get(`/pengiriman/${id}`);
    return response.data;
  },

  createPengiriman: async (data: Omit<Pengiriman, "id"> & { details: Omit<DetailPengiriman, "id">[] }): Promise<Pengiriman> => {
    const response = await apiClient.post("/pengiriman", data);
    return response.data;
  },

  updatePengiriman: async (id: number, data: Partial<Pengiriman> & { details: Omit<DetailPengiriman, "id">[] }): Promise<Pengiriman> => {
    const response = await apiClient.put(`/pengiriman/${id}`, data);
    return response.data;
  },

  deletePengiriman: async (id: number): Promise<void> => {
    await apiClient.delete(`/pengiriman/${id}`);
  },

  updateSuratJalan: async (id: number, file: File): Promise<Pengiriman> => {
    const formData = new FormData();
    formData.append('surat_jalan', file);
    const response = await apiClient.post(`/pengiriman/${id}/surat-jalan`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  updateSetrim: async (id: number, file: File): Promise<Pengiriman> => {
    const formData = new FormData();
    formData.append('setrim', file);
    const response = await apiClient.post(`/pengiriman/${id}/setrim`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getClientProjectItems: async (clientId: number): Promise<ProjectItemWithShipmentStats[]> => {
    const response = await apiClient.get(`/clients/${clientId}/project-items`);
    return response.data;
  },

  uploadDokumentasi: async (
    id: number,
    data: {
      kategori: 'loading' | 'unloading';
      photos: File[];
      keterangan?: string;
      tanggal_unloading?: string;
    }
  ): Promise<{ status: string; message: string; data: PengirimanDokumentasi[]; pengiriman: Pengiriman }> => {
    const formData = new FormData();
    formData.append('kategori', data.kategori);
    if (data.keterangan) formData.append('keterangan', data.keterangan);
    if (data.tanggal_unloading) formData.append('tanggal_unloading', data.tanggal_unloading);
    data.photos.forEach((photo) => {
      formData.append('photos[]', photo);
    });

    const response = await apiClient.post(`/pengiriman/${id}/dokumentasi`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  updateTanggalUnloading: async (
    id: number,
    tanggal_unloading: string | null
  ): Promise<{ status: string; message: string; pengiriman: Pengiriman }> => {
    const response = await apiClient.put(`/pengiriman/${id}/tanggal-unloading`, {
      tanggal_unloading,
    });
    return response.data;
  },

  deleteDokumentasi: async (
    mediaId: number
  ): Promise<{ status: string; message: string; pengiriman: Pengiriman }> => {
    const response = await apiClient.delete(`/pengiriman/dokumentasi/${mediaId}`);
    return response.data;
  },

  updateDetailsPack: async (
    items: { id: number; nomor_pack?: string | null; keterangan?: string | null }[]
  ): Promise<{ status: string; message: string }> => {
    const response = await apiClient.put('/pengiriman/details-pack', { items });
    return response.data;
  },
};
