import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fetchAllDepositTransactions, fetchDepositPage } from '@/api/deposit'
import type { DepositFilterQuery, DepositTransactionAdmin } from '@/api/deposit'
import { queryKeys } from '@/api/queryClient'
import { useListPage } from '@/hooks/useListPage'
import type { ListParams } from '@/hooks/useListPage'
import { DEPOSIT_STATUS, isDepositStatus } from '@/types/domain'
import { sumFen } from '@/utils/money'

export interface DepositSummary {
  count: number
  /** 收款合计：支付成功与已退款的流水（钱曾实际到账） */
  receivedCents: number
  /** 退款合计：状态为已退款的流水 */
  refundedCents: number
  /** 净额 = 收款 - 退款 */
  netCents: number
}

/** 期间小计：全部按整数分汇总，禁止逐条格式化后再累加 */
export function summarizeDeposits(records: readonly DepositTransactionAdmin[]): DepositSummary {
  const receivedCents = sumFen(
    records
      .filter(
        (record) =>
          record.status === DEPOSIT_STATUS.SUCCESS || record.status === DEPOSIT_STATUS.REFUNDED,
      )
      .map((record) => record.amountCents),
  )
  const refundedCents = sumFen(
    records
      .filter((record) => record.status === DEPOSIT_STATUS.REFUNDED)
      .map((record) => record.amountCents),
  )
  return {
    count: records.length,
    receivedCents,
    refundedCents,
    netCents: receivedCents - refundedCents,
  }
}

/** 定金流水分页列表：状态 / 日期范围 / 关键字筛选，参数全部同步到 URL */
export function useDepositListPage() {
  return useListPage<DepositTransactionAdmin>({
    extraKeys: ['status', 'startDate', 'endDate'],
    key: (params) =>
      queryKeys.deposits({
        page: params.page,
        size: params.size,
        keyword: params.keyword,
        status: params.filters.status ?? '',
        startDate: params.filters.startDate ?? '',
        endDate: params.filters.endDate ?? '',
      }),
    query: (params) =>
      fetchDepositPage({
        page: params.page,
        size: params.size,
        status: isDepositStatus(params.filters.status) ? params.filters.status : undefined,
        keyword: params.keyword || undefined,
        startDate: params.filters.startDate || undefined,
        endDate: params.filters.endDate || undefined,
      }),
  })
}

function toFilterQuery(params: ListParams): DepositFilterQuery {
  return {
    status: isDepositStatus(params.filters.status) ? params.filters.status : undefined,
    keyword: params.keyword || undefined,
    startDate: params.filters.startDate || undefined,
    endDate: params.filters.endDate || undefined,
  }
}

/** 当前筛选条件（不含分页）下全部流水的期间小计 */
export function useDepositSummary(params: ListParams) {
  const query = toFilterQuery(params)
  return useQuery({
    queryKey: queryKeys.deposits({
      scope: 'summary',
      status: query.status ?? '',
      keyword: query.keyword ?? '',
      startDate: query.startDate ?? '',
      endDate: query.endDate ?? '',
    }),
    queryFn: () => fetchAllDepositTransactions(query),
    select: summarizeDeposits,
    placeholderData: keepPreviousData,
  })
}
