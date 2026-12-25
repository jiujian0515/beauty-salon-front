import { useQuery } from '@tanstack/react-query'
import type { Dayjs } from 'dayjs'
import { fetchTodayOverview } from '@/api/dashboard'
import { queryKeys } from '@/api/queryClient'
import { fetchReservationPage } from '@/api/reservation'
import { fetchSlotPage } from '@/api/schedule'
import type { ScheduleSlot } from '@/api/schedule'
import { DASHBOARD_POLL_MS } from '@/constants/constants'
import { RESERVATION_STATUS } from '@/types/domain'
import type { ReservationStatus } from '@/types/domain'
import { dayjs, now, today } from '@/utils/datetime'

/** 概览与清单统一 60 秒轮询，页面隐藏时暂停 */
const POLL_OPTIONS = {
  refetchInterval: DASHBOARD_POLL_MS,
  refetchIntervalInBackground: false,
} as const

const DASHBOARD_LIST_SIZE = 5
const TIGHT_SLOT_MAX_REMAINING = 2
const TIGHT_SLOT_MIN_USAGE_RATIO = 0.75
const TIGHT_SLOT_LIMIT = 6

function minutesOf(time: string): number {
  const [hour = '0', minute = '0'] = time.split(':')
  return Number(hour) * 60 + Number(minute)
}

/** 余量紧张：已有人占用且余量 ≤ 2 或占用率 ≥ 75%，剔除已结束时段，按余量升序 */
export function selectTightSlots(
  slots: readonly ScheduleSlot[],
  reference: Dayjs = now(),
): ScheduleSlot[] {
  return slots
    .filter((slot) => {
      if (slot.status !== 1 || slot.total <= 0 || slot.used <= 0) return false
      if (dayjs(`${slot.slotDate} ${slot.endTime}`).isBefore(reference)) return false
      const usageRatio = slot.used / slot.total
      return slot.available <= TIGHT_SLOT_MAX_REMAINING || usageRatio >= TIGHT_SLOT_MIN_USAGE_RATIO
    })
    .sort((a, b) => {
      if (a.available !== b.available) return a.available - b.available
      return minutesOf(a.startTime) - minutesOf(b.startTime)
    })
    .slice(0, TIGHT_SLOT_LIMIT)
}

export function useTodayOverview() {
  return useQuery({
    queryKey: queryKeys.dashboardToday(today()),
    queryFn: fetchTodayOverview,
    ...POLL_OPTIONS,
  })
}

function useTodayReservations(date: string, status: ReservationStatus) {
  return useQuery({
    queryKey: queryKeys.reservations({
      scope: 'dashboard',
      status,
      startDate: date,
      endDate: date,
      page: 1,
      size: DASHBOARD_LIST_SIZE,
    }),
    queryFn: () =>
      fetchReservationPage({
        page: 1,
        size: DASHBOARD_LIST_SIZE,
        status,
        startDate: date,
        endDate: date,
      }),
    enabled: Boolean(date),
    ...POLL_OPTIONS,
  })
}

export function useTodayPendingPaymentReservations(date: string) {
  return useTodayReservations(date, RESERVATION_STATUS.PENDING_PAYMENT)
}

export function useTodayPendingServiceReservations(date: string) {
  return useTodayReservations(date, RESERVATION_STATUS.CONFIRMED)
}

export function useTodayTightSlots(date: string) {
  return useQuery({
    queryKey: queryKeys.slots({ scope: 'dashboard-tight', date }),
    queryFn: () =>
      fetchSlotPage({
        page: 1,
        size: 200,
        startDate: date,
        endDate: date,
        status: 1,
      }),
    select: (page) => selectTightSlots(page.records),
    enabled: Boolean(date),
    ...POLL_OPTIONS,
  })
}
