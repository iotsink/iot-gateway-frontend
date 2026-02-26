<template>
  <div class="navbar">
    <div class="navbar__left">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path" :to="item.path">
          {{ item.title }}
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="navbar__right">
      <el-dropdown trigger="click" @command="handleCommand">
        <div class="navbar__user">
          <div class="navbar__avatar">
            <Icon icon="mdi:account-circle" :width="28" />
          </div>
          <span class="navbar__username">{{ authStore.username || 'Admin' }}</span>
          <Icon icon="mdi:chevron-down" :width="16" />
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">
              <Icon icon="mdi:account-outline" :width="16" style="margin-right: 6px" />
              个人信息
            </el-dropdown-item>
            <el-dropdown-item command="password">
              <Icon icon="mdi:lock-reset" :width="16" style="margin-right: 6px" />
              修改密码
            </el-dropdown-item>
            <el-dropdown-item divided command="logout">
              <Icon icon="mdi:logout" :width="16" style="margin-right: 6px" />
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </div>

  <!-- Profile Dialog -->
  <el-dialog v-model="showProfile" title="个人信息" width="480px" destroy-on-close>
    <div v-loading="loadingProfile" class="profile-info">
      <div class="profile-header">
        <div class="profile-avatar">
          <Icon icon="mdi:account-circle" :width="64" />
        </div>
        <div class="profile-header__text">
          <h3 class="profile-name">{{ authStore.profile?.username }}</h3>
          <el-tag size="small" :type="authStore.profile?.role === 'admin' ? 'primary' : 'info'" effect="dark">
            {{ roleLabel(authStore.profile?.role) }}
          </el-tag>
        </div>
      </div>
      <el-descriptions :column="1" border size="small" class="profile-desc">
        <el-descriptions-item label="用户ID">
          <code class="mono-text">{{ authStore.profile?.id }}</code>
        </el-descriptions-item>
        <el-descriptions-item label="账户状态">
          <el-tag size="small" :type="authStore.profile?.isActive ? 'success' : 'danger'" effect="dark">
            {{ authStore.profile?.isActive ? '正常' : '已禁用' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="上次登录">
          {{ formatTime(authStore.profile?.lastLoginAt) }}
        </el-descriptions-item>
        <el-descriptions-item label="登录IP">
          {{ authStore.profile?.lastLoginIp || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">
          {{ formatTime(authStore.profile?.createdAt) }}
        </el-descriptions-item>
      </el-descriptions>
    </div>
    <template #footer>
      <el-button @click="showProfile = false">关闭</el-button>
      <el-button type="primary" @click="showProfile = false; showPassword = true">
        <Icon icon="mdi:lock-reset" :width="14" style="margin-right: 4px" />修改密码
      </el-button>
    </template>
  </el-dialog>

  <!-- Change Password Dialog -->
  <el-dialog v-model="showPassword" title="修改密码" width="440px" destroy-on-close @open="resetPwdForm">
    <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="100px" @submit.prevent="handleChangePassword">
      <el-form-item label="当前密码" prop="currentPassword">
        <el-input v-model="pwdForm.currentPassword" type="password" show-password placeholder="请输入当前密码" />
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword">
        <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="6-64位，建议包含字母和数字" />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input v-model="pwdForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" @keyup.enter="handleChangePassword" />
      </el-form-item>
      <div class="pwd-tips">
        <Icon icon="mdi:information-outline" :width="14" />
        <span>修改成功后需重新登录</span>
      </div>
    </el-form>
    <template #footer>
      <el-button @click="showPassword = false">取消</el-button>
      <el-button type="primary" :loading="changingPwd" @click="handleChangePassword">确认修改</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { authApi } from '@/api'
import { formatTime } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const showProfile = ref(false)
const showPassword = ref(false)
const loadingProfile = ref(false)
const changingPwd = ref(false)

const pwdFormRef = ref<FormInstance>()
const pwdForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const validateConfirm = (_rule: unknown, value: string, callback: (err?: Error) => void) => {
  if (value && value !== pwdForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const pwdRules: FormRules = {
  currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 64, message: '密码长度 6-64 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' },
  ],
}

const breadcrumbs = computed(() => {
  const items: { title: string; path: string }[] = []
  for (const matched of route.matched) {
    if (matched.meta?.title && !matched.meta?.hidden) {
      items.push({ title: matched.meta.title as string, path: matched.path })
    }
  }
  if (route.meta?.hidden && route.meta?.title) {
    items.push({ title: route.meta.title as string, path: route.path })
  }
  return items
})

function roleLabel(role?: string) {
  const m: Record<string, string> = { admin: '管理员', user: '普通用户' }
  return m[role || ''] || role || '-'
}

function resetPwdForm() {
  pwdForm.currentPassword = ''
  pwdForm.newPassword = ''
  pwdForm.confirmPassword = ''
  pwdFormRef.value?.clearValidate()
}

async function openProfile() {
  showProfile.value = true
  if (!authStore.profile) {
    loadingProfile.value = true
    await authStore.loadProfile()
    loadingProfile.value = false
  }
}

async function handleChangePassword() {
  const valid = await pwdFormRef.value?.validate().catch(() => false)
  if (!valid) return

  changingPwd.value = true
  try {
    await authApi.changePassword({
      currentPassword: pwdForm.currentPassword,
      newPassword: pwdForm.newPassword,
      confirmPassword: pwdForm.confirmPassword,
    })
    ElMessage.success('密码修改成功，请重新登录')
    showPassword.value = false
    authStore.logout()
    router.push('/login')
  } catch {
    // error handled by interceptor
  } finally {
    changingPwd.value = false
  }
}

function handleCommand(cmd: string) {
  if (cmd === 'profile') {
    openProfile()
  } else if (cmd === 'password') {
    showPassword.value = true
  } else if (cmd === 'logout') {
    authStore.logout()
    router.push('/login')
  }
}

onMounted(() => {
  if (authStore.isLoggedIn && !authStore.profile) {
    authStore.loadProfile()
  }
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.navbar {
  height: $navbar-height;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  background: rgba($sidebar-bg, 0.6);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid $border-base;
  flex-shrink: 0;

  &__left {
    :deep(.el-breadcrumb__inner) {
      color: $text-secondary;
      font-weight: 400;
    }
    :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
      color: $text-primary;
    }
    :deep(.el-breadcrumb__separator) {
      color: $text-placeholder;
    }
  }

  &__right {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  &__user {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: $radius-sm;
    transition: background $transition-fast;
    color: $text-regular;

    &:hover {
      background: rgba(255, 255, 255, 0.05);
    }
  }

  &__avatar {
    color: $primary;
    display: flex;
  }

  &__username {
    font-size: 13px;
  }
}

.profile-info {
  min-height: 120px;
}

.profile-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  padding: 16px;
  background: rgba($primary, 0.05);
  border: 1px solid rgba($primary, 0.12);
  border-radius: $radius-md;

  &__text {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
}

.profile-avatar {
  color: $primary;
  display: flex;
  filter: drop-shadow(0 0 8px rgba(0, 212, 255, 0.3));
}

.profile-name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: $text-primary;
}

.profile-desc {
  :deep(.el-descriptions__label) {
    width: 90px;
    font-weight: 500;
  }
}

.mono-text {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  color: $text-secondary;
}

.pwd-tips {
  display: flex;
  align-items: center;
  gap: 4px;
  color: $text-secondary;
  font-size: 12px;
  padding-left: 100px;
  margin-top: -4px;
}
</style>
