<template>
  <div class="product-list">
    <PageHeader title="产品管理" subtitle="管理物联网产品及物模型定义">
      <el-button type="primary" @click="handleCreate">
        <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
        创建产品
      </el-button>
    </PageHeader>

    <!-- Search -->
    <div class="glass-card search-bar">
      <el-form inline>
        <el-form-item label="产品名称">
          <el-input v-model="query.productName" placeholder="搜索产品" clearable @clear="loadData" @keyup.enter="loadData" />
        </el-form-item>
        <el-form-item label="产品类型">
          <el-select v-model="query.productType" placeholder="全部" clearable>
            <el-option label="直连设备" value="device" />
            <el-option label="网关设备" value="gateway" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable>
            <el-option label="开发中" :value="0" />
            <el-option label="已发布" :value="1" />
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
        <Icon icon="mdi:package-variant-remove" :width="56" class="empty-icon" />
        <p>暂无产品数据</p>
      </div>
      <div v-else class="product-grid">
        <div
          v-for="item in list"
          :key="item.productKey"
          class="product-card glass-card"
          @click="router.push(`/products/${item.productKey}`)"
        >
          <!-- Card header -->
          <div class="product-card__header">
            <div class="product-card__icon" :class="item.productType === 'gateway' ? 'icon-gateway' : 'icon-device'">
              <Icon :icon="item.productType === 'gateway' ? 'mdi:router-wireless' : 'mdi:chip'" :width="28" />
            </div>
            <StatusTag :status="item.status" mode="product" />
          </div>

          <!-- Card body -->
          <div class="product-card__body">
            <h3 class="product-card__name">{{ item.productName }}</h3>
            <code class="product-card__key">{{ item.productKey }}</code>
          </div>

          <!-- Card meta -->
          <div class="product-card__meta">
            <div class="meta-item">
              <Icon icon="mdi:lan-connect" :width="14" />
              <span>{{ item.productType === 'gateway' ? '网关设备' : '直连设备' }}</span>
            </div>
            <div class="meta-item">
              <Icon icon="mdi:protocol" :width="14" />
              <span>{{ item.protocolType.toUpperCase() }}</span>
            </div>
            <div class="meta-item">
              <Icon icon="mdi:clock-outline" :width="14" />
              <span>{{ formatTime(item.createdAt) }}</span>
            </div>
          </div>

          <!-- Card actions -->
          <div class="product-card__actions" @click.stop>
            <el-button size="small" text type="primary" @click="router.push(`/products/${item.productKey}`)">
              <Icon icon="mdi:eye-outline" :width="14" style="margin-right: 3px" />详情
            </el-button>
            <el-button size="small" text type="primary" @click="handleEdit(item)">
              <Icon icon="mdi:pencil-outline" :width="14" style="margin-right: 3px" />编辑
            </el-button>
            <el-button v-if="item.status === 0" size="small" text type="success" @click="handlePublish(item)">
              <Icon icon="mdi:rocket-launch" :width="14" style="margin-right: 3px" />发布
            </el-button>
            <el-button v-if="item.status === 1" size="small" text type="warning" @click="handleUnpublish(item)">
              <Icon icon="mdi:undo-variant" :width="14" style="margin-right: 3px" />撤回
            </el-button>
            <el-popconfirm v-if="item.status === 0" title="确定删除该产品？" @confirm="handleDelete(item)">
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
        <el-table-column prop="productName" label="产品名称" min-width="160">
          <template #default="{ row }">
            <router-link :to="`/products/${row.productKey}`" class="link-primary">{{ row.productName }}</router-link>
          </template>
        </el-table-column>
        <el-table-column prop="productKey" label="ProductKey" min-width="180">
          <template #default="{ row }">
            <code class="code-text">{{ row.productKey }}</code>
          </template>
        </el-table-column>
        <el-table-column prop="productType" label="类型" width="100">
          <template #default="{ row }">
            {{ row.productType === 'gateway' ? '网关' : '设备' }}
          </template>
        </el-table-column>
        <el-table-column prop="protocolType" label="协议" width="80">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ row.protocolType.toUpperCase() }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <StatusTag :status="row.status" mode="product" />
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="170">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="router.push(`/products/${row.productKey}`)">详情</el-button>
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button v-if="row.status === 0" link type="success" @click="handlePublish(row)">
              <Icon icon="mdi:rocket-launch" :width="14" style="margin-right: 2px" />发布
            </el-button>
            <el-button v-if="row.status === 1" link type="warning" @click="handleUnpublish(row)">
              <Icon icon="mdi:undo-variant" :width="14" style="margin-right: 2px" />撤回
            </el-button>
            <el-popconfirm v-if="row.status === 0" title="确定删除该产品？" @confirm="handleDelete(row)">
              <template #reference>
                <el-button link type="danger">删除</el-button>
              </template>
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

    <ProductForm v-model:visible="showForm" :edit-data="editProduct" @saved="loadData" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHeader from '@/components/common/PageHeader.vue'
import StatusTag from '@/components/common/StatusTag.vue'
import ProductForm from './components/ProductForm.vue'
import { productApi } from '@/api'
import { formatTime } from '@/utils/format'
import type { Product, QueryProductDto } from '@/types'

const router = useRouter()
const loading = ref(false)
const list = ref<Product[]>([])
const total = ref(0)
const showForm = ref(false)
const editProduct = ref<Product | null>(null)
const viewMode = ref<'card' | 'table'>('card')

const query = reactive<QueryProductDto>({
  productName: '',
  productType: undefined,
  status: undefined,
  page: 1,
  pageSize: 20,
})

async function loadData() {
  loading.value = true
  try {
    const res = await productApi.getProducts(query)
    list.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function resetQuery() {
  Object.assign(query, { productName: '', productType: undefined, status: undefined, page: 1 })
  loadData()
}

function handleCreate() {
  editProduct.value = null
  showForm.value = true
}

function handleEdit(row: Product) {
  editProduct.value = row
  showForm.value = true
}

async function handlePublish(row: Product) {
  try {
    await ElMessageBox.confirm(
      `确定发布产品「${row.productName}」？发布后物模型将被锁定。`,
      '发布产品',
      { confirmButtonText: '确定发布', cancelButtonText: '取消', type: 'warning' },
    )
  } catch { return }
  await productApi.publishProduct(row.productKey)
  ElMessage.success('产品发布成功')
  loadData()
}

async function handleUnpublish(row: Product) {
  try {
    await ElMessageBox.confirm(
      `确定撤回产品「${row.productName}」的发布？撤回后物模型将可重新编辑。`,
      '撤回发布',
      { confirmButtonText: '确定撤回', cancelButtonText: '取消', type: 'warning' },
    )
  } catch { return }
  await productApi.unpublishProduct(row.productKey)
  ElMessage.success('产品已撤回发布')
  loadData()
}

async function handleDelete(row: Product) {
  await productApi.deleteProduct(row.productKey)
  ElMessage.success('产品删除成功')
  loadData()
}

onMounted(loadData)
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

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.product-card {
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
    color: #fff;

    &.icon-device {
      background: linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(0, 212, 255, 0.05));
      color: $primary;
    }
    &.icon-gateway {
      background: linear-gradient(135deg, rgba(168, 85, 247, 0.2), rgba(168, 85, 247, 0.05));
      color: #a855f7;
    }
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

  &__key {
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
