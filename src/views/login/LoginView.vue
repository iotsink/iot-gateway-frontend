<template>
  <div class="login-page">
    <canvas ref="canvasRef" class="login-page__particles" />
    <div class="login-page__card">
      <div class="login-card__header">
        <div class="login-card__logo">
          <svg viewBox="0 0 32 32" width="40" height="40">
            <defs>
              <linearGradient id="lgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#00d4ff" />
                <stop offset="100%" stop-color="#00ff88" />
              </linearGradient>
            </defs>
            <circle cx="16" cy="16" r="13" fill="none" stroke="url(#lgGrad)" stroke-width="2" />
            <circle cx="16" cy="10" r="2" fill="url(#lgGrad)" />
            <circle cx="10" cy="20" r="2" fill="url(#lgGrad)" />
            <circle cx="22" cy="20" r="2" fill="url(#lgGrad)" />
            <line x1="16" y1="10" x2="10" y2="20" stroke="url(#lgGrad)" stroke-width="1.5" />
            <line x1="16" y1="10" x2="22" y2="20" stroke="url(#lgGrad)" stroke-width="1.5" />
            <line x1="10" y1="20" x2="22" y2="20" stroke="url(#lgGrad)" stroke-width="1.5" />
          </svg>
        </div>
        <h1 class="login-card__title">IoT Gateway</h1>
        <p class="login-card__subtitle">物联网网关管理系统</p>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" class="login-card__form" @submit.prevent="handleLogin">
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            class="login-card__btn"
            :loading="loading"
            @click="handleLogin"
          >
            {{ loading ? '登录中...' : '登 录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="login-card__footer">
        <span>IoTSink &copy; 2026</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { FormInstance, FormRules } from 'element-plus'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const formRef = ref<FormInstance>()
const loading = ref(false)
const canvasRef = ref<HTMLCanvasElement>()

const form = reactive({ username: '', password: '' })

const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' },
  ],
}

async function handleLogin() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await authStore.login(form)
    const redirect = (route.query.redirect as string) || '/dashboard'
    router.push(redirect)
  } finally {
    loading.value = false
  }
}

// Particle animation
let animId = 0
onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')!
  let w = (canvas.width = window.innerWidth)
  let h = (canvas.height = window.innerHeight)

  const particles: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = []
  const count = 80

  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      r: Math.random() * 2 + 0.5,
      a: Math.random() * 0.5 + 0.1,
    })
  }

  function draw() {
    ctx.clearRect(0, 0, w, h)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      p.x += p.vx
      p.y += p.vy
      if (p.x < 0 || p.x > w) p.vx *= -1
      if (p.y < 0 || p.y > h) p.vy *= -1

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(0, 212, 255, ${p.a})`
      ctx.fill()

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j]
        const dx = p.x - p2.x
        const dy = p.y - p2.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < 120) {
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.strokeStyle = `rgba(0, 212, 255, ${0.08 * (1 - dist / 120)})`
          ctx.lineWidth = 0.5
          ctx.stroke()
        }
      }
    }
    animId = requestAnimationFrame(draw)
  }

  draw()

  const onResize = () => {
    w = canvas.width = window.innerWidth
    h = canvas.height = window.innerHeight
  }
  window.addEventListener('resize', onResize)
  onUnmounted(() => {
    cancelAnimationFrame(animId)
    window.removeEventListener('resize', onResize)
  })
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;

.login-page {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse at 30% 50%, #0a1628 0%, $bg-deepest 70%);
  position: relative;
  overflow: hidden;

  &__particles {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  &__card {
    position: relative;
    z-index: 1;
    width: 400px;
    padding: 40px;
    background: rgba(17, 22, 51, 0.7);
    backdrop-filter: blur(24px);
    border: 1px solid $border-light;
    border-radius: $radius-lg;
    box-shadow: 0 8px 60px rgba(0, 0, 0, 0.5), 0 0 40px rgba(0, 212, 255, 0.05);
  }
}

.login-card {
  &__header {
    text-align: center;
    margin-bottom: 36px;
  }

  &__logo {
    filter: drop-shadow(0 0 10px rgba(0, 212, 255, 0.5));
    margin-bottom: 16px;
  }

  &__title {
    font-size: 24px;
    font-weight: 700;
    background: linear-gradient(135deg, $primary, $success);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin: 0 0 6px;
  }

  &__subtitle {
    color: $text-secondary;
    font-size: 13px;
    margin: 0;
  }

  &__form {
    :deep(.el-input__wrapper) {
      background: $bg-input;
      border-radius: $radius-sm;
      box-shadow: 0 0 0 1px $border-base inset;

      &:hover {
        box-shadow: 0 0 0 1px $border-glow inset;
      }

      &.is-focus {
        box-shadow: 0 0 0 1px $primary inset, 0 0 10px rgba(0, 212, 255, 0.1);
      }
    }

    :deep(.el-input__inner) {
      color: $text-primary;
    }

    :deep(.el-input__prefix) {
      color: $text-placeholder;
    }
  }

  &__btn {
    width: 100%;
    height: 44px;
    font-size: 15px;
    font-weight: 600;
    background: linear-gradient(135deg, $primary, #0099dd);
    border: none;
    border-radius: $radius-sm;
    letter-spacing: 2px;
    transition: all $transition-base;

    &:hover {
      box-shadow: 0 0 24px rgba(0, 212, 255, 0.4);
      transform: translateY(-1px);
    }
  }

  &__footer {
    text-align: center;
    margin-top: 20px;
    font-size: 12px;
    color: $text-placeholder;
  }
}
</style>
