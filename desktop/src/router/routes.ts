import type { RouteRecordRaw } from 'vue-router'

export const routeNames = {
  xiangqi: 'xiangqi',
} as const

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: routeNames.xiangqi,
    component: () => import('@/views/xiangqi/XiangqiView.vue'),
    meta: { title: '中国象棋' },
  },
]
