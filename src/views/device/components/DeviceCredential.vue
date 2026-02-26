<template>
  <div class="device-credential">
    <div class="cred-header">
      <div>
        <h4 class="cred-title">MQTT 连接三元组</h4>
        <p class="cred-desc">设备使用以下凭证连接 EMQX Broker</p>
      </div>
      <el-button type="primary" size="small" @click="copyAllAsJson">
        <Icon icon="mdi:code-json" :width="14" style="margin-right: 4px" />
        一键复制 JSON
      </el-button>
    </div>

    <div class="cred-items">
      <div class="cred-item">
        <span class="cred-item__label">ClientID</span>
        <div class="cred-item__value">
          <code>{{ device.deviceId }}</code>
          <el-button link type="primary" @click="copy(device.deviceId)">
            <Icon icon="mdi:content-copy" :width="14" />
          </el-button>
        </div>
      </div>
      <div class="cred-item">
        <span class="cred-item__label">Username</span>
        <div class="cred-item__value">
          <code>{{ username }}</code>
          <el-button link type="primary" @click="copy(username)">
            <Icon icon="mdi:content-copy" :width="14" />
          </el-button>
        </div>
      </div>
      <div class="cred-item">
        <span class="cred-item__label">Password</span>
        <div class="cred-item__value">
          <code v-if="showSecret">HMAC-SHA256({{ device.deviceId }}, {{ device.deviceSecret }})</code>
          <code v-else>{{ '●'.repeat(32) }}</code>
          <el-button link type="primary" @click="showSecret = !showSecret">
            <Icon :icon="showSecret ? 'mdi:eye-off' : 'mdi:eye'" :width="14" />
          </el-button>
        </div>
      </div>
      <div class="cred-item">
        <span class="cred-item__label">DeviceSecret</span>
        <div class="cred-item__value">
          <code v-if="showSecret">{{ device.deviceSecret }}</code>
          <code v-else>{{ '●'.repeat(24) }}</code>
          <el-button link type="primary" @click="copy(device.deviceSecret)">
            <Icon icon="mdi:content-copy" :width="14" />
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'
import { ElMessage } from 'element-plus'
import { copyToClipboard } from '@/utils/format'
import type { Device } from '@/types'

const props = defineProps<{ device: Device }>()
const showSecret = ref(false)

const username = computed(() => `${props.device.productKey}&${props.device.deviceId}`)

async function copy(text: string) {
  await copyToClipboard(text)
  ElMessage.success('已复制')
}

async function copyAllAsJson() {
  const json = JSON.stringify({
    clientId: props.device.deviceId,
    username: username.value,
    password: `HMAC-SHA256(${props.device.deviceId}, ${props.device.deviceSecret})`,
    deviceSecret: props.device.deviceSecret,
  }, null, 2)
  await copyToClipboard(json)
  ElMessage.success('凭证 JSON 已复制到剪贴板')
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.cred-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}
.cred-title { font-size: 14px; color: $text-primary; margin: 0 0 4px; }
.cred-desc { font-size: 12px; color: $text-secondary; margin: 0; }
.cred-items { display: flex; flex-direction: column; gap: 12px; }
.cred-item {
  display: flex; align-items: center; padding: 10px 14px;
  background: $bg-deepest; border-radius: $radius-sm; border: 1px solid $border-base;
  &__label { width: 120px; font-size: 13px; color: $text-secondary; flex-shrink: 0; }
  &__value { flex: 1; display: flex; align-items: center; gap: 8px;
    code { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: $primary; word-break: break-all; }
  }
}
</style>
