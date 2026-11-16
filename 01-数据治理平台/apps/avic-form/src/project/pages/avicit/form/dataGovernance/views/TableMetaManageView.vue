<!--
  表元数据管理视图组件
  功能：管理数据表的元数据信息，包括数据架构筛选、表列表展示、表元数据详情编辑和保存
-->
<template>
  <!-- 表元数据管理主容器 -->
  <div class="table-meta-manage-view">
    <!-- 页面标题栏 --><!-- 搜索栏：业务域筛选和关键词搜索 -->
    <div class="search-bar">
      <a-form layout="inline">
        <a-form-item label="数据架构">
          <a-select
            v-model="searchForm.domainCode"
            placeholder="请选择数据架构"
            style="width: 200px"
            allowClear
          >
            <a-select-option v-for="d in domainList" :key="d.code || d.id" :value="d.code || d.id">
              {{ d.name }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="搜索">
          <a-input
            v-model="searchForm.keyword"
            placeholder="按表名/中文名搜索"
            style="width: 240px"
            allowClear
          />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" @click="handleSearch" :loading="loading">
            <a-icon type="search" />
            查询
          </a-button>
          <a-button style="margin-left: 8px" @click="handleReset">
            <a-icon type="reload" />
            重置
          </a-button>
        </a-form-item>
      </a-form>
    </div>

    <!-- 内容主体：左侧表列表 + 右侧详情表单 -->
    <div class="content-body">
      <!-- 左侧：表列表面板 -->
      <div class="table-list-panel">
        <div class="panel-header">
          <span class="panel-title">表列表</span>
          <span class="panel-count">共 {{ pagination.total }} 条</span>
        </div>
        <a-spin :spinning="loading">
          <!-- 表列表容器 -->
          <div class="table-list">
            <div
              class="table-item"
              v-for="item in tableList"
              :key="item.id"
              :class="{ active: selectedTable && selectedTable.id === item.id }"
              @click="selectTable(item)"
            >
              <div class="table-item-header">
                <span class="table-name">{{ item.tableName }}</span>
                <span class="header-tags">
                  <a-tag v-if="item.layerType" :color="getLayerColor(item.layerType)" style="margin-left: 4px">
                    {{ item.layerType }}
                  </a-tag>
                </span>
              </div>
              <div class="table-item-name">{{ item.tableAlias || '暂无中文名' }}</div>
              <div class="table-item-meta">
                <span class="meta-item">
                  <svg-icon icon-class="user" class-name="meta-icon" />
                  {{ item.ownerUser || '未配置' }}
                </span>
                <span class="meta-item">
                  <svg-icon icon-class="apartment" class-name="meta-icon" />
                  {{ item.domainName || '未分类' }}
                </span>
              </div>
              <div class="table-item-footer">
                <span class="update-freq">
                  <svg-icon icon-class="clock" class-name="meta-icon" />
                  {{ item.updateFrequency || '未设置' }}
                </span>
                <span class="footer-tags">
                  <a-tag v-if="item.assetCategoryName" color="geekblue" style="margin-left: 4px; font-size: 11px">
                    {{ item.assetCategoryName }}
                  </a-tag>
                  <a-tag v-if="item.securityCategory" :color="getSecurityCategoryColor(item.securityCategory)" style="margin-left: 4px; font-size: 11px">
                    {{ getSecurityCategoryDisplayName(item.securityCategory) }}
                  </a-tag>
                </span>
              </div>
            </div>
          </div>
          <!-- 分页控件 -->
          <div class="pagination-wrapper">
            <a-pagination
              v-model="pagination.current"
              :page-size="pagination.pageSize"
              :total="pagination.total"
              :show-size-changer="false"
              :show-quick-jumper="false"
              size="small"
              @change="handlePageChange"
            />
          </div>
        </a-spin>
      </div>

      <!-- 右侧：表元数据详情面板 -->
      <div class="table-detail-panel">
        <div class="panel-header">
          <span class="panel-title">表元数据详情</span>
          <a-button
            v-if="selectedTable"
            size="small"
            type="link"
            icon="eye"
            @click="viewPhysicalStructure"
          >查看物理结构</a-button>
        </div>
        <a-spin :spinning="detailLoading">
          <!-- 详情表单：选中表时显示 -->
          <div v-if="selectedTable" class="detail-form">
            <a-form :form="form" layout="vertical">
              <a-row :gutter="24">
                <a-col :span="12">
                  <a-form-item label="表名">
                    <a-input v-model="form.tableName" disabled />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="表中文名">
                    <a-input v-model="form.tableAlias" placeholder="请输入表中文名" />
                  </a-form-item>
                </a-col>
              </a-row>
              <a-form-item label="业务描述">
                <a-textarea
                  v-model="form.description"
                  :rows="3"
                  placeholder="请输入业务描述"
                />
              </a-form-item>
              <a-row :gutter="24">
                <a-col :span="12">
                  <a-form-item label="数据负责人">
                    <a-input v-model="form.ownerUser" placeholder="请输入数据负责人" />
                  </a-form-item>
                </a-col>
                <a-col :span="12">
                  <a-form-item label="更新频率">
                    <a-select v-model="form.updateFrequency" placeholder="请选择更新频率">
                      <a-select-option v-for="opt in updateFrequencyOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
              </a-row>
              <a-row :gutter="24">
                <a-col :span="12">
                  <a-form-item label="数据量级">
                    <a-select v-model="form.dataVolume" placeholder="请选择数据量级">
                      <a-select-option v-for="opt in dataVolumeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
              </a-row>
              <a-row :gutter="24">
                <a-col :span="12">
                  <a-form-item label="所属数据架构">
                    <a-select v-model="form.domainId" placeholder="请选择数据架构">
                      <a-select-option v-for="d in domainList" :key="d.id" :value="d.id">
                        {{ d.name }}
                      </a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>
              </a-row>

              <!-- ====== V5.0 标签体系（与配置与字典标签一一对应） ====== -->
              <a-divider orientation="left">标签体系
                <span style="font-size:12px;color:#8c8c8c;font-weight:normal;margin-left:8px">字典来源：配置与字典模块</span>
              </a-divider>
              <a-tabs default-active-key="asset">
                <!-- 1. 资产分类标签 → 对应 配置与字典 → 资产分类目录 -->
                <a-tab-pane key="asset" tab="资产分类">
                  <div class="tab-source-hint">
                    <a-icon type="info-circle" style="color:#1890ff;margin-right:4px" />
                    字典来源：<a @click="navigateToConfig('asset-category')">配置与字典 → 资产分类目录</a>
                  </div>
                  <a-row :gutter="24">
                    <a-col :span="12">
                      <a-form-item label="资产分类编码">
                        <a-select
                          v-model="form.assetCategoryCode"
                          placeholder="请选择资产分类"
                          show-search
                          option-filter-prop="children"
                          @change="handleAssetCategoryChange"
                        >
                          <a-select-option
                            v-for="ac in labelOptions.assetCategories"
                            :key="ac.code"
                            :value="ac.code"
                          >
                            {{ assetCategoryOptionLabel(ac) }}
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="资产分类名称">
                        <a-input v-model="form.assetCategoryName" placeholder="自动填充或手动输入" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-tab-pane>

                <!-- 2. 安全分类分级标签（GB/T 43697）→ 对应 配置与字典 → 安全分类字典 -->
                <a-tab-pane key="security" tab="安全分类分级">
                  <div class="tab-source-hint">
                    <a-icon type="info-circle" style="color:#1890ff;margin-right:4px" />
                    字典来源：<a @click="navigateToConfig('security-dict')">配置与字典 → 安全分类字典（GB/T 43697）</a>
                  </div>
                  <a-row :gutter="24">
                    <a-col :span="12">
                      <a-form-item label="安全分类">
                        <a-select
                          v-model="form.securityCategory"
                          placeholder="请选择安全分类"
                          @change="handleSecurityCategoryChange"
                        >
                          <a-select-option
                            v-for="sc in labelOptions.securityCategories"
                            :key="sc.code"
                            :value="sc.code"
                          >
                            {{ sc.name }}
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                    </a-col>
                    <a-col :span="12">
                      <a-form-item label="安全级别">
                        <a-select
                          v-model="form.securityLevel"
                          placeholder="请选择安全级别"
                          :disabled="!form.securityCategory"
                        >
                          <a-select-option
                            v-for="sl in currentSecurityLevels"
                            :key="sl.code"
                            :value="sl.code"
                          >
                            {{ sl.name }}
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-tab-pane>

                <!-- 3. 业务归属标签 → 对应 配置与字典 → 业务域管理 -->
                <a-tab-pane key="domain" tab="数据架构归属">
                  <div class="tab-source-hint">
                    <a-icon type="info-circle" style="color:#1890ff;margin-right:4px" />
                    字典来源：<a @click="navigateToConfig('business-domain')">配置与字典 → 数据架构管理</a>
                  </div>
                  <a-row :gutter="24">
                    <a-col :span="24">
                      <a-form-item label="数据架构归属路径">
                        <a-input v-model="form.domainPath" placeholder="如：生产制造域/MES制造执行/工单主题（由数据架构树挂载生成）" />
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-tab-pane>

                <!-- 4. 数仓分层标签 → 对应 配置与字典 → 数仓分层架构 -->
                <a-tab-pane key="layer" tab="数仓分层">
                  <div class="tab-source-hint">
                    <a-icon type="info-circle" style="color:#1890ff;margin-right:4px" />
                    字典来源：<a @click="navigateToConfig('warehouse-layer')">配置与字典 → 数仓分层架构</a>
                  </div>
                  <a-row :gutter="24">
                    <a-col :span="24">
                      <a-form-item label="数仓分层">
                        <a-select v-model="form.layerType" placeholder="请选择数仓分层">
                          <a-select-option
                            v-for="lt in labelOptions.layerTypes"
                            :key="lt.code"
                            :value="lt.code"
                          >
                            {{ lt.code }} - {{ lt.name }}
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-tab-pane>

                <!-- 5. 业务标签 → 对应 配置与字典 → 业务标签字典 -->
                <a-tab-pane key="business-tag" tab="业务标签">
                  <div class="tab-source-hint">
                    <a-icon type="info-circle" style="color:#1890ff;margin-right:4px" />
                    字典来源：<a @click="navigateToConfig('business-tag')">配置与字典 → 业务标签字典</a>
                  </div>
                  <a-row :gutter="24">
                    <a-col :span="24">
                      <a-form-item label="业务标签">
                        <a-select
                          v-model="form.businessTags"
                          mode="multiple"
                          placeholder="请选择业务标签"
                          style="width: 100%"
                        >
                          <a-select-option v-for="tag in tagOptions" :key="tag.id" :value="tag.tagCode">
                            <a-tag :color="tag.tagColor" style="margin-right: 0;">{{ tag.tagName }}</a-tag>
                          </a-select-option>
                        </a-select>
                      </a-form-item>
                    </a-col>
                  </a-row>
                </a-tab-pane>
              </a-tabs>
            </a-form>
            <!-- 表单底部操作按钮 -->
            <div class="form-footer">
              <a-button type="primary" @click="handleSave" :loading="saving">
                <a-icon type="save" />
                保存
              </a-button>
              <a-button style="margin-left: 12px" @click="handleResetForm">
                <a-icon type="rollback" />
                重置
              </a-button>
            </div>
          </div>
          <!-- 空状态：未选择表时显示 -->
          <div v-else class="empty-detail">
            <a-empty description="请选择左侧表格查看详情" />
          </div>
        </a-spin>
      </div>
    </div>
  </div>
</template>

<script>
import tableMetaService from '../data/tableMetaService'
import businessDomainService from '../data/businessDomainService'
import labelDictService from '../data/labelDictService'
import businessTagService from '../data/businessTagService'
import { UPDATE_FREQUENCY_OPTIONS, DATA_VOLUME_OPTIONS } from '../data/dictConstants'
import SvgIcon from '../components/SvgIcon.vue'

export default {
  // 组件名称
  name: 'TableMetaManageView',
  components: { SvgIcon},
  // 响应式数据
  data() {
    return {
      loading: false,        // 列表加载状态
      detailLoading: false,  // 详情加载状态
      saving: false,         // 保存中状态
      // 搜索表单数据
      searchForm: {
        domainCode: null, // 数据架构编码（与 sourceBusinessMeta.domainId 字段对齐）
        keyword: ''     // 搜索关键词
      },
      // 分页配置
      pagination: {
        current: 1,     // 当前页码
        pageSize: 10,   // 每页条数
        total: 0        // 总条数
      },
      allTableList: [],    // 全量表列表数据（用于 Mock 模式本地筛选）
      tableList: [],       // 当前页表列表数据（筛选+分页后）
      selectedTable: null, // 当前选中的表
      domainList: [],      // 数据架构列表
      // 统一字典（见 data/dictConstants.js）
      updateFrequencyOptions: UPDATE_FREQUENCY_OPTIONS,
      dataVolumeOptions: DATA_VOLUME_OPTIONS,
      tagOptions: [], // 业务标签选项（从字典加载）
      // 详情表单数据
      form: {
        id: null,            // 表ID
        tableName: '',       // 表名
        tableAlias: '',      // 表中文名（与后端 Entity 字段对齐）
        description: '',     // 业务描述（与后端 Entity 字段对齐）
        ownerUser: '',       // 数据负责人（与后端 Entity 字段对齐）
        updateFrequency: '', // 更新频率
        dataVolume: '',      // 数据量级
        domainId: null,      // 数据架构ID
        businessTags: [],    // 业务标签
        // ====== V5.0 三套标签体系 ======
        assetCategoryCode: '',   // 资产分类编码
        assetCategoryName: '',   // 资产分类名称
        securityCategory: '',    // 安全分类
        securityLevel: '',       // 安全级别
        domainPath: '',          // 数据架构归属完整路径
        layerType: ''            // 数仓分层
      },
      // 标签体系选项（从后端 /label-dict/options 动态加载，Mock 模式回退到本地默认）
      labelOptions: {
        assetCategories: [],
        securityCategories: [],
        securityLevels: {},
        layerTypes: []
      }
    }
  },
  // 组件创建时生命周期钩子
  created() {
    // 加载业务域列表
    this.loadDomainList()
    // 加载表列表
    this.loadTableList()
    // 加载标签体系选项（从标签字典接口动态获取）
    this.loadLabelOptions()
    // 加载业务标签选项（从业务标签字典动态获取）
    this.loadTagOptions()
  },
  // keep-alive 激活时重新加载数据
  activated() {
    this.loadDomainList()
    this.loadTableList()
    this.loadLabelOptions()
    this.loadTagOptions()
  },
  // 计算属性
  computed: {
    /** 根据当前安全分类返回可选安全级别列表 */
    currentSecurityLevels() {
      if (!this.form.securityCategory) return []
      return this.labelOptions.securityLevels[this.form.securityCategory] || []
    }
  },
  // 方法集合
  methods: {
    /**
     * 资产分类编码变化时自动填充名称
     * @param {string} code - 选中的资产分类编码
     */
    handleAssetCategoryChange(code) {
      const found = this.labelOptions.assetCategories.find(ac => ac.code === code)
      // 2026-09-12 修：清空时 name 也要清 —— 否则出现「code 空 / name 有值」的不一致，
      // 展示方以 name 判断时会继续显示旧的资产分类。
      this.form.assetCategoryName = found ? found.name : ''
    },
    /**
     * 资产分类下拉项文案：按三级树层级缩进显示
     * 2026-09-12 收敛：选项来源改为 ASSET_CATEGORY 三级目录树（带 levelNum/parentId），
     *   一级=结构化/半结构化/非结构化，二三级=业务类别，用全角空格缩进体现层级。
     */
    assetCategoryOptionLabel(c) {
      const indent = '\u3000'.repeat(Math.max(0, (c.levelNum || 1) - 1))
      return indent + (c.name || '') + (c.code ? '（' + c.code + '）' : '')
    },

    /**
     * 业务标签展示文案：兼容「字典编码」与「历史中文文本」
     * 2026-09-12 收敛：写入值由 tagName 改为 tagCode（可 JOIN 字典）；
     *   历史数据可能是中文名或自定义业务词，按字典映射后原样兜底，避免展示成裸编码。
     */
    tagDisplayLabel(v) {
      if (!v) return ''
      const hit = (this.tagOptions || []).find(t => t.tagCode === v)
      return hit ? hit.tagName : v
    },


    /**
     * 安全分类变化时重置安全级别（因为不同分类的级别选项不同）
     */
    handleSecurityCategoryChange() {
      this.form.securityLevel = ''
    },

    /**
     * 获取数仓分层对应的颜色标签
     */
    getLayerColor(layer) {
      const colorMap = {
        'ODS': 'blue',
        'DWD': 'cyan',
        'DWS': 'purple',
        'ADS': 'gold'
      }
      return colorMap[layer] || 'default'
    },

    /**
     * 获取安全分类对应的颜色
     */
    getSecurityCategoryColor(category) {
      const colorMap = {
        'PERSONAL_INFO': 'orange',
        'ORG_BUSINESS': 'blue',
        'PUBLIC_DATA': 'green',
        'LEGAL_CONTROL': 'red'
      }
      return colorMap[category] || 'default'
    },

    /**
     * 获取安全分类的显示名称
     */
    getSecurityCategoryDisplayName(category) {
      const nameMap = {
        'PERSONAL_INFO': '个人信息',
        'ORG_BUSINESS': '组织经营',
        'PUBLIC_DATA': '公共数据',
        'LEGAL_CONTROL': '法定管控'
      }
      return nameMap[category] || category
    },

    /**
     * 加载标签体系选项
     * 生产模式：从后端 /label-dict/options 接口动态加载
     * Mock 模式：API 请求被拦截后回退到本地默认选项
     * @returns {Promise<void>} 无返回值
     */
    async loadLabelOptions() {
      try {
        const options = await labelDictService.getOptions()
        if (options && options.assetCategories) {
          this.labelOptions = options
        } else {
          // 生产数据源：接口未返回时保持空态，不再回退演示选项（2026-08-31 平台去 mock 整改）
          this.labelOptions = {}
        }
      } catch (e) {
        this.labelOptions = {}
      }
    },

    /**
     * 从业务标签字典服务加载标签选项（替代硬编码的 tagOptions）
     * Mock 模式通过 businessTagService 内置 MOCK_TAGS 自动返回
     * @returns {Promise<void>} 无返回值
     */
    async loadTagOptions() {
      try {
        const tags = await businessTagService.getList()
        this.tagOptions = tags.filter(t => t.status === 'ACTIVE')
      } catch (e) {
        // 异常时保留上次加载的选项，不清空
      }
    },

    /**
     * 获取本地默认标签选项（与配置与字典各视图 Mock 数据保持一致）
     * 资产分类 → 对应 AssetCategoryView
     * 安全分类分级 → 对应 SecurityDictView / ClassificationGbt43697View
     * 数仓分层 → 对应 WarehouseLayerView
     * @returns {Object} 标签选项对象
     */
    getMockLabelOptions() {
      return {
        assetCategories: [
          { code: 'STRUCT_CUSTOMER_BASIC', name: '客户基础信息' },
          { code: 'STRUCT_CUSTOMER', name: '客户类' },
          { code: 'STRUCT_ORDER_MAIN', name: '订单主数据' },
          { code: 'STRUCT_ORDER_DETAIL', name: '订单明细' },
          { code: 'STRUCT_ORDER', name: '订单类' },
          { code: 'STRUCT_PRODUCT_MASTER', name: '产品主数据' },
          { code: 'STRUCT_PRODUCT', name: '产品类' },
          { code: 'STRUCT_FINANCE', name: '财务类' },
          { code: 'STRUCT_MANUFACTURE', name: '生产制造类' },
          { code: 'STRUCT_MAINT', name: '维修保障类' },
          { code: 'STRUCT_FLIGHT', name: '飞行数据类' },
          { code: 'STRUCT_ENGINE', name: '发动机数据类' },
          { code: 'STRUCT_HR', name: '人力资源类' },
          { code: 'SEMI_LOG', name: '日志类' }
        ],
        securityCategories: [
          { code: 'PERSONAL_INFO', name: '个人信息类' },
          { code: 'ORG_BUSINESS', name: '组织经营类' },
          { code: 'PUBLIC_DATA', name: '公共数据类' },
          { code: 'LEGAL_CONTROL', name: '法定管控类' }
        ],
        securityLevels: {
          PERSONAL_INFO: [
            { code: 'PI-L1', name: 'L1-一般' },
            { code: 'PI-L2', name: 'L2-敏感' },
            { code: 'PI-L3', name: 'L3-重要' }
          ],
          ORG_BUSINESS: [
            { code: 'OB-L1', name: 'L1-内部' },
            { code: 'OB-L2', name: 'L2-商业秘密' },
            { code: 'OB-L3', name: 'L3-核心机密' }
          ],
          PUBLIC_DATA: [
            { code: 'PD-L1', name: 'L1-无条件开放' },
            { code: 'PD-L2', name: 'L2-有条件开放' },
            { code: 'PD-L3', name: 'L3-不予开放' }
          ],
          LEGAL_CONTROL: [
            { code: 'LC-L1', name: 'L1-一般管控' },
            { code: 'LC-L2', name: 'L2-严格管控' },
            { code: 'LC-L3', name: 'L3-重点管控' }
          ]
        },
        layerTypes: [
          { code: 'ODS', name: '贴源层' },
          { code: 'DWD', name: '明细事实层' },
          { code: 'DWS', name: '公共汇总层' },
          { code: 'DIM', name: '维度层' },
          { code: 'ADS', name: '应用层' }
        ]
      }
    },

    /**
     * 加载业务域列表（GET /business-domain/list）
     * @returns {Promise<void>} 无返回值
     */
    async loadDomainList() {
      try {
        const res = await businessDomainService.getList()
        this.domainList = res || []
      } catch (e) {
        // 接口异常时保持空态：硬编码「客户域/订单域/产品域」会让用户选中并不存在的域，
        // 绑定后产生脏数据（domainId 指向不存在的节点）。
        this.domainList = []
        this.$message.error('数据架构列表加载失败，请稍后重试')
      }
    },

    /**
     * 加载表列表（服务端筛选 + 分页）
     * @returns {Promise<void>} 无返回值
     */
    async loadTableList() {
      this.loading = true
      try {
        const params = {
          domainCode: this.searchForm.domainCode,
          keyword: this.searchForm.keyword,
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        }
        const res = await tableMetaService.getList(params)
        this.tableList = res.data
        this.pagination.total = res.total
      } catch (e) {
        // 生产数据源：接口异常时保持空态（2026-08-31 平台去 mock 整改）
        this.tableList = []
        this.pagination.total = 0
      } finally {
        this.loading = false
      }
    },

    /**
     * Mock 模式本地筛选+分页
     * 根据 searchForm.domainCode 和 searchForm.keyword 过滤 allTableList，再按 pagination 分页
     * @returns {void} 无返回值
     */
    applyFilterAndPaging() {
      let list = this.allTableList

      // 业务域筛选（按 code 匹配，兼容 domainId/domainCode/domainName 字段）
      if (this.searchForm.domainCode != null && this.searchForm.domainCode !== '') {
        list = list.filter(item => {
          const dcode = item.domainId != null ? item.domainId : item.domainCode
          return dcode === this.searchForm.domainCode
        })
      }

      // 关键词搜索（表名 / 中文名）
      const kw = (this.searchForm.keyword || '').trim().toLowerCase()
      if (kw) {
        list = list.filter(item => {
          const name = (item.tableName || '').toLowerCase()
          const alias = (item.tableAlias || item.tableCnName || '').toLowerCase()
          return name.indexOf(kw) > -1 || alias.indexOf(kw) > -1
        })
      }

      // 更新总数
      this.pagination.total = list.length

      // 分页
      const start = (this.pagination.current - 1) * this.pagination.pageSize
      this.tableList = list.slice(start, start + this.pagination.pageSize)
    },

    /**
     * 处理搜索按钮点击
     * @returns {void} 无返回值
     */
    handleSearch() {
      this.pagination.current = 1
      this.loadTableList()
    },

    /**
     * 处理重置按钮点击
     * @returns {void} 无返回值
     */
    handleReset() {
      this.searchForm = {
        domainCode: null,
        keyword: ''
      }
      this.pagination.current = 1
      this.loadTableList()
    },

    /**
     * 处理分页变化
     * @param {number} page - 目标页码
     * @returns {void} 无返回值
     */
    handlePageChange(page) {
      this.pagination.current = page
      this.loadTableList()
    },

    /**
     * 选择表并加载详情
     * @param {Object} item - 表数据对象
     * @returns {Promise<void>} 无返回值
     */
    async selectTable(item) {
      this.selectedTable = item
      this.detailLoading = true
      try {
        const data = await tableMetaService.getDetail(item.id)
        this.form = { ...data }
      } catch (e) {
        const alias = item.tableAlias || ''
        this.form = {
          id: item.id,
          tableName: item.tableName,
          tableAlias: alias,
          description: '这是' + item.tableName + '的详细业务描述，包含核心业务数据。',
          ownerUser: item.ownerUser || '',
          updateFrequency: item.updateFrequency,
          dataVolume: '百万级',
          domainId: this.searchForm.domainCode || 1,
          businessTags: ['核心资产', '高频访问'],
          // ====== V5.0 三套标签体系默认值 ======
          assetCategoryCode: item.assetCategoryCode || 'STRUCT_CUSTOMER_BASIC',
          assetCategoryName: item.assetCategoryName || '客户基础信息',
          securityCategory: item.securityCategory || 'ORG_BUSINESS',
          securityLevel: item.securityLevel || 'OB-L1',
          domainPath: item.domainPath || '',
          layerType: item.layerType || 'DWD'
        }
      } finally {
        this.detailLoading = false
      }
    },

    /**
     * 保存表元数据
     * @returns {Promise<void>} 无返回值
     */
    async handleSave() {
      this.saving = true
      try {
        if (this.form.id) {
          await tableMetaService.update(this.form.id, this.form)
        } else {
          await tableMetaService.create(this.form)
        }
        this.$message.success('保存成功')
        this.loadTableList()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || e))
      } finally {
        this.saving = false
      }
    },

    /**
     * 导航到配置与字典模块的指定Tab页面
     * @param {string} tabKey - MetaConfigCenter 的 activeTab key
     * @returns {void}
     */
    navigateToConfig(tabKey) {
      this.$emit('navigate', {
        path: 'meta-config',
        params: { activeTab: tabKey }
      })
    },

    /**
     * 跳转到元数据工作台查看该表的物理结构
     * 通过 navigate 事件向上传递，由 DbMonitorIndex 处理页面切换
     */
    viewPhysicalStructure() {
      if (!this.selectedTable) return
      this.$emit('navigate', {
        path: 'meta-workspace',
        params: { highlightType: this.selectedTable.tableName }
      })
    },

    /**
     * 重置表单为选中表的原始数据
     * @returns {void} 无返回值
     */
    handleResetForm() {
      if (this.selectedTable) {
        this.selectTable(this.selectedTable)
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.table-meta-manage-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: @space-lg;
  background: @bg-color-page;
  padding: @space-lg;
}

/* 页面标题栏 */

.title-icon {
  color: @brand-primary;
  margin-right: @space-xs;
  font-size: @font-size-h2;
}

.search-bar {
  background: @bg-color;
  padding: @space-lg @space-xl;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  flex-shrink: 0;
  border: 1px solid @border-color;

  ::v-deep .ant-form-item {
    margin-bottom: 0;
  }
}

.content-body {
  flex: 1;
  display: flex;
  gap: @space-lg;
  min-height: 0;
}

.table-list-panel,
.table-detail-panel {
  background: @bg-color;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid @border-color;
}

.table-list-panel {
  width: 380px;
  flex-shrink: 0;
}

.table-detail-panel {
  flex: 1;
  min-width: 0;
}

.panel-header {
  padding: 14px 16px;
  border-bottom: 1px solid @border-color-split;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;

  .panel-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
    letter-spacing: @letter-spacing-h2;
  }

  .panel-count {
    font-size: @font-size-body;
    color: @text-color-muted;
  }
}

.table-list {
  flex: 1;
  overflow-y: auto;
  padding: @space-sm;
}

.table-item {
  padding: @space-md @space-lg;
  border-radius: 8px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  margin-bottom: @space-xs;
  border: 1px solid transparent;

  &:hover {
    background: @bg-color-light;
  }

  &.active {
    background: @brand-primary-light;
    border-color: @brand-primary;
  }

  .table-item-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: @space-xs;
  }

  .table-name {
    font-size: 14px;
    font-weight: @font-weight-semibold;
    color: @text-color;
    font-family: @font-family-data;
  }

  .table-item-name {
    font-size: @font-size-body;
    color: @text-color-secondary;
    margin-bottom: @space-md;
  }

  .table-item-meta {
    display: flex;
    gap: @space-xl;
    margin-bottom: @space-md;

    .meta-item {
      display: flex;
      align-items: center;
      gap: @space-xs;
      font-size: @font-size-sm;
      color: @text-color-muted;

      .meta-icon {
        font-size: @font-size-sm;
      }
    }
  }

  .table-item-footer {
    .update-freq {
      display: inline-flex;
      align-items: center;
      gap: @space-xs;
      font-size: @font-size-sm;
      color: @success-color;
      background: rgba(5, 150, 105, 0.06);
      padding: 2px @space-sm;
      border-radius: 10px;
    }
  }
}

.pagination-wrapper {
  padding: @space-md;
  border-top: 1px solid @border-color-split;
  display: flex;
  justify-content: center;
  flex-shrink: 0;
}

.detail-form {
  flex: 1;
  overflow-y: auto;
  padding: @space-xl @space-2xl;
}

/* 标签体系Tab内的字典来源提示 */
.tab-source-hint {
  font-size: 12px;
  color: #8c8c8c;
  padding: 6px 12px;
  background: #f0f5ff;
  border-radius: 4px;
  margin-bottom: 12px;
  border-left: 3px solid #1890ff;

  a {
    color: #1890ff;
    cursor: pointer;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

.form-footer {
  padding: @space-lg @space-2xl;
  border-top: 1px solid @border-color-split;
  text-align: right;
  flex-shrink: 0;
}

.empty-detail {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
