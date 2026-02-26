export type DeviceDataType = 'property' | 'event' | 'service_reply'

export interface DeviceData {
  id: string
  productKey: string
  deviceId: string
  dataType: DeviceDataType
  identifier: string
  value: unknown
  ts: string
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface QueryDeviceDataDto {
  productKey: string
  deviceId: string
  dataType?: DeviceDataType
  identifier?: string
  startTime?: string
  endTime?: string
  page?: number
  pageSize?: number
}

export interface AggregateQueryDto {
  productKey: string
  deviceId: string
  identifier: string
  startTime: string
  endTime: string
  interval?: '1m' | '5m' | '15m' | '1h' | '1d'
}

export interface AggregateResultItem {
  bucket: string
  avg: number | null
  min: number | null
  max: number | null
  count: number
}
