import { axiosInstance as apiClient } from '@/lib/axios';

export interface ParentProject {
  id: number;
  nama: string;
  client_id: number;
  marketing_id?: number | null;
  pakai_desain: boolean;
  keterangan: string | null;
  tanggal_order?: string | null;
  status: string;
  created_by: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  projects_count?: number;
  client?: {
    id: number;
    name: string;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
  marketing?: {
    id: number;
    name: string;
  } | null;
  createdBy?: {
    id: number;
    name: string;
  } | null;
  order_desain?: OrderDesainItem | null;
  orderDesain?: OrderDesainItem | null;
  projects?: Array<{
    id: number;
    name: string;
    status: string;
    spk_number?: string | null;
    items_count?: number;
    spk?: any;
    sphs?: any[];
    basts?: any[];
    marketing?: { id: number; name: string } | null;
  }>;
}

export interface OrderDesainItem {
  id: number;
  no_order: string;
  jenis_order?: '1' | '2' | string;
  jenis_order_label?: string;
  parent_project_id: number;
  user_id: number;
  penerima_id?: number | null;
  pic_desainer?: number[] | null;
  desainer_list?: Array<{ id: number; name: string }>;
  target_selesai: string | null;
  target_acuan?: string | null;
  prioritas: '1' | '2' | string;
  standar_baru?: boolean;
  detail_pekerjaan?: string | null;
  catatan_pengirim?: string | null;
  catatan_penerima?: string | null;
  note?: string | null;
  file?: string | null;
  file_url?: string | null;
  link_pendukung?: string | null;
  status: 'Pending' | 'Diproses' | 'Selesai' | 'Ditolak' | string;
  tanggal_order?: string | null;
  tanggal_diterima?: string | null;
  status_charge: 'tidak_ada' | 'perlu_charge' | 'sudah_diberitahu' | string;
  file_charge_desain?: string | null;
  file_charge_desain_url?: string | null;
  tanggal_charge_desain?: string | null;
  catatan_charge_desain?: string | null;
  revisi_count?: number;
  is_charge_eligible?: boolean;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    name: string;
  } | null;
  penerima?: {
    id: number;
    name: string;
  } | null;
  parent_project?: ParentProject | null;
  parentProject?: ParentProject | null;
  progres?: OrderDesainProgresItem[];
}

export interface OrderDesainProgresItem {
  tanggal_submit?: string | null;
  id: number;
  order_desain_id: number;
  tahap: number;
  nama_tahap: string;
  nomor_revisi: number;
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  upload_file?: string | null;
  upload_file_url?: string | null;
  keterangan?: string | null;
  file_revisi?: string | null;
  file_revisi_url?: string | null;
  status_approval?: 'review' | 'revisi' | 'acc';
  file_acc?: string | null;
  file_acc_url?: string | null;
  tanggal_approval?: string | null;
  approved_by?: number | null;
  approved_by_user?: {
    id: number;
    name: string;
  } | null;
  catatan_approval?: string | null;
  lama_hari_review?: number | null;
  user_id: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    name: string;
  } | null;
}

export interface ParentProjectListParams {
  page?: number;
  per_page?: number;
  search?: string;
  client_id?: string | number;
  marketing_id?: string | number;
  pakai_desain?: string | boolean;
  status?: string;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  first_page_url: string;
  from: number | null;
  last_page: number;
  last_page_url: string;
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number | null;
  total: number;
}

export const parentProjectService = {
  getMarketings: async () => {
    const { data } = await apiClient.get<Array<{ id: number; name: string }>>(
      '/parent-projects/marketings'
    );
    return data;
  },

  getParentProjects: async (params?: ParentProjectListParams) => {
    const { data } = await apiClient.get<PaginatedResponse<ParentProject>>(
      '/parent-projects',
      { params }
    );
    return data;
  },

  getParentProject: async (id: number) => {
    const { data } = await apiClient.get<ParentProject>(`/parent-projects/${id}`);
    return data;
  },

  createParentProject: async (payload: {
    nama: string;
    client_id: number;
    marketing_id?: number | null;
    pakai_desain: boolean;
    tanggal_order?: string | null;
    keterangan?: string | null;
  }) => {
    const { data } = await apiClient.post('/parent-projects', payload);
    return data;
  },

  updateParentProject: async (
    id: number,
    payload: {
      nama: string;
      client_id: number;
      marketing_id?: number | null;
      pakai_desain: boolean;
      tanggal_order?: string | null;
      keterangan?: string | null;
      status?: string;
    }
  ) => {
    const { data } = await apiClient.put(`/parent-projects/${id}`, payload);
    return data;
  },

  deleteParentProject: async (id: number) => {
    const { data } = await apiClient.delete(`/parent-projects/${id}`);
    return data;
  },

  getAvailableProjects: async (parentProjectId: number) => {
    const { data } = await apiClient.get<
      Array<{
        id: number;
        name: string;
        client_id: number;
        parent_project_id: number | null;
        spk_number?: string | null;
        status: string;
        client?: { id: number; name: string } | null;
        spk?: { id: number; project_id?: number; nomor_spk?: string | null } | null;
      }>
    >(`/parent-projects/${parentProjectId}/available-projects`);
    return data;
  },

  addProject: async (
    parentProjectId: number,
    payload: {
      name?: string;
      catatan?: string;
      prioritas?: 'Normal' | 'Urgent';
      project_id?: number;
    }
  ) => {
    const { data } = await apiClient.post(
      `/parent-projects/${parentProjectId}/add-project`,
      payload
    );
    return data;
  },

  uploadChargeDesain: async (
    parentProjectId: number,
    file: File,
    catatan?: string
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (catatan) formData.append('catatan', catatan);

    const { data } = await apiClient.post(
      `/parent-projects/${parentProjectId}/upload-charge-desain`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },
};
