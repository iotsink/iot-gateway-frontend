<template>
  <div class="app-layout">
    <Sidebar :collapsed="appStore.sidebarCollapsed" @toggle="appStore.toggleSidebar" />
    <div class="app-layout__main">
      <Navbar />
      <div class="app-layout__content">
        <router-view v-slot="{ Component }">
          <transition name="fade-slide" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Sidebar from './Sidebar.vue'
import Navbar from './Navbar.vue'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.app-layout {
  display: flex;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: $bg-base;

  &__main {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 0;
  }

  &__content {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    background: $bg-deepest;
  }
}
</style>
