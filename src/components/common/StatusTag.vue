<template>
  <el-tag :type="typeMap.type" size="small" class="status-tag" :effect="effect">
    <span v-if="pulse" class="pulse-dot" :class="`pulse-dot--${status}`" />
    {{ typeMap.label }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { DEVICE_STATUS_MAP, PRODUCT_STATUS_MAP } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    status: string | number
    mode?: 'device' | 'product'
    pulse?: boolean
    effect?: 'dark' | 'light' | 'plain'
  }>(),
  { mode: 'device', pulse: false, effect: 'dark' },
)

const typeMap = computed(() => {
  if (props.mode === 'product') {
    return PRODUCT_STATUS_MAP[props.status as number] || { label: '未知', type: 'info' as const }
  }
  return DEVICE_STATUS_MAP[props.status as keyof typeof DEVICE_STATUS_MAP] || { label: '未知', type: 'info' as const }
})
</script>

<style lang="scss" scoped>
.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
}
</style>
