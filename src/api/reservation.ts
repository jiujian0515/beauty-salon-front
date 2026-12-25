import { http } from './http'
import type { BackendPageResult, PageResult } from '@/types/api'
import type { ReservationStatus, ResourceType } from '@/types/domain'

/** 后端 ReservationAdminResponse（Long 已序列化为字符串） */
interface ReservationAdminDto {
  reservationId: string
  reservationNo: string
  verifyCode: string | null
  status: string
  isCourse: boolean | null
  depositCents: string
  appointmentTime: string
  customerId: string | null
  customerNickname: string | null
  customerPhone: string | null
  serviceItemId: string | null
  serviceItemName: string | null
  serviceItemDurationMinutes: number | null
  serviceItemCategory: string | null
  serviceItemPriceCents: string | null
  resourceId: string | null
  resourceName: string | null
  resourceType: string | null
  paidAt: string | null
  cancelledAt: string | null
  verifiedAt: string | null
  verifiedBy: string | null
  createdAt: string
}

/** 页面消费的预约单视图模型（金额已归一为整数分） */
export interface ReservationAdmin {
  id: string
  reservationNo: string
  /** 核销码，仅 CONFIRMED / COMPLETED 时由后端下发 */
  verifyCode: string
  status: ReservationStatus
  isCourse: boolean
  depositCents: number
  appointmentTime: string
  customerNickname: string
  customerPhone: string
  serviceItemName: string
  serviceItemDurationMinutes: number | null
  serviceItemCategory: string
  serviceItemPriceCents: number | null
  resourceName: string
  resourceType: ResourceType | null
  paidAt: string
  cancelledAt: string
  verifiedAt: string
  createdAt: string
}

export interface ReservationPageQuery {
  page: number
  size: number
  status?: string
  verifyCode?: string
  keyword?: string
  startDate?: string
  endDate?: string
}

export interface ReservationVerifyResult {
  reservationId: string
  reservationNo: string
  verifyCode: string
  status: ReservationStatus
  customerNickname: string
  customerPhone: string
  appointmentTime: string
  serviceItemName: string
  resourceName: string
  verifiedAt: string
}

/** 后台代客创建预约请求 */
export interface AdminReservationCreatePayload {
  customerPhone: string
  serviceItemId: string
  slotId: string
  isCourse: boolean
}

/** 后端 ReservationCreateResponse（Long 已序列化为字符串） */
interface ReservationCreateDto {
  reservationId: string
  reservationNo: string
  status: string
  verifyCode: string | null
  isCourse: boolean
  depositCents: string
  paymentRequired: boolean
  appointmentTime: string
  resourceName: string | null
}

export interface ReservationCreateResult {
  reservationId: string
  reservationNo: string
  status: ReservationStatus
  verifyCode: string
  isCourse: boolean
  depositCents: number
  paymentRequired: boolean
  appointmentTime: string
  resourceName: string
}

/** 后端代客创建顾客候选项（Long 已序列化为字符串） */
interface ReservationCustomerOptionDto {
  customerId: string
  phone: string
  nickname: string | null
  status: number
}

export interface ReservationCustomerOption {
  customerId: string
  phone: string
  nickname: string
  /** 1 启用 / 0 停用 */
  status: number
}

/** 后端代客创建服务项目候选项（Long 已序列化为字符串） */
interface ReservationServiceItemOptionDto {
  serviceItemId: string
  name: string
  category: string | null
  durationMinutes: number
  priceCents: string
  depositCents: string
}

export interface ReservationServiceItemOption {
  id: string
  name: string
  category: string
  durationMinutes: number
  priceCents: number
  depositCents: number
}

function toNumber(value: string | null): number | null {
  return value === null || value === '' ? null : Number(value)
}

function toReservationAdmin(dto: ReservationAdminDto): ReservationAdmin {
  return {
    id: dto.reservationId,
    reservationNo: dto.reservationNo,
    verifyCode: dto.verifyCode ?? '',
    status: dto.status as ReservationStatus,
    isCourse: dto.isCourse ?? false,
    depositCents: Number(dto.depositCents),
    appointmentTime: dto.appointmentTime,
    customerNickname: dto.customerNickname ?? '',
    customerPhone: dto.customerPhone ?? '',
    serviceItemName: dto.serviceItemName ?? '',
    serviceItemDurationMinutes: dto.serviceItemDurationMinutes,
    serviceItemCategory: dto.serviceItemCategory ?? '',
    serviceItemPriceCents: toNumber(dto.serviceItemPriceCents),
    resourceName: dto.resourceName ?? '',
    resourceType: (dto.resourceType as ResourceType | null) ?? null,
    paidAt: dto.paidAt ?? '',
    cancelledAt: dto.cancelledAt ?? '',
    verifiedAt: dto.verifiedAt ?? '',
    createdAt: dto.createdAt,
  }
}

export async function fetchReservationPage(
  query: ReservationPageQuery,
): Promise<PageResult<ReservationAdmin>> {
  const dto = await http.get<BackendPageResult<ReservationAdminDto>>('/admin/reservations', {
    query: {
      page: query.page,
      size: query.size,
      status: query.status,
      verifyCode: query.verifyCode,
      keyword: query.keyword,
      startDate: query.startDate,
      endDate: query.endDate,
    },
  })
  return {
    records: dto.records.map(toReservationAdmin),
    total: Number(dto.total),
    page: Number(dto.page),
    size: Number(dto.size),
  }
}

export async function fetchReservationDetail(id: string): Promise<ReservationAdmin> {
  return toReservationAdmin(await http.get<ReservationAdminDto>(`/admin/reservations/${id}`))
}

export async function verifyReservation(verifyCode: string): Promise<ReservationVerifyResult> {
  const dto = await http.post<ReservationVerifyResult>('/admin/reservations/verify', {
    verifyCode,
  })
  return { ...dto, status: dto.status as ReservationStatus }
}

/** 代客创建预约：按手机号或姓名搜索顾客（最多返回 20 条） */
export async function searchReservationCustomers(
  keyword: string,
): Promise<ReservationCustomerOption[]> {
  const records = await http.get<ReservationCustomerOptionDto[]>(
    '/admin/reservations/customers',
    { query: { keyword } },
  )
  return records.map((dto) => ({
    customerId: dto.customerId,
    phone: dto.phone,
    nickname: dto.nickname ?? '',
    status: dto.status,
  }))
}

/** 代客创建预约：当前商户全部上架服务项目（不分页） */
export async function searchReservableServiceItems(
  keyword?: string,
): Promise<ReservationServiceItemOption[]> {
  const records = await http.get<ReservationServiceItemOptionDto[]>(
    '/admin/reservations/service-items',
    { query: { keyword } },
  )
  return records.map((dto) => ({
    id: dto.serviceItemId,
    name: dto.name,
    category: dto.category ?? '',
    durationMinutes: dto.durationMinutes,
    priceCents: Number(dto.priceCents),
    depositCents: Number(dto.depositCents),
  }))
}

export async function createReservationForCustomer(
  payload: AdminReservationCreatePayload,
): Promise<ReservationCreateResult> {
  const dto = await http.post<ReservationCreateDto>('/admin/reservations', payload)
  return {
    reservationId: dto.reservationId,
    reservationNo: dto.reservationNo,
    status: dto.status as ReservationStatus,
    verifyCode: dto.verifyCode ?? '',
    isCourse: dto.isCourse,
    depositCents: Number(dto.depositCents),
    paymentRequired: dto.paymentRequired,
    appointmentTime: dto.appointmentTime,
    resourceName: dto.resourceName ?? '',
  }
}
