<template>
  <div class="tm-properties">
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
        <span class="tm-toolbar__count">共 <strong>{{ list.length }}</strong> 个属性</span>
      </div>
      <div class="tm-toolbar__right">
        <el-button :disabled="isReadonly" type="primary" @click="openDialog()">
          <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
          添加属性
        </el-button>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="!loading && list.length === 0" class="tm-empty">
      <Icon icon="mdi:format-list-bulleted" :width="48" class="tm-empty__icon" />
      <p class="tm-empty__title">暂无属性定义</p>
      <p class="tm-empty__desc">属性用于描述设备的运行状态，如温度、湿度、开关状态等</p>
      <el-button v-if="!isReadonly" type="primary" @click="openDialog()">
        <Icon icon="mdi:plus" :width="16" style="margin-right: 4px" />
        添加第一个属性
      </el-button>
    </div>

    <!-- Table -->
    <el-table v-else :data="list" v-loading="loading" stripe class="tm-table">
      <el-table-column prop="identifier" label="标识符" width="150">
        <template #default="{ row }">
          <code class="code-text">{{ row.identifier }}</code>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="属性名称" width="130" />
      <el-table-column label="数据类型" width="160">
        <template #default="{ row }">
          <div class="spec-summary">
            <el-tag size="small" effect="plain" class="spec-type-tag">{{ row.dataSpec.type }}</el-tag>
            <span class="spec-detail">{{ getSpecSummary(row.dataSpec) }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="accessMode" label="读写" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="row.accessMode === 'rw' ? 'success' : row.accessMode === 'w' ? 'warning' : 'info'" size="small" effect="dark">
            {{ ({ r: '只读', rw: '读写', w: '只写' } as Record<string, string>)[row.accessMode] || row.accessMode }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="required" label="必须" width="70" align="center">
        <template #default="{ row }">
          <Icon v-if="row.required" icon="mdi:check-circle" :width="18" style="color: #00ff88" />
          <Icon v-else icon="mdi:minus-circle-outline" :width="18" style="color: #4a5068" />
        </template>
      </el-table-column>
      <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
      <el-table-column label="操作" width="140" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" size="small" @click="openDialog(row)">
            <Icon icon="mdi:pencil" :width="14" style="margin-right: 2px" />
            {{ isReadonly ? '查看' : '编辑' }}
          </el-button>
          <el-popconfirm v-if="!isReadonly" title="确定删除该属性？" @confirm="handleDelete(row)">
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
      :title="isReadonly && editItem ? '查看属性' : editItem ? '编辑属性' : '添加属性'"
      width="640px"
      :close-on-click-modal="false"
      destroy-on-close
      class="tm-dialog"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px" :disabled="isReadonly && !!editItem">
        <el-form-item label="标识符" prop="identifier">
          <el-input v-model="form.identifier" :disabled="!!editItem" placeholder="英文标识符，如 temperature">
            <template #prefix><Icon icon="mdi:identifier" :width="16" /></template>
          </el-input>
          <div class="form-tip">唯一标识，仅支持英文字母、数字和下划线</div>
        </el-form-item>
        <el-form-item label="属性名称" prop="name">
          <el-input v-model="form.name" placeholder="如 温度、湿度">
            <template #prefix><Icon icon="mdi:tag-text-outline" :width="16" /></template>
          </el-input>
        </el-form-item>
        <el-form-item label="读写类型" prop="accessMode">
          <el-radio-group v-model="form.accessMode">
            <el-radio-button value="r">
              <Icon icon="mdi:eye-outline" :width="14" /> 只读 (r)
            </el-radio-button>
            <el-radio-button value="rw">
              <Icon icon="mdi:swap-horizontal" :width="14" /> 读写 (rw)
            </el-radio-button>
            <el-radio-button value="w">
              <Icon icon="mdi:pencil-outline" :width="14" /> 只写 (w)
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="是否必须">
          <el-switch v-model="form.required" active-text="必须" inactive-text="可选" />
        </el-form-item>

        <el-divider content-position="left">
          <Icon icon="mdi:database-cog-outline" :width="16" style="margin-right: 4px" />
          数据规格
        </el-divider>
        <DataSpecForm v-model="form.dataSpec" />

        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="属性描述（选填）" />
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
import DataSpecForm from './DataSpecForm.vue'
import { thingModelApi } from '@/api'
import type { ThingModelProperty, CreatePropertyDto, DataSpec } from '@/types'

const props = defineProps<{ productKey: string; published: boolean }>()
const emit = defineEmits<{ 'count-change': [n: number] }>()

const editUnlocked = ref(false)
const isReadonly = computed(() => props.published && !editUnlocked.value)

const loading = ref(false)
const saving = ref(false)
const list = ref<ThingModelProperty[]>([])
const dialogVisible = ref(false)
const editItem = ref<ThingModelProperty | null>(null)
const formRef = ref<FormInstance>()

const form = reactive<CreatePropertyDto>({
  identifier: '',
  name: '',
  accessMode: 'r',
  required: false,
  dataSpec: { type: 'int', min: 0, max: 100 } as DataSpec,
  description: '',
})

const rules: FormRules = {
  identifier: [
    { required: true, message: '请输入标识符', trigger: 'blur' },
    { pattern: /^[a-zA-Z_][a-zA-Z0-9_]*$/, message: '仅支持字母、数字和下划线', trigger: 'blur' },
  ],
  name: [{ required: true, message: '请输入属性名称', trigger: 'blur' }],
}

function getSpecSummary(spec: DataSpec): string {
  if (!spec) return ''
  switch (spec.type) {
    case 'int': case 'float': case 'double':
      return `[${spec.min}, ${spec.max}]${spec.unit ? ' ' + spec.unit : ''}`
    case 'bool':
      return `${spec.trueLabel}/${spec.falseLabel}`
    case 'enum':
      return `${Object.keys(spec.values).length} 项`
    case 'string':
      return `≤${spec.maxLength} 字符`
    case 'struct':
      return `${spec.fields.length} 个字段`
    case 'array':
      return `${spec.itemSpec.type}[≤${spec.maxSize}]`
    case 'date':
      return spec.format || '时间戳'
    default:
      return ''
  }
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
    list.value = await thingModelApi.getProperties(props.productKey)
    emit('count-change', list.value.length)
  } finally {
    loading.value = false
  }
}

function openDialog(item?: ThingModelProperty) {
  editItem.value = item || null
  if (item) {
    Object.assign(form, {
      identifier: item.identifier,
      name: item.name,
      accessMode: item.accessMode,
      required: item.required,
      dataSpec: JSON.parse(JSON.stringify(item.dataSpec)),
      description: item.description || '',
    })
  } else {
    Object.assign(form, {
      identifier: '', name: '', accessMode: 'r', required: false,
      dataSpec: { type: 'int', min: 0, max: 100 }, description: '',
    })
  }
  dialogVisible.value = true
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    if (editItem.value) {
      await thingModelApi.updateProperty(props.productKey, editItem.value.identifier, form)
      ElMessage.success('属性更新成功')
    } else {
      await thingModelApi.createProperty(props.productKey, form)
      ElMessage.success('属性添加成功')
    }
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

async function handleDelete(item: ThingModelProperty) {
  await thingModelApi.deleteProperty(props.productKey, item.identifier)
  ElMessage.success('属性删除成功')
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

.spec-summary {
  display: flex;
  align-items: center;
  gap: 6px;
}

.spec-type-tag {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
}

.spec-detail {
  font-size: 12px;
  color: $text-secondary;
}

.form-tip {
  font-size: 12px;
  color: $text-placeholder;
  margin-top: 4px;
}

.tm-dialog {
  :deep(.el-dialog__body) {
    max-height: 65vh;
    overflow-y: auto;
    padding-right: 20px;
  }
  :deep(.el-divider__text) {
    color: $text-secondary;
    font-size: 13px;
  }
}
</style>
