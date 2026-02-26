<template>
  <div class="device-list">
    <PageHeader title="设备管理" subtitle="管理物联网设备接入与状态">
      <el-button type="primary" @click="handleCreate">
        <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
        注册设备
      </el-button>
    </PageHeader>

    <!-- Search -->
    <div class="glass-card search-bar">
      <el-form inline>
        <el-form-item label="设备名称">
          <el-input v-model="query.deviceName" placeholder="搜索设备" clearable @keyup.enter="loadData" />
        </el-form-item>
        <el-form-item label="所属产品">
          <el-select v-model="query.productKey" placeholder="全部" clearable filterable>
            <el-option v-for="p in products" :key="p.productKey" :label="p.productName" :value="p.productKey" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="在线" value="online" />
            <el-option label="离线" value="offline" />
            <el-option label="未激活" value="inactive" />
            <el-option label="已禁用" value="disabled" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadData">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- View mode toggle -->
      <div class="view-toggle">
        <el-tooltip content="卡片视图" placement="top">
          <el-button
            :type="viewMode === 'card' ? 'primary' : 'default'"
            size="small"
            circle
            @click="viewMode = 'card'"
          >
            <Icon icon="mdi:view-grid-outline" :width="16" />
          </el-button>
        </el-tooltip>
        <el-tooltip content="列表视图" placement="top">
          <el-button
            :type="viewMode === 'table' ? 'primary' : 'default'"
            size="small"
            circle
            @click="viewMode = 'table'"
          >
            <Icon icon="mdi:view-list-outline" :width="16" />
          </el-button>
        </el-tooltip>
      </div>
    </div>

    <!-- Card View -->
    <div v-if="viewMode === 'card'" v-loading="loading" class="card-view">
      <div v-if="list.length === 0 && !loading" class="empty-view">
        <Icon icon="mdi:devices" :width="56" class="empty-icon" />
        <p>暂无设备数据</p>
      </div>
      <div v-else class="device-grid">
        <div
          v-for="item in list"
          :key="item.id"
          class="device-card glass-card"
          @click="router.push(`/devices/${item.id}`)"
        >
          <!-- Card header -->
          <div class="device-card__header">
            <div class="device-card__icon" :class="`icon-${item.status}`">
              <Icon icon="mdi:developer-board" :width="26" />
            </div>
            <div class="device-card__status-wrap">
              <StatusTag :status="item.status" mode="device" :pulse="item.status === 'online'" />
            </div>
          </div>

          <!-- Card body -->
          <div class="device-card__body">
            <h3 class="device-card__name">{{ item.deviceName }}</h3>
            <code class="device-card__id">{{ item.deviceId }}</code>
          </div>

          <!-- Card meta -->
          <div class="device-card__meta">
            <div class="meta-item">
              <Icon icon="mdi:package-variant-closed" :width="14" />
              <span>{{ productNameMap[item.productKey] || item.productKey.slice(0, 12) + '...' }}</span>
            </div>
            <div v-if="item.ipAddress" class="meta-item">
              <Icon icon="mdi:ip-network-outline" :width="14" />
              <span>{{ item.ipAddress }}</span>
            </div>
            <div class="meta-item">
              <Icon icon="mdi:clock-outline" :width="14" />
              <span>{{ item.lastOnlineAt ? formatTime(item.lastOnlineAt) : '从未上线' }}</span>
            </div>
          </div>

          <!-- Card actions -->
          <div class="device-card__actions" @click.stop>
            <el-button size="small" text type="primary" @click="router.push(`/devices/${item.id}`)">
              <Icon icon="mdi:eye-outline" :width="14" style="margin-right: 3px" />详情
            </el-button>
            <el-button size="small" text type="primary" @click="handleEdit(item)">
              <Icon icon="mdi:pencil-outline" :width="14" style="margin-right: 3px" />编辑
            </el-button>
            <el-popconfirm title="确定删除该设备？" @confirm="handleDelete(item)">
              <template #reference>
                <el-button size="small" text type="danger">
                  <Icon icon="mdi:delete-outline" :width="14" style="margin-right: 3px" />删除
                </el-button>
              </template>
            </el-popconfirm>
          </div>
        </div>
      </div>
    </div>

    <!-- Table View -->
    <div v-else class="glass-card table-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="deviceName" label="设备名称" min-width="150">
          <template #default="{ row }">
            <router-link :to="`/devices/${row.id}`" class="link-primary">{{ row.deviceName }}</router-link>
          </template>
        </el-table-column>
        <el-table-column prop="deviceId" label="DeviceID" min-width="200">
          <template #default="{ row }"><code class="code-text">{{ row.deviceId }}</code></template>
        </el-table-column>
        <el-table-column prop="productKey" label="产品" width="140">
          <template #default="{ row }">
            {{ productNameMap[row.productKey] || row.productKey }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <StatusTag :status="row.status" mode="device" :pulse="row.status === 'online'" />
          </template>
        </el-table-column>
        <el-table-column prop="lastOnlineAt" label="最后在线" width="170">
          <template #default="{ row }">{{ formatTime(row.lastOnlineAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="router.push(`/devices/${row.id}`)">详情</el-button>
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-popconfirm title="确定删除该设备？" @confirm="handleDelete(row)">
              <template #reference><el-button link type="danger">删除</el-button></template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @change="loadData"
        />
      </div>
    </div>

    <!-- Card view pagination -->
    <div v-if="viewMode === 'card' && total > 0" class="glass-card pagination-card">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        :page-sizes="[12, 24, 48]"
        layout="total, sizes, prev, pager, next, jumper"
        background
        @change="loadData"
      />
    </div>

    <DeviceForm v-model:visible="showForm" :edit-data="editDevice" @saved="loadData" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { ElMessage } from 'element-plus'
import PageHeader from '@/components/common/PageHeader.vue'
import StatusTag from '@/components/common/StatusTag.vue'
import DeviceForm from './components/DeviceForm.vue'
import { deviceApi, productApi } from '@/api'
import { formatTime } from '@/utils/format'
import type { Device, Product, QueryDeviceDto } from '@/types'

const router = useRouter()
const loading = ref(false)
const list = ref<Device[]>([])
const total = ref(0)
const showForm = ref(false)
const editDevice = ref<Device | null>(null)
const products = ref<Product[]>([])
const viewMode = ref<'card' | 'table'>('card')

const query = reactive<QueryDeviceDto>({
  deviceName: '',
  productKey: undefined,
  status: undefined,
  page: 1,
  pageSize: 20,
})

const productNameMap = computed(() => {
  const map: Record<string, string> = {}
  products.value.forEach((p) => { map[p.productKey] = p.productName })
  return map
})

async function loadData() {
  loading.value = true
  try {
    const res = await deviceApi.getDevices(query)
    list.value = res.list
    total.value = res.total
  } finally { loading.value = false }
}

function resetQuery() {
  Object.assign(query, { deviceName: '', productKey: undefined, status: undefined, page: 1 })
  loadData()
}

function handleCreate() {
  editDevice.value = null
  showForm.value = true
}

function handleEdit(row: Device) {
  editDevice.value = row
  showForm.value = true
}

async function handleDelete(row: Device) {
  await deviceApi.deleteDevice(row.id)
  ElMessage.success('设备删除成功')
  loadData()
}

async function loadProducts() {
  try {
    const res = await productApi.getProducts({ page: 1, pageSize: 100 })
    products.value = res?.list || []
  } catch (e) {
    console.warn('加载产品列表失败', e)
    products.value = []
  }
}

onMounted(async () => {
  await loadProducts()
  loadData()
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.search-bar {
  padding: 16px 20px 0;
  margin-bottom: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;

  :deep(.el-form) { flex: 1; }
  :deep(.el-form-item) { margin-bottom: 16px; }
}

.view-toggle {
  display: flex;
  gap: 4px;
  margin-left: 12px;
  padding-top: 2px;
}

// ==================== Table View ====================
.table-card { padding: 16px; }
.pagination-wrap { display: flex; justify-content: flex-end; padding-top: 16px; }
.link-primary { color: $primary; font-weight: 500; &:hover { text-decoration: underline; } }
.code-text { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $text-secondary; background: rgba(255, 255, 255, 0.04); padding: 2px 6px; border-radius: 3px; }

// ==================== Card View ====================
.card-view {
  min-height: 200px;
}

.empty-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  color: $text-secondary;

  .empty-icon { color: $text-placeholder; margin-bottom: 12px; }
  p { font-size: 14px; margin: 0; }
}

.device-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.device-card {
  padding: 0;
  cursor: pointer;
  transition: transform $transition-fast, box-shadow $transition-fast, border-color $transition-fast;
  overflow: hidden;

  &:hover {
    transform: translateY(-2px);
    box-shadow: $shadow-glow-blue;
    border-color: $border-glow;
  }

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 16px 12px;
    border-bottom: 1px solid $border-base;
  }

  &__icon {
    width: 44px;
    height: 44px;
    border-radius: $radius-sm;
    display: flex;
    align-items: center;
    justify-content: center;

    &.icon-online {
      background: linear-gradient(135deg, rgba(0, 255, 136, 0.2), rgba(0, 255, 136, 0.05));
      color: $success;
    }
    &.icon-offline {
      background: linear-gradient(135deg, rgba(122, 130, 153, 0.2), rgba(122, 130, 153, 0.05));
      color: $text-secondary;
    }
    &.icon-inactive {
      background: linear-gradient(135deg, rgba(74, 80, 104, 0.2), rgba(74, 80, 104, 0.05));
      color: $text-placeholder;
    }
    &.icon-disabled {
      background: linear-gradient(135deg, rgba(255, 77, 106, 0.2), rgba(255, 77, 106, 0.05));
      color: $danger;
    }
  }

  &__status-wrap {
    display: flex;
    align-items: center;
  }

  &__body {
    padding: 14px 16px 10px;
  }

  &__name {
    font-size: 16px;
    font-weight: 600;
    color: $text-primary;
    margin: 0 0 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__id {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: $text-secondary;
    background: rgba(255, 255, 255, 0.04);
    padding: 2px 6px;
    border-radius: 3px;
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    padding: 8px 16px 12px;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 8px 12px;
    border-top: 1px solid $border-base;
    background: rgba(255, 255, 255, 0.01);
  }
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: $text-secondary;
}

.pagination-card {
  margin-top: 16px;
  padding: 12px 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
