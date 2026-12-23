import { api } from '@/lib/http';
import type {
  PageResult,
  SystemMenuIdsDTO,
  SystemMenuVO,
  SystemOrgIdsDTO,
  SystemOrgVO,
  SystemPermissionIdsDTO,
  SystemPermissionVO,
  SystemRoleDTO,
  SystemRoleQuery,
  SystemRoleVO,
} from '@/types/api';

const BASE = '/omega-admin-service/role';

export const roleApi = {
  page(params: SystemRoleQuery) {
    return api.get<PageResult<SystemRoleVO>>(`${BASE}/page`, params);
  },
  all() {
    return api.get<SystemRoleVO[]>(`${BASE}/all`);
  },
  get(id: number) {
    return api.get<SystemRoleVO>(`${BASE}/${id}`);
  },
  create(data: SystemRoleDTO) {
    return api.post<SystemRoleVO>(BASE, data);
  },
  update(data: SystemRoleDTO) {
    return api.put<SystemRoleVO>(BASE, data);
  },
  remove(id: number) {
    return api.delete<boolean>(`${BASE}/${id}`);
  },
  listMenus(id: number) {
    return api.get<SystemMenuVO[]>(`${BASE}/${id}/menus`);
  },
  assignMenus(id: number, data: SystemMenuIdsDTO) {
    return api.put<SystemMenuVO[]>(`${BASE}/${id}/menus`, data);
  },
  listPermissions(id: number) {
    return api.get<SystemPermissionVO[]>(`${BASE}/${id}/permissions`);
  },
  assignPermissions(id: number, data: SystemPermissionIdsDTO) {
    return api.put<SystemPermissionVO[]>(`${BASE}/${id}/permissions`, data);
  },
  listOrgs(id: number) {
    return api.get<SystemOrgVO[]>(`${BASE}/${id}/orgs`);
  },
  assignOrgs(id: number, data: SystemOrgIdsDTO) {
    return api.put<SystemOrgVO[]>(`${BASE}/${id}/orgs`, data);
  },
};
