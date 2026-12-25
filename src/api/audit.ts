import { http } from './http'
import type { BackendPageResult, PageResult } from '@/types/api'

/** 后端 AuditLogAdminResponse（Long 已序列化为字符串） */
interface AuditLogDto {
  id: string
  actorId: string | null
  action: string
  targetType: string | null
  targetId: string | null
  detail: string | null
  createdAt: string
}

/** 页面消费的审计日志视图模型 */
export interface AuditLogEntry {
  id: string
  actorId: string
  action: string
  targetType: string
  targetId: string
  detail: string
  createdAt: string
}

export interface AuditLogPageQuery {
  page: number
  size: number
  action?: string
  actorId?: string
  targetType?: string
  targetId?: string
  startDate?: string
  endDate?: string
}

function toAuditLog(dto: AuditLogDto): AuditLogEntry {
  return {
    id: dto.id,
    actorId: dto.actorId ?? '',
    action: dto.action,
    targetType: dto.targetType ?? '',
    targetId: dto.targetId ?? '',
    detail: dto.detail ?? '',
    createdAt: dto.createdAt,
  }
}

export async function fetchAuditLogPage(
  query: AuditLogPageQuery,
): Promise<PageResult<AuditLogEntry>> {
  const dto = await http.get<BackendPageResult<AuditLogDto>>('/admin/audit-logs', {
    query: {
      page: query.page,
      size: query.size,
      action: query.action,
      actorId: query.actorId,
      targetType: query.targetType,
      targetId: query.targetId,
      startDate: query.startDate,
      endDate: query.endDate,
    },
  })
  return {
    records: dto.records.map(toAuditLog),
    total: Number(dto.total),
    page: Number(dto.page),
    size: Number(dto.size),
  }
}
