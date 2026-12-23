export interface Option<T extends string | number> {
  value: T;
  label: string;
}

export const GENDER_OPTIONS: Option<'M' | 'F' | 'O' | 'U'>[] = [
  { value: 'M', label: '男' },
  { value: 'F', label: '女' },
  { value: 'O', label: '其他' },
  { value: 'U', label: '未知' },
];

export const DATA_SCOPE_OPTIONS: Option<
  'ALL' | 'CUSTOM' | 'ORG' | 'ORG_SUB' | 'SELF'
>[] = [
  { value: 'ALL', label: '全部' },
  { value: 'CUSTOM', label: '自定义' },
  { value: 'ORG', label: '本组织' },
  { value: 'ORG_SUB', label: '本组织及下级' },
  { value: 'SELF', label: '仅本人' },
];

export const PERMISSION_TYPE_OPTIONS: Option<'M' | 'B' | 'I'>[] = [
  { value: 'M', label: '菜单' },
  { value: 'B', label: '按钮' },
  { value: 'I', label: '接口' },
];

export const CONNECT_RULE_OPTIONS: Option<1 | 2 | 3>[] = [
  { value: 1, label: '优先接入人工，无人工时转 AI' },
  { value: 2, label: '仅接入人工，无人工时留言引导' },
  { value: 3, label: '优先接入 AI，可手动转人工' },
];

export const BIZ_SOURCE_OPTIONS: Option<string>[] = [
  { value: 'default', label: 'default' },
  { value: 'admin', label: 'admin' },
  { value: 'user', label: 'user' },
];

export const HTTP_METHOD_OPTIONS: Option<string>[] = [
  'GET',
  'POST',
  'PUT',
  'DELETE',
  'PATCH',
].map(value => ({ value, label: value }));

export const FILE_UPLOAD_TYPE_OPTIONS: Option<string>[] = [
  { value: 'AWS_S3', label: 'AWS S3' },
  { value: 'ALIYUN_OSS', label: '阿里云 OSS' },
  { value: 'SFTP', label: 'SFTP' },
  { value: 'LOCAL', label: '本地存储' },
];

export function optionLabel<T extends string | number>(
  options: Option<T>[],
  value: T | null | undefined,
): string {
  if (value === null || value === undefined) return '-';
  return options.find(option => option.value === value)?.label ?? String(value);
}

export function formatDateTime(value?: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || bytes === null) return '-';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(2)} ${units[index]}`;
}

export function initials(username?: string): string {
  if (!username) return 'U';
  return username.slice(0, 2).toUpperCase();
}

export function buildTreeOptions<T extends { id?: number; parentId?: number; children?: T[] }>(
  nodes: T[],
  renderLabel: (node: T) => string,
  excludeId?: number,
): { value: number; label: string }[] {
  const result: { value: number; label: string }[] = [];
  const walk = (items: T[], depth: number) => {
    for (const item of items) {
      if (item.id === undefined) continue;
      if (excludeId !== undefined && item.id === excludeId) continue;
      result.push({
        value: item.id,
        label: `${'　'.repeat(depth)}${renderLabel(item)}`,
      });
      if (item.children?.length) {
        walk(item.children, depth + 1);
      }
    }
  };
  walk(nodes, 0);
  return result;
}
