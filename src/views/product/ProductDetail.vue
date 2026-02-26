<template>
  <div class="product-detail" v-loading="loading">
    <PageHeader :title="product?.productName || '产品详情'" :subtitle="`ProductKey: ${productKey}`">
      <el-button @click="router.back()">
        <Icon icon="mdi:arrow-left" :width="16" style="margin-right: 4px" />
        返回
      </el-button>
      <el-button v-if="product?.status === 0" type="success" @click="handlePublish">发布产品</el-button>
    </PageHeader>

    <div class="glass-card detail-card" v-if="product">
      <el-tabs v-model="activeTab" class="detail-tabs">
        <el-tab-pane label="基本信息" name="info">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="产品名称">{{ product.productName }}</el-descriptions-item>
            <el-descriptions-item label="ProductKey">
              <code class="code-text">{{ product.productKey }}</code>
              <el-button link type="primary" size="small" @click="copyText(product.productKey)" style="margin-left: 6px">
                <Icon icon="mdi:content-copy" :width="14" />
              </el-button>
            </el-descriptions-item>
            <el-descriptions-item label="产品类型">{{ product.productType === 'gateway' ? '网关设备' : '直连设备' }}</el-descriptions-item>
            <el-descriptions-item label="接入协议">
              <el-tag size="small" effect="plain">{{ product.protocolType.toUpperCase() }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <StatusTag :status="product.status" mode="product" />
            </el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ formatTime(product.createdAt) }}</el-descriptions-item>
            <el-descriptions-item label="描述" :span="2">{{ product.description || '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <el-tab-pane name="properties">
          <template #label>
            <span class="tab-label">
              <Icon icon="mdi:format-list-bulleted" :width="16" />
              属性
              <el-badge v-if="tmCounts.properties > 0" :value="tmCounts.properties" type="primary" class="tab-badge" />
            </span>
          </template>
          <ThingModelProperties
            :product-key="productKey"
            :published="product.status === 1"
            @count-change="(n: number) => tmCounts.properties = n"
          />
        </el-tab-pane>

        <el-tab-pane name="events">
          <template #label>
            <span class="tab-label">
              <Icon icon="mdi:bell-alert-outline" :width="16" />
              事件
              <el-badge v-if="tmCounts.events > 0" :value="tmCounts.events" type="warning" class="tab-badge" />
            </span>
          </template>
          <ThingModelEvents
            :product-key="productKey"
            :published="product.status === 1"
            @count-change="(n: number) => tmCounts.events = n"
          />
        </el-tab-pane>

        <el-tab-pane name="services">
          <template #label>
            <span class="tab-label">
              <Icon icon="mdi:cog-transfer-outline" :width="16" />
              服务
              <el-badge v-if="tmCounts.services > 0" :value="tmCounts.services" type="info" class="tab-badge" />
            </span>
          </template>
          <ThingModelServices
            :product-key="productKey"
            :published="product.status === 1"
            @count-change="(n: number) => tmCounts.services = n"
          />
        </el-tab-pane>

        <el-tab-pane name="importExport">
          <template #label>
            <span class="tab-label">
              <Icon icon="mdi:swap-vertical" :width="16" />
              导入/导出
            </span>
          </template>
          <ThingModelImportExport :product-key="productKey" :published="product.status === 1" />
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { ElMessage } from 'element-plus'
import PageHeader from '@/components/common/PageHeader.vue'
import StatusTag from '@/components/common/StatusTag.vue'
import ThingModelProperties from './components/ThingModelProperties.vue'
import ThingModelEvents from './components/ThingModelEvents.vue'
import ThingModelServices from './components/ThingModelServices.vue'
import ThingModelImportExport from './components/ThingModelImportExport.vue'
import { productApi } from '@/api'
import { formatTime, copyToClipboard } from '@/utils/format'
import type { Product } from '@/types'

const route = useRoute()
const router = useRouter()
const productKey = route.params.productKey as string
const product = ref<Product | null>(null)
const loading = ref(false)
const activeTab = ref('info')
const tmCounts = reactive({ properties: 0, events: 0, services: 0 })

async function loadProduct() {
  loading.value = true
  try {
    product.value = await productApi.getProduct(productKey)
  } finally {
    loading.value = false
  }
}

async function handlePublish() {
  await productApi.publishProduct(productKey)
  ElMessage.success('产品发布成功')
  loadProduct()
}

async function copyText(text: string) {
  await copyToClipboard(text)
  ElMessage.success('已复制')
}

onMounted(loadProduct)
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.detail-card {
  padding: 20px;
  min-height: calc(100vh - 200px);
}

:deep(.el-tab-pane) {
  min-height: 300px;
}

.code-text {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: $text-secondary;
  background: rgba(255, 255, 255, 0.04);
  padding: 2px 6px;
  border-radius: 3px;
}

:deep(.el-descriptions) {
  --el-descriptions-item-bordered-label-background: rgba(255, 255, 255, 0.03);
}

.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tab-badge {
  :deep(.el-badge__content) {
    font-size: 10px;
    height: 16px;
    line-height: 16px;
    padding: 0 5px;
  }
}

.detail-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 20px;
  }
}
</style>
