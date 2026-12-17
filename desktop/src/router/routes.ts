import type { RouteRecordRaw } from 'vue-router'

export const routeNames = {
  home: 'home',
  xiangqi: 'xiangqi',
  flying: 'flying',
} as const

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: routeNames.home,
    component: () => import('@/views/home/HomeView.vue'),
    meta: { title: '棋类大厅' },
  },
  {
    path: '/xiangqi',
    name: routeNames.xiangqi,
    component: () => import('@/views/xiangqi/XiangqiView.vue'),
    meta: { title: '中国象棋' },
  },
  {
    path: '/flying',
    name: routeNames.flying,
    component: () => import('@/views/flying/FlyingView.vue'),
    meta: { title: '飞行棋' },
  },
]
