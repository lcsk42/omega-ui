import { api } from '@/lib/http';
import type {
  PageResult,
  SystemMenuDTO,
  SystemMenuQuery,
  SystemMenuVO,
} from '@/types/api';

const BASE = '/omega-admin-service/menu';

export const menuApi = {
  page(params: SystemMenuQuery) {
    return api.get<PageResult<SystemMenuVO>>(`${BASE}/page`, params);
  },
  tree() {
    return api.get<SystemMenuVO[]>(`${BASE}/tree`);
  },
  get(id: number) {
    return api.get<SystemMenuVO>(`${BASE}/${id}`);
  },
  create(data: SystemMenuDTO) {
    return api.post<SystemMenuVO>(BASE, data);
  },
  update(data: SystemMenuDTO) {
    return api.put<SystemMenuVO>(BASE, data);
  },
  remove(id: number) {
    return api.delete<boolean>(`${BASE}/${id}`);
  },
};
