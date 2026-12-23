/** Shared API contract types mirroring the omega-service REST models. */

export interface ApiResult<T = unknown> {
  succeed?: boolean;
  code?: string;
  message?: string;
  data?: T;
  requestId?: string;
}

export interface PageResult<T> {
  current: number;
  size: number;
  total: number;
  records: T[];
}

export interface PageParams {
  current?: number;
  size?: number;
}

export type Nullable<T> = T | null | undefined;

/* ----------------------------- enums (BaseEnum values) -------------------- */

export type Gender = 'M' | 'F' | 'O' | 'U';
export type DataScope = 'ALL' | 'CUSTOM' | 'ORG' | 'ORG_SUB' | 'SELF';
export type PermissionType = 'M' | 'B' | 'I';
export type ConnectRule = 1 | 2 | 3;
export type BizSource = 'default' | 'admin' | 'user';

/* ----------------------------- auth --------------------------------------- */

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
}

/* ----------------------------- admin: user -------------------------------- */

export interface SystemUserVO {
  id?: number;
  orgId?: number;
  username?: string;
  email?: string;
  mobile?: string;
  gender?: Gender;
  avatar?: string;
  internal?: boolean;
  disabled?: boolean;
  lastPasswordUpdateTime?: string;
  createTime?: string;
  updateTime?: string;
}

export interface SystemUserQuery extends PageParams {
  orgId?: number;
  username?: string;
  email?: string;
  mobile?: string;
  gender?: Gender;
  disabled?: boolean;
}

export interface SystemUserSaveDTO {
  id?: number;
  orgId?: number;
  username: string;
  email?: string;
  mobile?: string;
  gender?: Gender;
  avatar?: string;
  password?: string;
  internal?: boolean;
  disabled?: boolean;
}

export interface SystemUserRegisterDTO {
  username: string;
  email?: string;
  mobile?: string;
  password: string;
}

export interface SystemUserProfileDTO {
  username?: string;
  email?: string;
  mobile?: string;
  gender?: Gender;
  avatar?: string;
}

export interface SystemUserPasswordChangeDTO {
  oldPassword: string;
  newPassword: string;
}

export interface SystemUserStatusDTO {
  disabled: boolean;
}

export interface SystemPasswordDTO {
  password: string;
}

export interface SystemRoleIdsDTO {
  roleIds: number[];
}

/* ----------------------------- admin: role -------------------------------- */

export interface SystemRoleVO {
  id?: number;
  roleCode?: string;
  roleName?: string;
  dataScope?: DataScope;
  remark?: string;
  sortOrder?: number;
  createTime?: string;
  updateTime?: string;
}

export interface SystemRoleQuery extends PageParams {
  roleCode?: string;
  roleName?: string;
  dataScope?: DataScope;
}

export interface SystemRoleDTO {
  id?: number;
  roleCode: string;
  roleName: string;
  dataScope?: DataScope;
  remark?: string;
  sortOrder?: number;
}

export interface SystemMenuIdsDTO {
  menuIds: number[];
}

export interface SystemPermissionIdsDTO {
  permissionIds: number[];
}

export interface SystemOrgIdsDTO {
  orgIds: number[];
}

/* ----------------------------- admin: permission -------------------------- */

export interface SystemPermissionVO {
  id?: number;
  permissionCode?: string;
  permissionName?: string;
  permissionType?: PermissionType;
  menuId?: number;
  httpMethod?: string;
  apiPath?: string;
  sortOrder?: number;
  createTime?: string;
  updateTime?: string;
}

export interface SystemPermissionQuery extends PageParams {
  permissionCode?: string;
  permissionName?: string;
  permissionType?: PermissionType;
  menuId?: number;
}

export interface SystemPermissionDTO {
  id?: number;
  permissionCode: string;
  permissionName: string;
  permissionType?: PermissionType;
  menuId?: number;
  httpMethod?: string;
  apiPath?: string;
  sortOrder?: number;
}

/* ----------------------------- admin: menu -------------------------------- */

export interface SystemMenuVO {
  id?: number;
  parentId?: number;
  menuName?: string;
  path?: string;
  visible?: boolean;
  frame?: boolean;
  cache?: boolean;
  remark?: string;
  sortOrder?: number;
  deleted?: boolean;
  createTime?: string;
  updateTime?: string;
  children?: SystemMenuVO[];
}

export interface SystemMenuQuery extends PageParams {
  parentId?: number;
  menuName?: string;
  path?: string;
  visible?: boolean;
  frame?: boolean;
  cache?: boolean;
}

export interface SystemMenuDTO {
  id?: number;
  parentId?: number;
  menuName: string;
  path?: string;
  visible?: boolean;
  frame?: boolean;
  cache?: boolean;
  remark?: string;
  sortOrder?: number;
}

/* ----------------------------- admin: org --------------------------------- */

export interface SystemOrgVO {
  id?: number;
  parentId?: number;
  orgCode?: number;
  orgName?: string;
  orgNameEnglish?: string;
  orgAbbreviation?: string;
  orgLetterCode?: string;
  sortOrder?: number;
  createTime?: string;
  updateTime?: string;
  children?: SystemOrgVO[];
}

export interface SystemOrgQuery extends PageParams {
  parentId?: number;
  orgCode?: number;
  orgName?: string;
}

export interface SystemOrgDTO {
  id?: number;
  parentId?: number;
  orgCode: number;
  orgName: string;
  orgNameEnglish?: string;
  orgAbbreviation?: string;
  orgLetterCode?: string;
  sortOrder?: number;
}

/* ----------------------------- file --------------------------------------- */

export interface FileVO {
  id?: number;
  fileName?: string;
  fileSize?: number;
  bucketName?: string;
  filePath?: string;
  fileType?: string;
  fileUploadType?: string;
  bizSource?: string;
  publicRead?: boolean;
  batchId?: string;
  createTime?: string;
  updateTime?: string;
}

export interface FileQuery extends PageParams {
  id?: number;
  batchId?: string;
}

export interface FileMetadataDTO {
  id: number;
  name?: string;
  size?: number;
}

/* ----------------------------- customer service --------------------------- */

export interface ChatConfigVO {
  id?: number;
  connectRule?: ConnectRule;
  autoInvitation?: boolean;
  autoInvitationWaitingTime?: number;
  comfort?: boolean;
  comfortTimeoutSecond?: number;
  comfortMultiple?: boolean;
  comfortRandom?: boolean;
  timeoutCloseAndPrompt?: boolean;
  closeSecond?: number;
  promptSecond?: number;
  leaveClose?: boolean;
  leaveSecond?: number;
  deleted?: boolean;
  createTime?: string;
  updateTime?: string;
}

export type ChatConfigDTO = Omit<
  ChatConfigVO,
  'id' | 'deleted' | 'createTime' | 'updateTime'
>;

export interface ChatRecordVO {
  id?: number;
  username?: string;
  mobile?: string;
  email?: string;
  content?: string;
  deleted?: boolean;
  createTime?: string;
  updateTime?: string;
}
