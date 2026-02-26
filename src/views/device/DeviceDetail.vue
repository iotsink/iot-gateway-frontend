<template>
  <div class="device-detail" v-loading="loading">
    <PageHeader :title="device?.deviceName || '设备详情'" :subtitle="device ? `DeviceID: ${device.deviceId}` : ''">
      <el-button @click="router.back()">
        <Icon icon="mdi:arrow-left" :width="16" style="margin-right: 4px" />
        返回
      </el-button>
    </PageHeader>

    <div class="glass-card detail-card" v-if="device">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="基本信息" name="info">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="设备名称">{{ device.deviceName }}</el-descriptions-item>
            <el-descriptions-item label="DeviceID"><code class="code-text">{{ device.deviceId }}</code></el-descriptions-item>
            <el-descriptions-item label="ProductKey"><code class="code-text">{{ device.productKey }}</code></el-descriptions-item>
            <el-descriptions-item label="设备类型">{{ device.deviceType }}</el-descriptions-item>
            <el-descriptions-item label="状态">
              <StatusTag :status="device.status" mode="device" :pulse="device.status === 'online'" />
            </el-descriptions-item>
            <el-descriptions-item label="IP 地址">{{ device.ipAddress || '-' }}</el-descriptions-item>
            <el-descriptions-item label="最后在线">{{ formatTime(device.lastOnlineAt) }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatTime(device.createdAt) }}</el-descriptions-item>
            <el-descriptions-item label="描述" :span="2">{{ device.description || '-' }}</el-descriptions-item>
          </el-descriptions>

          <el-divider />
          <DeviceCredential :device="device" />
        </el-tab-pane>

        <el-tab-pane name="debug">
          <template #label>
            <Icon icon="mdi:bug-play-outline" :width="15" style="margin-right: 4px; vertical-align: -2px" />
            设备调试
          </template>
          <DeviceDebug
            :device-id="device.deviceId"
            :product-key="device.productKey"
            :device-status="device.status"
          />
        </el-tab-pane>

        <el-tab-pane name="stats">
          <template #label>
            <Icon icon="mdi:chart-timeline-variant-shimmer" :width="15" style="margin-right: 4px; vertical-align: -2px" />
            数据统计
          </template>
          <DeviceDataStats
            :device-id="device.deviceId"
            :product-key="device.productKey"
          />
        </el-tab-pane>

        <el-tab-pane label="设备影子" name="shadow">
          <DeviceShadow :device-id="device.deviceId" :product-key="device.productKey" />
        </el-tab-pane>

        <el-tab-pane label="设备日志" name="logs">
          <DeviceLogPanel :product-key="device.productKey" :device-id="device.deviceId" />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import PageHeader from '@/components/common/PageHeader.vue'
import StatusTag from '@/components/common/StatusTag.vue'
import DeviceCredential from './components/DeviceCredential.vue'
import DeviceDebug from './components/DeviceDebug.vue'
import DeviceDataStats from './components/DeviceDataStats.vue'
import DeviceShadow from './components/DeviceShadow.vue'
import DeviceLogPanel from './components/DeviceLogPanel.vue'
import { deviceApi } from '@/api'
import { formatTime } from '@/utils/format'
import type { Device } from '@/types'

const route = useRoute()
const router = useRouter()
const deviceId = route.params.id as string
const device = ref<Device | null>(null)
const loading = ref(false)
const activeTab = ref('info')

async function loadDevice() {
  loading.value = true
  try { device.value = await deviceApi.getDevice(deviceId) } finally { loading.value = false }
}

onMounted(loadDevice)
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;
.detail-card { padding: 20px; min-height: calc(100vh - 180px); }
.code-text { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $text-secondary; background: rgba(255, 255, 255, 0.04); padding: 2px 6px; border-radius: 3px; }
:deep(.el-descriptions) { --el-descriptions-item-bordered-label-background: rgba(255, 255, 255, 0.03); }
</style>
