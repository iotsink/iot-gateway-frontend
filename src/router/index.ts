import { createRouter, createWebHistory } from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { storage, TOKEN_KEY } from '@/utils/storage'

NProgress.configure({ showSpinner: false })

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/login/LoginView.vue'),
      meta: { title: '登录', public: true },
    },
    {
      path: '/',
      component: () => import('@/components/layout/AppLayout.vue'),
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/views/dashboard/DashboardView.vue'),
          meta: { title: '仪表盘', icon: 'mdi:view-dashboard' },
        },
        {
          path: 'products',
          name: 'ProductList',
          component: () => import('@/views/product/ProductList.vue'),
          meta: { title: '产品管理', icon: 'mdi:cube-outline' },
        },
        {
          path: 'products/:productKey',
          name: 'ProductDetail',
          component: () => import('@/views/product/ProductDetail.vue'),
          meta: { title: '产品详情', hidden: true },
        },
        {
          path: 'devices',
          name: 'DeviceList',
          component: () => import('@/views/device/DeviceList.vue'),
          meta: { title: '设备管理', icon: 'mdi:chip' },
        },
        {
          path: 'devices/:id',
          name: 'DeviceDetail',
          component: () => import('@/views/device/DeviceDetail.vue'),
          meta: { title: '设备详情', hidden: true },
        },
        {
          path: 'device-logs',
          name: 'DeviceLogs',
          component: () => import('@/views/device-log/DeviceLogView.vue'),
          meta: { title: '设备日志', icon: 'mdi:text-box-search-outline' },
        },
        {
          path: 'system/api-keys',
          name: 'ApiKeys',
          component: () => import('@/views/system/ApiKeyView.vue'),
          meta: { title: 'API Key 管理', icon: 'mdi:key-variant' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/dashboard',
    },
  ],
})

router.beforeEach((to, _from, next) => {
  NProgress.start()
  document.title = `${to.meta.title || 'IoT Gateway'} - 物联网网关`
  const token = storage.get(TOKEN_KEY)
  if (!to.meta.public && !token) {
    next({ path: '/login', query: { redirect: to.fullPath } })
  } else if (to.path === '/login' && token) {
    next('/dashboard')
  } else {
    next()
  }
})

router.afterEach(() => {
  NProgress.done()
})

export default router
