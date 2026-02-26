<template>
  <div class="service-param-input">
    <!-- int / float / double -->
    <template v-if="spec.type === 'int' || spec.type === 'float' || spec.type === 'double'">
      <el-input-number
        :model-value="numericValue"
        :min="spec.min"
        :max="spec.max"
        :step="spec.step || (spec.type === 'int' ? 1 : 0.1)"
        :precision="spec.type === 'int' ? 0 : (('precision' in spec && spec.precision) || 2)"
        size="small"
        controls-position="right"
        style="width: 100%"
        @update:model-value="emit('update:modelValue', $event)"
      />
    </template>

    <!-- bool -->
    <template v-else-if="spec.type === 'bool'">
      <el-switch
        :model-value="boolValue"
        :active-text="spec.trueLabel || '是'"
        :inactive-text="spec.falseLabel || '否'"
        @update:model-value="emit('update:modelValue', $event)"
      />
    </template>

    <!-- enum -->
    <template v-else-if="spec.type === 'enum'">
      <el-select
        :model-value="stringValue"
        placeholder="请选择"
        size="small"
        style="width: 100%"
        @update:model-value="emit('update:modelValue', $event)"
      >
        <el-option
          v-for="(label, key) in spec.values"
          :key="key"
          :label="`${label} (${key})`"
          :value="key"
        />
      </el-select>
    </template>

    <!-- string -->
    <template v-else-if="spec.type === 'string'">
      <el-input
        :model-value="stringValue"
        :maxlength="spec.maxLength"
        size="small"
        placeholder="请输入"
        @update:model-value="emit('update:modelValue', $event)"
      />
    </template>

    <!-- date -->
    <template v-else-if="spec.type === 'date'">
      <el-date-picker
        :model-value="stringValue"
        type="datetime"
        placeholder="选择时间"
        size="small"
        style="width: 100%"
        value-format="YYYY-MM-DDTHH:mm:ss"
        @update:model-value="emit('update:modelValue', $event)"
      />
    </template>

    <!-- struct / array -->
    <template v-else>
      <el-input
        :model-value="jsonString"
        type="textarea"
        :rows="2"
        placeholder="请输入 JSON"
        class="json-input"
        @update:model-value="handleJsonInput"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ServiceParam, DataSpec } from '@/types'

const props = defineProps<{
  param: ServiceParam
  modelValue: unknown
}>()

const emit = defineEmits<{
  'update:modelValue': [val: unknown]
}>()

const spec = computed(() => props.param.dataSpec as DataSpec)

const numericValue = computed(() => {
  const v = props.modelValue
  return typeof v === 'number' ? v : 0
})

const boolValue = computed(() => Boolean(props.modelValue))

const stringValue = computed(() => {
  const v = props.modelValue
  return typeof v === 'string' ? v : String(v ?? '')
})

const jsonString = computed(() => {
  const v = props.modelValue
  if (typeof v === 'string') return v
  try { return JSON.stringify(v, null, 2) } catch { return '{}' }
})

function handleJsonInput(val: string) {
  try {
    emit('update:modelValue', JSON.parse(val))
  } catch {
    emit('update:modelValue', val)
  }
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.service-param-input {
  width: 100%;
}

.json-input {
  :deep(.el-textarea__inner) {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    background: $bg-deepest;
    color: $text-regular;
  }
}
</style>
