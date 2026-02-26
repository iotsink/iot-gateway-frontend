<template>
  <div class="tm-services">
    <!-- Published warning banner -->
    <el-alert
      v-if="published"
      :title="editUnlocked ? '编辑模式已解锁 — 修改已发布产品的物模型可能影响已接入设备' : '该产品已发布，物模型已锁定'"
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

    <!-- Toolbar -->
    <div class="tm-toolbar">
      <div class="tm-toolbar__left">
        <span class="tm-toolbar__count">共 <strong>{{ list.length }}</strong> 个服务</span>
      </div>
      <div class="tm-toolbar__right">
        <el-button :disabled="isReadonly" type="primary" @click="openDialog()">
          <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
          添加服务
        </el-button>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="!loading && list.length === 0" class="tm-empty">
      <Icon icon="mdi:cog-transfer-outline" :width="48" class="tm-empty__icon" />
      <p class="tm-empty__title">暂无服务定义</p>
      <p class="tm-empty__desc">服务用于定义设备可被调用的能力，如设置参数、执行指令等</p>
      <el-button v-if="!isReadonly" type="primary" @click="openDialog()">
        <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
        添加第一个服务
      </el-button>
    </div>

    <!-- Table -->
    <el-table v-else :data="list" v-loading="loading" stripe class="tm-table">
      <el-table-column prop="identifier" label="标识符" width="150">
        <template #default="{ row }"><code class="code-text">{{ row.identifier }}</code></template>
      </el-table-column>
      <el-table-column prop="name" label="服务名称" width="130" />
      <el-table-column prop="callType" label="调用方式" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.callType === 'sync' ? 'success' : 'info'" size="small" effect="dark">
            <Icon :icon="row.callType === 'sync' ? 'mdi:sync' : 'mdi:sync-off'" :width="14" style="margin-right: 3px" />
            {{ row.callType === 'sync' ? '同步' : '异步' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="输入参数" min-width="160">
        <template #default="{ row }">
          <template v-if="row.inputParams?.length">
            <el-tag v-for="p in row.inputParams" :key="p.identifier" size="small" effect="plain" class="param-tag">
              {{ p.name }}<span class="param-type">({{ p.dataSpec.type }})</span>
            </el-tag>
          </template>
          <span v-else class="text-muted">无</span>
        </template>
      </el-table-column>
      <el-table-column label="输出参数" min-width="160">
        <template #default="{ row }">
          <template v-if="row.outputParams?.length">
            <el-tag v-for="p in row.outputParams" :key="p.identifier" size="small" effect="plain" class="param-tag">
              {{ p.name }}<span class="param-type">({{ p.dataSpec.type }})</span>
            </el-tag>
          </template>
          <span v-else class="text-muted">无</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openDialog(row)">
            <Icon icon="mdi:pencil" :width="14" style="margin-right: 2px" />
            {{ isReadonly ? '查看' : '编辑' }}
          </el-button>
          <el-popconfirm v-if="!isReadonly" title="确定删除该服务？" @confirm="handleDelete(row)">
            <template #reference>
              <el-button link type="danger" size="small">
                <Icon icon="mdi:delete-outline" :width="14" style="margin-right: 2px" />
                删除
              </el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <!-- Dialog -->
    <el-dialog
      v-model="dialogVisible"
      :title="isReadonly && editItem ? '查看服务' : editItem ? '编辑服务' : '添加服务'"
      width="720px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px" :disabled="isReadonly && !!editItem">
        <el-form-item label="标识符" prop="identifier">
          <el-input v-model="form.identifier" :disabled="!!editItem" placeholder="如 setInterval">
            <template #prefix><Icon icon="mdi:identifier" :width="16" /></template>
          </el-input>
          <div class="form-tip">唯一标识，仅支持英文字母、数字和下划线</div>
        </el-form-item>
        <el-form-item label="服务名称" prop="name">
          <el-input v-model="form.name" placeholder="如 设置上报间隔">
            <template #prefix><Icon icon="mdi:tag-text-outline" :width="16" /></template>
          </el-input>
        </el-form-item>
        <el-form-item label="调用方式">
          <el-radio-group v-model="form.callType">
            <el-radio-button value="async">
              <Icon icon="mdi:sync-off" :width="14" /> 异步
            </el-radio-button>
            <el-radio-button value="sync">
              <Icon icon="mdi:sync" :width="14" /> 同步
            </el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-divider content-position="left">
          <Icon icon="mdi:arrow-down-bold-circle-outline" :width="16" style="margin-right: 4px" />
          输入参数
        </el-divider>
        <div class="params-section">
          <div v-if="form.inputParams.length" class="params-header">
            <span class="params-col">标识符</span>
            <span class="params-col">名称</span>
            <span class="params-col params-col--type">类型</span>
            <span class="params-col--check">必填</span>
            <span class="params-col--action"></span>
          </div>
          <div v-for="(param, idx) in form.inputParams" :key="'i' + idx" class="param-row">
            <el-input v-model="param.identifier" placeholder="标识符" />
            <el-input v-model="param.name" placeholder="名称" />
            <el-select v-model="(param.dataSpec as any).type" placeholder="类型">
              <el-option v-for="t in simpleTypes" :key="t.value" :label="t.label" :value="t.value" />
            </el-select>
            <el-checkbox v-model="param.required" />
            <el-button type="danger" link @click="form.inputParams.splice(idx, 1)">
              <Icon icon="mdi:close-circle" :width="18" />
            </el-button>
          </div>
          <el-button type="primary" link @click="addInputParam">
            <Icon icon="mdi:plus-circle-outline" :width="16" /> 添加输入参数
          </el-button>
          <div v-if="form.inputParams.length === 0" class="params-empty">
            暂无输入参数
          </div>
        </div>

        <el-divider content-position="left">
          <Icon icon="mdi:arrow-up-bold-circle-outline" :width="16" style="margin-right: 4px" />
          输出参数
        </el-divider>
        <div class="params-section">
          <div v-if="form.outputParams.length" class="params-header">
            <span class="params-col">标识符</span>
            <span class="params-col">名称</span>
            <span class="params-col params-col--type">类型</span>
            <span class="params-col--action" style="margin-left: 32px"></span>
          </div>
          <div v-for="(param, idx) in form.outputParams" :key="'o' + idx" class="param-row">
            <el-input v-model="param.identifier" placeholder="标识符" />
            <el-input v-model="param.name" placeholder="名称" />
            <el-select v-model="(param.dataSpec as any).type" placeholder="类型">
              <el-option v-for="t in simpleTypes" :key="t.value" :label="t.label" :value="t.value" />
            </el-select>
            <el-button type="danger" link @click="form.outputParams.splice(idx, 1)" style="margin-left: 32px">
              <Icon icon="mdi:close-circle" :width="18" />
            </el-button>
          </div>
          <el-button type="primary" link @click="addOutputParam">
            <Icon icon="mdi:plus-circle-outline" :width="16" /> 添加输出参数
          </el-button>
          <div v-if="form.outputParams.length === 0" class="params-empty">
            暂无输出参数
          </div>
        </div>

        <el-form-item label="描述" style="margin-top: 16px">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="服务描述（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ isReadonly && editItem ? '关闭' : '取消' }}</el-button>
        <el-button v-if="!(isReadonly && editItem)" type="primary" :loading="saving" @click="handleSave">
          <Icon icon="mdi:content-save" :width="16" style="margin-right: 4px" />
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { Icon } from '@iconify/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { thingModelApi } from '@/api'
import { DATA_SPEC_TYPES } from '@/types/thing-model'
import type { ThingModelService, CreateServiceDto, ServiceParam } from '@/types'

const props = defineProps<{ productKey: string; published: boolean }>()
const emit = defineEmits<{ 'count-change': [n: number] }>()

const editUnlocked = ref(false)
const isReadonly = computed(() => props.published && !editUnlocked.value)
const simpleTypes = DATA_SPEC_TYPES.filter((t) => !['struct', 'array'].includes(t.value))

const loading = ref(false)
const saving = ref(false)
const list = ref<ThingModelService[]>([])
const dialogVisible = ref(false)
const editItem = ref<ThingModelService | null>(null)
const formRef = ref<FormInstance>()

const form = reactive<CreateServiceDto>({
  identifier: '', name: '', callType: 'async', inputParams: [], outputParams: [], description: '',
})

const rules: FormRules = {
  identifier: [
    { required: true, message: '请输入标识符', trigger: 'blur' },
    { pattern: /^[a-zA-Z_][a-zA-Z0-9_]*$/, message: '仅支持字母、数字和下划线', trigger: 'blur' },
  ],
  name: [{ required: true, message: '请输入服务名称', trigger: 'blur' }],
}

async function unlockEdit() {
  try {
    await ElMessageBox.confirm(
      '该产品已发布，修改物模型可能影响已接入的设备。确定要解锁编辑吗？',
      '解锁物模型编辑',
      { confirmButtonText: '确定解锁', cancelButtonText: '取消', type: 'warning' },
    )
    editUnlocked.value = true
  } catch { /* cancelled */ }
}

async function loadData() {
  loading.value = true
  try {
    list.value = await thingModelApi.getServices(props.productKey)
    emit('count-change', list.value.length)
  } finally {
    loading.value = false
  }
}

function newParam(): ServiceParam {
  return { identifier: '', name: '', dataSpec: { type: 'int', min: 0, max: 100 }, required: false }
}

function openDialog(item?: ThingModelService) {
  editItem.value = item || null
  if (item) {
    Object.assign(form, {
      identifier: item.identifier, name: item.name, callType: item.callType,
      inputParams: item.inputParams.map((p) => ({ ...p, dataSpec: { ...p.dataSpec } })),
      outputParams: item.outputParams.map((p) => ({ ...p, dataSpec: { ...p.dataSpec } })),
      description: item.description || '',
    })
  } else {
    Object.assign(form, { identifier: '', name: '', callType: 'async', inputParams: [], outputParams: [], description: '' })
  }
  dialogVisible.value = true
}

function addInputParam() { form.inputParams.push(newParam()) }
function addOutputParam() { form.outputParams.push(newParam()) }

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    if (editItem.value) {
      await thingModelApi.updateService(props.productKey, editItem.value.identifier, form)
      ElMessage.success('服务更新成功')
    } else {
      await thingModelApi.createService(props.productKey, form)
      ElMessage.success('服务添加成功')
    }
    dialogVisible.value = false
    loadData()
  } finally { saving.value = false }
}

async function handleDelete(item: ThingModelService) {
  await thingModelApi.deleteService(props.productKey, item.identifier)
  ElMessage.success('服务删除成功')
  loadData()
}

onMounted(loadData)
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

.tm-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  &__count {
    font-size: 13px;
    color: $text-secondary;
    strong { color: $text-primary; }
  }
}

.tm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48px 0;
  &__icon { color: $text-placeholder; margin-bottom: 12px; }
  &__title { font-size: 15px; color: $text-regular; margin: 0 0 6px; }
  &__desc { font-size: 13px; color: $text-secondary; margin: 0 0 20px; }
}

.code-text {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: $primary;
}

.param-tag { margin: 2px 4px 2px 0; }
.param-type { font-size: 11px; color: $text-secondary; margin-left: 2px; }
.text-muted { color: $text-placeholder; font-size: 12px; }

.form-tip {
  font-size: 12px;
  color: $text-placeholder;
  margin-top: 4px;
}

.params-section {
  padding: 0 0 0 90px;
}

.params-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid $border-base;
}

.params-col {
  font-size: 12px;
  color: $text-secondary;
  width: 140px;
  &--type { width: 130px; }
  &--check { width: 32px; font-size: 12px; color: $text-secondary; }
  &--action { width: 30px; }
}

.param-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  .el-input { width: 140px; }
  .el-select { width: 130px; }
}

.params-empty {
  font-size: 12px;
  color: $text-placeholder;
  text-align: center;
  padding: 12px 0;
}

:deep(.el-dialog__body) {
  max-height: 65vh;
  overflow-y: auto;
  padding-right: 20px;
}
</style>
