/**
 * 聚合视图注册表（FE-045 W4）
 * ------------------------------------------------------------------
 * 由各业务域 `src/features/<domain>/routes.ts` 声明的 component → 视图懒加载清单聚合而成。
 * 键集合、目标视图与历史别名必须与 `config/view-registry.baseline.json` 逐项一致，
 * 由 `npm run check:registry` 与 `router/__tests__/registrySnapshot.spec.ts` 守护。
 */
import { systemViewRoutes } from '@/features/system/routes'
import { monitorViewRoutes } from '@/features/monitor/routes'
import { dashboardViewRoutes } from '@/features/dashboard/routes'
import { profileViewRoutes } from '@/features/profile/routes'
import { workflowViewRoutes } from '@/features/workflow/routes'
import { dataViewRoutes } from '@/features/data/routes'
import { officeViewRoutes } from '@/features/office/routes'
import { integrationViewRoutes } from '@/features/integration/routes'
import { iotViewRoutes } from '@/features/iot/routes'
import { knowledgeViewRoutes } from '@/features/knowledge/routes'
import { lowcodeViewRoutes } from '@/features/lowcode/routes'

/** 按域聚合后的只读视图注册表 */
export const VIEW_REGISTRY: Record<string, () => Promise<unknown>> = Object.freeze({
  ...systemViewRoutes,
  ...monitorViewRoutes,
  ...dashboardViewRoutes,
  ...profileViewRoutes,
  ...workflowViewRoutes,
  ...dataViewRoutes,
  ...officeViewRoutes,
  ...integrationViewRoutes,
  ...iotViewRoutes,
  ...knowledgeViewRoutes,
  ...lowcodeViewRoutes,
})
