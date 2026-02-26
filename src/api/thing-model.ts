import request from '@/utils/request'
import type {
  ThingModel,
  ThingModelProperty,
  CreatePropertyDto,
  ThingModelEvent,
  CreateEventDto,
  ThingModelService,
  CreateServiceDto,
  ImportThingModelDto,
} from '@/types'

const base = (pk: string) => `/products/${pk}/thing-model`

export function getThingModel(productKey: string): Promise<ThingModel> {
  return request.get(base(productKey))
}

// Properties
export function getProperties(productKey: string): Promise<ThingModelProperty[]> {
  return request.get(`${base(productKey)}/properties`)
}

export function createProperty(productKey: string, data: CreatePropertyDto): Promise<ThingModelProperty> {
  return request.post(`${base(productKey)}/properties`, data)
}

export function updateProperty(productKey: string, identifier: string, data: Partial<CreatePropertyDto>): Promise<ThingModelProperty> {
  return request.put(`${base(productKey)}/properties/${identifier}`, data)
}

export function deleteProperty(productKey: string, identifier: string): Promise<void> {
  return request.delete(`${base(productKey)}/properties/${identifier}`)
}

// Events
export function getEvents(productKey: string): Promise<ThingModelEvent[]> {
  return request.get(`${base(productKey)}/events`)
}

export function createEvent(productKey: string, data: CreateEventDto): Promise<ThingModelEvent> {
  return request.post(`${base(productKey)}/events`, data)
}

export function updateEvent(productKey: string, identifier: string, data: Partial<CreateEventDto>): Promise<ThingModelEvent> {
  return request.put(`${base(productKey)}/events/${identifier}`, data)
}

export function deleteEvent(productKey: string, identifier: string): Promise<void> {
  return request.delete(`${base(productKey)}/events/${identifier}`)
}

// Services
export function getServices(productKey: string): Promise<ThingModelService[]> {
  return request.get(`${base(productKey)}/services`)
}

export function createService(productKey: string, data: CreateServiceDto): Promise<ThingModelService> {
  return request.post(`${base(productKey)}/services`, data)
}

export function updateService(productKey: string, identifier: string, data: Partial<CreateServiceDto>): Promise<ThingModelService> {
  return request.put(`${base(productKey)}/services/${identifier}`, data)
}

export function deleteService(productKey: string, identifier: string): Promise<void> {
  return request.delete(`${base(productKey)}/services/${identifier}`)
}

// Import / Export
export function importThingModel(productKey: string, data: ImportThingModelDto): Promise<void> {
  return request.post(`${base(productKey)}/import`, data)
}

export function exportThingModel(productKey: string): Promise<ThingModel> {
  return request.get(`${base(productKey)}/export`)
}
