/**
 * 代码生成器-数据源/配置/历史管理 composable
 * ------------------------------------------------------------------
 * 维护数据源、生成配置与生成历史的列表、对话框表单与 CRUD 动作，
 * 供生成器页面复用；接口调用沿用 @/api/generator 域封装。
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessageBox } from 'element-plus/es/components/message-box/index.mjs'
import { ElMessage } from 'element-plus/es/components/message/index.mjs'
import type { FormInstance, FormRules } from 'element-plus'
import {
  listDataSources,
  createDataSource,
  updateDataSource,
  deleteDataSource,
  testDataSourceConnection,
  listTables,
  listGeneratorConfigs,
  createGeneratorConfig,
  updateGeneratorConfig,
  deleteGeneratorConfig,
  generateCode,
  getTableColumns,
  listGenerateHistory,
  type DataSource,
  type TableInfo,
  type ColumnInfo,
  type GeneratorConfig,
  type GenerateHistory,
} from '@/api/generator'
import type { PageQuery } from '@/types'
import { showError } from '@/utils/request'

/**
 * 创建代码生成器管理状态与动作。
 *
 * @returns 数据源/配置/历史相关的响应式状态与动作方法
 */
export function useGeneratorManagement() {
  // 当前激活的标签页
  const activeTab = ref('datasource')
  // 数据源列表加载状态
  const loading = ref(false)
  // 数据源列表
  const datasources = ref<DataSource[]>([])

  // 数据库类型对应的标签颜色映射
  const dbTypeTagMap: Record<string, string> = {
    mysql: 'primary',
    postgresql: 'success',
    oracle: 'warning',
    sqlserver: 'info',
  }

  // 数据源对话框状态
  const datasourceDialogVisible = ref(false)
  const datasourceFormRef = ref<FormInstance>()
  // 数据源表单数据
  const datasourceForm = reactive<Partial<DataSource>>({
    name: '',
    dbType: 'mysql',
    host: '',
    port: 3306,
    database: '',
    username: '',
    password: '',
    status: 1,
  })

  // 数据源表单验证规则
  const datasourceRules: FormRules = {
    name: [{ required: true, message: '请输入数据源名称', trigger: 'blur' }],
    dbType: [{ required: true, message: '请选择数据库类型', trigger: 'change' }],
    host: [{ required: true, message: '请输入主机地址', trigger: 'blur' }],
    port: [{ required: true, message: '请输入端口', trigger: 'blur' }],
    database: [{ required: true, message: '请输入数据库名', trigger: 'blur' }],
    username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  }

  // 数据表对话框状态
  const tablesDialogVisible = ref(false)
  const tables = ref<TableInfo[]>([])
  const tablesLoading = ref(false)
  const currentDatasourceId = ref<number>()

  // 生成配置相关状态
  const configLoading = ref(false)
  const configs = ref<GeneratorConfig[]>([])
  const configQuery = reactive<PageQuery>({ page: 1, size: 10 })
  const configTotal = ref(0)

  const configDialogVisible = ref(false)
  const configFormRef = ref<FormInstance>()
  const configForm = reactive<Partial<GeneratorConfig>>({
    datasourceId: undefined,
    tableName: '',
    moduleName: '',
    packageName: '',
    author: '',
    tablePrefix: '',
    businessName: '',
    className: '',
    functionName: '',
  })

  const configRules: FormRules = {
    datasourceId: [{ required: true, message: '请选择数据源', trigger: 'change' }],
    tableName: [{ required: true, message: '请选择表名', trigger: 'change' }],
    moduleName: [{ required: true, message: '请输入模块名', trigger: 'blur' }],
    packageName: [{ required: true, message: '请输入包名', trigger: 'blur' }],
    businessName: [{ required: true, message: '请输入业务名称', trigger: 'blur' }],
    className: [{ required: true, message: '请输入类名', trigger: 'blur' }],
    functionName: [{ required: true, message: '请输入功能名称', trigger: 'blur' }],
  }

  const historyDialogVisible = ref(false)
  const historyLoading = ref(false)
  const history = ref<GenerateHistory[]>([])
  const historyQuery = reactive<PageQuery>({ page: 1, size: 10 })
  const historyTotal = ref(0)
  /** 当前查看历史记录的生成配置 */
  const historyConfig = ref<GeneratorConfig | null>(null)
  /** 历史弹窗标题用的配置标识 */
  const historyConfigLabel = ref('')

  /**
   * 加载数据源列表
   */
  async function loadDataSources() {
    loading.value = true
    try {
      datasources.value = await listDataSources()
    } catch (error) {
      showError(error, '加载数据源失败')
    } finally {
      loading.value = false
    }
  }

  /**
   * 打开新增数据源对话框
   */
  function handleAddDataSource() {
    Object.assign(datasourceForm, {
      id: undefined,
      name: '',
      dbType: 'mysql',
      host: '',
      port: 3306,
      database: '',
      username: '',
      password: '',
      status: 1,
    })
    datasourceDialogVisible.value = true
  }

  /**
   * 打开编辑数据源对话框
   */
  function handleEditDataSource(row: DataSource) {
    Object.assign(datasourceForm, { ...row, password: '' })
    datasourceDialogVisible.value = true
  }

  /**
   * 提交数据源表单(新增或编辑)
   */
  async function submitDataSource() {
    if (!datasourceFormRef.value) return
    await datasourceFormRef.value.validate()
    try {
      if (datasourceForm.id) {
        await updateDataSource(datasourceForm.id, datasourceForm as DataSource)
        ElMessage.success('更新成功')
      } else {
        await createDataSource(datasourceForm as DataSource)
        ElMessage.success('创建成功')
      }
      datasourceDialogVisible.value = false
      await loadDataSources()
    } catch (error) {
      showError(error, '操作失败')
    }
  }

  /**
   * 测试数据源连接（按已保存的数据源 ID，由后端校验连通性）
   */
  async function handleTestConnection(row: DataSource) {
    if (!row.id) return
    try {
      const ok = await testDataSourceConnection(row.id)
      if (ok) {
        ElMessage.success('连接成功')
      } else {
        ElMessage.error('连接失败')
      }
    } catch (error) {
      showError(error, '测试连接失败')
    }
  }

  /**
   * 查看数据源下的数据表列表（弹窗展示）
   * @param row 目标数据源行
   */
  async function handleViewTables(row: DataSource) {
    if (!row.id) return
    currentDatasourceId.value = row.id
    tablesLoading.value = true
    tablesDialogVisible.value = true
    try {
      tables.value = await listTables(row.id)
    } catch (error) {
      showError(error, '加载表列表失败')
    } finally {
      tablesLoading.value = false
    }
  }

  /** 字段明细对话框可见性 */
  const columnsDialogVisible = ref(false)
  /** 字段明细加载中 */
  const columnsLoading = ref(false)
  /** 当前查看字段的表名 */
  const columnsTableName = ref('')
  /** 字段列表 */
  const columns = ref<ColumnInfo[]>([])

  /**
   * 查看数据表字段明细（复用表列表对话框所在数据源上下文）
   * @param row 目标表行
   */
  async function handleViewColumns(row: TableInfo) {
    if (!currentDatasourceId.value) return
    columnsTableName.value = row.tableName
    columnsLoading.value = true
    columnsDialogVisible.value = true
    try {
      columns.value = await getTableColumns(currentDatasourceId.value, row.tableName)
    } catch (error) {
      showError(error, '加载字段明细失败')
    } finally {
      columnsLoading.value = false
    }
  }

  /**
   * 删除数据源（二次确认后删除并刷新列表）
   * @param row 目标数据源行
   */
  async function handleDeleteDataSource(row: DataSource) {
    if (!row.id) return
    await ElMessageBox.confirm('确认删除该数据源?', '提示', { type: 'warning' })
    try {
      await deleteDataSource(row.id)
      ElMessage.success('删除成功')
      await loadDataSources()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  /**
   * 分页加载生成配置列表
   */
  async function loadConfigs() {
    configLoading.value = true
    try {
      const result = await listGeneratorConfigs(configQuery)
      configs.value = result.list || []
      configTotal.value = result.total
    } catch (error) {
      showError(error, '加载配置失败')
    } finally {
      configLoading.value = false
    }
  }

  /**
   * 打开新建生成配置弹窗（表单恢复默认值）
   */
  function handleAddConfig() {
    Object.assign(configForm, {
      id: undefined,
      datasourceId: undefined,
      tableName: '',
      moduleName: '',
      packageName: '',
      author: '',
      tablePrefix: '',
      businessName: '',
      className: '',
      functionName: '',
    })
    configDialogVisible.value = true
  }

  /**
   * 打开编辑生成配置弹窗（回填所选行）
   * @param row 目标配置行
   */
  function handleEditConfig(row: GeneratorConfig) {
    Object.assign(configForm, row)
    configDialogVisible.value = true
  }

  /**
   * 配置表单数据源变更时联动刷新可选表列表
   * @param datasourceId 新选中的数据源 ID
   */
  async function handleDatasourceChange(datasourceId: number) {
    currentDatasourceId.value = datasourceId
    try {
      tables.value = await listTables(datasourceId)
    } catch (error) {
      showError(error, '加载表列表失败')
    }
  }

  /**
   * 从表列表弹窗快捷创建配置：按表名推导业务名/类名预填表单
   * @param table 所选数据表信息
   */
  async function handleConfigFromTable(table: TableInfo) {
    const tableName = table.tableName
    // 去掉表前缀并把下划线命名转为大驼峰，如 sys_user_role → UserRole
    const businessName = tableName.replace(/^[a-z]+_/i, '').replace(/_([a-z])/g, (_, c) => c.toUpperCase())
    const className = businessName.charAt(0).toUpperCase() + businessName.slice(1)

    Object.assign(configForm, {
      datasourceId: currentDatasourceId.value,
      tableName,
      businessName,
      className,
      functionName: table.tableComment || className,
    })
    tablesDialogVisible.value = false
    configDialogVisible.value = true
  }

  /**
   * 提交生成配置：按有无 id 区分创建/更新，成功后刷新列表
   */
  async function submitConfig() {
    if (!configFormRef.value) return
    await configFormRef.value.validate()
    try {
      if (configForm.id) {
        await updateGeneratorConfig(configForm.id, configForm as GeneratorConfig)
        ElMessage.success('更新成功')
      } else {
        await createGeneratorConfig(configForm as GeneratorConfig)
        ElMessage.success('创建成功')
      }
      configDialogVisible.value = false
      await loadConfigs()
    } catch (error) {
      showError(error, '操作失败')
    }
  }

  /**
   * 删除生成配置（二次确认后删除并刷新列表）
   * @param row 目标配置行
   */
  async function handleDeleteConfig(row: GeneratorConfig) {
    if (!row.id) return
    await ElMessageBox.confirm('确认删除该配置?', '提示', { type: 'warning' })
    try {
      await deleteGeneratorConfig(row.id)
      ElMessage.success('删除成功')
      await loadConfigs()
    } catch (error) {
      showError(error, '删除失败')
    }
  }

  /**
   * 执行代码生成（确认后按配置生成全部文件）
   * @param row 目标配置行
   */
  async function handleGenerate(row: GeneratorConfig) {
    if (!row.id) return
    await ElMessageBox.confirm('确认生成代码?', '提示', { type: 'info' })
    try {
      const files = await generateCode(row.id)
      const okCount = files.filter((f) => f.success !== false).length
      const failCount = files.length - okCount
      ElMessage.success(`代码生成完成，成功 ${okCount} 个文件${failCount > 0 ? `，失败 ${failCount} 个` : ''}`)
    } catch (error) {
      showError(error, '生成失败')
    }
  }

  /**
   * 打开指定配置的生成历史弹窗
   * @param row 目标配置行
   */
  async function handleShowHistory(row: GeneratorConfig) {
    if (!row.id) return
    historyConfig.value = row
    historyConfigLabel.value = `${row.tableName}（${row.functionName || row.className || `#${row.id}`}）`
    historyDialogVisible.value = true
    historyQuery.page = 1
    await loadHistory()
  }

  /**
   * 分页加载当前配置的代码生成历史
   */
  async function loadHistory() {
    if (!historyConfig.value?.id) return
    historyLoading.value = true
    try {
      const result = await listGenerateHistory(historyConfig.value.id, historyQuery)
      history.value = result.list || []
      historyTotal.value = result.total
    } catch (error) {
      showError(error, '加载历史记录失败')
    } finally {
      historyLoading.value = false
    }
  }

  // 挂载时加载数据源与生成配置
  onMounted(() => {
    loadDataSources()
    loadConfigs()
  })

  return {
    activeTab,
    loading,
    datasources,
    dbTypeTagMap,
    datasourceDialogVisible,
    datasourceFormRef,
    datasourceForm,
    datasourceRules,
    tablesDialogVisible,
    tables,
    tablesLoading,
    currentDatasourceId,
    configLoading,
    configs,
    configQuery,
    configTotal,
    configDialogVisible,
    configFormRef,
    configForm,
    configRules,
    historyDialogVisible,
    historyLoading,
    history,
    historyQuery,
    historyTotal,
    historyConfig,
    historyConfigLabel,
    loadDataSources,
    handleAddDataSource,
    handleEditDataSource,
    submitDataSource,
    handleTestConnection,
    handleViewTables,
    columnsDialogVisible,
    columnsLoading,
    columnsTableName,
    columns,
    handleViewColumns,
    handleDeleteDataSource,
    loadConfigs,
    handleAddConfig,
    handleEditConfig,
    handleDatasourceChange,
    handleConfigFromTable,
    submitConfig,
    handleDeleteConfig,
    handleGenerate,
    handleShowHistory,
    loadHistory,
  }
}
