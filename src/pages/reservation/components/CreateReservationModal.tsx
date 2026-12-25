import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, App, DatePicker, Modal, Radio, Select } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { errorMessage } from '@/api/errors'
import type { ReservationCreateResult } from '@/api/reservation'
import { FormField } from '@/components'
import { SERVICE_CATEGORY_META } from '@/constants/status'
import { isServiceCategory } from '@/types/domain'
import { dayjs, formatDurationMinutes, today } from '@/utils/datetime'
import { formatMoney } from '@/utils/money'
import {
  useBookableSlots,
  useCreateReservationForCustomer,
  useReservableServiceItems,
  useReservationCustomerOptions,
} from '../hooks'
import { createReservationSchema } from '../schema'
import type { CreateReservationForm } from '../schema'

export interface CreateReservationModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: (result: ReservationCreateResult) => void
}

function emptyForm(): CreateReservationForm {
  return {
    customerPhone: '',
    serviceItemId: '',
    slotDate: today(),
    slotId: '',
    isCourse: false,
  }
}

/** 代客创建预约弹窗：按手机号/姓名搜索选择顾客，选择服务项目与可售时段后创建预约 */
export function CreateReservationModal({ open, onClose, onSuccess }: CreateReservationModalProps) {
  const { message } = App.useApp()
  const createMutation = useCreateReservationForCustomer()
  const serviceItemsQuery = useReservableServiceItems()

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateReservationForm>({
    resolver: zodResolver(createReservationSchema),
    defaultValues: emptyForm(),
  })

  useEffect(() => {
    if (open) reset(emptyForm())
  }, [open, reset])

  const [customerKeyword, setCustomerKeyword] = useState('')

  useEffect(() => {
    if (!open) setCustomerKeyword('')
  }, [open])

  const slotDate = watch('slotDate')
  const serviceItemId = watch('serviceItemId')
  const isCourse = watch('isCourse')
  const slotsQuery = useBookableSlots(slotDate)
  const customersQuery = useReservationCustomerOptions(customerKeyword, open)

  const customerOptions = useMemo(
    () =>
      (customersQuery.data ?? []).map((customer) => ({
        value: customer.phone,
        label: `${customer.nickname || '未命名顾客'} · ${customer.phone}${
          customer.status === 1 ? '' : '（已停用）'
        }`,
        disabled: customer.status !== 1,
      })),
    [customersQuery.data],
  )

  const serviceItemOptions = useMemo(
    () =>
      (serviceItemsQuery.data ?? []).map((item) => ({
        value: item.id,
        label: `${item.name} · ${formatMoney(item.priceCents)} · ${formatDurationMinutes(item.durationMinutes)}`,
      })),
    [serviceItemsQuery.data],
  )

  const slotOptions = useMemo(
    () =>
      (slotsQuery.data ?? []).map((slot) => ({
        value: slot.id,
        label: `${slot.startTime}–${slot.endTime} · ${slot.resourceName || '未命名资源'}（余 ${slot.available}）`,
      })),
    [slotsQuery.data],
  )

  const selectedItem = useMemo(
    () => (serviceItemsQuery.data ?? []).find((item) => item.id === serviceItemId),
    [serviceItemsQuery.data, serviceItemId],
  )

  let depositHint = '顾客必须已注册且账号处于启用状态。'
  if (selectedItem) {
    if (isCourse) {
      depositHint = '疗程预约免定金，创建后直接确认并生成核销码。'
    } else if (selectedItem.depositCents > 0) {
      depositHint = `普通预约需支付定金 ${formatMoney(selectedItem.depositCents)}，创建后预约单为「待支付」，顾客完成支付后才确认并生成核销码。`
    } else {
      depositHint = '该服务无需定金，创建后直接确认并生成核销码。'
    }
  }

  const submitting = createMutation.isPending

  const submit = handleSubmit((values) => {
    createMutation.mutate(
      {
        customerPhone: values.customerPhone.trim(),
        serviceItemId: values.serviceItemId,
        slotId: values.slotId,
        isCourse: values.isCourse,
      },
      {
        onSuccess: (result) => {
          message.success(
            result.paymentRequired
              ? `已为顾客创建预约「${result.reservationNo}」，待顾客支付定金后确认`
              : `已为顾客创建预约「${result.reservationNo}」并确认`,
          )
          onSuccess?.(result)
          onClose()
        },
        onError: (error) => message.error(errorMessage(error)),
      },
    )
  })

  return (
    <Modal
      title="代客创建预约"
      open={open}
      width={520}
      onCancel={onClose}
      onOk={submit}
      okText="确认创建"
      cancelText="取消"
      confirmLoading={submitting}
      destroyOnHidden
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <FormField
          label="顾客"
          required
          error={errors.customerPhone?.message}
          extra="输入手机号或姓名搜索已注册顾客；停用账号不可选择"
        >
          <Controller
            control={control}
            name="customerPhone"
            render={({ field, fieldState }) => (
              <Select
                value={field.value || undefined}
                onChange={(value: string | undefined) => field.onChange(value ?? '')}
                onBlur={field.onBlur}
                showSearch
                filterOption={false}
                onSearch={setCustomerKeyword}
                allowClear
                placeholder="输入手机号或姓名搜索顾客"
                loading={customersQuery.isFetching}
                options={customerOptions}
                notFoundContent={customersQuery.isLoading ? '搜索中…' : '未找到匹配的顾客'}
                status={fieldState.error ? 'error' : undefined}
                className="w-full"
              />
            )}
          />
        </FormField>

        <FormField label="服务项目" required error={errors.serviceItemId?.message}>
          <Controller
            control={control}
            name="serviceItemId"
            render={({ field, fieldState }) => (
              <Select
                value={field.value || undefined}
                onChange={(value: string) => field.onChange(value)}
                onBlur={field.onBlur}
                showSearch
                optionFilterProp="label"
                placeholder="请选择服务项目"
                loading={serviceItemsQuery.isLoading}
                options={serviceItemOptions}
                notFoundContent="暂无可预约的服务项目"
                status={fieldState.error ? 'error' : undefined}
                className="w-full"
              />
            )}
          />
        </FormField>

        {selectedItem ? (
          <div className="-mt-2 text-xs text-slate-400">
            {selectedItem.category
              ? `${isServiceCategory(selectedItem.category) ? SERVICE_CATEGORY_META[selectedItem.category].label : selectedItem.category} · `
              : ''}
            定金 {formatMoney(selectedItem.depositCents)}
          </div>
        ) : null}

        <FormField label="预约日期" required error={errors.slotDate?.message}>
          <Controller
            control={control}
            name="slotDate"
            render={({ field, fieldState }) => (
              <DatePicker
                value={field.value ? dayjs(field.value) : null}
                onChange={(value) => {
                  field.onChange(value ? value.format('YYYY-MM-DD') : '')
                  // 日期变化后原时段不再适用，清空已选时段
                  setValue('slotId', '')
                }}
                allowClear={false}
                disabledDate={(current) => current.isBefore(dayjs().startOf('day'))}
                status={fieldState.error ? 'error' : undefined}
                className="w-full"
              />
            )}
          />
        </FormField>

        <FormField
          label="预约时段"
          required
          error={errors.slotId?.message}
          extra="仅列出所选日期可售且有余量的时段"
        >
          <Controller
            control={control}
            name="slotId"
            render={({ field, fieldState }) => (
              <Select
                value={field.value || undefined}
                onChange={(value: string) => field.onChange(value)}
                onBlur={field.onBlur}
                placeholder="请选择预约时段"
                loading={slotsQuery.isLoading}
                options={slotOptions}
                notFoundContent="该日期暂无可售时段"
                status={fieldState.error ? 'error' : undefined}
                className="w-full"
              />
            )}
          />
        </FormField>

        <FormField label="预约类型" required>
          <Controller
            control={control}
            name="isCourse"
            render={({ field }) => (
              <Radio.Group
                value={field.value}
                onChange={(event) => field.onChange(event.target.value)}
                options={[
                  { label: '普通预约', value: false },
                  { label: '疗程预约（免定金）', value: true },
                ]}
              />
            )}
          />
        </FormField>

        <Alert type="info" showIcon message={depositHint} />
      </form>
    </Modal>
  )
}
