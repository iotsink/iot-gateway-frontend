import request from '@/utils/request'
import type { LoginDto, LoginResponse, CreateApiKeyDto, ApiKey, UserProfile, ChangePasswordDto } from '@/types'

export function login(data: LoginDto): Promise<LoginResponse> {
  return request.post('/auth/login', data)
}

export function getProfile(): Promise<UserProfile> {
  return request.get('/auth/profile')
}

export function changePassword(data: ChangePasswordDto): Promise<{ message: string }> {
  return request.patch('/auth/password', data)
}

export function getApiKeys(): Promise<ApiKey[]> {
  return request.get('/auth/api-keys')
}

export function createApiKey(data: CreateApiKeyDto): Promise<ApiKey> {
  return request.post('/auth/api-keys', data)
}

export function activateApiKey(id: string): Promise<void> {
  return request.patch(`/auth/api-keys/${id}/activate`)
}

export function deactivateApiKey(id: string): Promise<void> {
  return request.patch(`/auth/api-keys/${id}/deactivate`)
}

export function deleteApiKey(id: string): Promise<void> {
  return request.delete(`/auth/api-keys/${id}`)
}
