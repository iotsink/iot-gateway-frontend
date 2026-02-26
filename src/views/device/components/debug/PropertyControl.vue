<template>
  <div class="property-control">
    <!-- int / float / double -->
    <template v-if="spec.type === 'int' || spec.type === 'float' || spec.type === 'double'">
      <div class="num-control">
        <el-slider
          :model-value="numericValue"
          :min="spec.min"
          :max="spec.max"
          :step="spec.step || (spec.type === 'int' ? 1 : 0.1)"
          :show-tooltip="true"
          style="flex: 1"
          @update:model-value="emit('update:modelValue', $event)"
        />
        <el-input-number
          :model-value="numericValue"
          :min="spec.min"
          :max="spec.max"
          :step="spec.step || (spec.type === 'int' ? 1 : 0.1)"
          :precision="spec.type === 'int' ? 0 : (('precision' in spec && spec.precision) || 2)"
          size="small"
          controls-position="right"
          style="width: 120px"
          @update:model-value="emit('update:modelValue', $event)"
        />
        <span v-if="'unit' in spec && spec.unit" class="unit-text">{{ spec.unit }}</span>
      </div>
    </template>

    <!-- bool -->
    <template v-else-if="spec.type === 'bool'">
      <div class="bool-control">
        <el-switch
          :model-value="boolValue"
          :active-text="spec.trueLabel || '开启'"
          :inactive-text="spec.falseLabel || '关闭'"
          @update:model-value="emit('update:modelValue', $event)"
        />
      </div>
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
        show-word-limit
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
        :rows="3"
        placeholder="请输入 JSON"
        class="json-input"
        @update:model-value="handleJsonInput"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ThingModelProperty, DataSpec } from '@/types'

const props = defineProps<{
  property: ThingModelProperty
  modelValue: unknown
}>()

const emit = defineEmits<{
  'update:modelValue': [val: unknown]
}>()

const spec = computed(() => props.property.dataSpec as DataSpec)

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

.property-control {
  flex: 1;
  min-width: 0;
}

.num-control {
  display: flex;
  align-items: center;
  gap: 10px;
}

.unit-text {
  font-size: 12px;
  color: $text-secondary;
  white-space: nowrap;
}

.bool-control {
  display: flex;
  align-items: center;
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
