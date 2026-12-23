import { api } from '@/lib/http';
import type {
  ChatConfigDTO,
  ChatConfigVO,
  ChatRecordVO,
  PageParams,
  PageResult,
} from '@/types/api';

const BASE = '/omega-cs-service/chat';

export const csApi = {
  getConfig() {
    return api.get<ChatConfigVO>(`${BASE}/config`);
  },
  updateConfig(data: ChatConfigDTO) {
    return api.put<ChatConfigVO>(`${BASE}/config`, data);
  },
  recordPage(params: PageParams) {
    return api.get<PageResult<ChatRecordVO>>(`${BASE}/record/page`, params);
  },
};
