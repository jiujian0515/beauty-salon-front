/*
 * @Author: liukui
 * @Date: 2026-11-18 03:48:57
 * @LastEditors: liukui
 * @LastEditTime: 2026-11-23 20:54:42
 * @Description:
 */
import type {
  AuditAction,
  AuditTargetType,
  DepositStatus,
  ReservationStatus,
  ResourceType,
  ServiceCategory,
  SlotState,
  StatusMeta,
} from '@/types/domain'
import {
  AUDIT_ACTION,
  AUDIT_TARGET_TYPE,
  SERVICE_CATEGORY,
  isAuditAction,
  isAuditTargetType,
} from '@/types/domain'

/** 状态文案与颜色：全站唯一来源，页面内禁止硬编码（BTD §8.9） */
export const RESERVATION_STATUS_META: Record<ReservationStatus, StatusMeta> = {
  PENDING_PAYMENT: { label: '待支付', color: 'processing' },
  CONFIRMED: { label: '已确认', color: 'cyan' },
  COMPLETED: { label: '已完成', color: 'success' },
  CANCELLED: { label: '已取消', color: 'default' },
  EXPIRED: { label: '已过期', color: 'default' },
  REFUNDING: { label: '退款中', color: 'warning' },
  REFUNDED: { label: '已退款', color: 'geekblue' },
}

export const DEPOSIT_STATUS_META: Record<DepositStatus, StatusMeta> = {
  PENDING: { label: '待支付', color: 'processing' },
  SUCCESS: { label: '支付成功', color: 'success' },
  REFUNDED: { label: '已退款', color: 'geekblue' },
  FAILED: { label: '支付失败', color: 'error' },
  EXPIRED: { label: '已关闭', color: 'default' },
}

export const RESOURCE_TYPE_META: Record<ResourceType, StatusMeta> = {
  STAFF: { label: '技师', color: 'blue' },
  ROOM: { label: '床位', color: 'purple' },
}

/** 服务分类：后端只存 code，界面统一展示中文名 */
export const SERVICE_CATEGORY_META: Record<ServiceCategory, StatusMeta> = {
  SPA_BODY: { label: '尊享身体理疗', color: 'cyan' },
  SPA_FACE: { label: '尊享面部', color: 'magenta' },
  SPA_OTHER: { label: '尊享其他', color: 'default' },
}

export const SERVICE_CATEGORY_OPTIONS = [
  { value: SERVICE_CATEGORY.SPA_BODY, label: SERVICE_CATEGORY_META.SPA_BODY.label },
  { value: SERVICE_CATEGORY.SPA_FACE, label: SERVICE_CATEGORY_META.SPA_FACE.label },
  { value: SERVICE_CATEGORY.SPA_OTHER, label: SERVICE_CATEGORY_META.SPA_OTHER.label },
]

export const SLOT_STATE_META: Record<SlotState, StatusMeta> = {
  available: { label: '可售', color: 'success' },
  full: { label: '已满', color: 'error' },
  locked: { label: '已锁定', color: 'default' },
  tooSoon: { label: '需提前 24 小时', color: 'warning' },
  past: { label: '已结束', color: 'default' },
}

export const AUDIT_ACTION_META: Record<AuditAction, StatusMeta> = {
  CREATE_RESERVATION: { label: '代客创建预约', color: 'cyan' },
  PAY_RESERVATION: { label: '支付确认预约', color: 'success' },
  CANCEL_RESERVATION: { label: '取消预约', color: 'default' },
  VERIFY_RESERVATION: { label: '核销预约', color: 'processing' },
}

export const AUDIT_TARGET_TYPE_META: Record<AuditTargetType, StatusMeta> = {
  RESERVATION: { label: '预约单', color: 'blue' },
}

export const AUDIT_ACTION_OPTIONS: { value: AuditAction; label: string }[] = [
  AUDIT_ACTION.CREATE_RESERVATION,
  AUDIT_ACTION.PAY_RESERVATION,
  AUDIT_ACTION.VERIFY_RESERVATION,
  AUDIT_ACTION.CANCEL_RESERVATION,
].map((value) => ({ value, label: AUDIT_ACTION_META[value].label }))

export const AUDIT_TARGET_TYPE_OPTIONS: { value: AuditTargetType; label: string }[] = [
  {
    value: AUDIT_TARGET_TYPE.RESERVATION,
    label: AUDIT_TARGET_TYPE_META[AUDIT_TARGET_TYPE.RESERVATION].label,
  },
]

/** 审计动作元信息：未知动作回退为原始 code，保证新增动作仍可读 */
export function getAuditActionMeta(action: string): StatusMeta {
  return isAuditAction(action)
    ? AUDIT_ACTION_META[action]
    : { label: action || '—', color: 'default' }
}

/** 审计目标类型展示名：未知类型回退为原始 code */
export function getAuditTargetTypeLabel(targetType: string): string {
  return isAuditTargetType(targetType)
    ? AUDIT_TARGET_TYPE_META[targetType].label
    : targetType || '—'
}
