import request from '@/utils/request'
import type {
  DeviceData,
  QueryDeviceDataDto,
  AggregateQueryDto,
  AggregateResultItem,
  PaginatedResponse,
} from '@/types'

export function getDeviceData(params: QueryDeviceDataDto): Promise<PaginatedResponse<DeviceData>> {
  return request.get('/device-data', { params })
}

export function getLatest(
  productKey: string,
  deviceId: string,
  identifiers?: string[],
): Promise<DeviceData[]> {
  const params: Record<string, string> = { productKey, deviceId }
  if (identifiers?.length) params.identifiers = identifiers.join(',')
  return request.get('/device-data/latest', { params })
}

export function getAggregate(params: AggregateQueryDto): Promise<AggregateResultItem[]> {
  return request.get('/device-data/aggregate', { params })
}

export function deleteDeviceData(productKey: string, deviceId: string): Promise<{ deleted: number }> {
  return request.delete(`/device-data/${productKey}/${deviceId}`)
}
