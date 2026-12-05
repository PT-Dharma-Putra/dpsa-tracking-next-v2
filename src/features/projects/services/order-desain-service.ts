import { axiosInstance as apiClient } from '@/lib/axios';
import {
  OrderDesainItem,
  OrderDesainProgresItem,
  PaginatedResponse,
} from './parent-project-service';

export interface OrderDesainMonthlyPerformanceItem {
  month: number;
  month_name: string;
  total_project: number;
  on_time: number;
  late: number;
  no_submit: number;
  percentage: number;
}

export interface OrderDesainStats {
  total: number;
  pending: number;
  diproses: number;
  selesai: number;
  mendesak: number;
  perlu_charge: number;
  on_time_count?: number;
  late_count?: number;
  no_submit_count?: number;
  on_time_percentage?: number;
  monthly_performance?: OrderDesainMonthlyPerformanceItem[];
}

export interface DesignerUser {
  id: number;
  name: string;
  email?: string;
}

export interface OrderDesainListParams {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  prioritas?: string;
  status_charge?: string;
  pic_desainer?: string | number;
  ketepatan_waktu?: string;
}

export const orderDesainService = {
  getOrderDesainList: async (params?: OrderDesainListParams) => {
    const { data } = await apiClient.get<PaginatedResponse<OrderDesainItem>>(
      '/order-desain',
      { params }
    );
    return data;
  },

  getOrderDesainStats: async () => {
    const { data } = await apiClient.get<OrderDesainStats>('/order-desain/stats');
    return data;
  },

  getOrderDesain: async (id: number) => {
    const { data } = await apiClient.get<OrderDesainItem>(`/order-desain/${id}`);
    return data;
  },

  createOrderDesain: async (
    parentProjectId: number,
    payload: {
      no_order?: string | null;
      tanggal_order?: string | null;
      jenis_order?: string[] | string;
      target_selesai?: string | null;
      target_acuan?: string | null;
      prioritas: '1' | '2';
      standar_baru?: boolean;
      detail_pekerjaan?: string | null;
      catatan_pengirim?: string | null;
      file?: File | null;
    }
  ) => {
    const formData = new FormData();
    if (payload.no_order) formData.append('no_order', payload.no_order);
    if (payload.tanggal_order) formData.append('tanggal_order', payload.tanggal_order);
    if (payload.jenis_order) {
      const val = Array.isArray(payload.jenis_order) ? payload.jenis_order.join(',') : payload.jenis_order;
      formData.append('jenis_order', val);
    }
    if (payload.target_selesai) formData.append('target_selesai', payload.target_selesai);
    if (payload.target_acuan) formData.append('target_acuan', payload.target_acuan);
    formData.append('prioritas', payload.prioritas);
    if (payload.standar_baru !== undefined) {
      formData.append('standar_baru', payload.standar_baru ? '1' : '0');
    }
    if (payload.detail_pekerjaan) formData.append('detail_pekerjaan', payload.detail_pekerjaan);
    if (payload.catatan_pengirim) formData.append('catatan_pengirim', payload.catatan_pengirim);
    if (payload.file) formData.append('file', payload.file);

    const { data } = await apiClient.post(
      `/parent-projects/${parentProjectId}/order-desain`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },

  getDesigners: async () => {
    const { data } = await apiClient.get<DesignerUser[]>('/order-desain/designers');
    return data;
  },

  terimaOrder: async (
    id: number,
    payload?: {
      tanggal_diterima?: string | null;
      target_selesai?: string | null;
      pic_desainer?: number[];
      catatan_penerima?: string | null;
    }
  ) => {
    const { data } = await apiClient.post(`/order-desain/${id}/terima`, payload || {});
    return data;
  },

  updateStatus: async (
    id: number,
    payload: {
      status: string;
      catatan_penerima?: string;
    }
  ) => {
    const { data } = await apiClient.post(
      `/order-desain/${id}/update-status`,
      payload
    );
    return data;
  },

  updateNote: async (id: number, note: string) => {
    const { data } = await apiClient.post(`/order-desain/${id}/note`, { note });
    return data;
  },

  updateLinkPendukung: async (id: number, link_pendukung: string) => {
    const { data } = await apiClient.post(`/order-desain/${id}/link-pendukung`, {
      link_pendukung,
    });
    return data;
  },

  uploadProgres: async (
    id: number,
    payload: {
      tanggal_submit: string;
      tanggal_mulai?: string | null;
      tanggal_selesai?: string | null;
      upload_file?: File | null;
      keterangan?: string | null;
    }
  ) => {
    const formData = new FormData();
    if (payload.tanggal_mulai) formData.append('tanggal_mulai', payload.tanggal_mulai);
    if (payload.tanggal_selesai) formData.append('tanggal_selesai', payload.tanggal_selesai);
    if (payload.keterangan) formData.append('keterangan', payload.keterangan);
    if (payload.upload_file) formData.append('upload_file', payload.upload_file);

    formData.append('tanggal_submit', payload.tanggal_submit);

    const { data } = await apiClient.post(
      `/order-desain/${id}/progres`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },

  updateProgres: async (
    progresId: number,
    payload: {
      tanggal_submit?: string;
      tanggal_mulai?: string | null;
      tanggal_selesai?: string | null;
      upload_file?: File | null;
      keterangan?: string | null;
    }
  ) => {
    const formData = new FormData();
    if (payload.tanggal_mulai !== undefined) formData.append('tanggal_mulai', payload.tanggal_mulai || '');
    if (payload.tanggal_selesai !== undefined) formData.append('tanggal_selesai', payload.tanggal_selesai || '');
    if (payload.keterangan !== undefined) formData.append('keterangan', payload.keterangan || '');
    if (payload.upload_file) formData.append('upload_file', payload.upload_file);

    if (payload.tanggal_submit !== undefined) formData.append('tanggal_submit', payload.tanggal_submit);

    const { data } = await apiClient.post(
      `/order-desain-progres/${progresId}/update`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },

  uploadRevisi: async (progresId: number, file: File) => {
    const formData = new FormData();
    formData.append('file_revisi', file);

    const { data } = await apiClient.post(
      `/order-desain-progres/${progresId}/upload-revisi`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },

  submitApproval: async (
    progresId: number,
    payload: {
      status_approval: 'revisi' | 'acc';
      tanggal_approval: string;
      file?: File | null;
      catatan_approval?: string | null;
    }
  ) => {
    const formData = new FormData();
    formData.append('status_approval', payload.status_approval);
    formData.append('tanggal_approval', payload.tanggal_approval);
    if (payload.status_approval === 'revisi' && payload.file) {
      formData.append('file_revisi', payload.file);
    }
    if (payload.status_approval === 'acc' && payload.file) {
      formData.append('file_acc', payload.file);
    }
    if (payload.catatan_approval) {
      formData.append('catatan_approval', payload.catatan_approval);
    }

    const { data } = await apiClient.post(
      `/order-desain-progres/${progresId}/approval`,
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
