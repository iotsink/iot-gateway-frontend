import request from '@/utils/request'
import type { Product, CreateProductDto, UpdateProductDto, QueryProductDto, PaginatedResponse } from '@/types'

export function getProducts(params: QueryProductDto): Promise<PaginatedResponse<Product>> {
  return request.get('/products', { params })
}

export function getProduct(productKey: string): Promise<Product> {
  return request.get(`/products/${productKey}`)
}

export function createProduct(data: CreateProductDto): Promise<Product> {
  return request.post('/products', data)
}

export function updateProduct(productKey: string, data: UpdateProductDto): Promise<Product> {
  return request.patch(`/products/${productKey}`, data)
}

export function deleteProduct(productKey: string): Promise<void> {
  return request.delete(`/products/${productKey}`)
}

export function publishProduct(productKey: string): Promise<void> {
  return request.post(`/products/${productKey}/publish`)
}

export function unpublishProduct(productKey: string): Promise<void> {
  return request.post(`/products/${productKey}/unpublish`)
}
