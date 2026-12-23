import { api } from '@/lib/http';
import type {
  PageResult,
  SystemOrgDTO,
  SystemOrgQuery,
  SystemOrgVO,
} from '@/types/api';

const BASE = '/omega-admin-service/org';

export const orgApi = {
  page(params: SystemOrgQuery) {
    return api.get<PageResult<SystemOrgVO>>(`${BASE}/page`, params);
  },
  tree() {
    return api.get<SystemOrgVO[]>(`${BASE}/tree`);
  },
  get(id: number) {
    return api.get<SystemOrgVO>(`${BASE}/${id}`);
  },
  create(data: SystemOrgDTO) {
    return api.post<SystemOrgVO>(BASE, data);
  },
  update(data: SystemOrgDTO) {
    return api.put<SystemOrgVO>(BASE, data);
  },
  remove(id: number) {
    return api.delete<boolean>(`${BASE}/${id}`);
  },
};
