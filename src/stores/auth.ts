import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { storage, TOKEN_KEY } from '@/utils/storage'
import { authApi } from '@/api'
import type { LoginDto, UserProfile } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(storage.get(TOKEN_KEY) || '')
  const username = ref(storage.get('username') || '')
  const profile = ref<UserProfile | null>(null)

  const isLoggedIn = computed(() => !!token.value)

  async function login(form: LoginDto) {
    const res = await authApi.login(form)
    token.value = res.accessToken
    username.value = form.username
    storage.set(TOKEN_KEY, res.accessToken)
    storage.set('username', form.username)
  }

  async function loadProfile() {
    if (!token.value) return
    try {
      profile.value = await authApi.getProfile()
      username.value = profile.value.username
      storage.set('username', profile.value.username)
    } catch {
      profile.value = null
    }
  }

  function logout() {
    token.value = ''
    username.value = ''
    profile.value = null
    storage.remove(TOKEN_KEY)
    storage.remove('username')
  }

  return { token, username, profile, isLoggedIn, login, loadProfile, logout }
})
