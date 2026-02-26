<template>
  <div class="tm-ie">
    <!-- Published warning banner -->
    <el-alert
      v-if="published"
      :title="editUnlocked ? '编辑模式已解锁 — 导入物模型可能影响已接入设备' : '该产品已发布，物模型导入已锁定'"
      :type="editUnlocked ? 'warning' : 'info'"
      show-icon
      :closable="false"
      class="tm-alert"
    >
      <template #default>
        <el-button v-if="!editUnlocked" type="warning" size="small" plain @click="unlockEdit">
          <Icon icon="mdi:lock-open-variant" :width="14" style="margin-right: 4px" />
          解锁编辑
        </el-button>
        <el-button v-else type="info" size="small" plain @click="editUnlocked = false">
          <Icon icon="mdi:lock" :width="14" style="margin-right: 4px" />
          锁定
        </el-button>
      </template>
    </el-alert>

    <div class="tm-ie__actions">
      <el-button type="primary" @click="handleExport" :loading="exporting">
        <Icon icon="mdi:download" :width="16" style="margin-right: 4px" />
        导出物模型
      </el-button>
      <el-button :disabled="isReadonly" type="success" @click="showImport = true">
        <Icon icon="mdi:upload" :width="16" style="margin-right: 4px" />
        导入物模型
      </el-button>
      <el-button v-if="exportJson" link type="primary" @click="downloadJson">
        <Icon icon="mdi:file-download-outline" :width="16" style="margin-right: 4px" />
        下载为文件
      </el-button>
    </div>

    <div v-if="exportJson" class="tm-ie__preview glass-card">
      <div class="tm-ie__preview-header">
        <span>
          <Icon icon="mdi:code-json" :width="18" style="margin-right: 6px; vertical-align: middle" />
          物模型 JSON
        </span>
        <el-button link type="primary" @click="copyJson">
          <Icon icon="mdi:content-copy" :width="14" style="margin-right: 4px" />
          复制
        </el-button>
      </div>
      <pre class="tm-ie__code">{{ exportJson }}</pre>
    </div>

    <div v-else class="tm-ie__empty">
      <Icon icon="mdi:code-json" :width="48" class="tm-ie__empty-icon" />
      <p>点击「导出物模型」查看当前物模型的 JSON 定义</p>
    </div>

    <!-- Import dialog -->
    <el-dialog v-model="showImport" title="导入物模型" width="720px" :close-on-click-modal="false" destroy-on-close>
      <el-alert type="warning" :closable="false" style="margin-bottom: 16px">
        <template #title>
          <Icon icon="mdi:alert-outline" :width="16" style="margin-right: 4px; vertical-align: middle" />
          导入将覆盖当前物模型中同名标识符的定义，请谨慎操作
        </template>
      </el-alert>
      <el-input
        v-model="importText"
        type="textarea"
        :rows="18"
        placeholder='请粘贴物模型 JSON，格式：
{
  "properties": [...],
  "events": [...],
  "services": [...]
}'
        class="import-textarea"
      />
      <div class="import-actions">
        <el-upload :auto-upload="false" :show-file-list="false" accept=".json" @change="handleFileUpload">
          <el-button link type="primary">
            <Icon icon="mdi:file-upload" :width="16" style="margin-right: 4px" />
            从 JSON 文件导入
          </el-button>
        </el-upload>
        <el-button v-if="importText" link type="info" @click="formatImportJson">
          <Icon icon="mdi:code-tags" :width="16" style="margin-right: 4px" />
          格式化
        </el-button>
      </div>
      <template #footer>
        <el-button @click="showImport = false">取消</el-button>
        <el-button type="primary" :loading="importing" @click="handleImport">
          <Icon icon="mdi:check" :width="16" style="margin-right: 4px" />
          确认导入
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { UploadFile } from 'element-plus'
import { thingModelApi } from '@/api'
import { copyToClipboard } from '@/utils/format'

const props = defineProps<{ productKey: string; published: boolean }>()

const editUnlocked = ref(false)
const isReadonly = computed(() => props.published && !editUnlocked.value)

const exporting = ref(false)
const importing = ref(false)
const showImport = ref(false)
const exportJson = ref('')
const importText = ref('')

async function unlockEdit() {
  try {
    await ElMessageBox.confirm(
      '该产品已发布，导入物模型可能影响已接入的设备。确定要解锁吗？',
      '解锁导入',
      { confirmButtonText: '确定解锁', cancelButtonText: '取消', type: 'warning' },
    )
    editUnlocked.value = true
  } catch { /* cancelled */ }
}

async function handleExport() {
  exporting.value = true
  try {
    const data = await thingModelApi.exportThingModel(props.productKey)
    exportJson.value = JSON.stringify(data, null, 2)
  } finally {
    exporting.value = false
  }
}

async function copyJson() {
  await copyToClipboard(exportJson.value)
  ElMessage.success('已复制到剪贴板')
}

function downloadJson() {
  const blob = new Blob([exportJson.value], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `thing-model-${props.productKey}.json`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('文件已下载')
}

function handleFileUpload(file: UploadFile) {
  const raw = file.raw
  if (!raw) return
  const reader = new FileReader()
  reader.onload = (e) => {
    importText.value = (e.target?.result as string) || ''
  }
  reader.readAsText(raw)
}

function formatImportJson() {
  try {
    const parsed = JSON.parse(importText.value)
    importText.value = JSON.stringify(parsed, null, 2)
  } catch {
    ElMessage.error('JSON 格式错误，无法格式化')
  }
}

async function handleImport() {
  if (!importText.value.trim()) {
    ElMessage.warning('请输入或上传 JSON 数据')
    return
  }
  let parsed
  try {
    parsed = JSON.parse(importText.value)
  } catch {
    ElMessage.error('JSON 格式错误，请检查')
    return
  }
  importing.value = true
  try {
    await thingModelApi.importThingModel(props.productKey, parsed)
    ElMessage.success('物模型导入成功')
    showImport.value = false
    importText.value = ''
    exportJson.value = ''
  } finally {
    importing.value = false
  }
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.tm-alert {
  margin-bottom: 16px;
  :deep(.el-alert__content) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
}

.tm-ie {
  &__actions {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 48px 0;
    &-icon { color: $text-placeholder; margin-bottom: 12px; }
    p { font-size: 13px; color: $text-secondary; margin: 0; }
  }

  &__preview {
    padding: 16px;
  }

  &__preview-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    font-weight: 600;
    color: $text-primary;
  }

  &__code {
    background: $bg-deepest;
    padding: 16px;
    border-radius: $radius-sm;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    color: $text-regular;
    overflow: auto;
    max-height: 500px;
    margin: 0;
    white-space: pre-wrap;
    word-break: break-all;
  }
}

.import-textarea {
  :deep(.el-textarea__inner) {
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    background: $bg-deepest;
    color: $text-regular;
  }
}

.import-actions {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-top: 10px;
}
</style>
