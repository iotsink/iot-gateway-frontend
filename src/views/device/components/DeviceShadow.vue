<template>
  <div class="device-shadow" v-loading="loading">
    <div class="shadow-section">
      <div class="shadow-section__header">
        <h4>Reported (设备上报)</h4>
      </div>
      <pre class="shadow-json" v-if="shadow">{{ JSON.stringify(shadow.reported, null, 2) }}</pre>
      <el-empty v-else description="暂无影子数据" :image-size="50" />
    </div>

    <el-divider />

    <div class="shadow-section">
      <div class="shadow-section__header">
        <h4>Desired (期望值)</h4>
        <div>
          <el-button size="small" type="primary" @click="showEdit = true">设置期望值</el-button>
          <el-popconfirm title="确定清除所有期望值？" @confirm="handleClearDesired">
            <template #reference>
              <el-button size="small" type="danger">清除期望值</el-button>
            </template>
          </el-popconfirm>
        </div>
      </div>
      <pre class="shadow-json" v-if="shadow">{{ JSON.stringify(shadow.desired, null, 2) }}</pre>
    </div>

    <div v-if="shadow" class="shadow-meta">
      <span>Version: {{ shadow.version }}</span>
      <span>更新时间: {{ formatTime(shadow.updatedAt) }}</span>
    </div>

    <!-- Edit desired dialog -->
    <el-dialog v-model="showEdit" title="设置期望值" width="500px">
      <el-input
        v-model="desiredJson"
        type="textarea"
        :rows="10"
        placeholder='请输入 JSON 对象，如 { "reportRate": 30 }'
        class="json-input"
      />
      <template #footer>
        <el-button @click="showEdit = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSetDesired">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { deviceShadowApi } from '@/api'
import { formatTime } from '@/utils/format'
import type { DeviceShadow } from '@/types'

const props = defineProps<{ deviceId: string; productKey: string }>()

const loading = ref(false)
const saving = ref(false)
const shadow = ref<DeviceShadow | null>(null)
const showEdit = ref(false)
const desiredJson = ref('{}')

async function loadShadow() {
  loading.value = true
  try {
    shadow.value = await deviceShadowApi.getDeviceShadow(props.deviceId, props.productKey)
    desiredJson.value = JSON.stringify(shadow.value.desired || {}, null, 2)
  } catch { /* device may not have shadow yet */ }
  finally { loading.value = false }
}

async function handleSetDesired() {
  let parsed
  try { parsed = JSON.parse(desiredJson.value) } catch {
    ElMessage.error('JSON 格式错误')
    return
  }
  saving.value = true
  try {
    await deviceShadowApi.setDesired(props.deviceId, props.productKey, parsed)
    ElMessage.success('期望值设置成功')
    showEdit.value = false
    loadShadow()
  } finally { saving.value = false }
}

async function handleClearDesired() {
  await deviceShadowApi.clearDesired(props.deviceId, props.productKey)
  ElMessage.success('期望值已清除')
  loadShadow()
}

onMounted(loadShadow)
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;
.shadow-section {
  &__header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;
    h4 { margin: 0; font-size: 14px; color: $text-primary; }
  }
}
.shadow-json {
  background: $bg-deepest; padding: 16px; border-radius: $radius-sm;
  font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $success;
  overflow: auto; max-height: 300px; margin: 0; white-space: pre-wrap;
}
.shadow-meta { display: flex; gap: 24px; margin-top: 12px; font-size: 12px; color: $text-secondary; }
.json-input {
  :deep(.el-textarea__inner) { font-family: 'JetBrains Mono', monospace; font-size: 12px; background: $bg-deepest; color: $text-regular; }
}
</style>
