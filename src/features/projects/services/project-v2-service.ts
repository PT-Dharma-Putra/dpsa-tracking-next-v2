import { axiosInstance as apiClient } from '@/lib/axios';

export interface ProjectV2 {
  id: number;
  name: string;
  description: string | null;
  catatan?: string | null;
  note_engineer: string | null;
  prioritas: 'Normal' | 'Urgent' | null;
  spk_number: string | null;
  client_id: number;
  deadline: string | null;
  tanggal_selesai?: string | null;
  status: string;
  need_design: number;
  parent_project_id?: number | null;
  parent_project?: {
    id: number;
    pakai_desain: boolean;
    order_desain?: {
      id: number;
      status?: string;
      progres?: Array<{
        id: number;
        tahap: number;
        status_approval?: 'review' | 'revisi' | 'acc' | string;
        file_acc?: string | null;
        file_acc_url?: string | null;
      }>;
    } | null;
  } | null;
  drawing_progress?: number;
  latest_drawing_submit?: string | null;
  progres_produksi?: number;
  readiness_percentage?: number;
  client?: {
    id: number;
    name: string;
    address?: string | null;
    director_name?: string | null;
    general_affair_name?: string | null;
    general_affair_hp?: string | null;
  };
  marketing?: {
    id: number;
    name: string;
  } | null;
  created_at: string;
  updated_at: string;
  designs?: Array<{
    created_at: string | number | Date;
    id: number;
    spd_file: string | null;
    tanggal: string | null;
    target_selesai: string | null;
    final_file_path?: string | null;
    acc_design?: {
      id: number;
      tanggal_kirim: string | null;
      tanggal_acc: string | null;
      status: string;
      bukti_acc?: string | null;
    };
    studio_id: number | null;
    studio?: {
      id: number;
      name: string;
    };
    design_progres?: DesignProgres[];
  }>;
  sphs?: Array<{
    id: number;
    nomor_sph?: string;
    nominal?: string;
    nominal_dpp?: string;
    ppn?: string;
    file: string | null;
    status: string;
    note_revision: string | null;
    created_at: string;
  }>;
  sph?: {
    id: number;
    nomor_sph?: string;
    nominal?: string;
    nominal_dpp?: string;
    ppn?: string;
    file: string | null;
    status: string;
    note_revision: string | null;
    created_at: string;
  };
    spk?: {
    id: number;
    nomor_spk?: string;
    nominal?: string | number | null;
    nominal_dpp?: string | number | null;
    diskon_persen?: string | number | null;
    diskon_nominal?: string | number | null;
    net_dpp?: string | number | null;
    ppn?: string | number | null;
    deadline?: string | null;
    deadline_spk?: string | null;
    file: string | null;
    spk_signed_file: string | null;
    spk_status: string | null;
    tanggal_masuk: string | null;
    tanggal_spk?: string | null;
    penerbit_id?: number | null;
    penerbit?: {
      id: number;
      name: string;
    } | null;
    penerima_id?: number | null;
    penerima?: {
      id: number;
      nama: string;
    } | null;
    created_at: string;
  };
  list_furnitur?: {
    id: number;
    file: string | null;
    tanggal_mulai: string | null;
    tanggal_selesai: string | null;
    updated_at: string;
  };
  basts?: Bast[];
  jadwal_pengiriman?: JadwalPengiriman[] | JadwalPengiriman;
  order_gambar_kerja?: Array<{
    id: number;
    file: string | null;
    target_selesai: string | null;
    status: string;
    created_at: string;
    tertanda_tangan_lengkap?: number;
    pakai_gambar?: number;
    no_order?: string | null;
    jenis_order?: string | null;
    detail_pekerjaan?: string | null;
    prioritas?: string | null;
    catatan_pengirim?: string | null;
    tanggal_order?: string | null;
    penerima_id?: number | null;
    tanggal_diterima?: string | null;
    catatan_penerima?: string | null;
    deleted_at?: string | null;
    user?: { id: number; name: string };
    penerima?: { id: number; name: string };
  }>;
  order_produksi?: Array<{
    id: number;
    file: string | null;
    target_selesai: string | null;
    status: string;
    created_at: string;
  }>;
  penagihans?: Array<{
    id: number;
    persentase: number;
    status: string;
  }>;
  file_pendukung_spd?: Array<{
    id: number;
    file: string;
  }>;
  progres_kerja?: ProgresKerja;
  dokubah?: {
    id: number;
    tanggal_mulai: string | null;
    tanggal_selesai: string | null;
    file: string | null;
    file_rekap_dokubah: string | null;
  };
  project_team?: {
    id: number;
    project_id: number;
    divisi_id: string | null;
    pic_engineer_id?: string | null;
    created_at?: string;
    updated_at?: string;
  };
  catatan_keterlambatan?: CatatanKeterlambatan | null;
  catatan_keterlambatans?: CatatanKeterlambatan[];
  catatan_project?: CatatanProject | null;
  catatan_projects?: CatatanProject[];
}

export interface CatatanProject {
  id: number;
  project_id: number;
  catatan: string | null;
  user_id: number | null;
  user?: {
    id: number;
    name: string;
  } | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface CatatanKeterlambatan {
  id: number;
  project_id: number;
  catatan: string | null;
  user_id: number | null;
  user?: {
    id: number;
    name: string;
  } | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface ProgresKerja {
  id: number;
  project_id: number;
  po_divisi: number;
  tanggal_update_po_divisi: string | null;
  gambar_kerja: number;
  tanggal_update_gambar_kerja: string | null;
  dokubah: number;
  tanggal_update_dokubah: string | null;
  stok_material: number;
  tanggal_update_stok_material: string | null;
  produksi: number;
  tanggal_update_produksi: string | null;
  gudang_barang_jadi: number;
  tanggal_update_gudang_barang_jadi: string | null;
  pengiriman: number;
  tanggal_update_pengiriman: string | null;
  total: number;
  created_at: string;
  updated_at: string;
}

export interface TahapDesign {
  id: number;
  nama: string;
}

export interface DesignProgres {
  id: number;
  design_id: number;
  tahap_design_id: number;
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  file: string | null;
  catatan: string | null;
  tahap_design?: TahapDesign;
}

export interface ProjectV2Response {
  data: ProjectV2[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  from?: number | null;
  to?: number | null;
}

export interface ProjectV2Stats {
  total_project: number;
  total_spk: number;
  total_sph: number;
  sph_only: number;
  belum_sph_spk?: number;
  selesai: number;
  produksi_selesai?: number;
  on_progress: number;
  produksi_on_progress?: number;
  belum_produksi: number;
  deadline_dekat: number;
  overdue: number;
  overdue_produksi?: number;
  urgent: number;
  po_divisi_completed: number;
  po_divisi_not_completed: number;
  gambar_kerja_completed: number;
  gambar_kerja_not_completed: number;
  dokubah_completed: number;
  dokubah_not_completed: number;
  stok_material_completed: number;
  stok_material_not_completed: number;
  produksi_completed: number;
  produksi_not_completed: number;
  total_order: number;
  tanpa_gambar: number;
  belum_diorder: number;
  po_supplier: number;
  pengiriman_completed: number;
  pengiriman_not_completed: number;
  penagihan_belum?: number;
  penagihan_kurang_100?: number;
  penagihan_100?: number;
  total_nominal?: number;
  bast_uploaded?: number;
  bast_pending?: number;
  bast_tanpa?: number;
  qc_completed: number;
  qc_not_completed: number;
  pakai_desain: number;
  on_time_count?: number;
  late_count?: number;
  no_submit_count?: number;
  on_time_percentage?: number;
  monthly_performance?: Array<{
    month: number;
    month_name: string;
    total_project: number;
    on_time: number;
    late: number;
    no_submit: number;
    percentage: number;
  }>;
}

interface GetProjectsV2Params {
  page?: number;
  per_page?: number;
  search?: string;
  client_id?: string;
  marketing_id?: string;
  divisi_id?: string;
  penerima_spk_id?: string;
  month?: string;
  year?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  po_divisi_status?: string;
  spk_status?: string;
  gambar_kerja_status?: string;
  dokubah_status?: string;
  stok_material_status?: string;
  produksi_status?: string;
  pengiriman_status?: string;
  penagihan_status?: string;
  bast_status?: string;
  qc_status?: string;
  order_status?: string;
  dashboard_filter?: string;
}

export const projectV2Service = {
  getProjects: async (params?: GetProjectsV2Params) => {
    const { data } = await apiClient.get<ProjectV2Response>('/projects-v2', {
      params,
    });
    return data;
  },

  getProjectStats: async (
    params?: Omit<
      GetProjectsV2Params,
      'page' | 'per_page' | 'sort_by' | 'sort_order'
    >
  ) => {
    const { data } = await apiClient.get<ProjectV2Stats>(
      '/projects-v2/summary-stats',
      { params }
    );
    return data;
  },

  getMarketings: async () => {
    const { data } = await apiClient.get<Array<{ id: number; name: string }>>(
      '/projects-v2/marketings'
    );
    return data;
  },

  getProject: async (id: number) => {
    const { data } = await apiClient.get<ProjectV2>(`/projects-v2/${id}`);
    return data;
  },

  getProjectTeam: async (projectId: number) => {
    const { data } = await apiClient.get<{
      id: number;
      project_id: number;
      divisi_id: string | null;
      created_at?: string;
      updated_at?: string;
    } | null>(`/projects-v2/${projectId}/team`);
    return data;
  },

  updateProjectTeam: async (
    projectId: number,
    divisiId: string | (number | string)[]
  ) => {
    const { data } = await apiClient.post<{
      message: string;
      data: {
        id: number;
        project_id: number;
        divisi_id: string | null;
      };
    }>(`/projects-v2/${projectId}/team`, { divisi_id: divisiId });
    return data;
  },

  createProject: async (payload: {
    name: string;
    client_id: number;
    description?: string;
    catatan?: string | null;
    deadline?: string;
    tanggal_selesai?: string | null;
    need_design?: number;
    prioritas?: 'Normal' | 'Urgent';
  }) => {
    const { data } = await apiClient.post<ProjectV2>('/projects-v2', payload);
    return data;
  },

  updateProject: async (
    id: number,
    payload: {
      name: string;
      client_id: number;
      description?: string;
      catatan?: string | null;
      deadline?: string;
      tanggal_selesai?: string | null;
      need_design?: number;
      prioritas?: 'Normal' | 'Urgent';
    }
  ) => {
    const { data } = await apiClient.put<ProjectV2>(
      `/projects-v2/${id}`,
      payload
    );
    return data;
  },

  deleteProject: async (id: number) => {
    const { data } = await apiClient.delete(`/projects-v2/${id}`);
    return data;
  },

  updatePic: async (projectId: number, studioId: number) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/update-pic`,
      {
        studio_id: studioId,
      }
    );
    return data;
  },

  updateNote: async (projectId: number, note: string) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/update-note`,
      {
        note_engineer: note,
      }
    );
    return data;
  },

  updateCatatan: async (projectId: number, catatan: string | null) => {
    const { data } = await apiClient.post<ProjectV2>(
      `/projects-v2/${projectId}/update-catatan`,
      {
        catatan,
      }
    );
    return data;
  },

  getDesigners: async (role?: string) => {
    const { data } = await apiClient.get<Array<{ id: number; name: string }>>(
      '/designers',
      { params: role ? { role } : undefined }
    );
    return data;
  },

  getEngineers: async () => {
    const { data } = await apiClient.get<Array<{ id: number; name: string }>>(
      '/designers',
      { params: { role: 'engineer' } }
    );
    return data;
  },

  createDesigner: async (payload: {
    name: string;
    email: string;
    divisi_id: number;
  }) => {
    const { data } = await apiClient.post<any>('/designers', payload);
    return data;
  },

  // Project Items V2
  getProjectItems: async (projectId: number) => {
    const { data } = await apiClient.get<ProjectItemV2[]>(
      `/projects-v2/${projectId}/items`
    );
    return data;
  },

  getAllProduksiItems: async (params?: GetProduksiGlobalItemsParams) => {
    const { data } = await apiClient.get<ProduksiGlobalItemsResponse>(
      '/produksi/all-items',
      { params }
    );
    return data;
  },

  createProjectItemsBulk: async (projectId: number, items: any[]) => {
    const { data } = await apiClient.post<ProjectItemV2[]>(
      `/projects-v2/${projectId}/items/bulk`,
      { items }
    );
    return data;
  },

  updateProjectItem: async (id: number, payload: any) => {
    const { data } = await apiClient.put<ProjectItemV2>(
      `/projects-v2-items/${id}`,
      payload
    );
    return data;
  },

  deleteProjectItem: async (id: number) => {
    const { data } = await apiClient.delete(`/projects-v2-items/${id}`);
    return data;
  },

  cancelProjectItem: async (id: number) => {
    const { data } = await apiClient.post(`/projects-v2-items/${id}/cancel`);
    return data;
  },

  getItemHistory: async (id: number) => {
    const { data } = await apiClient.get<any[]>(
      `/projects-v2-items/${id}/history`
    );
    return data;
  },

  getMDLItems: async (params?: {
    search?: string;
    kategori?: string;
    lokasi_ruangan?: string;
    min_price?: number;
    max_price?: number;
    page?: number;
    per_page?: number;
  }) => {
    const { data } = await apiClient.get<any>('/mdl', { params });
    return data;
  },

  getMDLCategories: async () => {
    const { data } = await apiClient.get<string[]>('/mdl/categories');
    return data;
  },

  getMDLLocations: async () => {
    const { data } = await apiClient.get<string[]>('/mdl/locations');
    return data;
  },

  uploadSPD: async (
    projectId: number,
    file: File | null | undefined,
    target_selesai: string,
    linkPendukung?: string
  ) => {
    const formData = new FormData();
    if (file) {
      formData.append('file', file);
    }
    if (target_selesai) {
      formData.append('target_selesai', target_selesai);
    }
    if (linkPendukung !== undefined) {
      formData.append('link_pendukung', linkPendukung);
    }
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-spd`,
      formData
    );
    return data;
  },

  uploadSPH: async (
    projectId: number | string,
    file: File,
    nomor_sph: string,
    nominal_dpp?: number | string,
    ppn?: number | string,
    grand_total?: number | string
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('nomor_sph', nomor_sph);
    if (nominal_dpp) formData.append('nominal_dpp', nominal_dpp.toString());
    if (ppn) formData.append('ppn', ppn.toString());
    if (grand_total) formData.append('grand_total', grand_total.toString());
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-sph`,
      formData
    );
    return data;
  },

  approveSPH: async (projectId: number | string) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/approve-sph`
    );
    return data;
  },

  rejectSPH: async (projectId: number | string, reason: string) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/reject-sph`,
      { reason }
    );
    return data;
  },

  updateAccDesign: async (
    projectId: number,
    payload: {
      tanggal_kirim?: string;
      tanggal_acc?: string;
      status: string;
      bukti_acc?: File | null;
    }
  ) => {
    const formData = new FormData();
    if (payload.tanggal_kirim)
      formData.append('tanggal_kirim', payload.tanggal_kirim);
    if (payload.tanggal_acc)
      formData.append('tanggal_acc', payload.tanggal_acc);
    formData.append('status', payload.status);
    if (payload.bukti_acc) formData.append('bukti_acc', payload.bukti_acc);

    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/update-acc-design`,
      formData
    );
    return data;
  },

  updateSphMeta: async (
    projectId: number,
    payload: {
      nomor_sph: string;
      nominal_dpp?: string;
      ppn?: string;
      grand_total?: string;
      file?: File | null;
    }
  ) => {
    const formData = new FormData();
    formData.append('nomor_sph', payload.nomor_sph);
    if (payload.file) formData.append('file', payload.file);
    if (payload.nominal_dpp) formData.append('nominal_dpp', payload.nominal_dpp);
    if (payload.ppn) formData.append('ppn', payload.ppn);
    if (payload.grand_total) formData.append('grand_total', payload.grand_total);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/update-sph`,
      formData
    );
    return data;
  },

  updateSpkMeta: async (
    projectId: number,
    payload: {
      nomor_spk: string;
      tanggal_spk?: string;
      prioritas?: string;
      tanggal_masuk?: string;
      nominal_dpp?: string;
      diskon_persen?: string;
      diskon_nominal?: string;
      ppn?: string;
      grand_total?: string;
      penerbit_id?: string;
      penerima_id?: string;
      deadline_spk?: string;
      file?: File | null;
    }
  ) => {
    const formData = new FormData();
    formData.append('nomor_spk', payload.nomor_spk);
    if (payload.file) formData.append('file', payload.file);
    if (payload.tanggal_spk)
      formData.append('tanggal_spk', payload.tanggal_spk);
    if (payload.deadline_spk !== undefined)
      formData.append('deadline_spk', payload.deadline_spk);
    if (payload.prioritas) formData.append('prioritas', payload.prioritas);
    if (payload.tanggal_masuk)
      formData.append('tanggal_masuk', payload.tanggal_masuk);
    if (payload.nominal_dpp) formData.append('nominal_dpp', payload.nominal_dpp);
    if (payload.diskon_persen !== undefined && payload.diskon_persen !== null && payload.diskon_persen !== '')
      formData.append('diskon_persen', payload.diskon_persen);
    if (payload.diskon_nominal !== undefined && payload.diskon_nominal !== null && payload.diskon_nominal !== '')
      formData.append('diskon_nominal', payload.diskon_nominal);
    if (payload.ppn) formData.append('ppn', payload.ppn);
    if (payload.grand_total) formData.append('grand_total', payload.grand_total);
    if (payload.penerbit_id) formData.append('penerbit_id', payload.penerbit_id);
    if (payload.penerima_id) formData.append('penerima_id', payload.penerima_id);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/update-spk`,
      formData
    );
    return data;
  },

  uploadSPK: async (
    projectId: number,
    file?: File | null,
    nomor_spk?: string,
    prioritas?: string,
    tanggal_masuk?: string,
    nominal_dpp?: string,
    tanggal_spk?: string,
    ppn?: string,
    grand_total?: string,
    penerbit_id?: string,
    deadline_spk?: string,
    penerima_id?: string,
    diskon_persen?: string,
    diskon_nominal?: string
  ) => {
    const formData = new FormData();
    if (file) formData.append('file', file);
    if (nomor_spk) formData.append('nomor_spk', nomor_spk);
    if (prioritas) formData.append('prioritas', prioritas);
    if (tanggal_masuk) formData.append('tanggal_masuk', tanggal_masuk);
    if (nominal_dpp) formData.append('nominal_dpp', nominal_dpp);
    if (ppn) formData.append('ppn', ppn);
    if (grand_total) formData.append('grand_total', grand_total);
    if (penerbit_id) formData.append('penerbit_id', penerbit_id);
    if (tanggal_spk) formData.append('tanggal_spk', tanggal_spk);
    if (deadline_spk) formData.append('deadline_spk', deadline_spk);
    if (penerima_id) formData.append('penerima_id', penerima_id);
    if (diskon_persen !== undefined && diskon_persen !== null && diskon_persen !== '')
      formData.append('diskon_persen', diskon_persen);
    if (diskon_nominal !== undefined && diskon_nominal !== null && diskon_nominal !== '')
      formData.append('diskon_nominal', diskon_nominal);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-spk`,
      formData
    );
    return data;
  },

  approveSPK: async (
    projectId: number,
    file: File,
    deadline?: string,
    tanggal_masuk?: string,
    nominal?: string
  ) => {
    const formData = new FormData();
    formData.append('spk_signed_file', file);
    if (deadline) formData.append('deadline', deadline);
    if (tanggal_masuk) formData.append('tanggal_masuk', tanggal_masuk);
    if (nominal) formData.append('nominal', nominal);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/approve-spk`,
      formData
    );
    return data;
  },

  uploadOrderGambarKerja: async (
    projectId: number,
    file: File | null,
    target_selesai: string | null,
    pakaiGambar: number
  ) => {
    const formData = new FormData();
    if (file) formData.append('file', file);
    if (target_selesai) formData.append('target_selesai', target_selesai);
    formData.append('pakai_gambar', pakaiGambar.toString());
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-order-gambar-kerja`,
      formData
    );
    return data;
  },

  uploadOrderGambarKerjaV2: async (
    projectId: number,
    payload: {
      file?: File | null;
      target_selesai?: string | null;
      pakai_gambar: number;
      no_order?: string | null;
      detail_pekerjaan?: string | null;
      prioritas?: string | null;
      catatan_pengirim?: string | null;
    }
  ) => {
    const formData = new FormData();
    if (payload.file) formData.append('file', payload.file);
    if (payload.target_selesai) formData.append('target_selesai', payload.target_selesai);
    formData.append('pakai_gambar', payload.pakai_gambar.toString());
    if (payload.no_order) formData.append('no_order', payload.no_order);
    if (payload.prioritas) formData.append('prioritas', payload.prioritas);
    formData.append('jenis_order', '3'); // Otomatis 3: Gambar Kerja
    if (payload.detail_pekerjaan) formData.append('detail_pekerjaan', payload.detail_pekerjaan);
    if (payload.catatan_pengirim) formData.append('catatan_pengirim', payload.catatan_pengirim);

    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-order-gambar-kerja-v2`,
      formData
    );
    return data;
  },

  uploadSignedOrderGambarKerja: async (projectId: number, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-signed-order-gambar-kerja`,
      formData
    );
    return data;
  },

  uploadOrderProduksi: async (
    projectId: number,
    file: File,
    target_selesai: string
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('target_selesai', target_selesai);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-order-produksi`,
      formData
    );
    return data;
  },

  getDesignStages: async () => {
    const { data } = await apiClient.get<TahapDesign[]>('/design-stages');
    return data;
  },

  addDesignStage: async (nama: string) => {
    const { data } = await apiClient.post<TahapDesign>('/design-stages', {
      nama,
    });
    return data;
  },

  getDesignProgress: async (designId: number) => {
    const { data } = await apiClient.get<DesignProgres[]>(
      `/designs/${designId}/progress`
    );
    return data;
  },

  updateDesignProgress: async (
    designId: number,
    payload: {
      tahap_design_id: number;
      tanggal_mulai?: string | null;
      tanggal_selesai?: string | null;
      catatan?: string | null;
      file?: File | null;
    }
  ) => {
    const formData = new FormData();
    formData.append('tahap_design_id', payload.tahap_design_id.toString());
    if (payload.tanggal_mulai)
      formData.append('tanggal_mulai', payload.tanggal_mulai);
    if (payload.tanggal_selesai)
      formData.append('tanggal_selesai', payload.tanggal_selesai);
    if (payload.catatan) formData.append('catatan', payload.catatan);
    if (payload.file) formData.append('file', payload.file);

    const { data } = await apiClient.post<DesignProgres>(
      `/designs/${designId}/progress`,
      formData
    );
    return data;
  },

  deleteDesignProgress: async (progressId: number) => {
    const { data } = await apiClient.delete(`/design-progress/${progressId}`);
    return data;
  },

  uploadListFurnitur: async (
    projectId: number,
    payload: { file?: File; tanggal_mulai?: string; tanggal_selesai?: string }
  ) => {
    const formData = new FormData();
    if (payload.file) formData.append('file', payload.file);
    if (payload.tanggal_mulai)
      formData.append('tanggal_mulai', payload.tanggal_mulai);
    if (payload.tanggal_selesai)
      formData.append('tanggal_selesai', payload.tanggal_selesai);

    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-list-furnitur`,
      formData
    );
    return data;
  },

  uploadGambarKerja: async (
    itemId: number,
    payload: {
      file?: File | string;
      tanpa_gambar?: boolean;
      tanggal_mulai?: string;
      tanggal_selesai?: string;
    }
  ) => {
    const formData = new FormData();
    if (payload.tanpa_gambar !== undefined) {
      formData.append('tanpa_gambar', payload.tanpa_gambar ? '1' : '0');
    }
    if (payload.file) formData.append('file', payload.file);
    if (payload.tanggal_mulai)
      formData.append('tanggal_mulai', payload.tanggal_mulai);
    if (payload.tanggal_selesai)
      formData.append('tanggal_selesai', payload.tanggal_selesai);

    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/upload-gambar-kerja`,
      formData
    );
    return data;
  },

  getDivisions: async () => {
    const { data } = await apiClient.get<Divisi[]>('/divisi');
    return data;
  },

  createDivisi: async (payload: {
    nama: string;
    nama_panjang?: string;
    is_supplier?: boolean;
    is_dpsa_group?: boolean;
    urutan?: number | null;
  }) => {
    const { data } = await apiClient.post<Divisi>('/divisi', payload);
    return data;
  },

  updateDivisi: async (
    id: number,
    payload: {
      nama: string;
      nama_panjang?: string;
      is_supplier?: boolean;
      is_dpsa_group?: boolean;
      urutan?: number | null;
    }
  ) => {
    const { data } = await apiClient.put<Divisi>(`/divisi/${id}`, payload);
    return data;
  },

  deleteDivisi: async (id: number) => {
    const { data } = await apiClient.delete(`/divisi/${id}`);
    return data;
  },

  updateProjectItemDivisi: async (itemId: number, divisiId: number) => {
    const { data } = await apiClient.post<ProjectItemV2>(
      `/projects-v2-items/${itemId}`,
      {
        divisi_id: divisiId,
        _method: 'PUT',
      }
    );
    return data;
  },

  bulkUpdateItemDivisi: async (itemIds: number[], divisiId: number) => {
    try {
      const { data } = await apiClient.post<{ message: string; updated_count: number }>(
        '/projects-v2-items/bulk-divisi',
        {
          item_ids: itemIds,
          divisi_id: divisiId,
        }
      );
      return data;
    } catch (error: any) {
      if (error?.response?.status === 404 || error?.response?.status === 405) {
        const BATCH_SIZE = 3;
        for (let i = 0; i < itemIds.length; i += BATCH_SIZE) {
          const batch = itemIds.slice(i, i + BATCH_SIZE);
          await Promise.all(
            batch.map((id) =>
              apiClient.post(`/projects-v2-items/${id}`, {
                divisi_id: divisiId,
                _method: 'PUT',
              })
            )
          );
          if (i + BATCH_SIZE < itemIds.length) {
            await new Promise((res) => setTimeout(res, 120));
          }
        }
        return { message: 'PO Divisi massal berhasil diperbarui', updated_count: itemIds.length };
      }
      throw error;
    }
  },

  uploadDokubah: async (
    projectId: number,
    payload: {
      file?: File | string;
      file_rekap_dokubah?: File | string;
      tanggal_mulai?: string;
      tanggal_selesai?: string;
    }
  ) => {
    const formData = new FormData();
    if (payload.file) formData.append('file', payload.file);
    if (payload.file_rekap_dokubah)
      formData.append('file_rekap_dokubah', payload.file_rekap_dokubah);
    if (payload.tanggal_mulai)
      formData.append('tanggal_mulai', payload.tanggal_mulai);
    if (payload.tanggal_selesai)
      formData.append('tanggal_selesai', payload.tanggal_selesai);
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/upload-dokubah`,
      formData
    );
    return data;
  },

  verifyDokubahPassword: async (password: string) => {
    const { data } = await apiClient.post(
      `/projects-v2/dokubah-password/verify`,
      { password }
    );
    return data;
  },

  updateProjectItemPic: async (itemId: number, picId: number) => {
    const { data } = await apiClient.post<ProjectItemV2>(
      `/projects-v2-items/${itemId}`,
      {
        pic_engineer_id: picId,
        _method: 'PUT',
      }
    );
    return data;
  },

  bulkUpdateItemPic: async (itemIds: number[], picId: number) => {
    try {
      const { data } = await apiClient.post<{ message: string; updated_count: number }>(
        '/projects-v2-items/bulk-pic',
        {
          item_ids: itemIds,
          pic_engineer_id: picId,
        }
      );
      return data;
    } catch (error: any) {
      if (error?.response?.status === 404 || error?.response?.status === 405) {
        const BATCH_SIZE = 3;
        for (let i = 0; i < itemIds.length; i += BATCH_SIZE) {
          const batch = itemIds.slice(i, i + BATCH_SIZE);
          await Promise.all(
            batch.map((id) =>
              apiClient.post(`/projects-v2-items/${id}`, {
                pic_engineer_id: picId,
                _method: 'PUT',
              })
            )
          );
          if (i + BATCH_SIZE < itemIds.length) {
            await new Promise((res) => setTimeout(res, 120));
          }
        }
        return { message: 'PIC massal berhasil diperbarui', updated_count: itemIds.length };
      }
      throw error;
    }
  },

  bulkUploadGambarKerja: async (
    itemIds: number[],
    payload: {
      file?: File | string;
      tanpa_gambar?: boolean;
      tanggal_mulai?: string;
      tanggal_selesai?: string;
    }
  ) => {
    try {
      const formData = new FormData();
      itemIds.forEach((id) => formData.append('item_ids[]', id.toString()));
      if (payload.tanpa_gambar !== undefined) {
        formData.append('tanpa_gambar', payload.tanpa_gambar ? '1' : '0');
      }
      if (payload.file) formData.append('file', payload.file);
      if (payload.tanggal_mulai) formData.append('tanggal_mulai', payload.tanggal_mulai);
      if (payload.tanggal_selesai) formData.append('tanggal_selesai', payload.tanggal_selesai);

      const { data } = await apiClient.post<{ message: string; updated_count: number }>(
        '/projects-v2-items/bulk-gambar-kerja',
        formData
      );
      return data;
    } catch (error: any) {
      if (error?.response?.status === 404 || error?.response?.status === 405) {
        const BATCH_SIZE = 3;
        for (let i = 0; i < itemIds.length; i += BATCH_SIZE) {
          const batch = itemIds.slice(i, i + BATCH_SIZE);
          await Promise.all(
            batch.map((id) => {
              const fd = new FormData();
              if (payload.tanpa_gambar !== undefined) {
                fd.append('tanpa_gambar', payload.tanpa_gambar ? '1' : '0');
              }
              if (payload.file) fd.append('file', payload.file);
              if (payload.tanggal_mulai) fd.append('tanggal_mulai', payload.tanggal_mulai);
              if (payload.tanggal_selesai) fd.append('tanggal_selesai', payload.tanggal_selesai);
              return apiClient.post(`/projects-v2-items/${id}/upload-gambar-kerja`, fd);
            })
          );
          if (i + BATCH_SIZE < itemIds.length) {
            await new Promise((res) => setTimeout(res, 120));
          }
        }
        return { message: 'Gambar Kerja massal berhasil diperbarui', updated_count: itemIds.length };
      }
      throw error;
    }
  },

  getPics: async () => {
    const { data } = await apiClient.get<Pic[]>('/pics');
    return data;
  },

  updateBahanBaku: async (
    itemId: number,
    payload: {
      tanggal_menerima_dokubah?: string;
      ketersediaan_stok?: string;
      tanggal_keluar?: string;
      pic_id?: number;
      new_pic_name?: string;
      new_pic_jabatan?: string;
      deskripsi_belum_lengkap?: string;
    }
  ) => {
    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/bahan-baku`,
      payload
    );
    return data;
  },

  updateProduksi: async (itemId: number, payload: any) => {
    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/produksi`,
      payload
    );
    return data;
  },

  updateBarangJadiMasuk: async (
    itemId: number,
    payload: {
      tanggal: string;
      jumlah: number;
      file?: File | null;
      is_direct_delivery?: boolean;
      keterangan?: string | null;
    }
  ) => {
    const formData = new FormData();
    formData.append('tanggal', payload.tanggal);
    formData.append('jumlah', payload.jumlah.toString());
    if (payload.file) formData.append('file_setrim', payload.file);
    if (payload.is_direct_delivery !== undefined) {
      formData.append('is_direct_delivery', payload.is_direct_delivery ? '1' : '0');
    }
    if (payload.keterangan) {
      formData.append('keterangan', payload.keterangan);
    }

    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/barang-jadi-masuk`,
      formData
    );
    return data;
  },

  updateBarangJadiTerpacking: async (
    itemId: number,
    payload: { tanggal: string; jumlah: number }
  ) => {
    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/barang-jadi-terpacking`,
      payload
    );
    return data;
  },

  updateQcCek: async (
    itemId: number,
    payload: {
      qty: number;
      repair: number;
      pass: number;
      afkir: number;
      status: string;
      file?: File | null;
    }
  ) => {
    const formData = new FormData();
    formData.append('qty', payload.qty.toString());
    formData.append('repair', payload.repair.toString());
    formData.append('pass', payload.pass.toString());
    formData.append('afkir', payload.afkir.toString());
    formData.append('status', payload.status);
    if (payload.file) formData.append('file', payload.file);

    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/qc-cek`,
      formData
    );
    return data;
  },

  markAsSupplier: async (itemId: number) => {
    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/mark-supplier`
    );
    return data;
  },

  updateBarangSupplier: async (
    itemId: number,
    payload: Partial<
      Omit<
        BarangSupplier,
        'id' | 'project_item_id' | 'created_at' | 'updated_at'
      >
    >
  ) => {
    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/barang-supplier`,
      payload
    );
    return data;
  },

  cancelBarangSupplier: async (itemId: number) => {
    const { data } = await apiClient.post(
      `/projects-v2-items/${itemId}/cancel-supplier`
    );
    return data;
  },

  // Delivery Schedule
  getCalendarSchedules: async (params?: {
    year?: number;
    month?: number;
    start_date?: string;
    end_date?: string;
  }) => {
    const { data } = await apiClient.get<CalendarDeliveryResponse>(
      '/jadwal-pengiriman/calendar',
      { params }
    );
    return data;
  },
  getJadwalPengiriman: async (params?: { project_id?: number }) => {
    const { data } = await apiClient.get<JadwalPengiriman[]>(
      '/jadwal-pengiriman',
      { params }
    );
    return data;
  },
  storeJadwalPengiriman: async (payload: {
    project_id: number;
    divisi_id?: number | null;
    tanggal: string;
    keterangan?: string;
  }) => {
    const { data } = await apiClient.post<JadwalPengiriman>(
      '/jadwal-pengiriman',
      payload
    );
    return data;
  },
  updateJadwalPengiriman: async (
    id: number,
    payload: {
      divisi_id?: number | null;
      tanggal?: string;
      keterangan?: string;
    }
  ) => {
    const { data } = await apiClient.put<JadwalPengiriman>(
      `/jadwal-pengiriman/${id}`,
      payload
    );
    return data;
  },
  deleteJadwalPengiriman: async (id: number) => {
    const { data } = await apiClient.delete(`/jadwal-pengiriman/${id}`);
    return data;
  },
  getSiteReadiness: async (projectId: number | string): Promise<SiteReadinessResponse> => {
    const { data } = await apiClient.get<SiteReadinessResponse>(
      `/projects-v2/${projectId}/site-readiness`
    );
    return data;
  },
  createSiteReadiness: async (
    projectId: number | string,
    payload: {
      persentase: number;
      ruang: string;
      keterangan: string;
      photos?: File[];
      videos?: File[];
    }
  ) => {
    const formData = new FormData();
    formData.append('persentase', payload.persentase.toString());
    formData.append('ruang', payload.ruang);
    formData.append('keterangan', payload.keterangan);

    if (payload.photos && payload.photos.length > 0) {
      payload.photos.forEach((photo) => {
        formData.append('photos[]', photo);
      });
    }

    if (payload.videos && payload.videos.length > 0) {
      payload.videos.forEach((video) => {
        formData.append('videos[]', video);
      });
    }

    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/site-readiness`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },
  deleteSiteReadiness: async (id: number | string) => {
    const { data } = await apiClient.delete(`/site-readiness/${id}`);
    return data;
  },
  getCatatanKeterlambatan: async (projectId: number) => {
    const { data } = await apiClient.get<{ status: string; data: CatatanKeterlambatan[] }>(
      `/projects-v2/${projectId}/catatan-keterlambatan`
    );
    return data.data;
  },
  addCatatanKeterlambatan: async (projectId: number, catatan: string) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/catatan-keterlambatan`,
      { catatan }
    );
    return data;
  },
  updateCatatanKeterlambatan: async (projectId: number, catatan: string | null) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/catatan-keterlambatan`,
      { catatan }
    );
    return data;
  },
  getCatatanProject: async (projectId: number) => {
    const { data } = await apiClient.get<{ status: string; data: CatatanProject[] }>(
      `/projects-v2/${projectId}/catatan-project`
    );
    return data.data;
  },
  addCatatanProject: async (projectId: number, catatan: string) => {
    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/catatan-project`,
      { catatan }
    );
    return data;
  },
  getProduksiDocumentation: async (projectId: number | string): Promise<ProduksiDocumentationResponse> => {
    const { data } = await apiClient.get<ProduksiDocumentationResponse>(
      `/projects-v2/${projectId}/produksi-documentation`
    );
    return data;
  },
  createProduksiDocumentation: async (
    projectId: number | string,
    payload: {
      persentase: number;
      keterangan?: string;
      photos?: File[];
      videos?: File[];
    }
  ) => {
    const formData = new FormData();
    formData.append('persentase', payload.persentase.toString());
    if (payload.keterangan) {
      formData.append('keterangan', payload.keterangan);
    }

    if (payload.photos && payload.photos.length > 0) {
      payload.photos.forEach((photo) => {
        formData.append('photos[]', photo);
      });
    }

    if (payload.videos && payload.videos.length > 0) {
      payload.videos.forEach((video) => {
        formData.append('videos[]', video);
      });
    }

    const { data } = await apiClient.post(
      `/projects-v2/${projectId}/produksi-documentation`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return data;
  },
  deleteProduksiDocumentation: async (id: number | string) => {
    const { data } = await apiClient.delete(`/produksi-documentation/${id}`);
    return data;
  },
};

export interface ProduksiDocumentationMedia {
  id: number;
  documentation_id: number;
  file_path: string;
  file_type: 'image' | 'video';
  file_name: string | null;
  file_size: number | null;
  url: string;
  created_at: string;
}

export interface ProduksiDocumentation {
  id: number;
  project_id: number;
  user_id: number | null;
  persentase: number;
  keterangan: string | null;
  user?: {
    id: number;
    name: string;
  };
  media: ProduksiDocumentationMedia[];
  created_at: string;
  updated_at: string;
}

export interface ProduksiDocumentationResponse {
  status: string;
  project_id: number;
  progres_produksi: number;
  data: ProduksiDocumentation[];
}

export interface SiteReadinessMedia {
  id: number;
  site_readiness_id: number;
  file_path: string;
  file_type: 'image' | 'video';
  file_name: string | null;
  file_size: number | null;
  url: string;
  created_at: string;
}

export interface SiteReadiness {
  id: number;
  project_id: number;
  user_id: number;
  persentase: number;
  ruang: string | null;
  keterangan: string | null;
  user?: {
    id: number;
    name: string;
  };
  media: SiteReadinessMedia[];
  created_at: string;
  updated_at: string;
}

export interface SiteReadinessResponse {
  status: string;
  project_id: number;
  readiness_percentage: number;
  data: SiteReadiness[];
}

export interface MDLItem {
  id: number;
  kategori_mdl: string;
  sub_kategori: string | null;
  kode_barang: string | null;
  nama_barang: string;
  lokasi_ruangan: string | null;
  spesifikasi_dan_material: string | null;
  dimensi_panjang: number | null;
  dimensi_lebar: number | null;
  dimensi_tinggi: number | null;
  volume: number | null;
  kode_satuan_beli: string | null;
  link_gambar_kerja: string | null;
}

export interface ProjectItemV2 {
  sub_kategori: string | undefined;
  id: number;
  project_id: number;
  status?: string | null;
  mdl_id?: number | null;
  mdl_item_id: number | null;
  mdl_item?: MDLItem;
  lantai: string | null;
  ruang?: string;
  lokasi?: string;
  material_utama?: string;
  item: string;
  keterangan?: string;
  volume: number | null;
  panjang: number | null;
  lebar: number | null;
  tinggi: number | null;
  satuan: string | null;
  harga: number | null;
  jumlah: number;
  divisi_id: number | null;
  pic_engineer_id: number | null;
  custom: boolean;
  catatan?: string | null;
  created_at: string;
  updated_at: string;
  gambar_kerja?: {
    id: number;
    tanggal_mulai: string | null;
    tanggal_selesai: string | null;
    file: string | null;
    tanpa_gambar?: boolean;
  };
  bahan_baku?: BahanBaku;
  produksi?: Produksi;
  barang_jadi_masuk?: BarangJadiMasuk[];
  barang_jadi_terpacking?: BarangJadiTerpacking[];
  detail_pengiriman?: Array<{ id: number; jumlah_keluar: number; jumlah_tersetting: number }>;
  divisi?: Divisi;
  pic_engineer?: {
    id: number;
    name: string;
  };
  history_count?: number;
  history_fields?: string[];
  qc_cek?: QcCek;
  barang_supplier?: BarangSupplier;
}

export interface BarangSupplier {
  id: number;
  project_item_id: number;
  jumlah_order: number;
  barang_dipesan: number;
  tanggal_barang_dipesan?: string | null;
  barang_tersedia: number;
  tanggal_barang_tersedia?: string | null;
  rakit: number;
  tanggal_rakit?: string | null;
  packing: number;
  tanggal_packing?: string | null;
  terkirim?: number;
  persen: number;
  skipped_fields?: string[];
  created_at: string;
  updated_at: string;
}

export interface QcCek {
  id: number;
  project_item_id: number;
  qty: number;
  repair: number;
  pass: number;
  afkir: number;
  persen: number;
  status: string;
  file: string | null;
  created_at: string;
  updated_at: string;
}

export interface BahanBaku {
  id: number;
  project_item_id: number;
  tanggal_menerima_dokubah: string | null;
  ketersediaan_stok: string | null;
  deskripsi_belum_lengkap?: string | null;
  tanggal_keluar: string | null;
  pic_id: number | null;
  pic?: Pic;
}

export interface Pic {
  id: number;
  nama: string;
  jabatan: string | null;
}

export interface Divisi {
  id: number;
  nama: string;
  nama_panjang: string | null;
  is_supplier?: boolean;
  is_dpsa_group?: boolean;
  urutan?: number | null;
  created_at: string;
  updated_at: string;
}

export interface Produksi {
  id: number;
  project_item_id: number;
  jumlah_order: number;
  menggunakan_stok?: number;
  cold_press: number;
  tanggal_mulai_cold_press?: string | null;
  tanggal_selesai_cold_press?: string | null;
  running_saw: number;
  tanggal_mulai_running_saw?: string | null;
  tanggal_selesai_running_saw?: string | null;
  edging: number;
  tanggal_mulai_edging?: string | null;
  tanggal_selesai_edging?: string | null;
  cnc: number;
  tanggal_mulai_cnc?: string | null;
  tanggal_selesai_cnc?: string | null;
  tukang_kayu: number;
  tanggal_mulai_tukang_kayu?: string | null;
  tanggal_selesai_tukang_kayu?: string | null;
  tukang_jok: number;
  tanggal_mulai_tukang_jok?: string | null;
  tanggal_selesai_tukang_jok?: string | null;
  finishing: number;
  tanggal_mulai_finishing?: string | null;
  tanggal_selesai_finishing?: string | null;
  rakit: number;
  tanggal_mulai_rakit?: string | null;
  tanggal_selesai_rakit?: string | null;
  quality_control: number;
  packing: number;
  persen: number;
  skipped_fields?: string[];
  is_supplier?: boolean;
}

export interface BarangJadiMasuk {
  id: number;
  project_item_id: number;
  tanggal: string;
  jumlah: number;
  file_setrim: string | null;
  is_direct_delivery?: boolean;
  keterangan?: string | null;
  created_by?: number | null;
  created_at: string;
  updated_at: string;
}

export interface BarangJadiTerpacking {
  id: number;
  project_item_id: number;
  tanggal: string;
  jumlah: number;
  created_at: string;
  updated_at: string;
}

export interface JadwalPengiriman {
  id: number;
  project_id: number;
  divisi_id?: number | null;
  divisi?: Divisi | null;
  tanggal?: string;
  keterangan: string | null;
  project?: ProjectV2;
  created_at: string;
  updated_at: string;
}

export interface Bast {
  id: number;
  project_id: number;
  no_surat: string;
  date: string;
  file_path: string;
  file_url: string;
  created_at: string;
  updated_at: string;
}

export async function getBasts(projectId: number): Promise<Bast[]> {
  const { data } = await apiClient.get<{ data: Bast[] }>(`/projects/${projectId}/basts`);
  return data.data;
}

export async function uploadBast(
  projectId: number,
  payload: {
    no_surat: string;
    date: string;
    file?: File | null;
  }
): Promise<{ message: string }> {
  const formData = new FormData();
  formData.append('no_surat', payload.no_surat);
  formData.append('date', payload.date);
  if (payload.file) {
    formData.append('file', payload.file);
  }

  const { data } = await apiClient.post<{ message: string }>(
    `/projects/${projectId}/basts`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return data;
}

export interface ProduksiGlobalItem {
  id: number;
  item: string;
  nama_item: string;
  lantai: string;
  ruang: string;
  panjang: number | null;
  lebar: number | null;
  tinggi: number | null;
  jumlah: number;
  satuan: string;
  divisi: string;
  divisi_id: number | null;
  client: string;
  nomor_spk: string;
  deadline: string | null;
  progress_produksi: number;
  project_id: number;
  project_name: string | null;
  status: string;
}

export interface ProduksiGlobalItemsResponse {
  success: boolean;
  data: ProduksiGlobalItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    total_qty: number;
  };
}

export interface GetProduksiGlobalItemsParams {
  search?: string;
  divisi_id?: string | number;
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface CalendarDeliveryItem {
  id: number;
  item: string;
  ruang?: string | null;
  lantai?: string | null;
  satuan?: string | null;
  jumlah: number;
  qty_terkirim: number;
  sisa: number;
  status: 'lengkap' | 'sebagian' | 'belum';
  progress_produksi?: number | null;
  divisi_id?: number | null;
  divisi_nama?: string | null;
  po_divisi?: string | null;
}

export interface CalendarDeliverySchedule {
  id: number;
  tanggal: string;
  divisi_id?: number | null;
  divisi_nama?: string | null;
  keterangan?: string | null;
  project_id: number;
  project_name: string;
  client_id: number | null;
  client_name: string;
  nomor_spk?: string | null;
  deadline?: string | null;
  summary: {
    total_items: number;
    items_lengkap: number;
    items_sebagian: number;
    items_belum: number;
    total_qty_kebutuhan: number;
    total_qty_terkirim: number;
    percent_terkirim: number;
  };
  items: CalendarDeliveryItem[];
}

export interface CalendarDeliveryClient {
  id: number;
  name: string;
  project_count: number;
}

export interface CalendarDeliveryDay {
  date: string; // Y-m-d
  clients: CalendarDeliveryClient[];
  schedules: CalendarDeliverySchedule[];
}

export interface CalendarDeliveryResponse {
  year: number;
  month: number;
  data: CalendarDeliveryDay[];
}

