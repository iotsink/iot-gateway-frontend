<template>
  <div class="device-log-view">
    <PageHeader title="设备日志" subtitle="查询全链路设备行为日志">
      <el-dropdown trigger="click" @command="handleCleanup">
        <el-button type="danger" plain>
          <Icon icon="mdi:delete-sweep" :width="16" style="margin-right: 4px" />
          清理日志
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="7">清理 7 天前日志</el-dropdown-item>
            <el-dropdown-item command="30">清理 30 天前日志</el-dropdown-item>
            <el-dropdown-item command="90">清理 90 天前日志</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </PageHeader>

    <!-- Filters -->
    <div class="glass-card search-bar">
      <el-form inline>
        <el-form-item label="ProductKey">
          <el-input v-model="query.productKey" placeholder="产品标识" clearable />
        </el-form-item>
        <el-form-item label="DeviceID">
          <el-input v-model="query.deviceId" placeholder="设备标识" clearable />
        </el-form-item>
        <el-form-item label="日志类型">
          <el-select v-model="query.logType" placeholder="全部" clearable>
            <el-option v-for="(label, key) in LOG_TYPE_LABELS" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="日志级别">
          <el-select v-model="query.logLevel" placeholder="全部" clearable>
            <el-option label="信息" value="info" />
            <el-option label="警告" value="warn" />
            <el-option label="错误" value="error" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            value-format="YYYY-MM-DDTHH:mm:ss"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- Table -->
    <div class="glass-card table-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="createdAt" label="时间" width="180">
          <template #default="{ row }">
            <span class="log-time">{{ formatTime(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="productKey" label="ProductKey" width="160">
          <template #default="{ row }"><code class="code-text">{{ row.productKey }}</code></template>
        </el-table-column>
        <el-table-column prop="deviceId" label="DeviceID" width="160">
          <template #default="{ row }"><code class="code-text">{{ row.deviceId }}</code></template>
        </el-table-column>
        <el-table-column prop="logType" label="类型" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getLogTypeColor(row.logType)" effect="dark">
              {{ LOG_TYPE_LABELS[row.logType as DeviceLogType] || row.logType }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="logLevel" label="级别" width="80">
          <template #default="{ row }">
            <span class="log-level" :class="`log-level--${row.logLevel}`">
              {{ LOG_LEVEL_LABELS[row.logLevel as DeviceLogLevel] || row.logLevel }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="content" label="内容" min-width="300" show-overflow-tooltip />
        <el-table-column prop="ipAddress" label="IP" width="130" />
      </el-table>
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @change="loadData"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHeader from '@/components/common/PageHeader.vue'
import { deviceLogApi } from '@/api'
import { formatTime } from '@/utils/format'
import { LOG_TYPE_LABELS, LOG_LEVEL_LABELS } from '@/types/device-log'
import type { DeviceLog, DeviceLogType, DeviceLogLevel, QueryDeviceLogDto } from '@/types'

const loading = ref(false)
const list = ref<DeviceLog[]>([])
const total = ref(0)
const timeRange = ref<[string, string] | null>(null)

const query = reactive<QueryDeviceLogDto>({
  productKey: '',
  deviceId: '',
  logType: undefined,
  logLevel: undefined,
  startTime: undefined,
  endTime: undefined,
  page: 1,
  pageSize: 20,
})

function getLogTypeColor(type: string): 'success' | 'danger' | 'warning' | 'info' {
  if (type.includes('success') || type === 'connected') return 'success'
  if (type.includes('failure') || type === 'acl_deny') return 'danger'
  if (type === 'disconnected') return 'warning'
  return 'info'
}

function handleSearch() {
  if (timeRange.value) {
    query.startTime = timeRange.value[0]
    query.endTime = timeRange.value[1]
  } else {
    query.startTime = undefined
    query.endTime = undefined
  }
  query.page = 1
  loadData()
}

function resetQuery() {
  Object.assign(query, { productKey: '', deviceId: '', logType: undefined, logLevel: undefined, startTime: undefined, endTime: undefined, page: 1 })
  timeRange.value = null
  loadData()
}

async function loadData() {
  loading.value = true
  try {
    const res = await deviceLogApi.getDeviceLogs(query)
    list.value = res.list
    total.value = res.total
  } finally { loading.value = false }
}

async function handleCleanup(days: string) {
  try {
    await ElMessageBox.confirm(`确定清理 ${days} 天前的日志数据？此操作不可恢复。`, '确认清理', { type: 'warning' })
    const res = await deviceLogApi.cleanupOldLogs(Number(days))
    ElMessage.success(`已清理 ${res.deleted} 条日志`)
    loadData()
  } catch { /* cancelled */ }
}

onMounted(loadData)
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.search-bar {
  padding: 16px 20px 0;
  margin-bottom: 16px;
  :deep(.el-form-item) { margin-bottom: 16px; }
}

.table-card { padding: 16px; }
.pagination-wrap { display: flex; justify-content: flex-end; padding-top: 16px; }
.code-text { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $text-secondary; }
.log-time { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $text-regular; }

.log-level {
  font-size: 12px; font-weight: 600;
  &--info { color: $primary; }
  &--warn { color: $warning; }
  &--error { color: $danger; }
}
</style>
