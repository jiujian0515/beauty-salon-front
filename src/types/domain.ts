export interface StatusMeta {
  label: string
  color: string
}

export const RESERVATION_STATUS = {
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  CONFIRMED: 'CONFIRMED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  REFUNDING: 'REFUNDING',
  REFUNDED: 'REFUNDED',
} as const

export type ReservationStatus = (typeof RESERVATION_STATUS)[keyof typeof RESERVATION_STATUS]

export const RESOURCE_TYPE = {
  /** 技师 */
  STAFF: 'STAFF',
  /** 床位 / 房间 */
  ROOM: 'ROOM',
} as const

export type ResourceType = (typeof RESOURCE_TYPE)[keyof typeof RESOURCE_TYPE]

export const SERVICE_CATEGORY = {
  /** 尊享身体理疗 */
  SPA_BODY: 'SPA_BODY',
  /** 尊享面部 */
  SPA_FACE: 'SPA_FACE',
  /** 尊享其他 */
  SPA_OTHER: 'SPA_OTHER',
} as const

export type ServiceCategory = (typeof SERVICE_CATEGORY)[keyof typeof SERVICE_CATEGORY]

/** 判断是否为已定义的服务分类 code（后端存储 code，历史数据可能为空或旧值） */
export function isServiceCategory(value: string | null | undefined): value is ServiceCategory {
  return (
    value === SERVICE_CATEGORY.SPA_BODY ||
    value === SERVICE_CATEGORY.SPA_FACE ||
    value === SERVICE_CATEGORY.SPA_OTHER
  )
}

/** 判断后端返回的状态是否为已定义的预约状态 */
export function isReservationStatus(value: string | null | undefined): value is ReservationStatus {
  return value !== null && value !== undefined && value in RESERVATION_STATUS_MAP
}

const RESERVATION_STATUS_MAP: Record<ReservationStatus, true> = {
  PENDING_PAYMENT: true,
  CONFIRMED: true,
  COMPLETED: true,
  CANCELLED: true,
  EXPIRED: true,
  REFUNDING: true,
  REFUNDED: true,
}

export const DEPOSIT_STATUS = {
  PENDING: 'PENDING',
  SUCCESS: 'SUCCESS',
  REFUNDED: 'REFUNDED',
  FAILED: 'FAILED',
  EXPIRED: 'EXPIRED',
} as const

export type DepositStatus = (typeof DEPOSIT_STATUS)[keyof typeof DEPOSIT_STATUS]

const DEPOSIT_STATUS_MAP: Record<DepositStatus, true> = {
  PENDING: true,
  SUCCESS: true,
  REFUNDED: true,
  FAILED: true,
  EXPIRED: true,
}

/** 判断后端返回的状态是否为已定义的定金流水状态 */
export function isDepositStatus(value: string | null | undefined): value is DepositStatus {
  return value !== null && value !== undefined && value in DEPOSIT_STATUS_MAP
}

/** 审计日志动作 code：与后端 audit_log.action 写入值保持一致 */
export const AUDIT_ACTION = {
  CREATE_RESERVATION: 'CREATE_RESERVATION',
  PAY_RESERVATION: 'PAY_RESERVATION',
  CANCEL_RESERVATION: 'CANCEL_RESERVATION',
  VERIFY_RESERVATION: 'VERIFY_RESERVATION',
} as const

export type AuditAction = (typeof AUDIT_ACTION)[keyof typeof AUDIT_ACTION]

const AUDIT_ACTION_MAP: Record<AuditAction, true> = {
  CREATE_RESERVATION: true,
  PAY_RESERVATION: true,
  CANCEL_RESERVATION: true,
  VERIFY_RESERVATION: true,
}

/** 判断后端返回的动作是否为已定义 code（未知动作按原始 code 展示，不做丢弃） */
export function isAuditAction(value: string | null | undefined): value is AuditAction {
  return value !== null && value !== undefined && value in AUDIT_ACTION_MAP
}

/** 审计日志目标类型：与后端 audit_log.target_type 写入值保持一致 */
export const AUDIT_TARGET_TYPE = {
  RESERVATION: 'RESERVATION',
} as const

export type AuditTargetType = (typeof AUDIT_TARGET_TYPE)[keyof typeof AUDIT_TARGET_TYPE]

const AUDIT_TARGET_TYPE_MAP: Record<AuditTargetType, true> = {
  RESERVATION: true,
}

export function isAuditTargetType(value: string | null | undefined): value is AuditTargetType {
  return value !== null && value !== undefined && value in AUDIT_TARGET_TYPE_MAP
}

export type ReservationAction = 'view' | 'checkin' | 'checkin-force' | 'cancel'

export type SlotState = 'available' | 'full' | 'locked' | 'tooSoon' | 'past'

export interface SlotStateInput {
  total: number
  used: number
  locked: boolean
  /** 时段开始时间，配合 endAt 判断是否已结束 */
  startAt: string | number | Date
  endAt?: string | number | Date
}
