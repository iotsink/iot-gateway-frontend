<template>
  <div class="apikey-view">
    <PageHeader title="API Key 管理" subtitle="管理第三方系统接入凭证">
      <el-button type="primary" @click="showCreate = true">
        <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
        创建 API Key
      </el-button>
    </PageHeader>

    <!-- Table -->
    <div class="glass-card table-card">
      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="name" label="名称" width="180" />
        <el-table-column prop="key" label="API Key" min-width="250">
          <template #default="{ row }">
            <code class="code-text">{{ maskApiKey(row.key) }}</code>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
        <el-table-column prop="isActive" label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.isActive ? 'success' : 'danger'" size="small" effect="dark">
              {{ row.isActive ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="expiresAt" label="过期时间" width="170">
          <template #default="{ row }">
            {{ row.expiresAt ? formatTime(row.expiresAt) : '永不过期' }}
          </template>
        </el-table-column>
        <el-table-column prop="lastUsedAt" label="最后使用" width="170">
          <template #default="{ row }">{{ formatTime(row.lastUsedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button v-if="!row.isActive" link type="success" @click="handleToggle(row, true)">启用</el-button>
            <el-button v-else link type="warning" @click="handleToggle(row, false)">禁用</el-button>
            <el-popconfirm title="确定永久删除此 API Key？" @confirm="handleDelete(row)">
              <template #reference><el-button link type="danger">删除</el-button></template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- Create Dialog -->
    <el-dialog v-model="showCreate" title="创建 API Key" width="480px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="如 第三方平台A" maxlength="100" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="用途描述" />
        </el-form-item>
        <el-form-item label="过期时间">
          <el-date-picker v-model="form.expiresAt" type="datetime" placeholder="留空则永不过期" value-format="YYYY-MM-DDTHH:mm:ss" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreate = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- Show Created Key Dialog -->
    <el-dialog v-model="showKeyResult" title="API Key 创建成功" width="520px" :close-on-click-modal="false">
      <el-alert type="warning" :closable="false" style="margin-bottom: 16px">
        请立即复制保存此 API Key，关闭后将无法再次查看完整 Key
      </el-alert>
      <div class="key-display">
        <code class="key-code">{{ createdKey }}</code>
        <el-button type="primary" @click="copyKey">
          <Icon icon="mdi:content-copy" :width="16" /> 复制
        </el-button>
      </div>
      <template #footer>
        <el-button type="primary" @click="showKeyResult = false">我已保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import PageHeader from '@/components/common/PageHeader.vue'
import { authApi } from '@/api'
import { formatTime, maskApiKey, copyToClipboard } from '@/utils/format'
import type { ApiKey, CreateApiKeyDto } from '@/types'

const loading = ref(false)
const creating = ref(false)
const list = ref<ApiKey[]>([])
const showCreate = ref(false)
const showKeyResult = ref(false)
const createdKey = ref('')
const formRef = ref<FormInstance>()

const form = reactive<CreateApiKeyDto>({
  name: '',
  description: '',
  expiresAt: undefined,
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
}

async function loadData() {
  loading.value = true
  try { list.value = await authApi.getApiKeys() } finally { loading.value = false }
}

async function handleCreate() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  creating.value = true
  try {
    const res = await authApi.createApiKey(form)
    createdKey.value = res.key
    showCreate.value = false
    showKeyResult.value = true
    Object.assign(form, { name: '', description: '', expiresAt: undefined })
    loadData()
  } finally { creating.value = false }
}

async function handleToggle(row: ApiKey, activate: boolean) {
  if (activate) {
    await authApi.activateApiKey(row.id)
    ElMessage.success('API Key 已启用')
  } else {
    await authApi.deactivateApiKey(row.id)
    ElMessage.success('API Key 已禁用')
  }
  loadData()
}

async function handleDelete(row: ApiKey) {
  await authApi.deleteApiKey(row.id)
  ElMessage.success('API Key 已删除')
  loadData()
}

async function copyKey() {
  await copyToClipboard(createdKey.value)
  ElMessage.success('已复制到剪贴板')
}

onMounted(loadData)
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.table-card { padding: 16px; }
.code-text { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $text-secondary; }

.key-display {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: $bg-deepest;
  border-radius: $radius-sm;
  border: 1px solid $border-glow;
}

.key-code {
  flex: 1;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: $success;
  word-break: break-all;
}
</style>
