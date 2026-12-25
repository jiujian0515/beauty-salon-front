import { z } from 'zod'

const phoneSchema = z
  .string()
  .trim()
  .regex(/^1[3-9]\d{9}$/, '请输入 1[3-9] 开头的 11 位手机号')

const slotDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '请选择预约日期')

/** 代客创建预约表单：slotDate 仅用于筛选时段，不随请求提交 */
export const createReservationSchema = z.object({
  customerPhone: phoneSchema,
  serviceItemId: z.string().min(1, '请选择服务项目'),
  slotDate: slotDateSchema,
  slotId: z.string().min(1, '请选择预约时段'),
  isCourse: z.boolean(),
})

export type CreateReservationForm = z.infer<typeof createReservationSchema>
