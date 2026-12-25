import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/api/queryClient'
import {
  createReservationForCustomer,
  fetchReservationDetail,
  fetchReservationPage,
  searchReservableServiceItems,
  searchReservationCustomers,
  verifyReservation,
} from '@/api/reservation'
import type {
  AdminReservationCreatePayload,
  ReservationAdmin,
  ReservationCustomerOption,
  ReservationServiceItemOption,
} from '@/api/reservation'
import { fetchSlotPage } from '@/api/schedule'
import type { ScheduleSlot } from '@/api/schedule'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useInvalidate } from '@/hooks/useInvalidate'
import { useListPage } from '@/hooks/useListPage'
import { isReservationStatus } from '@/types/domain'

/** 预约单分页列表：状态 / 日期范围 / 关键字筛选，参数全部同步到 URL */
export function useReservationListPage() {
  return useListPage<ReservationAdmin>({
    extraKeys: ['status', 'startDate', 'endDate'],
    key: (params) =>
      queryKeys.reservations({
        page: params.page,
        size: params.size,
        keyword: params.keyword,
        status: params.filters.status ?? '',
        startDate: params.filters.startDate ?? '',
        endDate: params.filters.endDate ?? '',
      }),
    query: (params) =>
      fetchReservationPage({
        page: params.page,
        size: params.size,
        status: isReservationStatus(params.filters.status) ? params.filters.status : undefined,
        keyword: params.keyword || undefined,
        startDate: params.filters.startDate || undefined,
        endDate: params.filters.endDate || undefined,
      }),
  })
}

export function useReservationDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.reservationDetail(id ?? ''),
    queryFn: () => fetchReservationDetail(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useVerifyReservation() {
  const invalidateReservations = useInvalidate('reservations')
  const invalidateDashboard = useInvalidate('dashboard')
  return useMutation({
    mutationFn: (verifyCode: string) => verifyReservation(verifyCode),
    onSuccess: () => {
      void invalidateReservations()
      void invalidateDashboard()
    },
  })
}

/** 代客创建预约可选的服务项目：当前商户全部上架项目（不分页） */
export function useReservableServiceItems() {
  return useQuery({
    queryKey: queryKeys.services({ scope: 'reservation-options' }),
    queryFn: (): Promise<ReservationServiceItemOption[]> => searchReservableServiceItems(),
    staleTime: 5 * 60_000,
  })
}

/** 代客创建预约可选的时段：指定日期内可售且有剩余库存的时段 */
export function useBookableSlots(date: string) {
  return useQuery({
    queryKey: queryKeys.slots({ scope: 'bookable', date }),
    queryFn: async (): Promise<ScheduleSlot[]> => {
      const page = await fetchSlotPage({
        page: 1,
        size: 100,
        startDate: date,
        endDate: date,
        status: 1,
      })
      return page.records.filter((slot) => slot.status === 1 && slot.available > 0)
    },
    enabled: Boolean(date),
    staleTime: 30_000,
  })
}

/** 代客创建预约的顾客下拉：按手机号或姓名远程搜索，输入防抖 300ms */
export function useReservationCustomerOptions(keyword: string, enabled = true) {
  const debouncedKeyword = useDebouncedValue(keyword.trim(), 300)
  return useQuery({
    queryKey: queryKeys.customers({ scope: 'reservation-options', keyword: debouncedKeyword }),
    queryFn: (): Promise<ReservationCustomerOption[]> =>
      searchReservationCustomers(debouncedKeyword),
    enabled,
    staleTime: 30_000,
  })
}

export function useCreateReservationForCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AdminReservationCreatePayload) => createReservationForCustomer(payload),
    onSuccess: () => {
      // 新建预约会占用时段库存，同时影响预约列表、日历、排班与今日概览
      void queryClient.invalidateQueries({ queryKey: ['reservations'] })
      void queryClient.invalidateQueries({ queryKey: ['slots'] })
      void queryClient.invalidateQueries({ queryKey: ['calendar'] })
      void queryClient.invalidateQueries({ queryKey: ['schedules'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
