<template>
  <div class="sidebar" :class="{ 'sidebar--collapsed': collapsed }">
    <div class="sidebar__logo">
      <div class="sidebar__logo-icon">
        <svg viewBox="0 0 32 32" width="28" height="28">
          <defs>
            <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#00d4ff" />
              <stop offset="100%" stop-color="#00ff88" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="13" fill="none" stroke="url(#logoGrad)" stroke-width="2" />
          <circle cx="16" cy="10" r="2" fill="url(#logoGrad)" />
          <circle cx="10" cy="20" r="2" fill="url(#logoGrad)" />
          <circle cx="22" cy="20" r="2" fill="url(#logoGrad)" />
          <line x1="16" y1="10" x2="10" y2="20" stroke="url(#logoGrad)" stroke-width="1.5" />
          <line x1="16" y1="10" x2="22" y2="20" stroke="url(#logoGrad)" stroke-width="1.5" />
          <line x1="10" y1="20" x2="22" y2="20" stroke="url(#logoGrad)" stroke-width="1.5" />
        </svg>
      </div>
      <transition name="fade">
        <span v-show="!collapsed" class="sidebar__logo-text">IoT Gateway</span>
      </transition>
    </div>

    <el-menu
      :default-active="activeMenu"
      :collapse="collapsed"
      :collapse-transition="false"
      class="sidebar__menu"
      router
    >
      <template v-for="item in menuItems" :key="item.path">
        <el-menu-item :index="item.path">
          <Icon :icon="item.icon" :width="20" />
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </template>
    </el-menu>

    <div class="sidebar__footer">
      <div class="sidebar__collapse-btn" @click="$emit('toggle')">
        <Icon :icon="collapsed ? 'mdi:chevron-right' : 'mdi:chevron-left'" :width="20" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Icon } from '@iconify/vue'

defineProps<{ collapsed: boolean }>()
defineEmits<{ toggle: [] }>()

const route = useRoute()

const menuItems = [
  { path: '/dashboard', title: '仪表盘', icon: 'mdi:view-dashboard' },
  { path: '/products', title: '产品管理', icon: 'mdi:cube-outline' },
  { path: '/devices', title: '设备管理', icon: 'mdi:chip' },
  { path: '/device-logs', title: '设备日志', icon: 'mdi:text-box-search-outline' },
  { path: '/system/api-keys', title: 'API Key', icon: 'mdi:key-variant' },
]

const activeMenu = computed(() => {
  const path = route.path
  const match = menuItems.find((m) => path.startsWith(m.path))
  return match?.path || '/dashboard'
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.sidebar {
  width: $sidebar-width;
  height: 100vh;
  background: $sidebar-bg;
  border-right: 1px solid $border-base;
  display: flex;
  flex-direction: column;
  transition: width $transition-base;
  overflow: hidden;
  flex-shrink: 0;

  &--collapsed {
    width: $sidebar-collapsed-width;
  }

  &__logo {
    height: $navbar-height;
    display: flex;
    align-items: center;
    padding: 0 16px;
    gap: 10px;
    border-bottom: 1px solid $border-base;
    flex-shrink: 0;
  }

  &__logo-icon {
    flex-shrink: 0;
    filter: drop-shadow(0 0 6px rgba(0, 212, 255, 0.4));
  }

  &__logo-text {
    font-size: 16px;
    font-weight: 700;
    background: linear-gradient(135deg, $primary, $success);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    white-space: nowrap;
  }

  &__menu {
    flex: 1;
    border-right: none;
    background: transparent;
    padding: 8px 0;
    overflow-y: auto;

    :deep(.el-menu-item) {
      height: 44px;
      line-height: 44px;
      margin: 2px 8px;
      border-radius: $radius-sm;
      color: $text-secondary;
      gap: 10px;
      transition: all $transition-fast;

      &:hover {
        background: rgba(0, 212, 255, 0.08);
        color: $text-primary;
      }

      &.is-active {
        background: linear-gradient(135deg, rgba(0, 212, 255, 0.15), rgba(0, 212, 255, 0.05));
        color: $primary;
        box-shadow: inset 3px 0 0 $primary;
      }
    }

    :deep(.el-menu--collapse .el-menu-item) {
      padding: 0 !important;
      justify-content: center;
    }
  }

  &__footer {
    border-top: 1px solid $border-base;
    padding: 8px;
    flex-shrink: 0;
  }

  &__collapse-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 36px;
    border-radius: $radius-sm;
    cursor: pointer;
    color: $text-secondary;
    transition: all $transition-fast;

    &:hover {
      background: rgba(255, 255, 255, 0.05);
      color: $primary;
    }
  }
}
</style>
