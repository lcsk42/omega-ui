import { api } from '@/lib/http';
import type {
  PageResult,
  SystemPermissionDTO,
  SystemPermissionQuery,
  SystemPermissionVO,
} from '@/types/api';

const BASE = '/omega-admin-service/permission';

export const permissionApi = {
  page(params: SystemPermissionQuery) {
    return api.get<PageResult<SystemPermissionVO>>(`${BASE}/page`, params);
  },
  all() {
    return api.get<SystemPermissionVO[]>(`${BASE}/all`);
  },
  get(id: number) {
    return api.get<SystemPermissionVO>(`${BASE}/${id}`);
  },
  create(data: SystemPermissionDTO) {
    return api.post<SystemPermissionVO>(BASE, data);
  },
  update(data: SystemPermissionDTO) {
    return api.put<SystemPermissionVO>(BASE, data);
  },
  remove(id: number) {
    return api.delete<boolean>(`${BASE}/${id}`);
  },
};
