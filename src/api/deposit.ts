import { http } from './http'
import type { BackendPageResult, PageResult } from '@/types/api'
import type { DepositStatus, ReservationStatus } from '@/types/domain'
import { isReservationStatus } from '@/types/domain'

/** 后端 DepositTransactionAdminResponse（Long 已序列化为字符串） */
interface DepositTransactionAdminDto {
  transactionId: string
  reservationId: string | null
  orderNo: string
  outTradeNo: string
  channel: string | null
  amountCents: string
  status: string
  paidAt: string | null
  refundedAt: string | null
  createdAt: string
  reservationNo: string | null
  reservationStatus: string | null
  appointmentTime: string | null
  customerId: string | null
  customerNickname: string | null
  customerPhone: string | null
  serviceItemName: string | null
}

/** 页面消费的定金流水视图模型（金额已归一为整数分） */
export interface DepositTransactionAdmin {
  id: string
  reservationId: string
  orderNo: string
  outTradeNo: string
  channel: string
  amountCents: number
  status: DepositStatus
  paidAt: string
  refundedAt: string
  createdAt: string
  reservationNo: string
  reservationStatus: ReservationStatus | null
  appointmentTime: string
  customerNickname: string
  customerPhone: string
  serviceItemName: string
}

export interface DepositPageQuery {
  page: number
  size: number
  status?: DepositStatus
  keyword?: string
  startDate?: string
  endDate?: string
}

export type DepositFilterQuery = Omit<DepositPageQuery, 'page' | 'size'>

const MAX_PAGE_SIZE = 100

function toDepositTransaction(dto: DepositTransactionAdminDto): DepositTransactionAdmin {
  return {
    id: dto.transactionId,
    reservationId: dto.reservationId ?? '',
    orderNo: dto.orderNo,
    outTradeNo: dto.outTradeNo,
    channel: dto.channel ?? '',
    amountCents: Number(dto.amountCents),
    status: dto.status as DepositStatus,
    paidAt: dto.paidAt ?? '',
    refundedAt: dto.refundedAt ?? '',
    createdAt: dto.createdAt,
    reservationNo: dto.reservationNo ?? '',
    reservationStatus: isReservationStatus(dto.reservationStatus) ? dto.reservationStatus : null,
    appointmentTime: dto.appointmentTime ?? '',
    customerNickname: dto.customerNickname ?? '',
    customerPhone: dto.customerPhone ?? '',
    serviceItemName: dto.serviceItemName ?? '',
  }
}

export async function fetchDepositPage(
  query: DepositPageQuery,
): Promise<PageResult<DepositTransactionAdmin>> {
  const dto = await http.get<BackendPageResult<DepositTransactionAdminDto>>(
    '/admin/deposit-transactions',
    {
      query: {
        page: query.page,
        size: query.size,
        status: query.status,
        keyword: query.keyword,
        startDate: query.startDate,
        endDate: query.endDate,
      },
    },
  )
  return {
    records: dto.records.map(toDepositTransaction),
    total: Number(dto.total),
    page: Number(dto.page),
    size: Number(dto.size),
  }
}

/** 按当前筛选条件取全部流水（逐页拉取），用于期间小计汇总 */
export async function fetchAllDepositTransactions(
  query: DepositFilterQuery,
): Promise<DepositTransactionAdmin[]> {
  const first = await fetchDepositPage({ ...query, page: 1, size: MAX_PAGE_SIZE })
  const records = [...first.records]
  const totalPages = Math.ceil(first.total / MAX_PAGE_SIZE)
  for (let page = 2; page <= totalPages; page += 1) {
    const next = await fetchDepositPage({ ...query, page, size: MAX_PAGE_SIZE })
    records.push(...next.records)
  }
  return records
}
