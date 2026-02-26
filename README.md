<div align="center">

<img src="https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs&logoColor=white" alt="Vue 3" />
<img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
<img src="https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white" alt="Vite" />
<img src="https://img.shields.io/badge/Element_Plus-2.9-409eff?logo=element&logoColor=white" alt="Element Plus" />
<img src="https://img.shields.io/badge/License-MIT-green" alt="License" />

# IoT Gateway Frontend

**物联网网关管理系统 — 前端**

基于 Vue 3 + TypeScript + Element Plus 构建的企业级物联网网关管理平台前端，  
提供产品管理、设备管理、物模型定义、设备调试、数据统计等完整功能。

</div>

---

![](public/预览.png)
![](public/预览.mp4)

## 功能特性

- **仪表盘** — 系统概览与运行状态监控
- **产品管理** — 产品 CRUD、发布/撤回，支持卡片与列表双视图
- **物模型** — 属性/事件/服务的可视化定义，支持嵌套数据结构（枚举、结构体、数组），JSON 导入/导出
- **设备管理** — 设备注册、凭证查看（一键复制 JSON）、卡片与列表双视图
- **设备调试** — 基于物模型的实时属性监控与控制、事件查看、服务调用
- **数据统计** — 设备历史数据查询、聚合图表（ECharts）、数据类型分布、时序趋势
- **设备影子** — 查看/编辑设备期望状态与上报状态
- **设备日志** — 设备上下行消息日志检索
- **API Key 管理** — 第三方接入密钥的创建、启用/禁用、删除
- **用户认证** — JWT 登录、个人信息查看、修改密码
- **暗色科技感主题** — 全局 Sci-Fi 暗色风格，毛玻璃效果、渐变发光、粒子动画

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Vue 3.5 (Composition API + `<script setup>`) |
| 语言 | TypeScript 5.7 |
| 构建 | Vite 6 |
| UI 组件库 | Element Plus 2.9 |
| 状态管理 | Pinia 2.3 |
| 路由 | Vue Router 4.5 |
| HTTP | Axios 1.7 |
| 图表 | ECharts 5.6 + vue-echarts 7.0 |
| 图标 | @iconify/vue |
| 工具库 | VueUse、Day.js、NProgress |
| 样式 | SCSS（自定义暗色主题变量） |

## 项目结构

```
src/
├── api/                  # API 接口层
│   ├── auth.ts           # 认证（登录、profile、密码）
│   ├── product.ts        # 产品管理
│   ├── thing-model.ts    # 物模型
│   ├── device.ts         # 设备管理
│   ├── device-command.ts # 设备指令下发
│   ├── device-shadow.ts  # 设备影子
│   ├── device-data.ts    # 设备时序数据
│   └── device-log.ts     # 设备日志
├── assets/styles/        # 全局样式与 SCSS 变量
├── components/
│   ├── common/           # 通用组件（PageHeader、DataCard、StatusTag）
│   └── layout/           # 布局组件（AppLayout、Sidebar、Navbar）
├── router/               # 路由配置与导航守卫
├── stores/               # Pinia 状态管理（auth、app）
├── types/                # TypeScript 类型定义
├── utils/                # 工具函数（request、storage、format）
└── views/
    ├── dashboard/        # 仪表盘
    ├── login/            # 登录页（粒子动画）
    ├── product/          # 产品管理 & 物模型编辑
    ├── device/           # 设备管理、调试、数据统计
    ├── device-log/       # 设备日志
    └── system/           # 系统管理（API Key）
```

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9（或 pnpm / yarn）
- 后端服务 [iot-gateway](../iot-gateway) 运行于 `http://localhost:4001`

### 安装与运行

```bash
# 克隆项目
git clone https://github.com/iotsink/iot-gateway-frontend.git
cd iot-gateway-frontend

# 安装依赖
npm install

# 复制环境配置
cp env_example .env

# 启动开发服务器（默认 http://localhost:3100）
npm run dev
```

### 构建生产版本

```bash
npm run build
```

构建产物输出到 `dist/` 目录，可部署到 Nginx 或任意静态文件服务器。

### 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `VITE_API_BASE_URL` | 后端 API 基础路径 | `/api/v1` |

### 开发服务器代理

开发模式下，Vite 已配置将 `/api` 请求代理到 `http://localhost:4001`，无需额外配置跨域。

## Nginx 部署参考

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:4001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## 页面预览

| 模块 | 说明 |
|------|------|
| 登录页 | 粒子动画背景 + 毛玻璃登录卡片 |
| 仪表盘 | 系统状态总览 |
| 产品管理 | 卡片/列表双视图，产品发布与撤回 |
| 物模型编辑 | 属性/事件/服务可视化定义，支持枚举、结构体、数组等复合类型 |
| 设备管理 | 卡片/列表双视图，MQTT 凭证一键复制 |
| 设备调试 | 属性实时监控与控制、服务调用、事件记录 |
| 数据统计 | ECharts 聚合图表、数据类型分布饼图、时序趋势柱状图 |

## 配套后端

本项目为前端部分，需配合 [iot-gateway](../iot-gateway) 后端服务运行。后端基于 NestJS + TypeORM + PostgreSQL + EMQX 构建。

## License

[MIT License](./LICENSE) &copy; 2026 [IoTSink](https://iotsink.com)
