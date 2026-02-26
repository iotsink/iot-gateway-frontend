import request from '@/utils/request'

export interface CommandResult {
  messageId: string
  success: boolean
  topic: string
}

export interface PropertySetParams {
  productKey: string
  params: Record<string, unknown>
  qos?: number
}

export interface PropertyGetParams {
  productKey: string
  params: string[]
  qos?: number
}

export interface ServiceInvokeParams {
  productKey: string
  params: Record<string, unknown>
  qos?: number
}

export function setProperties(deviceId: string, data: PropertySetParams): Promise<CommandResult> {
  return request.post(`/devices/${deviceId}/commands/property/set`, data)
}

export function getProperties(deviceId: string, data: PropertyGetParams): Promise<CommandResult> {
  return request.post(`/devices/${deviceId}/commands/property/get`, data)
}

export function invokeService(deviceId: string, serviceId: string, data: ServiceInvokeParams): Promise<CommandResult> {
  return request.post(`/devices/${deviceId}/commands/service/${serviceId}/invoke`, data)
}
