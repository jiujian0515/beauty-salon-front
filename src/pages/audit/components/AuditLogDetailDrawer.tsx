import { Button, Descriptions, Drawer, Space } from 'antd'
import { useNavigate } from 'react-router'
import type { AuditLogEntry } from '@/api/audit'
import { StatusTag } from '@/components'
import { getAuditActionMeta, getAuditTargetTypeLabel } from '@/constants/status'
import { AUDIT_TARGET_TYPE } from '@/types/domain'
import { formatDateTime } from '@/utils/datetime'
import { orDash } from '@/utils/format'

export interface AuditLogDetailDrawerProps {
  open: boolean
  record: AuditLogEntry | null
  onClose: () => void
}

function formatId(value: string): string {
  return value ? `#${value}` : '—'
}

export function AuditLogDetailDrawer({ open, record, onClose }: AuditLogDetailDrawerProps) {
  const navigate = useNavigate()
  const canOpenReservation =
    record?.targetType === AUDIT_TARGET_TYPE.RESERVATION && Boolean(record.targetId)

  return (
    <Drawer title="审计日志详情" width={600} open={open} onClose={onClose} destroyOnHidden>
      {record ? (
        <Descriptions column={2} bordered size="small">
          <Descriptions.Item label="日志 ID">{record.id}</Descriptions.Item>
          <Descriptions.Item label="创建时间">{formatDateTime(record.createdAt)}</Descriptions.Item>
          <Descriptions.Item label="动作类型">
            <Space size={8}>
              <StatusTag kind="custom" meta={getAuditActionMeta(record.action)} />
              <span className="text-xs text-slate-400">{record.action}</span>
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="操作人 ID">{formatId(record.actorId)}</Descriptions.Item>
          <Descriptions.Item label="目标类型">
            {getAuditTargetTypeLabel(record.targetType)}
          </Descriptions.Item>
          <Descriptions.Item label="目标 ID">{formatId(record.targetId)}</Descriptions.Item>
          <Descriptions.Item label="详情" span={2}>
            {orDash(record.detail)}
          </Descriptions.Item>
          {canOpenReservation ? (
            <Descriptions.Item label="关联记录" span={2}>
              <Button
                type="link"
                size="small"
                className="!h-auto !p-0"
                onClick={() => navigate(`/reservations/${record.targetId}`)}
              >
                查看预约详情
              </Button>
            </Descriptions.Item>
          ) : null}
        </Descriptions>
      ) : null}
    </Drawer>
  )
}
