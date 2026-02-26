<template>
  <div class="data-stats">
    <!-- Summary cards -->
    <div class="stats-cards">
      <div class="stat-card stat-card--primary">
        <div class="stat-card__icon"><Icon icon="mdi:tune-vertical-variant" :width="28" /></div>
        <div class="stat-card__info">
          <span class="stat-card__value">{{ properties.length }}</span>
          <span class="stat-card__label">物模型属性</span>
        </div>
      </div>
      <div class="stat-card stat-card--success">
        <div class="stat-card__icon"><Icon icon="mdi:cloud-upload-outline" :width="28" /></div>
        <div class="stat-card__info">
          <span class="stat-card__value">{{ latestData.length }}</span>
          <span class="stat-card__label">已上报属性</span>
        </div>
      </div>
      <div class="stat-card stat-card--warning">
        <div class="stat-card__icon"><Icon icon="mdi:bell-ring-outline" :width="28" /></div>
        <div class="stat-card__info">
          <span class="stat-card__value">{{ eventCount }}</span>
          <span class="stat-card__label">事件记录</span>
        </div>
      </div>
      <div class="stat-card stat-card--info">
        <div class="stat-card__icon"><Icon icon="mdi:history" :width="28" /></div>
        <div class="stat-card__info">
          <span class="stat-card__value">{{ totalDataPoints }}</span>
          <span class="stat-card__label">数据总量</span>
        </div>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="stats-toolbar">
      <div class="toolbar-left">
        <el-select v-model="selectedPropId" placeholder="选择属性" clearable filterable style="width: 220px">
          <el-option v-for="p in properties" :key="p.identifier" :label="`${p.name} (${p.identifier})`" :value="p.identifier" />
        </el-select>
        <el-select v-model="dataTypeFilter" placeholder="数据类型" clearable style="width: 140px; margin-left: 8px">
          <el-option label="属性" value="property" />
          <el-option label="事件" value="event" />
          <el-option label="服务响应" value="service_reply" />
        </el-select>
      </div>
      <div class="toolbar-right">
        <el-radio-group v-model="timeRange" size="small" @change="onTimeRangeChange">
          <el-radio-button label="1h">1小时</el-radio-button>
          <el-radio-button label="6h">6小时</el-radio-button>
          <el-radio-button label="24h">24小时</el-radio-button>
          <el-radio-button label="7d">7天</el-radio-button>
          <el-radio-button label="30d">30天</el-radio-button>
        </el-radio-group>
        <el-button size="small" :loading="loading" @click="refreshAll">
          <Icon icon="mdi:refresh" :width="14" style="margin-right: 4px" />刷新
        </el-button>
      </div>
    </div>

    <!-- Realtime property dashboard -->
    <div class="section-title">
      <Icon icon="mdi:monitor-dashboard" :width="18" style="margin-right: 6px" />
      属性实时状态
    </div>
    <div v-if="properties.length === 0 && !loading" class="empty-section">
      <Icon icon="mdi:database-off-outline" :width="40" class="empty-icon" />
      <p>暂无物模型属性定义</p>
    </div>
    <div v-else class="realtime-grid">
      <div
        v-for="prop in properties"
        :key="prop.identifier"
        class="realtime-card"
        :class="{ 'realtime-card--active': selectedPropId === prop.identifier }"
        @click="selectProperty(prop.identifier)"
      >
        <div class="realtime-card__header">
          <span class="realtime-card__name">{{ prop.name }}</span>
          <el-tag size="small" effect="plain" class="type-tag">{{ prop.dataSpec.type }}</el-tag>
        </div>
        <div class="realtime-card__value" :class="{ 'has-data': getLatestValue(prop.identifier) !== undefined }">
          {{ formatLatestValue(prop) }}
        </div>
        <div v-if="getLatestValue(prop.identifier) !== undefined && isNumericProp(prop)" class="realtime-card__unit">
          {{ getUnit(prop) }}
        </div>
        <div class="realtime-card__time" v-if="getLatestTs(prop.identifier)">
          {{ formatTime(getLatestTs(prop.identifier)!) }}
        </div>
      </div>
    </div>

    <!-- Main aggregation chart -->
    <div v-if="selectedPropId && isSelectedNumeric" class="chart-section">
      <div class="section-title">
        <Icon icon="mdi:chart-timeline-variant" :width="18" style="margin-right: 6px" />
        {{ selectedPropName }} - 聚合趋势
        <el-tag size="small" effect="plain" style="margin-left: 8px">
          窗口: {{ intervalLabel }}
        </el-tag>
      </div>
      <div class="chart-container glass-card">
        <div v-if="loadingAggregate" v-loading="true" style="min-height: 360px" />
        <div v-else-if="aggregateData.length === 0" class="empty-section" style="min-height: 360px">
          <Icon icon="mdi:chart-line" :width="48" class="empty-icon" />
          <p>暂无聚合数据</p>
          <span class="empty-hint">设备上报属性后，数据将在此展示</span>
        </div>
        <v-chart v-else :option="mainChartOption" :autoresize="true" style="height: 360px; width: 100%" />
      </div>

      <!-- Aggregate stats row -->
      <div v-if="aggStats" class="numeric-stats">
        <div class="num-stat">
          <span class="num-stat__label">最小值</span>
          <span class="num-stat__value num-stat__value--min">{{ aggStats.min.toFixed(2) }}</span>
        </div>
        <div class="num-stat">
          <span class="num-stat__label">最大值</span>
          <span class="num-stat__value num-stat__value--max">{{ aggStats.max.toFixed(2) }}</span>
        </div>
        <div class="num-stat">
          <span class="num-stat__label">平均值</span>
          <span class="num-stat__value num-stat__value--avg">{{ aggStats.avg.toFixed(2) }}</span>
        </div>
        <div class="num-stat">
          <span class="num-stat__label">数据点</span>
          <span class="num-stat__value">{{ aggStats.count }}</span>
        </div>
      </div>
    </div>

    <!-- Non-numeric property: raw data table -->
    <div v-if="selectedPropId && !isSelectedNumeric" class="chart-section">
      <div class="section-title">
        <Icon icon="mdi:table-clock" :width="18" style="margin-right: 6px" />
        {{ selectedPropName }} - 历史记录
      </div>
      <div class="glass-card" style="padding: 16px">
        <el-table :data="historyList" v-loading="loadingHistory" stripe size="small" max-height="400">
          <el-table-column prop="ts" label="时间" width="180">
            <template #default="{ row }">{{ formatTime(row.ts) }}</template>
          </el-table-column>
          <el-table-column prop="value" label="值" min-width="200">
            <template #default="{ row }">
              <code class="value-code">{{ typeof row.value === 'object' ? JSON.stringify(row.value) : String(row.value) }}</code>
            </template>
          </el-table-column>
          <el-table-column prop="dataType" label="类型" width="100">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ dataTypeLabel(row.dataType) }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <!-- Activity distribution -->
    <div class="chart-section">
      <div class="section-title">
        <Icon icon="mdi:chart-donut" :width="18" style="margin-right: 6px" />
        数据类型分布
      </div>
      <div class="activity-row">
        <div class="chart-container glass-card activity-chart">
          <v-chart v-if="typePieData.length > 0" :option="typePieOption" :autoresize="true" style="height: 280px; width: 100%" />
          <div v-else class="empty-section" style="min-height: 280px">
            <Icon icon="mdi:chart-arc" :width="40" class="empty-icon" />
            <p>暂无数据</p>
          </div>
        </div>
        <div class="chart-container glass-card activity-chart">
          <v-chart v-if="timeBarData.length > 0" :option="timeBarOption" :autoresize="true" style="height: 280px; width: 100%" />
          <div v-else class="empty-section" style="min-height: 280px">
            <Icon icon="mdi:chart-bar" :width="40" class="empty-icon" />
            <p>暂无时间线数据</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent data table -->
    <div class="chart-section">
      <div class="section-title">
        <Icon icon="mdi:timeline-text-outline" :width="18" style="margin-right: 6px" />
        最近数据记录
      </div>
      <div class="glass-card" style="padding: 16px">
        <el-table :data="recentData" v-loading="loadingRecent" stripe size="small" max-height="360">
          <el-table-column prop="ts" label="时间" width="180">
            <template #default="{ row }">{{ formatTime(row.ts) }}</template>
          </el-table-column>
          <el-table-column prop="identifier" label="标识符" width="140">
            <template #default="{ row }"><code class="id-code">{{ row.identifier }}</code></template>
          </el-table-column>
          <el-table-column prop="dataType" label="类型" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="dataTypeTagType(row.dataType)" effect="plain">{{ dataTypeLabel(row.dataType) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="value" label="值" min-width="200">
            <template #default="{ row }">
              <code class="value-code">{{ typeof row.value === 'object' ? JSON.stringify(row.value) : String(row.value) }}</code>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart, PieChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import { thingModelApi, deviceDataApi } from '@/api'
import { formatTime } from '@/utils/format'
import type {
  ThingModelProperty,
  DeviceData,
  AggregateResultItem,
  DeviceDataType,
  DataSpec,
} from '@/types'

use([CanvasRenderer, LineChart, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent, DataZoomComponent])

const props = defineProps<{ deviceId: string; productKey: string }>()

const loading = ref(false)
const loadingAggregate = ref(false)
const loadingHistory = ref(false)
const loadingRecent = ref(false)

const properties = ref<ThingModelProperty[]>([])
const latestData = ref<DeviceData[]>([])
const aggregateData = ref<AggregateResultItem[]>([])
const historyList = ref<DeviceData[]>([])
const recentData = ref<DeviceData[]>([])

const propertyCount = ref(0)
const eventCount = ref(0)
const serviceReplyCount = ref(0)
const totalDataPoints = ref(0)

const selectedPropId = ref('')
const dataTypeFilter = ref<DeviceDataType | ''>('')
const timeRange = ref('24h')

// ==================== Time helpers ====================

const timeRangeMs: Record<string, number> = {
  '1h': 3600000, '6h': 21600000, '24h': 86400000, '7d': 604800000, '30d': 2592000000,
}

const autoInterval = computed<'1m' | '5m' | '15m' | '1h' | '1d'>(() => {
  switch (timeRange.value) {
    case '1h': return '1m'
    case '6h': return '5m'
    case '24h': return '15m'
    case '7d': return '1h'
    case '30d': return '1d'
    default: return '1h'
  }
})

const intervalLabel = computed(() => {
  const m: Record<string, string> = { '1m': '1分钟', '5m': '5分钟', '15m': '15分钟', '1h': '1小时', '1d': '1天' }
  return m[autoInterval.value] || autoInterval.value
})

function getTimeStart(): string {
  return new Date(Date.now() - (timeRangeMs[timeRange.value] || 86400000)).toISOString()
}

// ==================== Computed ====================

const selectedProp = computed(() => properties.value.find(p => p.identifier === selectedPropId.value))
const selectedPropName = computed(() => selectedProp.value?.name || '')
const isSelectedNumeric = computed(() => selectedProp.value ? isNumericProp(selectedProp.value) : false)

const typePieData = computed(() => {
  const items: { name: string; value: number }[] = []
  if (propertyCount.value > 0) items.push({ name: '属性数据', value: propertyCount.value })
  if (eventCount.value > 0) items.push({ name: '事件记录', value: eventCount.value })
  if (serviceReplyCount.value > 0) items.push({ name: '服务响应', value: serviceReplyCount.value })
  return items
})

const timeBarData = computed(() => {
  if (aggregateData.value.length === 0) {
    const buckets: Record<string, number> = {}
    recentData.value.forEach(d => {
      const date = new Date(d.ts)
      const key = timeRange.value.endsWith('d')
        ? `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}`
        : `${date.getHours().toString().padStart(2, '0')}:00`
      buckets[key] = (buckets[key] || 0) + 1
    })
    return Object.entries(buckets).sort((a, b) => a[0].localeCompare(b[0])).map(([time, count]) => ({ time, count }))
  }
  return aggregateData.value.map(a => ({
    time: formatBucket(a.bucket),
    count: a.count,
  }))
})

const aggStats = computed(() => {
  if (aggregateData.value.length === 0) return null
  const items = aggregateData.value.filter(a => a.avg !== null)
  if (items.length === 0) return null
  const mins = items.map(a => a.min!).filter(v => v !== null)
  const maxs = items.map(a => a.max!).filter(v => v !== null)
  const avgs = items.map(a => a.avg!).filter(v => v !== null)
  const counts = items.reduce((s, a) => s + a.count, 0)
  return {
    min: Math.min(...mins),
    max: Math.max(...maxs),
    avg: avgs.reduce((s, v) => s + v, 0) / avgs.length,
    count: counts,
  }
})

// ==================== Chart options ====================

const C = { primary: '#00d4ff', success: '#00ff88', warning: '#ffb800', danger: '#ff4d6a', info: '#a855f7', grid: 'rgba(255,255,255,0.04)', text: '#7a8299' }

const mainChartOption = computed(() => {
  const data = aggregateData.value
  if (data.length === 0) return {}

  const times = data.map(d => formatBucket(d.bucket))
  const avgArr = data.map(d => d.avg)
  const minArr = data.map(d => d.min)
  const maxArr = data.map(d => d.max)

  const unit = selectedProp.value ? getUnit(selectedProp.value) : ''

  return {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#111633', borderColor: '#1a1f4a',
      textStyle: { color: '#e8ecf4', fontSize: 12 },
      formatter: (params: Array<{ seriesName: string; value: number | null; marker: string; axisValue: string }>) => {
        let html = `<b>${params[0].axisValue}</b><br/>`
        params.forEach(p => {
          if (p.value !== null) html += `${p.marker} ${p.seriesName}: ${Number(p.value).toFixed(2)}${unit ? ' ' + unit : ''}<br/>`
        })
        return html
      },
    },
    legend: { data: ['平均值', '最小值', '最大值'], textStyle: { color: C.text, fontSize: 11 }, top: 0 },
    grid: { left: 60, right: 30, top: 36, bottom: 60 },
    xAxis: { type: 'category', data: times, axisLine: { lineStyle: { color: C.grid } }, axisLabel: { color: C.text, fontSize: 10, rotate: times.length > 24 ? 30 : 0 } },
    yAxis: { type: 'value', axisLine: { lineStyle: { color: C.grid } }, splitLine: { lineStyle: { color: C.grid } }, axisLabel: { color: C.text } },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 20, bottom: 10, borderColor: 'transparent', fillerColor: 'rgba(0,212,255,0.15)', handleStyle: { color: C.primary } }],
    series: [
      {
        name: '平均值', type: 'line', data: avgArr, smooth: true, symbol: 'circle', symbolSize: data.length > 50 ? 0 : 5, showSymbol: data.length <= 50,
        lineStyle: { color: C.primary, width: 2, shadowBlur: 8, shadowColor: 'rgba(0,212,255,0.3)' },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,212,255,0.25)' }, { offset: 1, color: 'rgba(0,212,255,0.01)' }] } },
        itemStyle: { color: C.primary },
      },
      {
        name: '最小值', type: 'line', data: minArr, smooth: true, symbol: 'none',
        lineStyle: { color: C.success, width: 1, type: 'dashed' }, itemStyle: { color: C.success },
      },
      {
        name: '最大值', type: 'line', data: maxArr, smooth: true, symbol: 'none',
        lineStyle: { color: C.danger, width: 1, type: 'dashed' }, itemStyle: { color: C.danger },
      },
    ],
  }
})

const typePieOption = computed(() => ({
  backgroundColor: 'transparent',
  tooltip: { trigger: 'item', backgroundColor: '#111633', borderColor: '#1a1f4a', textStyle: { color: '#e8ecf4' } },
  legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: C.text, fontSize: 11 } },
  series: [{
    type: 'pie', radius: ['45%', '70%'], center: ['40%', '50%'], avoidLabelOverlap: true,
    label: { show: false },
    emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold', color: '#e8ecf4' } },
    data: typePieData.value,
    itemStyle: { borderColor: '#0a0e27', borderWidth: 2 },
    color: [C.primary, C.warning, C.info, C.success, C.danger],
  }],
}))

const timeBarOption = computed(() => ({
  backgroundColor: 'transparent',
  tooltip: { trigger: 'axis', backgroundColor: '#111633', borderColor: '#1a1f4a', textStyle: { color: '#e8ecf4' } },
  grid: { left: 50, right: 20, top: 20, bottom: 30 },
  xAxis: { type: 'category', data: timeBarData.value.map(d => d.time), axisLine: { lineStyle: { color: C.grid } }, axisLabel: { color: C.text, fontSize: 10 } },
  yAxis: { type: 'value', axisLine: { lineStyle: { color: C.grid } }, splitLine: { lineStyle: { color: C.grid } }, axisLabel: { color: C.text } },
  series: [{
    type: 'bar', data: timeBarData.value.map(d => d.count), barWidth: '60%',
    itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,212,255,0.8)' }, { offset: 1, color: 'rgba(0,212,255,0.2)' }] }, borderRadius: [3, 3, 0, 0] },
  }],
}))

// ==================== Data Loading ====================

async function loadProperties() {
  properties.value = await thingModelApi.getProperties(props.productKey)
  if (properties.value.length > 0 && !selectedPropId.value) {
    const numeric = properties.value.find(p => isNumericProp(p))
    selectedPropId.value = numeric ? numeric.identifier : properties.value[0].identifier
  }
}

async function loadLatest() {
  latestData.value = await deviceDataApi.getLatest(props.productKey, props.deviceId)
}

async function loadAggregate() {
  if (!selectedPropId.value || !isSelectedNumeric.value) { aggregateData.value = []; return }
  loadingAggregate.value = true
  try {
    aggregateData.value = await deviceDataApi.getAggregate({
      productKey: props.productKey,
      deviceId: props.deviceId,
      identifier: selectedPropId.value,
      startTime: getTimeStart(),
      endTime: new Date().toISOString(),
      interval: autoInterval.value,
    })
  } finally { loadingAggregate.value = false }
}

async function loadHistory() {
  if (!selectedPropId.value || isSelectedNumeric.value) { historyList.value = []; return }
  loadingHistory.value = true
  try {
    const res = await deviceDataApi.getDeviceData({
      productKey: props.productKey,
      deviceId: props.deviceId,
      identifier: selectedPropId.value,
      startTime: getTimeStart(),
      page: 1,
      pageSize: 100,
    })
    historyList.value = res.list
  } finally { loadingHistory.value = false }
}

async function loadRecent() {
  loadingRecent.value = true
  try {
    const params: Parameters<typeof deviceDataApi.getDeviceData>[0] = {
      productKey: props.productKey,
      deviceId: props.deviceId,
      startTime: getTimeStart(),
      page: 1,
      pageSize: 50,
    }
    if (dataTypeFilter.value) params.dataType = dataTypeFilter.value as DeviceDataType
    const res = await deviceDataApi.getDeviceData(params)
    recentData.value = res.list
  } finally { loadingRecent.value = false }
}

async function loadDistribution() {
  const startTime = getTimeStart()
  const base = { productKey: props.productKey, deviceId: props.deviceId, startTime, page: 1 as const, pageSize: 1 as const }
  try {
    const [propRes, evtRes, svcRes, allRes] = await Promise.all([
      deviceDataApi.getDeviceData({ ...base, dataType: 'property' as DeviceDataType }),
      deviceDataApi.getDeviceData({ ...base, dataType: 'event' as DeviceDataType }),
      deviceDataApi.getDeviceData({ ...base, dataType: 'service_reply' as DeviceDataType }),
      deviceDataApi.getDeviceData({ ...base }),
    ])
    propertyCount.value = propRes.total
    eventCount.value = evtRes.total
    serviceReplyCount.value = svcRes.total
    totalDataPoints.value = allRes.total
  } catch {
    propertyCount.value = 0
    eventCount.value = 0
    serviceReplyCount.value = 0
    totalDataPoints.value = 0
  }
}

async function refreshAll() {
  loading.value = true
  try {
    await Promise.all([loadProperties(), loadLatest(), loadRecent(), loadDistribution()])
    await Promise.all([loadAggregate(), loadHistory()])
  } finally { loading.value = false }
}

function onTimeRangeChange() { refreshAll() }

function selectProperty(identifier: string) {
  selectedPropId.value = identifier
}

watch(selectedPropId, () => { loadAggregate(); loadHistory() })
watch(dataTypeFilter, () => loadRecent())
watch(() => [props.deviceId, props.productKey], () => refreshAll())

onMounted(refreshAll)

// ==================== Helpers ====================

function isNumericProp(prop: ThingModelProperty): boolean {
  return ['int', 'float', 'double'].includes(prop.dataSpec.type)
}

function getLatestValue(identifier: string): unknown {
  const d = latestData.value.find(d => d.identifier === identifier)
  return d?.value
}

function getLatestTs(identifier: string): string | undefined {
  return latestData.value.find(d => d.identifier === identifier)?.ts
}

function formatLatestValue(prop: ThingModelProperty): string {
  const val = getLatestValue(prop.identifier)
  if (val === undefined) return '--'
  if (prop.dataSpec.type === 'bool') {
    const spec = prop.dataSpec as { trueLabel?: string; falseLabel?: string }
    return val ? (spec.trueLabel || 'ON') : (spec.falseLabel || 'OFF')
  }
  if (prop.dataSpec.type === 'enum') {
    const spec = prop.dataSpec as { values: Record<string, string> }
    return spec.values[String(val)] || String(val)
  }
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}

function getUnit(prop: ThingModelProperty): string {
  const spec = prop.dataSpec as DataSpec & { unit?: string; unitName?: string }
  return spec.unitName || spec.unit || ''
}

function formatBucket(bucket: string): string {
  const d = new Date(bucket)
  if (autoInterval.value === '1d') return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}`
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}

function dataTypeLabel(type: string): string {
  const m: Record<string, string> = { property: '属性', event: '事件', service_reply: '服务响应' }
  return m[type] || type
}

function dataTypeTagType(type: string): 'primary' | 'warning' | 'info' {
  const m: Record<string, 'primary' | 'warning' | 'info'> = { property: 'primary', event: 'warning', service_reply: 'info' }
  return m[type] || 'info'
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.data-stats { padding: 4px 0; }

// ==================== Summary Cards ====================
.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.stat-card {
  display: flex; align-items: center; gap: 14px;
  padding: 16px 18px; border-radius: $radius-sm; border: 1px solid $border-base;
  background: rgba(255, 255, 255, 0.02);
  transition: border-color $transition-fast, box-shadow $transition-fast;
  &:hover { border-color: $border-light; }

  &__icon {
    width: 48px; height: 48px; border-radius: $radius-sm;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  &__info { display: flex; flex-direction: column; }
  &__value { font-size: 24px; font-weight: 700; font-family: 'JetBrains Mono', monospace; line-height: 1.2; }
  &__label { font-size: 12px; color: $text-secondary; margin-top: 2px; }

  &--primary {
    .stat-card__icon { background: linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,212,255,0.05)); color: $primary; }
    .stat-card__value { color: $primary; }
    &:hover { box-shadow: 0 0 16px $primary-glow; }
  }
  &--success {
    .stat-card__icon { background: linear-gradient(135deg, rgba(0,255,136,0.2), rgba(0,255,136,0.05)); color: $success; }
    .stat-card__value { color: $success; }
    &:hover { box-shadow: 0 0 16px $success-glow; }
  }
  &--warning {
    .stat-card__icon { background: linear-gradient(135deg, rgba(255,184,0,0.2), rgba(255,184,0,0.05)); color: $warning; }
    .stat-card__value { color: $warning; }
    &:hover { box-shadow: 0 0 16px $warning-glow; }
  }
  &--info {
    .stat-card__icon { background: linear-gradient(135deg, rgba(168,85,247,0.2), rgba(168,85,247,0.05)); color: $info; }
    .stat-card__value { color: $info; }
    &:hover { box-shadow: 0 0 16px $info-glow; }
  }
}

// ==================== Toolbar ====================
.stats-toolbar {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 20px; flex-wrap: wrap; gap: 10px;
}
.toolbar-left { display: flex; align-items: center; }
.toolbar-right { display: flex; align-items: center; gap: 10px; }

// ==================== Section Title ====================
.section-title {
  font-size: 15px; font-weight: 600; color: $text-primary;
  margin-bottom: 12px; display: flex; align-items: center;
}

// ==================== Realtime Grid ====================
.realtime-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px; margin-bottom: 24px;
}

.realtime-card {
  padding: 12px 14px; border-radius: $radius-sm; border: 1px solid $border-base;
  background: rgba(255, 255, 255, 0.02); cursor: pointer;
  transition: all $transition-fast;

  &:hover { border-color: $border-light; background: rgba(255, 255, 255, 0.03); }
  &--active {
    border-color: rgba(0, 212, 255, 0.4); background: $primary-glow;
    box-shadow: 0 0 12px $primary-glow;
  }

  &__header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  &__name { font-size: 12px; color: $text-secondary; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100px; }
  &__value {
    font-size: 22px; font-weight: 700; color: $text-placeholder; font-family: 'JetBrains Mono', monospace;
    line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    &.has-data { color: $success; }
  }
  &__unit { font-size: 11px; color: $text-secondary; margin-top: 2px; }
  &__time { font-size: 10px; color: $text-placeholder; margin-top: 4px; }
}

.type-tag { font-family: 'JetBrains Mono', monospace; font-size: 10px; }

// ==================== Charts ====================
.chart-section { margin-bottom: 24px; }
.chart-container { padding: 16px; border-radius: $radius-sm; }
.activity-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.activity-chart { min-height: 280px; }

// ==================== Numeric Stats ====================
.numeric-stats {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 12px;
}
.num-stat {
  text-align: center; padding: 10px 8px; border-radius: $radius-sm;
  border: 1px solid $border-base; background: rgba(255, 255, 255, 0.02);

  &__label { display: block; font-size: 11px; color: $text-secondary; margin-bottom: 4px; }
  &__value {
    font-size: 18px; font-weight: 700; font-family: 'JetBrains Mono', monospace; color: $text-primary;
    &--min { color: $primary; }
    &--max { color: $danger; }
    &--avg { color: $warning; }
  }
}

// ==================== Tables ====================
.value-code {
  font-family: 'JetBrains Mono', monospace; font-size: 11px; color: $success;
  background: rgba(0, 255, 136, 0.06); padding: 2px 6px; border-radius: 3px;
}
.id-code {
  font-family: 'JetBrains Mono', monospace; font-size: 11px; color: $text-secondary;
}

// ==================== Empty ====================
.empty-section {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 120px; color: $text-secondary;
  .empty-icon { color: $text-placeholder; margin-bottom: 8px; }
  p { font-size: 13px; margin: 0; }
}
.empty-hint { font-size: 11px; color: $text-placeholder; margin-top: 4px; }
</style>
