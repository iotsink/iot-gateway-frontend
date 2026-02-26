export type DeviceLogType =
  | 'auth_success'
  | 'auth_failure'
  | 'connected'
  | 'disconnected'
  | 'property_report'
  | 'event_report'
  | 'service_call'
  | 'acl_deny'

export type DeviceLogLevel = 'info' | 'warn' | 'error'

export interface DeviceLog {
  id: string
  productKey: string
  deviceId: string
  logType: DeviceLogType
  logLevel: DeviceLogLevel
  content: string
  ipAddress: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface QueryDeviceLogDto {
  productKey?: string
  deviceId?: string
  logType?: DeviceLogType
  logLevel?: DeviceLogLevel
  startTime?: string
  endTime?: string
  page?: number
  pageSize?: number
}

export const LOG_TYPE_LABELS: Record<DeviceLogType, string> = {
  auth_success: '认证成功',
  auth_failure: '认证失败',
  connected: '设备上线',
  disconnected: '设备离线',
  property_report: '属性上报',
  event_report: '事件上报',
  service_call: '服务调用',
  acl_deny: 'ACL 拒绝',
}

export const LOG_LEVEL_LABELS: Record<DeviceLogLevel, string> = {
  info: '信息',
  warn: '警告',
  error: '错误',
}
