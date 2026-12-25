import { http } from './http'

/**
 * 后端 TodayOverviewResponse。
 * JacksonConfig 将 Long/基本类型 long 统一序列化为字符串，因此计数字段按字符串接收。
 */
interface TodayOverviewDto {
  date: string
  reservationCount: string | number
  pendingPaymentCount: string | number
  pendingServiceCount: string | number
  completedCount: string | number
  cancelledCount: string | number
  refundedCount: string | number
  revenueCents: string | number
  sellableSlotCount: string | number
  occupiedSlotCount: string | number
  lockedSlotCount: string | number
}

/** 页面消费的今日概览视图模型（计数字段已归一为 number，金额为整数分） */
export interface TodayOverview {
  date: string
  reservationCount: number
  pendingPaymentCount: number
  pendingServiceCount: number
  completedCount: number
  cancelledCount: number
  refundedCount: number
  revenueCents: number
  sellableSlotCount: number
  occupiedSlotCount: number
  lockedSlotCount: number
}

function toNumber(value: string | number | null | undefined): number {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

export async function fetchTodayOverview(): Promise<TodayOverview> {
  const dto = await http.get<TodayOverviewDto>('/admin/dashboard')
  return {
    date: dto.date,
    reservationCount: toNumber(dto.reservationCount),
    pendingPaymentCount: toNumber(dto.pendingPaymentCount),
    pendingServiceCount: toNumber(dto.pendingServiceCount),
    completedCount: toNumber(dto.completedCount),
    cancelledCount: toNumber(dto.cancelledCount),
    refundedCount: toNumber(dto.refundedCount),
    revenueCents: toNumber(dto.revenueCents),
    sellableSlotCount: toNumber(dto.sellableSlotCount),
    occupiedSlotCount: toNumber(dto.occupiedSlotCount),
    lockedSlotCount: toNumber(dto.lockedSlotCount),
  }
}
