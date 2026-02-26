<template>
  <div class="dataspec-form">
    <el-form-item label="数据类型" required>
      <el-select v-model="specType" placeholder="请选择数据类型" @change="handleTypeChange" class="type-select">
        <el-option v-for="t in DATA_SPEC_TYPES" :key="t.value" :label="t.label" :value="t.value">
          <div class="type-option">
            <Icon :icon="typeIcons[t.value] || 'mdi:code-braces'" :width="16" class="type-option__icon" />
            <span>{{ t.label }}</span>
          </div>
        </el-option>
      </el-select>
    </el-form-item>

    <!-- int / float / double -->
    <template v-if="specType === 'int' || specType === 'float' || specType === 'double'">
      <div class="spec-row">
        <el-form-item label="最小值" required class="spec-row__item">
          <el-input-number v-model="numSpec.min" :precision="specType === 'int' ? 0 : 4" controls-position="right" />
        </el-form-item>
        <el-form-item label="最大值" required class="spec-row__item">
          <el-input-number v-model="numSpec.max" :precision="specType === 'int' ? 0 : 4" controls-position="right" />
        </el-form-item>
      </div>
      <div class="spec-row">
        <el-form-item label="步长" class="spec-row__item">
          <el-input-number v-model="numSpec.step" :min="0" controls-position="right" placeholder="1" />
        </el-form-item>
        <el-form-item v-if="specType !== 'int'" label="精度" class="spec-row__item">
          <el-input-number v-model="numSpec.precision" :min="0" :max="10" controls-position="right" />
        </el-form-item>
      </div>
      <div class="spec-row">
        <el-form-item label="单位" class="spec-row__item">
          <el-input v-model="numSpec.unit" placeholder="如 °C, %RH, V" />
        </el-form-item>
        <el-form-item label="单位名称" class="spec-row__item">
          <el-input v-model="numSpec.unitName" placeholder="如 摄氏度" />
        </el-form-item>
      </div>
    </template>

    <!-- bool -->
    <template v-else-if="specType === 'bool'">
      <div class="spec-row">
        <el-form-item label="true 文案" required class="spec-row__item">
          <el-input v-model="boolSpec.trueLabel" placeholder="如 开启、运行">
            <template #prefix><span style="color: #00ff88; font-weight: 600">T</span></template>
          </el-input>
        </el-form-item>
        <el-form-item label="false 文案" required class="spec-row__item">
          <el-input v-model="boolSpec.falseLabel" placeholder="如 关闭、停止">
            <template #prefix><span style="color: #ff4d6a; font-weight: 600">F</span></template>
          </el-input>
        </el-form-item>
      </div>
    </template>

    <!-- enum -->
    <template v-else-if="specType === 'enum'">
      <el-form-item label="枚举值" required>
        <div class="enum-editor">
          <div class="enum-header">
            <span class="enum-header__col">键</span>
            <span class="enum-header__col enum-header__col--wide">描述</span>
            <span class="enum-header__col enum-header__col--action"></span>
          </div>
          <div v-for="(item, idx) in enumItems" :key="item.uid" class="enum-row">
            <el-input v-model="item.key" placeholder="0" class="enum-key" />
            <el-input v-model="item.value" placeholder="自动模式" class="enum-val" />
            <el-button type="danger" link @click="removeEnumItem(idx)" class="enum-del">
              <Icon icon="mdi:close-circle" :width="18" />
            </el-button>
          </div>
          <el-button type="primary" link @click="addEnumItem" class="enum-add-btn">
            <Icon icon="mdi:plus-circle-outline" :width="16" /> 添加枚举项
          </el-button>
        </div>
      </el-form-item>
    </template>

    <!-- string -->
    <template v-else-if="specType === 'string'">
      <el-form-item label="最大长度" required>
        <el-input-number v-model="strSpec.maxLength" :min="1" :max="65535" controls-position="right" />
        <span class="form-unit">字符</span>
      </el-form-item>
    </template>

    <!-- date -->
    <template v-else-if="specType === 'date'">
      <el-form-item label="时间格式">
        <el-input v-model="dateSpec.format" placeholder="默认 Unix 毫秒时间戳" />
        <div class="form-tip">留空表示使用 Unix 毫秒时间戳</div>
      </el-form-item>
    </template>

    <!-- struct -->
    <template v-else-if="specType === 'struct'">
      <el-form-item label="结构字段">
        <div class="struct-editor">
          <div v-if="structFields.length" class="struct-header">
            <span class="struct-col">标识符</span>
            <span class="struct-col">名称</span>
            <span class="struct-col">类型</span>
            <span class="struct-col--action"></span>
          </div>
          <div v-for="(field, idx) in structFields" :key="field.uid" class="struct-field">
            <el-input v-model="field.identifier" placeholder="标识符" class="struct-input" />
            <el-input v-model="field.name" placeholder="名称" class="struct-input" />
            <el-select v-model="field.type" class="struct-select" placeholder="类型">
              <el-option v-for="t in simpleTypes" :key="t.value" :label="t.label" :value="t.value" />
            </el-select>
            <el-button type="danger" link @click="removeStructField(idx)">
              <Icon icon="mdi:close-circle" :width="18" />
            </el-button>
          </div>
          <el-button type="primary" link @click="addStructField">
            <Icon icon="mdi:plus-circle-outline" :width="16" /> 添加字段
          </el-button>
        </div>
      </el-form-item>
    </template>

    <!-- array -->
    <template v-else-if="specType === 'array'">
      <div class="spec-row">
        <el-form-item label="元素类型" class="spec-row__item">
          <el-select v-model="arrayItemType" placeholder="请选择">
            <el-option v-for="t in simpleTypes" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="最大数量" class="spec-row__item">
          <el-input-number v-model="arraySpec.maxSize" :min="1" :max="512" controls-position="right" />
        </el-form-item>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import { Icon } from '@iconify/vue'
import { DATA_SPEC_TYPES } from '@/types/thing-model'
import type { DataSpec, DataSpecType } from '@/types/thing-model'

const props = defineProps<{ modelValue: DataSpec | null }>()
const emit = defineEmits<{ 'update:modelValue': [val: DataSpec] }>()

const simpleTypes = DATA_SPEC_TYPES.filter((t) => !['struct', 'array'].includes(t.value))

const typeIcons: Record<string, string> = {
  int: 'mdi:numeric', float: 'mdi:decimal', double: 'mdi:decimal-increase',
  bool: 'mdi:toggle-switch-outline', enum: 'mdi:format-list-numbered',
  string: 'mdi:format-text', date: 'mdi:clock-outline',
  struct: 'mdi:code-braces', array: 'mdi:code-brackets',
}

let uidCounter = 0
function nextUid() { return ++uidCounter }

const specType = ref<DataSpecType>((props.modelValue?.type as DataSpecType) || 'int')

const numSpec = reactive({ min: 0, max: 100, step: 1, precision: 1, unit: '', unitName: '' })
const boolSpec = reactive({ trueLabel: '开启', falseLabel: '关闭' })
const enumItems = ref<{ uid: number; key: string; value: string }[]>([])
const strSpec = reactive({ maxLength: 256 })
const dateSpec = reactive({ format: '' })

interface StructFieldItem { uid: number; identifier: string; name: string; type: DataSpecType }
const structFields = ref<StructFieldItem[]>([])

const arrayItemType = ref<DataSpecType>('int')
const arraySpec = reactive({ maxSize: 128 })

let skipWatch = false

watch(
  () => props.modelValue,
  (val) => {
    if (!val || skipWatch) { skipWatch = false; return }
    specType.value = val.type
    if (val.type === 'int' || val.type === 'float' || val.type === 'double') {
      Object.assign(numSpec, { min: val.min, max: val.max, step: val.step || 1, precision: (val as any).precision || 1, unit: val.unit || '', unitName: val.unitName || '' })
    } else if (val.type === 'bool') {
      Object.assign(boolSpec, { trueLabel: val.trueLabel, falseLabel: val.falseLabel })
    } else if (val.type === 'enum') {
      const entries = Object.entries(val.values)
      enumItems.value = entries.map(([k, v]) => ({ uid: nextUid(), key: k, value: v }))
      if (enumItems.value.length === 0) enumItems.value = [{ uid: nextUid(), key: '0', value: '' }]
    } else if (val.type === 'string') {
      strSpec.maxLength = val.maxLength
    } else if (val.type === 'date') {
      dateSpec.format = val.format || ''
    } else if (val.type === 'struct') {
      structFields.value = val.fields.map((f) => ({
        uid: nextUid(),
        identifier: f.identifier,
        name: f.name,
        type: f.dataSpec.type,
      }))
    } else if (val.type === 'array') {
      arrayItemType.value = val.itemSpec.type
      arraySpec.maxSize = val.maxSize
    }
  },
  { immediate: true },
)

const currentSpec = computed<DataSpec>(() => {
  switch (specType.value) {
    case 'int': case 'float': case 'double':
      return { type: specType.value, min: numSpec.min, max: numSpec.max, step: numSpec.step, precision: numSpec.precision, unit: numSpec.unit || undefined, unitName: numSpec.unitName || undefined } as DataSpec
    case 'bool':
      return { type: 'bool', trueLabel: boolSpec.trueLabel, falseLabel: boolSpec.falseLabel }
    case 'enum': {
      const values: Record<string, string> = {}
      enumItems.value.forEach((item) => { if (item.key !== '') values[item.key] = item.value })
      return { type: 'enum', values }
    }
    case 'string':
      return { type: 'string', maxLength: strSpec.maxLength }
    case 'date':
      return { type: 'date', format: dateSpec.format || undefined }
    case 'struct':
      return {
        type: 'struct',
        fields: structFields.value.map((f) => ({
          identifier: f.identifier,
          name: f.name,
          dataSpec: buildDefaultSpec(f.type),
        })),
      }
    case 'array':
      return { type: 'array', itemSpec: buildDefaultSpec(arrayItemType.value), maxSize: arraySpec.maxSize }
    default:
      return { type: 'int', min: 0, max: 100 }
  }
})

function buildDefaultSpec(t: DataSpecType): DataSpec {
  switch (t) {
    case 'int': return { type: 'int', min: 0, max: 100 }
    case 'float': return { type: 'float', min: 0, max: 100, precision: 2 }
    case 'double': return { type: 'double', min: 0, max: 100, precision: 4 }
    case 'bool': return { type: 'bool', trueLabel: '是', falseLabel: '否' }
    case 'enum': return { type: 'enum', values: {} }
    case 'string': return { type: 'string', maxLength: 256 }
    case 'date': return { type: 'date' }
    default: return { type: 'int', min: 0, max: 100 }
  }
}

watch(currentSpec, (val) => {
  skipWatch = true
  emit('update:modelValue', val)
}, { deep: true })

function handleTypeChange(newType: DataSpecType) {
  if (newType === 'enum' && enumItems.value.length === 0) {
    enumItems.value = [{ uid: nextUid(), key: '0', value: '' }]
  }
  if (newType === 'struct' && structFields.value.length === 0) {
    structFields.value = [{ uid: nextUid(), identifier: '', name: '', type: 'int' }]
  }
  skipWatch = true
  emit('update:modelValue', currentSpec.value)
}

function addEnumItem() {
  const nextKey = String(enumItems.value.length)
  enumItems.value.push({ uid: nextUid(), key: nextKey, value: '' })
}

function removeEnumItem(idx: number) {
  enumItems.value.splice(idx, 1)
}

function addStructField() {
  structFields.value.push({ uid: nextUid(), identifier: '', name: '', type: 'int' })
}

function removeStructField(idx: number) {
  structFields.value.splice(idx, 1)
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.type-select {
  width: 100%;
}

.type-option {
  display: flex;
  align-items: center;
  gap: 8px;
  &__icon { color: $primary; }
}

.spec-row {
  display: flex;
  gap: 16px;
  &__item {
    flex: 1;
    :deep(.el-input-number) { width: 100%; }
  }
}

.form-unit {
  font-size: 13px;
  color: $text-secondary;
  margin-left: 8px;
  flex-shrink: 0;
}

.form-tip {
  font-size: 12px;
  color: $text-placeholder;
  margin-top: 4px;
}

// Enum editor
.enum-editor {
  width: 100%;
  background: rgba(255, 255, 255, 0.02);
  border-radius: $radius-sm;
  padding: 12px;
  border: 1px solid $border-base;
}

.enum-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid $border-base;
  &__col {
    font-size: 12px;
    color: $text-secondary;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    width: 100px;
    &--wide { flex: 1; }
    &--action { width: 30px; }
  }
}

.enum-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.enum-key { width: 100px; flex-shrink: 0; }
.enum-val { flex: 1; }
.enum-del { flex-shrink: 0; color: $text-secondary; &:hover { color: $danger; } }

.enum-add-btn {
  margin-top: 4px;
}

// Struct editor
.struct-editor { width: 100%; }

.struct-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid $border-base;
}

.struct-col {
  font-size: 12px;
  color: $text-secondary;
  text-transform: uppercase;
  width: 130px;
  &--action { width: 30px; }
}

.struct-field {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.struct-input { width: 130px; }
.struct-select { width: 140px; }
</style>
