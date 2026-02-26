<template>
  <div class="device-debug">
    <!-- Header -->
    <div class="debug-header">
      <div class="debug-header__left">
        <div class="status-dot" :class="deviceStatus" />
        <span class="status-text">{{ deviceStatus === 'online' ? '设备在线' : '设备离线' }}</span>
        <el-tag v-if="shadowVersion !== null" size="small" effect="plain" class="version-tag">
          Shadow v{{ shadowVersion }}
        </el-tag>
      </div>
      <div class="debug-header__right">
        <el-switch
          v-model="autoRefresh"
          active-text="自动刷新"
          inactive-text=""
          size="small"
          style="margin-right: 12px"
        />
        <el-button size="small" :icon="Refresh" :loading="refreshing" @click="refreshAll">
          刷新数据
        </el-button>
      </div>
    </div>

    <!-- Tabs -->
    <el-tabs v-model="activeSection" class="debug-tabs">
      <!-- Properties Tab -->
      <el-tab-pane name="properties">
        <template #label>
          <Icon icon="mdi:tune-vertical" :width="15" style="margin-right: 4px; vertical-align: -2px" />
          属性监控
          <el-badge v-if="properties.length" :value="properties.length" type="info" class="tab-badge" />
        </template>

        <div v-if="loadingProps" v-loading="true" style="min-height: 200px" />

        <div v-else-if="properties.length === 0" class="empty-section">
          <Icon icon="mdi:database-off-outline" :width="48" class="empty-icon" />
          <p>该产品暂未定义物模型属性</p>
        </div>

        <div v-else class="property-grid">
          <div
            v-for="prop in properties"
            :key="prop.identifier"
            class="prop-card"
            :class="{ 'prop-card--writable': isWritable(prop) }"
          >
            <div class="prop-card__header">
              <div class="prop-card__title">
                <span class="prop-name">{{ prop.name }}</span>
                <code class="prop-id">{{ prop.identifier }}</code>
              </div>
              <div class="prop-card__badges">
                <el-tag size="small" :type="accessModeType(prop.accessMode)" effect="plain">
                  {{ accessModeLabel(prop.accessMode) }}
                </el-tag>
                <el-tag size="small" effect="plain" class="type-tag">
                  {{ prop.dataSpec.type }}
                </el-tag>
              </div>
            </div>

            <div class="prop-card__body">
              <!-- Current reported value -->
              <div class="prop-value-row">
                <span class="prop-value-label">
                  <Icon icon="mdi:arrow-up-bold-circle-outline" :width="14" style="color: #00ff88; margin-right: 4px; vertical-align: -2px" />
                  上报值
                </span>
                <span class="prop-value" :class="{ 'prop-value--empty': !hasReported(prop) }">
                  {{ formatReportedValue(prop) }}
                </span>
              </div>

              <!-- Desired value display -->
              <div v-if="hasDesired(prop)" class="prop-value-row desired-row">
                <span class="prop-value-label">
                  <Icon icon="mdi:arrow-down-bold-circle-outline" :width="14" style="color: #00d4ff; margin-right: 4px; vertical-align: -2px" />
                  期望值
                </span>
                <span class="prop-value desired-value">{{ formatDesiredValue(prop) }}</span>
              </div>

              <!-- Read button for readable properties -->
              <div v-if="isReadable(prop)" class="prop-card__read">
                <el-button
                  size="small"
                  :loading="readingProp === prop.identifier"
                  @click="readPropertyValue(prop)"
                >
                  <Icon icon="mdi:refresh" :width="14" style="margin-right: 3px" />
                  读取
                </el-button>
              </div>

              <!-- Control widget for writable properties -->
              <div v-if="isWritable(prop)" class="prop-card__control">
                <PropertyControl
                  :property="prop"
                  :model-value="getControlValue(prop)"
                  @update:model-value="(v: unknown) => setControlValue(prop, v)"
                />
                <el-button
                  type="primary"
                  size="small"
                  :loading="sendingProp === prop.identifier"
                  @click="sendPropertyValue(prop)"
                >
                  <Icon icon="mdi:send" :width="14" style="margin-right: 3px" />
                  下发
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- Events Tab -->
      <el-tab-pane name="events">
        <template #label>
          <Icon icon="mdi:bell-ring-outline" :width="15" style="margin-right: 4px; vertical-align: -2px" />
          事件记录
          <el-badge v-if="eventLogs.length" :value="eventLogs.length" :max="99" type="warning" class="tab-badge" />
        </template>

        <div v-if="loadingEvents" v-loading="true" style="min-height: 200px" />

        <div v-else-if="tmEvents.length === 0" class="empty-section">
          <Icon icon="mdi:bell-off-outline" :width="48" class="empty-icon" />
          <p>该产品暂未定义事件</p>
        </div>

        <div v-else class="events-section">
          <!-- Event definitions -->
          <div class="event-defs">
            <div
              v-for="evt in tmEvents"
              :key="evt.identifier"
              class="event-def-card"
              :class="{ 'event-def-card--active': selectedEvent === evt.identifier }"
              @click="selectedEvent = evt.identifier"
            >
              <Icon
                :icon="eventTypeIcon(evt.eventType)"
                :width="20"
                :style="{ color: eventTypeColor(evt.eventType) }"
              />
              <div class="event-def-info">
                <span class="event-def-name">{{ evt.name }}</span>
                <span class="event-def-type">{{ eventTypeLabel(evt.eventType) }}</span>
              </div>
              <el-badge
                :value="countEventLogs(evt.identifier)"
                :hidden="countEventLogs(evt.identifier) === 0"
                :max="99"
                type="warning"
              />
            </div>
          </div>

          <!-- Event logs timeline -->
          <div class="event-timeline">
            <div class="event-timeline__header">
              <h4>{{ selectedEventName }} - 最近记录</h4>
              <el-button size="small" text @click="loadEventLogs">
                <Icon icon="mdi:refresh" :width="14" style="margin-right: 4px" />刷新
              </el-button>
            </div>

            <div v-if="filteredEventLogs.length === 0" class="empty-section small">
              <Icon icon="mdi:timeline-clock-outline" :width="36" class="empty-icon" />
              <p>暂无事件记录</p>
            </div>

            <div v-else class="timeline-list">
              <div v-for="log in filteredEventLogs" :key="log.id" class="timeline-item">
                <div class="timeline-dot" :class="`timeline-dot--${log.logLevel}`" />
                <div class="timeline-content">
                  <div class="timeline-time">{{ formatTime(log.createdAt) }}</div>
                  <div class="timeline-detail">
                    <pre class="timeline-json">{{ formatLogContent(log.content) }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- Services Tab -->
      <el-tab-pane name="services">
        <template #label>
          <Icon icon="mdi:cog-play-outline" :width="15" style="margin-right: 4px; vertical-align: -2px" />
          服务调用
          <el-badge v-if="tmServices.length" :value="tmServices.length" type="primary" class="tab-badge" />
        </template>

        <div v-if="loadingServices" v-loading="true" style="min-height: 200px" />

        <div v-else-if="tmServices.length === 0" class="empty-section">
          <Icon icon="mdi:cog-off-outline" :width="48" class="empty-icon" />
          <p>该产品暂未定义服务</p>
        </div>

        <div v-else class="services-grid">
          <div v-for="svc in tmServices" :key="svc.identifier" class="service-card">
            <div class="service-card__header">
              <div class="service-card__title">
                <Icon icon="mdi:cog-play" :width="20" style="color: #a855f7; margin-right: 8px" />
                <div>
                  <span class="service-name">{{ svc.name }}</span>
                  <code class="service-id">{{ svc.identifier }}</code>
                </div>
              </div>
              <el-tag size="small" :type="svc.callType === 'sync' ? 'primary' : 'warning'" effect="plain">
                {{ svc.callType === 'sync' ? '同步' : '异步' }}
              </el-tag>
            </div>

            <p v-if="svc.description" class="service-desc">{{ svc.description }}</p>

            <!-- Input params -->
            <div v-if="svc.inputParams.length > 0" class="service-params">
              <div class="params-header">
                <Icon icon="mdi:import" :width="14" style="margin-right: 4px" />
                输入参数 ({{ svc.inputParams.length }})
              </div>
              <div class="params-form">
                <div v-for="param in svc.inputParams" :key="param.identifier" class="param-item">
                  <label class="param-label">
                    {{ param.name }}
                    <code class="param-id">{{ param.identifier }}</code>
                    <el-tag size="small" effect="plain" class="param-type-tag">{{ param.dataSpec.type }}</el-tag>
                  </label>
                  <ServiceParamInput
                    :param="param"
                    :model-value="getServiceInput(svc.identifier, param.identifier)"
                    @update:model-value="(v: unknown) => setServiceInput(svc.identifier, param.identifier, v)"
                  />
                </div>
              </div>
            </div>

            <div v-else class="no-params">
              <Icon icon="mdi:information-outline" :width="14" style="margin-right: 4px" />
              无输入参数
            </div>

            <!-- Output params info -->
            <div v-if="svc.outputParams.length > 0" class="service-output-info">
              <div class="params-header">
                <Icon icon="mdi:export" :width="14" style="margin-right: 4px" />
                输出参数 ({{ svc.outputParams.length }})
              </div>
              <div class="output-params-list">
                <span v-for="op in svc.outputParams" :key="op.identifier" class="output-param-tag">
                  {{ op.name }} <code>{{ op.dataSpec.type }}</code>
                </span>
              </div>
            </div>

            <!-- Invoke button & result -->
            <div class="service-card__footer">
              <el-button
                type="primary"
                :loading="invokingService === svc.identifier"
                @click="invokeService(svc)"
              >
                <Icon icon="mdi:play" :width="16" style="margin-right: 4px" />
                调用服务
              </el-button>
              <div v-if="serviceResults[svc.identifier]" class="service-result">
                <div class="service-result__header">
                  <span :class="serviceResults[svc.identifier].success ? 'result-success' : 'result-error'">
                    <Icon
                      :icon="serviceResults[svc.identifier].success ? 'mdi:check-circle' : 'mdi:close-circle'"
                      :width="14"
                      style="margin-right: 4px; vertical-align: -2px"
                    />
                    {{ serviceResults[svc.identifier].success ? '调用成功' : '调用失败' }}
                  </span>
                  <span class="result-time">{{ serviceResults[svc.identifier].time }}</span>
                </div>
                <pre v-if="serviceResults[svc.identifier].data" class="result-json">{{ serviceResults[svc.identifier].data }}</pre>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { Icon } from '@iconify/vue'
import { ElMessage } from 'element-plus'
import { thingModelApi, deviceShadowApi, deviceCommandApi, deviceLogApi } from '@/api'
import { formatTime } from '@/utils/format'
import type {
  ThingModelProperty,
  ThingModelEvent,
  ThingModelService,
  DeviceShadow,
  DeviceLog,
  DataSpec,
} from '@/types'
import PropertyControl from './debug/PropertyControl.vue'
import ServiceParamInput from './debug/ServiceParamInput.vue'

const props = defineProps<{
  deviceId: string
  productKey: string
  deviceStatus: 'online' | 'offline' | 'inactive' | 'disabled'
}>()

const activeSection = ref('properties')
const autoRefresh = ref(false)
const refreshing = ref(false)
let refreshTimer: ReturnType<typeof setInterval> | null = null

// --- Property state ---
const loadingProps = ref(false)
const properties = ref<ThingModelProperty[]>([])
const shadow = ref<DeviceShadow | null>(null)
const shadowVersion = computed(() => shadow.value?.version ?? null)
const sendingProp = ref<string | null>(null)
const readingProp = ref<string | null>(null)
const controlValues = reactive<Record<string, unknown>>({})

// --- Event state ---
const loadingEvents = ref(false)
const tmEvents = ref<ThingModelEvent[]>([])
const eventLogs = ref<DeviceLog[]>([])
const selectedEvent = ref<string>('')

const selectedEventName = computed(() => {
  const evt = tmEvents.value.find(e => e.identifier === selectedEvent.value)
  return evt ? evt.name : '全部事件'
})

const filteredEventLogs = computed(() => {
  if (!selectedEvent.value) return eventLogs.value
  return eventLogs.value.filter(log => {
    try {
      const parsed = JSON.parse(log.content)
      return parsed.identifier === selectedEvent.value
    } catch {
      return log.content.includes(selectedEvent.value)
    }
  })
})

// --- Service state ---
const loadingServices = ref(false)
const tmServices = ref<ThingModelService[]>([])
const serviceInputs = reactive<Record<string, Record<string, unknown>>>({})
const invokingService = ref<string | null>(null)
const serviceResults = reactive<Record<string, { success: boolean; data?: string; time: string }>>({})

// ==================== Load Data ====================

async function loadProperties() {
  loadingProps.value = true
  try {
    const [propsData, shadowData] = await Promise.all([
      thingModelApi.getProperties(props.productKey),
      deviceShadowApi.getDeviceShadow(props.deviceId, props.productKey).catch(() => null),
    ])
    properties.value = propsData
    shadow.value = shadowData

    for (const p of propsData) {
      if (isWritable(p) && !(p.identifier in controlValues)) {
        controlValues[p.identifier] = getDefaultForSpec(p.dataSpec)
      }
    }
  } finally {
    loadingProps.value = false
  }
}

async function loadEventLogs() {
  loadingEvents.value = true
  try {
    const [eventsData, logsRes] = await Promise.all([
      thingModelApi.getEvents(props.productKey),
      deviceLogApi.getDeviceLogs({
        productKey: props.productKey,
        deviceId: props.deviceId,
        logType: 'event_report',
        page: 1,
        pageSize: 50,
      }),
    ])
    tmEvents.value = eventsData
    eventLogs.value = logsRes.list

    if (eventsData.length > 0 && !selectedEvent.value) {
      selectedEvent.value = eventsData[0].identifier
    }
  } finally {
    loadingEvents.value = false
  }
}

async function loadServices() {
  loadingServices.value = true
  try {
    tmServices.value = await thingModelApi.getServices(props.productKey)
    for (const svc of tmServices.value) {
      if (!serviceInputs[svc.identifier]) {
        serviceInputs[svc.identifier] = {}
        for (const p of svc.inputParams) {
          serviceInputs[svc.identifier][p.identifier] = getDefaultForSpec(p.dataSpec)
        }
      }
    }
  } finally {
    loadingServices.value = false
  }
}

async function refreshAll() {
  refreshing.value = true
  try {
    await Promise.all([loadProperties(), loadEventLogs(), loadServices()])
  } finally {
    refreshing.value = false
  }
}

// ==================== Property Actions ====================

function isWritable(prop: ThingModelProperty): boolean {
  return prop.accessMode === 'rw' || prop.accessMode === 'w'
}

function isReadable(prop: ThingModelProperty): boolean {
  return prop.accessMode === 'r' || prop.accessMode === 'rw'
}

function hasReported(prop: ThingModelProperty): boolean {
  return shadow.value?.reported?.[prop.identifier] !== undefined
}

function hasDesired(prop: ThingModelProperty): boolean {
  return shadow.value?.desired?.[prop.identifier] !== undefined
}

function formatReportedValue(prop: ThingModelProperty): string {
  if (!shadow.value?.reported || shadow.value.reported[prop.identifier] === undefined) {
    return '暂无数据'
  }
  const val = shadow.value.reported[prop.identifier]
  if (prop.dataSpec.type === 'bool') {
    const spec = prop.dataSpec as { trueLabel: string; falseLabel: string }
    return val ? spec.trueLabel || '开启' : spec.falseLabel || '关闭'
  }
  if (prop.dataSpec.type === 'enum') {
    const spec = prop.dataSpec as { values: Record<string, string> }
    return spec.values[String(val)] || String(val)
  }
  if (typeof val === 'object') return JSON.stringify(val)
  const unit = ('unit' in prop.dataSpec && prop.dataSpec.unit) ? ` ${prop.dataSpec.unit}` : ''
  return `${val}${unit}`
}

function formatDesiredValue(prop: ThingModelProperty): string {
  const val = shadow.value?.desired?.[prop.identifier]
  if (val === undefined) return ''
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

function getControlValue(prop: ThingModelProperty): unknown {
  return controlValues[prop.identifier]
}

function setControlValue(prop: ThingModelProperty, val: unknown) {
  controlValues[prop.identifier] = val
}

async function sendPropertyValue(prop: ThingModelProperty) {
  const val = controlValues[prop.identifier]
  sendingProp.value = prop.identifier
  try {
    const result = await deviceCommandApi.setProperties(props.deviceId, {
      productKey: props.productKey,
      params: { [prop.identifier]: val },
    })
    if (result.success) {
      ElMessage.success(`属性「${prop.name}」已下发到设备 (Topic: ${result.topic})`)
    } else {
      ElMessage.warning(`属性「${prop.name}」指令发送失败`)
    }
    const shadowData = await deviceShadowApi.getDeviceShadow(props.deviceId, props.productKey).catch(() => null)
    if (shadowData) shadow.value = shadowData
  } catch {
    ElMessage.error(`属性「${prop.name}」下发失败`)
  } finally {
    sendingProp.value = null
  }
}

async function readPropertyValue(prop: ThingModelProperty) {
  readingProp.value = prop.identifier
  try {
    const result = await deviceCommandApi.getProperties(props.deviceId, {
      productKey: props.productKey,
      params: [prop.identifier],
    })
    if (result.success) {
      ElMessage.success(`属性「${prop.name}」读取指令已下发，等待设备响应`)
    } else {
      ElMessage.warning(`属性「${prop.name}」读取指令发送失败`)
    }
    setTimeout(async () => {
      const shadowData = await deviceShadowApi.getDeviceShadow(props.deviceId, props.productKey).catch(() => null)
      if (shadowData) shadow.value = shadowData
    }, 1500)
  } catch {
    ElMessage.error(`属性「${prop.name}」读取失败`)
  } finally {
    readingProp.value = null
  }
}

// ==================== Event Helpers ====================

function eventTypeIcon(type: string) {
  const icons: Record<string, string> = {
    info: 'mdi:information-outline',
    alert: 'mdi:alert-outline',
    error: 'mdi:alert-circle-outline',
  }
  return icons[type] || 'mdi:bell-outline'
}

function eventTypeColor(type: string) {
  const colors: Record<string, string> = { info: '#00d4ff', alert: '#ffb800', error: '#ff4d6a' }
  return colors[type] || '#b0b8cc'
}

function eventTypeLabel(type: string) {
  const labels: Record<string, string> = { info: '信息', alert: '告警', error: '故障' }
  return labels[type] || type
}

function countEventLogs(identifier: string) {
  return eventLogs.value.filter(log => {
    try {
      return JSON.parse(log.content).identifier === identifier
    } catch {
      return log.content.includes(identifier)
    }
  }).length
}

function formatLogContent(content: string): string {
  try {
    return JSON.stringify(JSON.parse(content), null, 2)
  } catch {
    return content
  }
}

// ==================== Service Actions ====================

function getServiceInput(svcId: string, paramId: string): unknown {
  return serviceInputs[svcId]?.[paramId]
}

function setServiceInput(svcId: string, paramId: string, val: unknown) {
  if (!serviceInputs[svcId]) serviceInputs[svcId] = {}
  serviceInputs[svcId][paramId] = val
}

async function invokeService(svc: ThingModelService) {
  const inputs = serviceInputs[svc.identifier] || {}
  invokingService.value = svc.identifier
  try {
    const result = await deviceCommandApi.invokeService(props.deviceId, svc.identifier, {
      productKey: props.productKey,
      params: inputs,
    })
    serviceResults[svc.identifier] = {
      success: result.success,
      data: JSON.stringify({
        messageId: result.messageId,
        topic: result.topic,
        params: inputs,
      }, null, 2),
      time: new Date().toLocaleTimeString(),
    }
    if (result.success) {
      ElMessage.success(`服务「${svc.name}」调用指令已下发`)
    } else {
      ElMessage.warning(`服务「${svc.name}」指令发送失败`)
    }
  } catch {
    serviceResults[svc.identifier] = {
      success: false,
      data: '调用失败，请检查设备状态和参数',
      time: new Date().toLocaleTimeString(),
    }
    ElMessage.error(`服务「${svc.name}」调用失败`)
  } finally {
    invokingService.value = null
  }
}

// ==================== Helpers ====================

function getDefaultForSpec(spec: DataSpec): unknown {
  switch (spec.type) {
    case 'int': case 'float': case 'double': return spec.defaultValue ?? spec.min ?? 0
    case 'bool': return spec.defaultValue ?? false
    case 'enum': {
      if (spec.defaultValue !== undefined) return spec.defaultValue
      const keys = Object.keys(spec.values || {})
      return keys.length > 0 ? keys[0] : ''
    }
    case 'string': return spec.defaultValue ?? ''
    case 'date': return ''
    case 'struct': return {}
    case 'array': return []
    default: return null
  }
}

function accessModeLabel(mode: string) {
  const m: Record<string, string> = { r: '只读', rw: '读写', w: '只写' }
  return m[mode] || mode
}

function accessModeType(mode: string) {
  const t: Record<string, string> = { r: 'info', rw: 'success', w: 'warning' }
  return (t[mode] || 'info') as 'info' | 'success' | 'warning'
}

// ==================== Auto-refresh ====================

watch(autoRefresh, (val) => {
  if (val) {
    refreshTimer = setInterval(() => {
      if (activeSection.value === 'properties') loadProperties()
      else if (activeSection.value === 'events') loadEventLogs()
    }, 5000)
  } else {
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null }
  }
})

watch(activeSection, (tab) => {
  if (tab === 'events' && tmEvents.value.length === 0) loadEventLogs()
  if (tab === 'services' && tmServices.value.length === 0) loadServices()
})

onMounted(() => {
  loadProperties()
  loadEventLogs()
  loadServices()
})

onUnmounted(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.device-debug {
  padding: 4px 0;
}

// --- Header ---
.debug-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid $border-base;
  border-radius: $radius-sm;
  margin-bottom: 16px;

  &__left {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  &__right {
    display: flex;
    align-items: center;
  }
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: $text-placeholder;
  &.online {
    background: $success;
    box-shadow: 0 0 8px $success-glow;
    animation: pulse-dot 2s infinite;
  }
  &.offline { background: $text-secondary; }
  &.inactive { background: $text-placeholder; }
  &.disabled { background: $danger; }
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.status-text { font-size: 13px; color: $text-regular; font-weight: 500; }
.version-tag { margin-left: 4px; }

// --- Tabs ---
.debug-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 16px;
  }
}

.tab-badge {
  margin-left: 6px;
  :deep(.el-badge__content) { font-size: 10px; }
}

// --- Empty State ---
.empty-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  color: $text-secondary;

  &.small { min-height: 120px; }

  .empty-icon { color: $text-placeholder; margin-bottom: 12px; }
  p { font-size: 13px; margin: 0; }
}

// --- Property Grid ---
.property-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 12px;
}

.prop-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid $border-base;
  border-radius: $radius-sm;
  padding: 14px 16px;
  transition: border-color $transition-fast, box-shadow $transition-fast;

  &:hover { border-color: $border-light; }
  &--writable {
    border-left: 3px solid rgba(0, 212, 255, 0.4);
    &:hover { box-shadow: 0 0 12px $primary-glow; }
  }

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 10px;
  }

  &__title {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__badges {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__read {
    display: flex;
    justify-content: flex-end;
  }

  &__control {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    margin-top: 4px;
    padding-top: 10px;
    border-top: 1px dashed $border-base;
  }
}

.prop-name { font-size: 14px; font-weight: 600; color: $text-primary; }
.prop-id { font-size: 11px; color: $text-secondary; font-family: 'JetBrains Mono', monospace; }
.type-tag { font-family: 'JetBrains Mono', monospace; font-size: 11px; }

.prop-value-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 24px;
}

.prop-value-label { font-size: 12px; color: $text-secondary; display: flex; align-items: center; }

.prop-value {
  font-size: 16px;
  font-weight: 700;
  color: $success;
  font-family: 'JetBrains Mono', monospace;
  &--empty { color: $text-placeholder; font-size: 12px; font-weight: 400; }
}

.desired-row { opacity: 0.8; }
.desired-value { color: $primary; font-size: 13px; font-weight: 500; }

// --- Events ---
.events-section {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 16px;
  min-height: 300px;
}

.event-defs {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-right: 1px solid $border-base;
  padding-right: 12px;
}

.event-def-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: $radius-sm;
  cursor: pointer;
  transition: background $transition-fast;

  &:hover { background: rgba(255, 255, 255, 0.04); }
  &--active {
    background: $primary-glow;
    border: 1px solid rgba(0, 212, 255, 0.2);
  }
}

.event-def-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.event-def-name { font-size: 13px; font-weight: 500; color: $text-primary; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.event-def-type { font-size: 11px; color: $text-secondary; }

.event-timeline {
  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;

    h4 { margin: 0; font-size: 14px; color: $text-primary; }
  }
}

.timeline-list {
  max-height: 400px;
  overflow-y: auto;
  padding-right: 8px;
}

.timeline-item {
  display: flex;
  gap: 12px;
  padding-bottom: 16px;
  position: relative;

  &:not(:last-child)::after {
    content: '';
    position: absolute;
    left: 5px;
    top: 16px;
    bottom: 0;
    width: 1px;
    background: $border-light;
  }
}

.timeline-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 4px;
  background: $text-secondary;

  &--info { background: $primary; box-shadow: 0 0 6px $primary-glow; }
  &--warn { background: $warning; box-shadow: 0 0 6px $warning-glow; }
  &--error { background: $danger; box-shadow: 0 0 6px $danger-glow; }
}

.timeline-content { flex: 1; min-width: 0; }
.timeline-time { font-size: 12px; color: $text-secondary; margin-bottom: 4px; }
.timeline-json {
  background: $bg-deepest;
  padding: 10px 12px;
  border-radius: $radius-sm;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: $success;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 150px;
  overflow-y: auto;
}

// --- Services ---
.services-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.service-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid $border-base;
  border-radius: $radius-sm;
  padding: 16px;
  transition: border-color $transition-fast;
  &:hover { border-color: $border-light; }

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  &__title {
    display: flex;
    align-items: center;
  }

  &__footer {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px dashed $border-base;
  }
}

.service-name { font-size: 15px; font-weight: 600; color: $text-primary; display: block; }
.service-id { font-size: 11px; color: $text-secondary; font-family: 'JetBrains Mono', monospace; }
.service-desc { font-size: 12px; color: $text-secondary; margin: 0 0 10px; }

.service-params {
  margin-top: 8px;
}

.params-header {
  font-size: 12px;
  color: $text-secondary;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
}

.params-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-left: 4px;
}

.param-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.param-label {
  font-size: 12px;
  color: $text-regular;
  display: flex;
  align-items: center;
  gap: 6px;
}

.param-id {
  font-size: 10px;
  color: $text-placeholder;
  font-family: 'JetBrains Mono', monospace;
}

.param-type-tag {
  font-size: 10px;
  font-family: 'JetBrains Mono', monospace;
}

.no-params {
  font-size: 12px;
  color: $text-placeholder;
  display: flex;
  align-items: center;
  margin-top: 8px;
}

.service-output-info {
  margin-top: 10px;
}

.output-params-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.output-param-tag {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid $border-base;
  border-radius: 4px;
  padding: 3px 8px;
  font-size: 11px;
  color: $text-regular;

  code { color: $primary; margin-left: 4px; font-family: 'JetBrains Mono', monospace; font-size: 10px; }
}

.service-result {
  margin-top: 10px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid $border-base;
  border-radius: $radius-sm;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    font-size: 12px;
  }
}

.result-success { color: $success; }
.result-error { color: $danger; }
.result-time { color: $text-placeholder; font-size: 11px; }
.result-json {
  background: $bg-deepest;
  padding: 8px 10px;
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: $primary;
  margin: 0;
  white-space: pre-wrap;
  max-height: 120px;
  overflow-y: auto;
}
</style>
