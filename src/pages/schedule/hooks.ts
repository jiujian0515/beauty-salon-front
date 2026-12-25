import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/api/queryClient'
import {
  batchCreateSchedules,
  batchDeleteSchedules,
  createSchedule,
  deleteSchedule,
  fetchSchedulePage,
  fetchScheduleSlots,
  updateSchedule,
} from '@/api/schedule'
import type {
  ScheduleBatchCreatePayload,
  ScheduleCreatePayload,
  ScheduleUpdatePayload,
} from '@/api/schedule'
import { useListPage } from '@/hooks/useListPage'

/** 排班变更会影响今日时段库存与今日概览，统一失效相关查询 */
function useScheduleInvalidation() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: ['schedules'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }
}

/** 排班分页列表：资源、日期区间、状态筛选全部同步到 URL */
export function useScheduleListPage() {
  return useListPage({
    extraKeys: ['resourceId', 'startDate', 'endDate', 'status'],
    key: (params) =>
      queryKeys.schedules({
        page: params.page,
        size: params.size,
        resourceId: params.filters.resourceId ?? '',
        startDate: params.filters.startDate ?? '',
        endDate: params.filters.endDate ?? '',
        status: params.filters.status ?? '',
      }),
    query: (params) =>
      fetchSchedulePage({
        page: params.page,
        size: params.size,
        resourceId: params.filters.resourceId || undefined,
        startDate: params.filters.startDate || undefined,
        endDate: params.filters.endDate || undefined,
        status: params.filters.status ? Number(params.filters.status) : undefined,
      }),
  })
}

/** 资源下拉：一次取�?100 条，资源变更后随 `resources` �?key 一起失�?*/
export { useResourceOptions, useResourceSelectOptions } from '@/hooks/useResourceOptions'

export function useScheduleSlots(scheduleId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.scheduleSlots(scheduleId ?? ''),
    queryFn: () => fetchScheduleSlots(scheduleId ?? ''),
    enabled: enabled && scheduleId !== null,
  })
}

export function useCreateSchedule() {
  const invalidate = useScheduleInvalidation()
  return useMutation({
    mutationFn: (payload: ScheduleCreatePayload) => createSchedule(payload),
    onSuccess: invalidate,
  })
}

export function useBatchCreateSchedules() {
  const invalidate = useScheduleInvalidation()
  return useMutation({
    mutationFn: (payload: ScheduleBatchCreatePayload) => batchCreateSchedules(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateSchedule() {
  const invalidate = useScheduleInvalidation()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ScheduleUpdatePayload }) =>
      updateSchedule(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteSchedule() {
  const invalidate = useScheduleInvalidation()
  return useMutation({
    mutationFn: (id: string) => deleteSchedule(id),
    onSuccess: invalidate,
  })
}

export function useBatchDeleteSchedules() {
  const invalidate = useScheduleInvalidation()
  return useMutation({
    mutationFn: (ids: string[]) => batchDeleteSchedules(ids),
    onSuccess: invalidate,
  })
}
