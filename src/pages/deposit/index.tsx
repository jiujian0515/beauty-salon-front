import { Alert, Button, Card, DatePicker, Descriptions, Space, Table, Tabs } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { Dayjs } from 'dayjs'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import type { DepositTransactionAdmin } from '@/api/deposit'
import { errorMessage } from '@/api/errors'
import { ListToolbar, MoneyText, PageHeader, QueryBoundary, StatusTag } from '@/components'
import { DEPOSIT_STATUS_META } from '@/constants/status'
import { DEPOSIT_STATUS } from '@/types/domain'
import { dayjs, formatDateTime } from '@/utils/datetime'
import { maskPhone, orDash } from '@/utils/format'
import { useDepositListPage, useDepositSummary } from './hooks'

const STATUS_TABS = [
  { key: '', label: '全部' },
  ...Object.values(DEPOSIT_STATUS).map((status) => ({
    key: status,
    label: DEPOSIT_STATUS_META[status].label,
  })),
]

function SummaryCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Card size="small">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 text-lg font-semibold text-slate-900">{children}</div>
    </Card>
  )
}

export default function DepositPage() {
  const navigate = useNavigate()
  const list = useDepositListPage()
  const summary = useDepositSummary(list.params)

  const { status, startDate, endDate } = list.params.filters
  const hasActiveFilters = Boolean(status || startDate || endDate || list.params.keyword)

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
      keyword: '',
      filters: { status: '', startDate: '', endDate: '' },
      page: 1,
    })
  }

  const columns: ColumnsType<DepositTransactionAdmin> = [
    {
      title: '流水号 / 交易号',
      key: 'order',
      width: 260,
      render: (_, record) => (
        <div>
          <div className="font-medium text-slate-900">{record.orderNo}</div>
          <div className="mt-0.5 text-xs text-slate-400">
            {record.outTradeNo}
            {record.channel ? ` · ${record.channel}` : ''}
          </div>
        </div>
      ),
    },
    {
      title: '预约号',
      dataIndex: 'reservationNo',
      width: 180,
      render: (value: string) => orDash(value),
    },
    {
      title: '顾客',
      key: 'customer',
      width: 160,
      render: (_, record) => (
        <div>
          <div className="text-slate-900">{orDash(record.customerNickname)}</div>
          <div className="mt-0.5 text-xs text-slate-400">{maskPhone(record.customerPhone)}</div>
        </div>
      ),
    },
    {
      title: '金额',
      dataIndex: 'amountCents',
      width: 120,
      align: 'right',
      render: (value: number) => <MoneyText value={value} />,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 110,
      render: (_, record) => <StatusTag kind="deposit" value={record.status} />,
    },
    {
      title: '支付时间',
      dataIndex: 'paidAt',
      width: 170,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: '退款时间',
      dataIndex: 'refundedAt',
      width: 170,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 170,
      render: (value: string) => formatDateTime(value),
    },
  ]

  const expandedRowRender = (record: DepositTransactionAdmin) => (
    <div className="px-2 py-1">
      <Descriptions size="small" column={2} bordered>
        <Descriptions.Item label="预约单号">
          <Space size={8}>
            <span>{orDash(record.reservationNo)}</span>
            {record.reservationStatus ? (
              <StatusTag kind="reservation" value={record.reservationStatus} />
            ) : null}
          </Space>
        </Descriptions.Item>
        <Descriptions.Item label="预约时间">
          {formatDateTime(record.appointmentTime)}
        </Descriptions.Item>
        <Descriptions.Item label="顾客">
          {`${orDash(record.customerNickname)} · ${maskPhone(record.customerPhone)}`}
        </Descriptions.Item>
        <Descriptions.Item label="服务项目">{orDash(record.serviceItemName)}</Descriptions.Item>
        <Descriptions.Item label="关联预约" span={2}>
          {record.reservationId ? (
            <Button
              type="link"
              size="small"
              className="!h-auto !p-0"
              onClick={() => navigate(`/reservations/${record.reservationId}`)}
            >
              查看预约详情
            </Button>
          ) : (
            '—'
          )}
        </Descriptions.Item>
      </Descriptions>
    </div>
  )

  return (
    <div>
      <PageHeader
        title="定金流水"
        description="查询本商户定金收取与退款记录，支持按状态、流水创建日期与关键字（支付订单号 / 平台交易号 / 预约单号 / 顾客手机号或昵称）检索；期间小计按当前筛选结果汇总。本页只读，不提供手动修改状态。"
      />

      {summary.error ? (
        <Alert
          className="mb-4"
          type="warning"
          showIcon
          message={errorMessage(summary.error, '期间小计加载失败，流水列表不受影响')}
          action={
            <Button size="small" onClick={() => void summary.refetch()}>
              重试
            </Button>
          }
        />
      ) : (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard label="流水笔数">{summary.data ? summary.data.count : '—'}</SummaryCard>
          <SummaryCard label="收款合计">
            <MoneyText value={summary.data?.receivedCents} />
          </SummaryCard>
          <SummaryCard label="退款合计">
            <MoneyText value={summary.data?.refundedCents} />
          </SummaryCard>
          <SummaryCard label="净额">
            <MoneyText
              value={summary.data?.netCents}
              className={summary.data && summary.data.netCents < 0 ? 'text-red-600' : undefined}
            />
          </SummaryCard>
        </div>
      )}

      <Card>
        <Tabs
          activeKey={status ?? ''}
          items={STATUS_TABS}
          onChange={(key) => list.setFilter('status', key)}
          className="mb-2"
        />

        <ListToolbar
          value={list.keywordDraft}
          onChange={list.setKeywordDraft}
          onSearch={list.search}
          onRefresh={() => {
            void list.refetch()
            void summary.refetch()
          }}
          refreshing={(list.isFetching && !list.isLoading) || summary.isFetching}
          placeholder="搜索支付订单号、平台交易号、预约单号、顾客手机号或昵称"
          inputWidth={480}
        >
          <DatePicker.RangePicker
            value={rangeValue}
            onChange={applyRange}
            allowEmpty={[true, true]}
            placeholder={['开始日期', '结束日期']}
          />
          {hasActiveFilters ? (
            <Button type="link" onClick={clearFilters}>
              清空筛选
            </Button>
          ) : null}
        </ListToolbar>

        <QueryBoundary
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
        >
          <Table<DepositTransactionAdmin>
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={list.data?.records ?? []}
            loading={list.isFetching && !list.isLoading}
            scroll={{ x: 1300 }}
            expandable={{
              expandedRowRender,
              rowExpandable: (record) => Boolean(record.reservationId),
            }}
            pagination={list.pagination}
            locale={{
              emptyText: hasActiveFilters ? (
                <div className="flex flex-col items-center gap-2 py-4">
                  <span className="text-slate-400">没有符合条件的定金流水</span>
                  <Button size="small" onClick={clearFilters}>
                    清空筛选
                  </Button>
                </div>
              ) : (
                '暂无定金流水'
              ),
            }}
          />
        </QueryBoundary>
      </Card>
    </div>
  )
}
