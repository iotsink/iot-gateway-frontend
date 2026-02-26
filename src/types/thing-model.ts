// DataSpec union types
export interface IntSpec {
  type: 'int'
  min: number
  max: number
  step?: number
  unit?: string
  unitName?: string
  defaultValue?: number
}

export interface FloatSpec {
  type: 'float'
  min: number
  max: number
  step?: number
  precision?: number
  unit?: string
  unitName?: string
  defaultValue?: number
}

export interface DoubleSpec {
  type: 'double'
  min: number
  max: number
  step?: number
  precision?: number
  unit?: string
  unitName?: string
  defaultValue?: number
}

export interface BoolSpec {
  type: 'bool'
  trueLabel: string
  falseLabel: string
  defaultValue?: boolean
}

export interface EnumSpec {
  type: 'enum'
  values: Record<string, string>
  defaultValue?: string
}

export interface StringSpec {
  type: 'string'
  maxLength: number
  defaultValue?: string
}

export interface DateSpec {
  type: 'date'
  format?: string
}

export interface StructSpec {
  type: 'struct'
  fields: Array<{
    identifier: string
    name: string
    dataSpec: DataSpec
  }>
}

export interface ArraySpec {
  type: 'array'
  itemSpec: DataSpec
  maxSize: number
}

export type DataSpec =
  | IntSpec
  | FloatSpec
  | DoubleSpec
  | BoolSpec
  | EnumSpec
  | StringSpec
  | DateSpec
  | StructSpec
  | ArraySpec

export type DataSpecType = DataSpec['type']

export const DATA_SPEC_TYPES: { value: DataSpecType; label: string }[] = [
  { value: 'int', label: '整数 (int)' },
  { value: 'float', label: '单精度浮点 (float)' },
  { value: 'double', label: '双精度浮点 (double)' },
  { value: 'bool', label: '布尔 (bool)' },
  { value: 'enum', label: '枚举 (enum)' },
  { value: 'string', label: '字符串 (string)' },
  { value: 'date', label: '时间 (date)' },
  { value: 'struct', label: '结构体 (struct)' },
  { value: 'array', label: '数组 (array)' },
]

// Thing model property
export interface ThingModelProperty {
  id: string
  productKey: string
  identifier: string
  name: string
  accessMode: 'r' | 'rw' | 'w'
  required: boolean
  dataSpec: DataSpec
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface CreatePropertyDto {
  identifier: string
  name: string
  accessMode?: 'r' | 'rw' | 'w'
  required?: boolean
  dataSpec: DataSpec
  description?: string
}

// Thing model event
export interface EventParam {
  identifier: string
  name: string
  dataSpec: DataSpec
}

export interface ThingModelEvent {
  id: string
  productKey: string
  identifier: string
  name: string
  eventType: 'info' | 'alert' | 'error'
  outputParams: EventParam[]
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateEventDto {
  identifier: string
  name: string
  eventType: 'info' | 'alert' | 'error'
  outputParams: EventParam[]
  description?: string
}

// Thing model service
export interface ServiceParam {
  identifier: string
  name: string
  dataSpec: DataSpec
  required?: boolean
}

export interface ThingModelService {
  id: string
  productKey: string
  identifier: string
  name: string
  callType: 'async' | 'sync'
  inputParams: ServiceParam[]
  outputParams: ServiceParam[]
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateServiceDto {
  identifier: string
  name: string
  callType?: 'async' | 'sync'
  inputParams: ServiceParam[]
  outputParams: ServiceParam[]
  description?: string
}

export interface ImportThingModelDto {
  properties?: CreatePropertyDto[]
  events?: CreateEventDto[]
  services?: CreateServiceDto[]
}

export interface ThingModel {
  properties: ThingModelProperty[]
  events: ThingModelEvent[]
  services: ThingModelService[]
}
