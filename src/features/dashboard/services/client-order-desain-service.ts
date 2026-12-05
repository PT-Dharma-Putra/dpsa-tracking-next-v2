import { axiosInstance } from '@/lib/axios';

export interface ExternalOrderDesainProgres {
  tanggal_submit?: string | null;
  id: number;
  tahap: number;
  nama_tahap: string;
  nomor_revisi?: number;
  tanggal_mulai?: string | null;
  tanggal_selesai?: string | null;
  upload_file_url?: string | null;
  status_approval?: 'review' | 'revisi' | 'acc';
  tanggal_approval?: string | null;
  file_revisi_url?: string | null;
  file_acc_url?: string | null;
  keterangan?: string | null;
  catatan_approval?: string | null;
  lama_hari_review?: number | null;
  created_at?: string | null;
}

export interface ExternalOrderDesainSubProject {
  id: number;
  name: string;
  status: string;
  nomor_spk?: string | null;
  tanggal_spk?: string | null;
  progres_produksi?: number;
}

export interface ExternalOrderDesain {
  id: number;
  no_order: string;
  jenis_order?: string | null;
  jenis_order_label?: string | null;
  prioritas?: string | null;
  standar_baru?: boolean;
  status: 'Pending' | 'Diproses' | 'Selesai' | 'Ditolak' | string;
  tanggal_order?: string | null;
  tanggal_diterima?: string | null;
  target_selesai?: string | null;
  detail_pekerjaan?: string | null;
  catatan_pengirim?: string | null;
  catatan_penerima?: string | null;
  file_url?: string | null;
  revisi_count?: number;
  created_at?: string | null;
  parent_project?: {
    id: number;
    nama: string;
    tanggal_order?: string | null;
    status?: string | null;
    keterangan?: string | null;
    client_id: number;
    client?: {
      id: number;
      kode?: string | number | null;
      name: string;
      hermina?: number | null;
      regional_hermina_id?: number | null;
    } | null;
  } | null;
  latest_progres?: {
    id: number;
    tahap: number;
    nama_tahap: string;
    status_approval?: 'review' | 'revisi' | 'acc';
    tanggal_approval?: string | null;
    tanggal_selesai?: string | null;
    created_at?: string | null;
  } | null;
  acc_file_url?: string | null;
  acc_tanggal?: string | null;
  progres_count?: number;
  projects_count?: number;
  progres?: ExternalOrderDesainProgres[];
  sub_projects?: ExternalOrderDesainSubProject[];
}

export interface ExternalOrderDesainStats {
  total: number;
  pending: number;
  diproses: number;
  selesai: number;
}

export interface ExternalOrderDesainListParams {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  client_id?: number | string;
  hermina?: number | string;
  regional_hermina_id?: number | string;
}

export interface PaginatedExternalOrderDesain {
  current_page: number;
  data: ExternalOrderDesain[];
  from: number | null;
  last_page: number;
  per_page: number;
  to: number | null;
  total: number;
}

export const ClientOrderDesainService = {
  getList: async (params?: ExternalOrderDesainListParams) => {
    const { data } = await axiosInstance.get<PaginatedExternalOrderDesain>(
      '/client/order-desain',
      { params }
    );
    return data;
  },

  getStats: async (params?: {
    client_id?: number | string;
    hermina?: number | string;
    regional_hermina_id?: number | string;
  }) => {
    const { data } = await axiosInstance.get<ExternalOrderDesainStats>(
      '/client/order-desain/stats',
      { params }
    );
    return data;
  },

  getDetail: async (id: number | string) => {
    const { data } = await axiosInstance.get<ExternalOrderDesain>(
      `/client/order-desain/${id}`
    );
    return data;
  },
};
