import { api } from '@/lib/http';
import type {
  PageResult,
  SystemMenuVO,
  SystemPasswordDTO,
  SystemPermissionVO,
  SystemRoleIdsDTO,
  SystemRoleVO,
  SystemUserPasswordChangeDTO,
  SystemUserProfileDTO,
  SystemUserQuery,
  SystemUserRegisterDTO,
  SystemUserSaveDTO,
  SystemUserStatusDTO,
  SystemUserVO,
} from '@/types/api';

const BASE = '/omega-admin-service/user';

export const userApi = {
  page(params: SystemUserQuery) {
    return api.get<PageResult<SystemUserVO>>(`${BASE}/page`, params);
  },
  getById(id: number) {
    return api.get<SystemUserVO>(`${BASE}/id/${id}`);
  },
  create(data: SystemUserSaveDTO) {
    return api.post<SystemUserVO>(BASE, data);
  },
  update(data: SystemUserSaveDTO) {
    return api.put<SystemUserVO>(BASE, data);
  },
  remove(id: number) {
    return api.delete<boolean>(`${BASE}/${id}`);
  },
  resetPassword(id: number, data: SystemPasswordDTO) {
    return api.put<boolean>(`${BASE}/${id}/password`, data);
  },
  updateStatus(id: number, data: SystemUserStatusDTO) {
    return api.put<SystemUserVO>(`${BASE}/${id}/status`, data);
  },
  listRoles(id: number) {
    return api.get<SystemRoleVO[]>(`${BASE}/${id}/roles`);
  },
  assignRoles(id: number, data: SystemRoleIdsDTO) {
    return api.put<SystemRoleVO[]>(`${BASE}/${id}/roles`, data);
  },
  listMenus(id: number) {
    return api.get<SystemMenuVO[]>(`${BASE}/${id}/menus`);
  },
  listPermissions(id: number) {
    return api.get<SystemPermissionVO[]>(`${BASE}/${id}/permissions`);
  },

  /* current user */
  me() {
    return api.get<SystemUserVO>(`${BASE}/me`);
  },
  updateMe(data: SystemUserProfileDTO) {
    return api.put<SystemUserVO>(`${BASE}/me`, data);
  },
  changePassword(data: SystemUserPasswordChangeDTO) {
    return api.put<boolean>(`${BASE}/me/password`, data);
  },
  myRoles() {
    return api.get<SystemRoleVO[]>(`${BASE}/me/roles`);
  },
  myMenus() {
    return api.get<SystemMenuVO[]>(`${BASE}/me/menus`);
  },
  myPermissions() {
    return api.get<SystemPermissionVO[]>(`${BASE}/me/permissions`);
  },
  myMenuTree() {
    return api.get<SystemMenuVO[]>(`${BASE}/me/menu-tree`);
  },
};

export function registerAccount(data: SystemUserRegisterDTO) {
  return api.post<SystemUserVO>(BASE + '/register', data, {
    skipAuthRefresh: true,
  });
}
