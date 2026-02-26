export interface LoginDto {
  username: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  expiresIn: string
  tokenType: string
}

export interface CreateApiKeyDto {
  name: string
  description?: string
  expiresAt?: string
}

export interface ApiKey {
  id: string
  name: string
  key: string
  description: string | null
  isActive: boolean
  expiresAt: string | null
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface UserProfile {
  id: string
  username: string
  role: string
  isActive: boolean
  lastLoginAt: string | null
  lastLoginIp: string | null
  createdAt: string
}

export interface ChangePasswordDto {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}
