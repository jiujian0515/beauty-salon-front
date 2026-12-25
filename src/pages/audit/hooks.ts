import { fetchAuditLogPage } from '@/api/audit'
import type { AuditLogEntry } from '@/api/audit'
import { queryKeys } from '@/api/queryClient'
import { useListPage } from '@/hooks/useListPage'

/** URL 中的正整数 id：空值 / 0 / 非数字不发送给后端，避免触发参数错误 */
function toPositiveId(value: string | undefined): string | undefined {
  if (!value) return undefined
  return /^[1-9]\d*$/.test(value) ? value : undefined
}

/** 审计日志分页列表：动作 / 目标 / 操作人 / 日期范围筛选，参数全部同步到 URL */
export function useAuditLogListPage() {
  return useListPage<AuditLogEntry>({
    extraKeys: ['action', 'actorId', 'targetType', 'targetId', 'startDate', 'endDate'],
    key: (params) =>
      queryKeys.auditLogs({
        page: params.page,
        size: params.size,
        action: params.filters.action ?? '',
        actorId: params.filters.actorId ?? '',
        targetType: params.filters.targetType ?? '',
        targetId: params.filters.targetId ?? '',
        startDate: params.filters.startDate ?? '',
        endDate: params.filters.endDate ?? '',
      }),
    query: (params) =>
      fetchAuditLogPage({
        page: params.page,
        size: params.size,
        action: params.filters.action || undefined,
        actorId: toPositiveId(params.filters.actorId),
        targetType: params.filters.targetType || undefined,
        targetId: toPositiveId(params.filters.targetId),
        startDate: params.filters.startDate || undefined,
        endDate: params.filters.endDate || undefined,
      }),
  })
}
