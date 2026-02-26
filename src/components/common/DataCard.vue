<template>
  <div class="data-card glass-card data-card-glow" :style="{ '--accent': color }">
    <div class="data-card__header">
      <div class="data-card__icon" :style="{ background: `${color}15`, color }">
        <Icon :icon="icon" :width="22" />
      </div>
      <span class="data-card__title">{{ title }}</span>
    </div>
    <div class="data-card__value">{{ displayValue }}</div>
    <div v-if="subtitle" class="data-card__subtitle">{{ subtitle }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Icon } from '@iconify/vue'

const props = defineProps<{
  title: string
  value: number | string
  icon: string
  color?: string
  subtitle?: string
}>()

const displayValue = computed(() => {
  if (typeof props.value === 'number') {
    return props.value.toLocaleString()
  }
  return props.value
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.data-card {
  padding: 20px;
  position: relative;
  overflow: hidden;
  cursor: default;
  transition: all $transition-base;

  &:hover {
    border-color: var(--accent, #{$primary});
    box-shadow: 0 0 20px color-mix(in srgb, var(--accent, #{$primary}) 15%, transparent);
    transform: translateY(-2px);
  }

  &__header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }

  &__icon {
    width: 40px;
    height: 40px;
    border-radius: $radius-sm;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__title {
    font-size: 13px;
    color: $text-secondary;
  }

  &__value {
    font-size: 28px;
    font-weight: 700;
    color: $text-primary;
    letter-spacing: -0.5px;
  }

  &__subtitle {
    font-size: 12px;
    color: $text-secondary;
    margin-top: 6px;
  }
}
</style>
