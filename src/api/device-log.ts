import request from '@/utils/request'
import type { DeviceLog, QueryDeviceLogDto, PaginatedResponse } from '@/types'

export function getDeviceLogs(params: QueryDeviceLogDto): Promise<PaginatedResponse<DeviceLog>> {
  return request.get('/device-logs', { params })
}

export function deleteDeviceLogs(productKey: string, deviceId: string): Promise<{ deleted: number }> {
  return request.delete(`/device-logs/${productKey}/${deviceId}`)
}

export function cleanupOldLogs(days: number): Promise<{ deleted: number }> {
  return request.delete(`/device-logs/cleanup/${days}`)
}
