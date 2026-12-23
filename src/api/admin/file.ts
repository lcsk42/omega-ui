import { api } from '@/lib/http';
import type {
  FileMetadataDTO,
  FileQuery,
  FileVO,
  PageResult,
} from '@/types/api';

const BASE = '/omega-file-service/file';

export interface FileUploadParams {
  bizSource?: string;
  publicRead?: boolean;
  batchId?: string;
  id?: number;
  name?: string;
}

export const fileApi = {
  upload(file: File, params: FileUploadParams = {}) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<FileVO>(`${BASE}/upload`, formData, { params });
  },
  page(params: FileQuery) {
    return api.get<PageResult<FileVO>>(`${BASE}/page`, params);
  },
  getInfo(id: number) {
    return api.get<FileVO>(`${BASE}/info/${id}`);
  },
  listByBatch(batchId: string) {
    return api.get<FileVO[]>(`${BASE}/info/batch/${batchId}`);
  },
  remove(id: number) {
    return api.delete<boolean>(`${BASE}/${id}`);
  },
  removeBatch(batchId: string) {
    return api.delete<boolean>(`${BASE}/batch/${batchId}`);
  },
  preSignedDownloadUrl(id: number, signatureDuration?: string) {
    return api.get<string>(`${BASE}/pre-signed-download-url/${id}`, {
      signatureDuration,
    });
  },
  preSignedUploadUrl(
    params: FileUploadParams & { signatureDuration?: string },
  ) {
    return api.post<string>(`${BASE}/pre-signed-upload-url`, undefined, {
      params,
    });
  },
  updateMetadata(data: FileMetadataDTO) {
    return api.put<FileVO>(`${BASE}/file-metadata`, data);
  },
};
