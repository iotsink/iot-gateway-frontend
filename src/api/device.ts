import request from '@/utils/request'
import type { Device, CreateDeviceDto, UpdateDeviceDto, QueryDeviceDto, PaginatedResponse } from '@/types'

export function getDevices(params: QueryDeviceDto): Promise<PaginatedResponse<Device>> {
  return request.get('/devices', { params })
}

export function getDevice(id: string): Promise<Device> {
  return request.get(`/devices/${id}`)
}

export function createDevice(data: CreateDeviceDto): Promise<Device> {
  return request.post('/devices', data)
}

export function updateDevice(id: string, data: UpdateDeviceDto): Promise<Device> {
  return request.patch(`/devices/${id}`, data)
}

export function deleteDevice(id: string): Promise<void> {
  return request.delete(`/devices/${id}`)
}
