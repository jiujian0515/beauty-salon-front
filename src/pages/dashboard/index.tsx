import { ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Space, Tag } from 'antd'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '@/api/errors'
import type { ReservationAdmin } from '@/api/reservation'
import type { ScheduleSlot } from '@/api/schedule'
import { MoneyText, PageHeader, QueryBoundary, StatusTag } from '@/components'
import { RESERVATION_STATUS } from '@/types/domain'
import { dayjs, formatDate, formatTime, today } from '@/utils/datetime'
import { maskPhone, orDash } from '@/utils/format'
import {
  useTodayOverview,
  useTodayPendingPaymentReservations,
  useTodayPendingServiceReservations,
  useTodayTightSlots,
} from './hooks'

function MetricCard({ label, value, hint }: { label: string; value: ReactNode; hint: ReactNode }) {
  return (
    <Card size="small">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-900">{value}</div>
      <div className="mt-1 text-xs text-slate-400">{hint}</div>
    </Card>
  )
}

interface PendingReservationsCardProps {
  title: string
  description: string
  allLink: string
  total: number
  records: ReservationAdmin[]
  loading: boolean
  error: unknown
  onRetry: () => void
  emptyText: string
}

function PendingReservationsCard({
  title,
  description,
  allLink,
  total,
  records,
  loading,
  error,
  onRetry,
  emptyText,
}: PendingReservationsCardProps) {
  const navigate = useNavigate()
  const hasData = records.length > 0

  return (
    <Card size="small" title={title} extra={<Link to={allLink}>查看全部</Link>}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400">{description}</span>
        <span className="shrink-0 text-xs text-slate-400">共 {total} 条</span>
      </div>
      <QueryBoundary
        loading={loading}
        error={hasData ? undefined : error}
        onRetry={onRetry}
        empty={!hasData && !error}
        emptyText={emptyText}
      >
        {error ? (
          <Alert
            className="mb-2"
            type="warning"
            showIcon
            message={errorMessage(error, '刷新失败，当前展示上次数据')}
            action={
              <Button size="small" onClick={onRetry}>
                重试
              </Button>
            }
          />
        ) : null}
        <div className="flex flex-col divide-y divide-slate-100">
          {records.map((record) => (
            <button
              key={record.id}
              type="button"
              onClick={() => navigate(`/reservations/${record.id}`)}
              className="flex w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="truncate text-sm text-slate-900">
                  {record.customerNickname || '—'} · {maskPhone(record.customerPhone)}
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-400">
                  {record.reservationNo} · {orDash(record.serviceItemName)} ·{' '}
                  {record.resourceName || '—'}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-sm text-slate-700">{formatTime(record.appointmentTime)}</span>
                <StatusTag kind="reservation" value={record.status} />
              </div>
            </button>
          ))}
        </div>
      </QueryBoundary>
    </Card>
  )
}

interface TightSlotsCardProps {
  date: string
  slots: ScheduleSlot[]
  loading: boolean
  error: unknown
  onRetry: () => void
}

function TightSlotsCard({ date, slots, loading, error, onRetry }: TightSlotsCardProps) {
  const hasData = slots.length > 0

  return (
    <Card
      size="small"
      title="余量紧张时段"
      extra={<Link to={`/calendar?date=${date}`}>查看日历</Link>}
    >
      <div className="mb-2 text-xs text-slate-400">
        今日可售时段中余量 ≤ 2 或已占用 ≥ 75% 的时段，按余量由少到多排列
      </div>
      <QueryBoundary
        loading={loading}
        error={hasData ? undefined : error}
        onRetry={onRetry}
        empty={!hasData && !error}
        emptyText="今日暂无余量紧张的时段"
      >
        {error ? (
          <Alert
            className="mb-2"
            type="warning"
            showIcon
            message={errorMessage(error, '刷新失败，当前展示上次数据')}
            action={
              <Button size="small" onClick={onRetry}>
                重试
              </Button>
            }
          />
        ) : null}
        <div className="grid gap-2 md:grid-cols-2">
          {slots.map((slot) => (
            <Link
              key={slot.id}
              to={`/calendar?date=${slot.slotDate}&resourceId=${slot.resourceId}`}
              className="flex items-center justify-between gap-3 rounded border border-slate-100 px-3 py-2 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="truncate text-sm text-slate-900">{slot.resourceName || '—'}</div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {slot.startTime}–{slot.endTime}
                </div>
              </div>
              <Space size={8} className="shrink-0">
                <span className="text-xs text-slate-500">
                  {slot.used}/{slot.total}
                </span>
                <Tag color={slot.available === 0 ? 'error' : 'warning'}>
                  {slot.available === 0 ? '已约满' : `余 ${slot.available}`}
                </Tag>
              </Space>
            </Link>
          ))}
        </div>
      </QueryBoundary>
    </Card>
  )
}

export default function DashboardPage() {
  const overview = useTodayOverview()
  const date = overview.data?.date ?? today()
  const pendingPayment = useTodayPendingPaymentReservations(date)
  const pendingService = useTodayPendingServiceReservations(date)
  const tightSlots = useTodayTightSlots(date)
  const [refreshing, setRefreshing] = useState(false)

  const dateLabel = `${formatDate(date)} ${dayjs(date).format('ddd')}`

  const refreshAll = async () => {
    setRefreshing(true)
    try {
      await Promise.all([
        overview.refetch(),
        pendingPayment.refetch(),
        pendingService.refetch(),
        tightSlots.refetch(),
      ])
    } finally {
      setRefreshing(false)
    }
  }

  const reservationListLink = (status: string) =>
    `/reservations?status=${status}&startDate=${date}&endDate=${date}`

  const data = overview.data

  return (
    <div>
      <PageHeader
        title="今日概览"
        description="按预约时间统计今日预约、待到店、已完成与定金收入，并提供待处理清单与余量紧张时段；数据每 60 秒自动刷新。"
        extra={
          <Space>
            <span className="text-sm text-slate-500">{dateLabel}</span>
            <Button
              icon={<ReloadOutlined />}
              loading={refreshing}
              onClick={() => void refreshAll()}
            >
              刷新
            </Button>
          </Space>
        }
      />

      <QueryBoundary
        loading={overview.isLoading}
        error={data ? undefined : overview.error}
        onRetry={() => void overview.refetch()}
      >
        {data ? (
          <div className="flex flex-col gap-4">
            {overview.error ? (
              <Alert
                type="warning"
                showIcon
                message={errorMessage(overview.error, '今日概览刷新失败，当前展示上次数据')}
                action={
                  <Button size="small" onClick={() => void overview.refetch()}>
                    重试
                  </Button>
                }
              />
            ) : null}

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <MetricCard
                label="今日预约"
                value={data.reservationCount}
                hint={`待支付 ${data.pendingPaymentCount} · 已取消 ${data.cancelledCount} · 已退款 ${data.refundedCount}`}
              />
              <MetricCard
                label="待到店"
                value={data.pendingServiceCount}
                hint="已确认预约，待到店核销"
              />
              <MetricCard label="已完成" value={data.completedCount} hint="今日已完成核销" />
              <MetricCard
                label="定金收入"
                value={<MoneyText value={data.revenueCents} />}
                hint="今日已确认与已完成预约的定金合计"
              />
            </div>

            <Card size="small">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Space size={24} wrap>
                  <span className="text-sm font-medium text-slate-700">今日时段库存</span>
                  <span className="text-sm text-slate-500">
                    可售{' '}
                    <span className="font-medium text-emerald-600">{data.sellableSlotCount}</span>
                  </span>
                  <span className="text-sm text-slate-500">
                    已占用{' '}
                    <span className="font-medium text-slate-900">{data.occupiedSlotCount}</span>
                  </span>
                  <span className="text-sm text-slate-500">
                    已锁定{' '}
                    <span className="font-medium text-slate-900">{data.lockedSlotCount}</span>
                  </span>
                </Space>
                <Link to={`/calendar?date=${date}`}>
                  <Button size="small">查看日历</Button>
                </Link>
              </div>
            </Card>

            <div className="grid gap-4 xl:grid-cols-2">
              <PendingReservationsCard
                title="待支付预约"
                description="今日预约中尚未完成定金的订单"
                allLink={reservationListLink(RESERVATION_STATUS.PENDING_PAYMENT)}
                total={pendingPayment.data?.total ?? data.pendingPaymentCount}
                records={pendingPayment.data?.records ?? []}
                loading={pendingPayment.isLoading}
                error={pendingPayment.error}
                onRetry={() => void pendingPayment.refetch()}
                emptyText="今日暂无待支付预约"
              />
              <PendingReservationsCard
                title="待确认核销"
                description="今日已确认、到店后需核销的预约"
                allLink={reservationListLink(RESERVATION_STATUS.CONFIRMED)}
                total={pendingService.data?.total ?? data.pendingServiceCount}
                records={pendingService.data?.records ?? []}
                loading={pendingService.isLoading}
                error={pendingService.error}
                onRetry={() => void pendingService.refetch()}
                emptyText="今日暂无待到店预约"
              />
            </div>

            <TightSlotsCard
              date={date}
              slots={tightSlots.data ?? []}
              loading={tightSlots.isLoading}
              error={tightSlots.error}
              onRetry={() => void tightSlots.refetch()}
            />
          </div>
        ) : null}
      </QueryBoundary>
    </div>
  )
}
