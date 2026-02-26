export interface Product {
  id: string
  productKey: string
  productName: string
  productType: 'device' | 'gateway'
  protocolType: 'mqtt' | 'coap' | 'http'
  description: string | null
  status: number // 0=开发中 1=已发布
  metadata: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface CreateProductDto {
  productName: string
  productType?: 'device' | 'gateway'
  protocolType?: 'mqtt' | 'coap' | 'http'
  description?: string
  metadata?: Record<string, unknown>
}

export type UpdateProductDto = Partial<CreateProductDto>

export interface QueryProductDto {
  productName?: string
  productType?: string
  status?: number
  page?: number
  pageSize?: number
}
