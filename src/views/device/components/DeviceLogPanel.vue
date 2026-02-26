<template>
  <div class="device-log-panel">
    <div class="log-toolbar">
      <el-select v-model="logType" placeholder="日志类型" clearable size="small">
        <el-option v-for="(label, key) in LOG_TYPE_LABELS" :key="key" :label="label" :value="key" />
      </el-select>
      <el-button size="small" @click="loadData">刷新</el-button>
    </div>

    <el-table :data="logs" v-loading="loading" stripe size="small" max-height="400">
      <el-table-column prop="createdAt" label="时间" width="170">
        <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column prop="logType" label="类型" width="110">
        <template #default="{ row }">
          <el-tag size="small" :type="getLogTypeTag(row.logType)" effect="dark">{{ LOG_TYPE_LABELS[row.logType as DeviceLogType] }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="logLevel" label="级别" width="70">
        <template #default="{ row }">
          <el-tag size="small" :type="row.logLevel === 'error' ? 'danger' : row.logLevel === 'warn' ? 'warning' : 'info'" effect="plain">{{ row.logLevel }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="content" label="内容" min-width="250" show-overflow-tooltip />
    </el-table>

    <div class="pagination-wrap" v-if="total > pageSize">
      <el-pagination v-model:current-page="page" :page-size="pageSize" :total="total" layout="prev, pager, next" small background @change="loadData" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { deviceLogApi } from '@/api'
import { formatTime } from '@/utils/format'
import { LOG_TYPE_LABELS } from '@/types/device-log'
import type { DeviceLog, DeviceLogType } from '@/types'

const props = defineProps<{ productKey: string; deviceId: string }>()

const loading = ref(false)
const logs = ref<DeviceLog[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const logType = ref<string>('')

function getLogTypeTag(type: string): 'success' | 'danger' | 'warning' | 'info' {
  if (type.includes('success') || type === 'connected') return 'success'
  if (type.includes('failure') || type === 'acl_deny') return 'danger'
  if (type === 'disconnected') return 'warning'
  return 'info'
}

async function loadData() {
  loading.value = true
  try {
    const res = await deviceLogApi.getDeviceLogs({
      productKey: props.productKey,
      deviceId: props.deviceId,
      logType: logType.value as DeviceLogType || undefined,
      page: page.value,
      pageSize,
    })
    logs.value = res.list
    total.value = res.total
  } finally { loading.value = false }
}

watch(logType, () => { page.value = 1; loadData() })
onMounted(loadData)
</script>

<style lang="scss" scoped>
.log-toolbar { display: flex; gap: 8px; margin-bottom: 12px; }
.pagination-wrap { display: flex; justify-content: flex-end; padding-top: 8px; }
</style>
