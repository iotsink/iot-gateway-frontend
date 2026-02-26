import dayjs from 'dayjs'
import type { DeviceStatus } from '@/types'

export function formatTime(time: string | number | null | undefined, fmt = 'YYYY-MM-DD HH:mm:ss'): string {
  if (!time) return '-'
  return dayjs(time).format(fmt)
}

export function formatRelativeTime(time: string | number | null | undefined): string {
  if (!time) return '-'
  const d = dayjs(time)
  const diff = dayjs().diff(d, 'minute')
  if (diff < 1) return '刚刚'
  if (diff < 60) return `${diff}分钟前`
  if (diff < 1440) return `${Math.floor(diff / 60)}小时前`
  return d.format('MM-DD HH:mm')
}

export const DEVICE_STATUS_MAP: Record<DeviceStatus, { label: string; type: 'success' | 'info' | 'warning' | 'danger' }> = {
  online: { label: '在线', type: 'success' },
  offline: { label: '离线', type: 'info' },
  inactive: { label: '未激活', type: 'warning' },
  disabled: { label: '已禁用', type: 'danger' },
}

export const PRODUCT_STATUS_MAP: Record<number, { label: string; type: 'warning' | 'success' }> = {
  0: { label: '开发中', type: 'warning' },
  1: { label: '已发布', type: 'success' },
}

export function maskApiKey(key: string): string {
  if (!key || key.length < 12) return key
  return key.slice(0, 8) + '****' + key.slice(-4)
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text)
}
