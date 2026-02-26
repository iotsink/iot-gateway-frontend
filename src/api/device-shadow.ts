import request from '@/utils/request'
import type { DeviceShadow } from '@/types'

export function getDeviceShadow(deviceId: string, productKey: string): Promise<DeviceShadow> {
  return request.get(`/devices/${deviceId}/shadow`, { params: { productKey } })
}

export function setDesired(deviceId: string, productKey: string, desired: Record<string, unknown>): Promise<DeviceShadow> {
  return request.patch(`/devices/${deviceId}/shadow/desired`, desired, { params: { productKey } })
}

export function clearDesired(deviceId: string, productKey: string): Promise<void> {
  return request.delete(`/devices/${deviceId}/shadow/desired`, { params: { productKey } })
}
