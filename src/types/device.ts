export type DeviceStatus = 'inactive' | 'online' | 'offline' | 'disabled'

export interface Device {
  id: string
  deviceId: string
  deviceName: string
  productKey: string
  deviceSecret: string
  deviceType: string
  status: DeviceStatus
  groupId: string | null
  description: string | null
  ipAddress: string | null
  lastOnlineAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateDeviceDto {
  deviceName: string
  productKey: string
  deviceType?: string
  groupId?: string
  description?: string
}

export type UpdateDeviceDto = Partial<CreateDeviceDto>

export interface QueryDeviceDto {
  productKey?: string
  status?: DeviceStatus
  deviceName?: string
  page?: number
  pageSize?: number
}

export interface DeviceShadow {
  id: string
  productKey: string
  deviceId: string
  reported: Record<string, unknown>
  desired: Record<string, unknown>
  metadata: Record<string, unknown>
  version: number
  createdAt: string
  updatedAt: string
}
