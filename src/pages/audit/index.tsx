import { ReloadOutlined } from '@ant-design/icons'
import { Button, Card, DatePicker, InputNumber, Select, Space, Table, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Dayjs } from 'dayjs'
import { useState } from 'react'
import type { AuditLogEntry } from '@/api/audit'
import { PageHeader, QueryBoundary, StatusTag } from '@/components'
import {
  AUDIT_ACTION_OPTIONS,
  AUDIT_TARGET_TYPE_OPTIONS,
  getAuditActionMeta,
  getAuditTargetTypeLabel,
} from '@/constants/status'
import { dayjs, formatDateTime } from '@/utils/datetime'
import { orDash } from '@/utils/format'
import { AuditLogDetailDrawer } from './components/AuditLogDetailDrawer'
import { useAuditLogListPage } from './hooks'

function toIdInputValue(value: string | undefined): number | null {
  if (!value || !/^[1-9]\d*$/.test(value)) return null
  return Number(value)
}

export default function AuditLogPage() {
  const list = useAuditLogListPage()
  const [detailTarget, setDetailTarget] = useState<AuditLogEntry | null>(null)

  const { action, actorId, targetType, targetId, startDate, endDate } = list.params.filters
  const hasActiveFilters = Boolean(
    action || actorId || targetType || targetId || startDate || endDate,
  )

  const rangeValue: [Dayjs, Dayjs] | null =
    startDate && endDate ? [dayjs(startDate), dayjs(endDate)] : null

  const applyRange = (range: [Dayjs | null, Dayjs | null] | null) => {
    list.patch({
      filters: {
        startDate: range?.[0]?.format('YYYY-MM-DD') ?? '',
        endDate: range?.[1]?.format('YYYY-MM-DD') ?? '',
      },
      page: 1,
    })
  }

  const clearFilters = () => {
    list.patch({
      filters: {
        action: '',
        actorId: '',
        targetType: '',
        targetId: '',
        startDate: '',
        endDate: '',
      },
      page: 1,
    })
  }

  const columns: ColumnsType<AuditLogEntry> = [
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 180,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: '动作类型',
      dataIndex: 'action',
      width: 160,
      render: (value: string) => <StatusTag kind="custom" meta={getAuditActionMeta(value)} />,
    },
    {
      title: '操作人 ID',
      dataIndex: 'actorId',
      width: 120,
      render: (value: string) => (value ? `#${value}` : '—'),
    },
    {
      title: '操作目标',
      key: 'target',
      width: 170,
      render: (_, record) => (
        <div>
          <div className="text-slate-900">{getAuditTargetTypeLabel(record.targetType)}</div>
          <div className="mt-0.5 text-xs text-slate-400">
            {record.targetId ? `#${record.targetId}` : '—'}
          </div>
        </div>
      ),
    },
    {
      title: '详情',
      dataIndex: 'detail',
      width: 380,
      ellipsis: true,
      render: (value: string) => (
        <Tooltip title={value || undefined} placement="topLeft">
          <span>{orDash(value)}</span>
        </Tooltip>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 90,
      fixed: 'right',
      render: (_, record) => (
        <Button type="link" size="small" onClick={() => setDetailTarget(record)}>
          详情
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="审计日志"
        description="只读查询关键操作留痕：后台代客创建、顾客支付确认、到店核销与取消退款等。支持按动作类型、日期区间、操作人 ID 与操作目标筛选；操作人 ID 为后台账号或顾客账号的主键。"
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Space size={12} wrap>
            <Select
              allowClear
              className="w-[190px]"
              placeholder="全部动作"
              options={AUDIT_ACTION_OPTIONS}
              value={action || undefined}
              onChange={(value?: string) => list.setFilter('action', value ?? '')}
            />
            <DatePicker.RangePicker
              value={rangeValue}
              placeholder={['开始日期', '结束日期']}
              onChange={applyRange}
            />
            <InputNumber
              min={1}
              precision={0}
              controls={false}
              className="w-[130px]"
              placeholder="操作人 ID"
              value={toIdInputValue(actorId)}
              onChange={(value) => list.setFilter('actorId', value ? String(value) : '')}
            />
            <Select
              allowClear
              className="w-[160px]"
              placeholder="全部目标类型"
              options={AUDIT_TARGET_TYPE_OPTIONS}
              value={targetType || undefined}
              onChange={(value?: string) => list.setFilter('targetType', value ?? '')}
            />
            <InputNumber
              min={1}
              precision={0}
              controls={false}
              className="w-[120px]"
              placeholder="目标 ID"
              value={toIdInputValue(targetId)}
              onChange={(value) => list.setFilter('targetId', value ? String(value) : '')}
            />
            {hasActiveFilters ? (
              <Button type="link" onClick={clearFilters}>
                清空筛选
              </Button>
            ) : null}
          </Space>
          <Button
            icon={<ReloadOutlined />}
            loading={list.isFetching && !list.isLoading}
            onClick={() => void list.refetch()}
          >
            刷新
          </Button>
        </div>

        <QueryBoundary
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
        >
          <Table<AuditLogEntry>
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={list.data?.records ?? []}
            loading={list.isFetching && !list.isLoading}
            scroll={{ x: 1100 }}
            pagination={list.pagination}
            locale={{
              emptyText: hasActiveFilters ? (
                <div className="flex flex-col items-center gap-2 py-4">
                  <span className="text-slate-400">没有符合条件的审计日志</span>
                  <Button size="small" onClick={clearFilters}>
                    清空筛选
                  </Button>
                </div>
              ) : (
                '暂无审计日志'
              ),
            }}
          />
        </QueryBoundary>
      </Card>

      <AuditLogDetailDrawer
        open={detailTarget !== null}
        record={detailTarget}
        onClose={() => setDetailTarget(null)}
      />
    </div>
  )
}
