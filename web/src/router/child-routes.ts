const LayoutDefault = () => import('@/components/Layout/default.vue')

const childrenRoutes: Array<RouteRecordRaw> = [
  {
    path: 'skill-center',
    name: 'SkillCenter',
    component: () => import('@/views/skill-center.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: 'chat',
    meta: { requiresAuth: true },
    name: 'ChatRoot',
    redirect: {
      name: 'ChatIndex',
    },
    children: [
      {
        path: '',
        name: 'ChatIndex',
        component: () => import('@/views/chat/index.vue'),
      },
    ],
  },
  {
    path: 'datasource',
    name: 'DatasourceManager',
    component: () => import('@/views/datasource/datasource-manager.vue'),
    meta: { requiresAuth: true }, // 标记需要认证
  },
  {
    path: 'datasource/table/:dsId/:dsName',
    name: 'DatasourceTableList',
    component: () => import('@/views/datasource/datasource-table-list.vue'),
    meta: { requiresAuth: true }, // 标记需要认证
  },
  {
    path: 'llm-config',
    name: 'LLMConfig',
    component: () => import('@/views/system/config/llm-config.vue'),
    meta: { requiresAuth: true },
  },
]

export default childrenRoutes
