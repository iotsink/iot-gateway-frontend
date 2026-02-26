<template>
  <div class="dashboard">
    <PageHeader title="仪表盘" subtitle="IoT Gateway 系统概览" />

    <!-- Stats Cards -->
    <div class="dashboard__cards">
      <DataCard title="产品总数" :value="stats.products" icon="mdi:cube-outline" color="#00d4ff" subtitle="全部产品" />
      <DataCard title="设备总数" :value="stats.devices" icon="mdi:chip" color="#a855f7" subtitle="已注册设备" />
      <DataCard title="在线设备" :value="stats.online" icon="mdi:access-point" color="#00ff88" :subtitle="`在线率 ${onlineRate}%`" />
      <DataCard title="今日告警" :value="stats.alerts" icon="mdi:alert-circle-outline" color="#ff4d6a" subtitle="需要关注" />
    </div>

    <!-- Charts Row -->
    <div class="dashboard__charts">
      <div class="glass-card dashboard__chart-card">
        <h3 class="chart-title">设备状态分布</h3>
        <div ref="pieChartRef" class="chart-container" />
      </div>
      <div class="glass-card dashboard__chart-card dashboard__chart-card--wide">
        <h3 class="chart-title">最近 7 天消息趋势</h3>
        <div ref="lineChartRef" class="chart-container" />
      </div>
    </div>

    <!-- Bottom Row -->
    <div class="dashboard__bottom">
      <div class="glass-card dashboard__chart-card">
        <h3 class="chart-title">日志类型分布</h3>
        <div ref="barChartRef" class="chart-container" />
      </div>
      <div class="glass-card dashboard__alerts-card">
        <h3 class="chart-title">最近告警</h3>
        <div class="alerts-list">
          <div v-for="alert in recentAlerts" :key="alert.id" class="alert-item">
            <div class="alert-item__dot" :class="`alert-item__dot--${alert.level}`" />
            <div class="alert-item__content">
              <span class="alert-item__text">{{ alert.content }}</span>
              <span class="alert-item__time">{{ alert.time }}</span>
            </div>
            <el-tag :type="alert.level === 'error' ? 'danger' : 'warning'" size="small" effect="dark">
              {{ alert.level === 'error' ? '错误' : '告警' }}
            </el-tag>
          </div>
          <el-empty v-if="recentAlerts.length === 0" description="暂无告警" :image-size="60" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import PageHeader from '@/components/common/PageHeader.vue'
import DataCard from '@/components/common/DataCard.vue'
import { productApi, deviceApi, deviceLogApi } from '@/api'
import { formatRelativeTime } from '@/utils/format'

const pieChartRef = ref<HTMLDivElement>()
const lineChartRef = ref<HTMLDivElement>()
const barChartRef = ref<HTMLDivElement>()

let pieChart: echarts.ECharts | null = null
let lineChart: echarts.ECharts | null = null
let barChart: echarts.ECharts | null = null

const stats = reactive({ products: 0, devices: 0, online: 0, alerts: 0 })
const onlineRate = ref('0.0')

const recentAlerts = ref<{ id: string; content: string; time: string; level: string }[]>([])

async function loadData() {
  try {
    const [prodRes, devRes, logRes] = await Promise.allSettled([
      productApi.getProducts({ page: 1, pageSize: 1 }),
      deviceApi.getDevices({ page: 1, pageSize: 1 }),
      deviceLogApi.getDeviceLogs({ page: 1, pageSize: 10, logLevel: 'error' }),
    ])
    if (prodRes.status === 'fulfilled') stats.products = prodRes.value.total
    if (devRes.status === 'fulfilled') stats.devices = devRes.value.total
    if (logRes.status === 'fulfilled') {
      stats.alerts = logRes.value.total
      recentAlerts.value = logRes.value.list.slice(0, 6).map((l) => ({
        id: l.id,
        content: l.content,
        time: formatRelativeTime(l.createdAt),
        level: l.logLevel,
      }))
    }

    // Try to count online devices
    const onlineRes = await deviceApi.getDevices({ page: 1, pageSize: 1, status: 'online' }).catch(() => null)
    if (onlineRes) {
      stats.online = onlineRes.total
      onlineRate.value = stats.devices > 0 ? ((stats.online / stats.devices) * 100).toFixed(1) : '0.0'
    }
  } catch {
    // Use mock data if API is not available
    stats.products = 12
    stats.devices = 256
    stats.online = 189
    stats.alerts = 7
    onlineRate.value = '73.8'
    recentAlerts.value = [
      { id: '1', content: '温湿度传感器-031 高温告警 (当前 85.2°C)', time: '3分钟前', level: 'error' },
      { id: '2', content: '智能网关-007 连接异常断开', time: '15分钟前', level: 'warn' },
      { id: '3', content: '电表-112 ACL 授权拒绝', time: '1小时前', level: 'warn' },
      { id: '4', content: '烟感-045 认证失败 (密码错误)', time: '2小时前', level: 'error' },
      { id: '5', content: '水表-088 数据校验失败 (值超出范围)', time: '3小时前', level: 'warn' },
    ]
  }
}

function initCharts() {
  // Pie chart - device status
  if (pieChartRef.value) {
    pieChart = echarts.init(pieChartRef.value)
    pieChart.setOption({
      tooltip: { trigger: 'item', backgroundColor: '#1a1f4a', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#e8ecf4' } },
      legend: { bottom: 10, textStyle: { color: '#7a8299' }, itemWidth: 10, itemHeight: 10 },
      series: [
        {
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 6, borderColor: '#0a0e27', borderWidth: 2 },
          label: { show: false },
          data: [
            { value: stats.online || 189, name: '在线', itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00ff88' }, { offset: 1, color: '#00cc6a' }]) } },
            { value: Math.max(1, (stats.devices || 256) - (stats.online || 189) - 15 - 3), name: '离线', itemStyle: { color: '#4a5068' } },
            { value: 15, name: '未激活', itemStyle: { color: '#ffb800' } },
            { value: 3, name: '已禁用', itemStyle: { color: '#ff4d6a' } },
          ],
        },
      ],
    })
  }

  // Line chart - message trend
  if (lineChartRef.value) {
    lineChart = echarts.init(lineChartRef.value)
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    lineChart.setOption({
      tooltip: { trigger: 'axis', backgroundColor: '#1a1f4a', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#e8ecf4' } },
      legend: { top: 0, right: 0, textStyle: { color: '#7a8299' } },
      grid: { top: 40, right: 20, bottom: 30, left: 50 },
      xAxis: { type: 'category', data: days, axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } }, axisLabel: { color: '#7a8299' } },
      yAxis: { type: 'value', splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } }, axisLabel: { color: '#7a8299' } },
      series: [
        {
          name: '属性上报',
          type: 'line',
          smooth: true,
          data: [820, 932, 901, 1234, 1190, 630, 820],
          itemStyle: { color: '#00d4ff' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(0,212,255,0.3)' }, { offset: 1, color: 'rgba(0,212,255,0)' }]) },
        },
        {
          name: '事件上报',
          type: 'line',
          smooth: true,
          data: [120, 182, 191, 234, 290, 130, 110],
          itemStyle: { color: '#a855f7' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(168,85,247,0.2)' }, { offset: 1, color: 'rgba(168,85,247,0)' }]) },
        },
        {
          name: '服务调用',
          type: 'line',
          smooth: true,
          data: [50, 62, 71, 84, 90, 40, 55],
          itemStyle: { color: '#00ff88' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(0,255,136,0.15)' }, { offset: 1, color: 'rgba(0,255,136,0)' }]) },
        },
      ],
    })
  }

  // Bar chart - log type distribution
  if (barChartRef.value) {
    barChart = echarts.init(barChartRef.value)
    barChart.setOption({
      tooltip: { trigger: 'axis', backgroundColor: '#1a1f4a', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#e8ecf4' } },
      grid: { top: 20, right: 20, bottom: 40, left: 50 },
      xAxis: {
        type: 'category',
        data: ['认证成功', '认证失败', '设备上线', '设备离线', '属性上报', '事件上报', '服务调用', 'ACL拒绝'],
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } },
        axisLabel: { color: '#7a8299', rotate: 30, fontSize: 11 },
      },
      yAxis: { type: 'value', splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } }, axisLabel: { color: '#7a8299' } },
      series: [
        {
          type: 'bar',
          barWidth: 20,
          data: [
            { value: 520, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00ff88' }, { offset: 1, color: '#00cc6a80' }]) } },
            { value: 12, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#ff4d6a' }, { offset: 1, color: '#ff4d6a80' }]) } },
            { value: 420, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00d4ff' }, { offset: 1, color: '#00d4ff80' }]) } },
            { value: 380, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#4a5068' }, { offset: 1, color: '#4a506880' }]) } },
            { value: 3200, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00d4ff' }, { offset: 1, color: '#00d4ff80' }]) } },
            { value: 280, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#a855f7' }, { offset: 1, color: '#a855f780' }]) } },
            { value: 150, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#ffb800' }, { offset: 1, color: '#ffb80080' }]) } },
            { value: 8, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#ff4d6a' }, { offset: 1, color: '#ff4d6a80' }]) } },
          ],
          itemStyle: { borderRadius: [4, 4, 0, 0] },
        },
      ],
    })
  }
}

function handleResize() {
  pieChart?.resize()
  lineChart?.resize()
  barChart?.resize()
}

onMounted(async () => {
  await loadData()
  initCharts()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  pieChart?.dispose()
  lineChart?.dispose()
  barChart?.dispose()
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.dashboard {
  &__cards {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 20px;
  }

  &__charts {
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 16px;
    margin-bottom: 20px;
  }

  &__bottom {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 16px;
  }

  &__chart-card {
    padding: 20px;
    min-height: 320px;

    &--wide {
      min-height: 320px;
    }
  }

  &__alerts-card {
    padding: 20px;
    min-height: 320px;
    background: rgba(17, 22, 51, 0.8);
    backdrop-filter: blur(20px);
    border: 1px solid $border-light;
    border-radius: $radius-md;
  }
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
  color: $text-primary;
  margin: 0 0 16px;
}

.chart-container {
  width: 100%;
  height: calc(100% - 36px);
  min-height: 240px;
}

.alerts-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 260px;
  overflow-y: auto;
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: $radius-sm;
  background: rgba(255, 255, 255, 0.02);
  transition: background $transition-fast;

  &:hover {
    background: rgba(255, 255, 255, 0.04);
  }

  &__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
    &--error { background: $danger; box-shadow: 0 0 6px $danger; }
    &--warn { background: $warning; box-shadow: 0 0 6px $warning; }
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__text {
    display: block;
    font-size: 13px;
    color: $text-regular;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    display: block;
    font-size: 11px;
    color: $text-placeholder;
    margin-top: 2px;
  }
}

@media (max-width: 1200px) {
  .dashboard__cards { grid-template-columns: repeat(2, 1fr); }
  .dashboard__charts { grid-template-columns: 1fr; }
  .dashboard__bottom { grid-template-columns: 1fr; }
}
</style>
