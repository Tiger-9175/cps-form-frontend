<!--
  概念模型设计器（ConceptModelDesigner）
  三层建模体系第一层 — 面向业务人员，识别业务实体与关系

  布局：左侧模型列表 | 中间 ER 关系图(ECharts) | 右侧实体/关系属性面板
  功能：模型管理、实体管理、ER关系图可视化、关系管理、派生为逻辑模型
-->
<template>
  <div class="concept-model-designer">
    <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->
    <!-- 原页面操作按钮（新建模型）已合并至顶栏，此处保留刷新操作 -->

    <!-- 三栏布局 -->
    <div class="designer-layout">
      <!-- ========== 左侧：模型列表 ========== -->
      <div class="left-panel">
        <div class="panel-header">
          <span>模型列表</span>
          <a-input-search v-model="searchKeyword" placeholder="搜索模型..." size="small" allowClear style="width: 140px" @search="loadModels" />
        </div>
        <a-spin :spinning="loading">
          <div class="model-list">
            <div
              v-for="m in modelList"
              :key="m.id"
              class="model-item"
              :class="{ active: currentModel && currentModel.id === m.id }"
              @click="selectModel(m)"
            >
              <div class="model-item-header">
                <span class="model-item-name">{{ m.modelName }}</span>
                <a-tag :color="m.status === 'PUBLISHED' ? 'green' : 'gold'" size="small">
                  {{ m.status === 'PUBLISHED' ? '已发布' : '草稿' }}
                </a-tag>
              </div>
              <div class="model-item-meta">
                <span class="model-item-path">
                  <a-tag class="path-tag" color="purple">{{ m.businessDomainName || '未分类' }}</a-tag>
                  <a-icon type="right" class="path-arrow" />
                  <a-tag class="path-tag" color="geekblue">{{ m.subjectArea || '未分类' }}</a-tag>
                </span>
                <span class="entity-count">
                  {{ m.entityCount != null ? m.entityCount : (m.entities ? m.entities.length : 0) }} 实体
                  ·
                  {{ m.relationCount != null ? m.relationCount : (m.relations ? m.relations.length : 0) }} 关系
                </span>
              </div>
            </div>
            <a-empty v-if="!modelList.length" description="暂无模型" :image-style="{ height: '50px' }" />
          </div>
        </a-spin>
      </div>

      <!-- ========== 中间：ER 关系图 ========== -->
      <div class="center-panel">
        <template v-if="currentModel">
          <!-- 模型信息栏 -->
          <div class="model-info-bar">
            <span class="model-title">{{ currentModel.modelName }}</span>
            <a-tag color="purple">{{ currentModel.businessDomainName || '未分类' }}</a-tag>
            <a-icon type="right" style="font-size:10px;color:#bbb" />
            <a-tag color="geekblue">{{ currentModel.subjectArea || '未分类' }}</a-tag>
            <a-tag :color="currentModel.status === 'PUBLISHED' ? 'green' : 'gold'">
              {{ currentModel.status === 'PUBLISHED' ? '已发布' : '草稿' }}
            </a-tag>
            <span class="model-actions">
              <a-button-group size="small">
                <a-button icon="edit" @click="openEditModel">编辑</a-button>
                <a-button icon="plus" @click="openAddEntity">添加实体</a-button>
                <a-button icon="fork" @click="openAddRelation">添加关系</a-button>
                <a-button icon="arrow-right" type="primary" @click="openDeriveDialog">派生逻辑模型</a-button>
                <a-button icon="delete" style="color:#ff4d4f" @click="confirmDeleteModel" />
              </a-button-group>
            </span>
          </div>
          <div class="model-desc">{{ currentModel.description || '暂无描述' }}</div>

          <!-- ER 图容器 -->
          <div class="er-chart-container">
            <div ref="erChartRef" class="er-chart"></div>
            <a-empty v-if="!currentModel.entities || currentModel.entities.length === 0"
              description="暂无实体，点击「添加实体」开始建模"
              :image-style="{ height: '60px' }"
              style="padding-top: 100px" />
          </div>

          <!-- 实体列表表格 -->
          <div class="entity-table-section">
            <div class="section-title">实体清单 ({{ currentModel.entities ? currentModel.entities.length : 0 }})</div>
            <a-table
              v-if="currentModel.entities && currentModel.entities.length"
              :data-source="currentModel.entities"
              :pagination="false"
              size="small"
              row-key="id"
              :columns="entityColumns"
            >
              <span slot="action" slot-scope="text, record">
                <a-button type="link" size="small" @click="editEntity(record)">编辑</a-button>
                <a-popconfirm title="删除实体会同时删除关联关系，确定？" @confirm="deleteEntity(record)">
                  <a-button type="link" size="small" style="color:#ff4d4f">删除</a-button>
                </a-popconfirm>
              </span>
            </a-table>
          </div>

          <!-- 关系列表表格 -->
          <div class="relation-table-section">
            <div class="section-title">关系清单 ({{ currentModel.relations ? currentModel.relations.length : 0 }})</div>
            <a-table
              v-if="currentModel.relations && currentModel.relations.length"
              :data-source="currentModel.relations"
              :pagination="false"
              size="small"
              row-key="id"
              :columns="relationColumns"
            >
              <span slot="relationType" slot-scope="text">
                <a-tag :color="getRelationColor(text)">{{ getRelationLabel(text) }}</a-tag>
              </span>
              <span slot="action" slot-scope="text, record">
                <a-button type="link" size="small" @click="openEditRelation(record)">编辑</a-button>
                <a-popconfirm title="确定删除该关系？" @confirm="deleteRelation(record)">
                  <a-button type="link" size="small" style="color:#ff4d4f">删除</a-button>
                </a-popconfirm>
              </span>
            </a-table>
          </div>
        </template>

        <div v-else class="no-model-selected">
          <a-empty description="选择左侧模型或新建模型开始设计" />
        </div>
      </div>
    </div>

    <!-- ========== 新建/编辑模型弹窗 ========== -->
    <a-modal
      :visible="modelModalVisible"
      :title="editingModelId ? '编辑模型' : '新建概念模型'"
      :mask-closable="false"
      :confirm-loading="saving"
      @ok="saveModel"
      @cancel="modelModalVisible = false"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="模型名称" required>
          <a-input v-model="modelForm.modelName" placeholder="如：飞行域概念模型" />
        </a-form-item>
        <a-form-item label="数据架构" required>
          <a-select v-model="modelForm.businessDomainId" placeholder="选择数据架构" allow-clear @change="onBusinessDomainChange">
            <a-select-option v-for="d in domainRootOptions" :key="d.id" :value="d.id">{{ d.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="主题域">
          <a-select v-model="modelForm.subjectArea" placeholder="选择数据架构后选择主题域" allow-clear :disabled="!modelForm.businessDomainId">
            <a-select-option v-for="s in subjectOptions" :key="s.id" :value="s.name">{{ s.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="modelForm.description" :rows="3" placeholder="模型描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- ========== 添加/编辑实体弹窗 ========== -->
    <a-modal
      :visible="entityModalVisible"
      :title="editingEntityId ? '编辑实体' : '添加概念实体'"
      :mask-closable="false"
      :confirm-loading="saving"
      @ok="saveEntity"
      @cancel="entityModalVisible = false"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="实体名称" required>
          <a-input v-model="entityForm.entityName" placeholder="如：航班" />
        </a-form-item>
        <a-form-item label="实体编码" required>
          <a-input v-model="entityForm.entityCode" placeholder="如：FLIGHT（大写英文）" />
        </a-form-item>
        <a-form-item label="业务术语">
          <a-select
            v-model="entityForm.businessTermId"
            placeholder="输入名称/编码模糊搜索（可选）"
            allow-clear
            show-search
            :filter-option="filterTermOption"
            @change="onTermChange"
          >
            <a-select-opt-group v-for="g in termGroups" :key="g.domainName" :label="g.domainName">
              <a-select-option v-for="t in g.terms" :key="t.id" :value="t.id">
                {{ t.termName }}（{{ t.termCode }}）
              </a-select-option>
            </a-select-opt-group>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="entityForm.description" :rows="2" placeholder="实体描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- ========== 添加关系弹窗 ========== -->
    <a-modal
      :visible="relationModalVisible"
      :title="editingRelationId ? '编辑实体关系' : '添加实体关系'"
      :mask-closable="false"
      :confirm-loading="saving"
      @ok="saveRelation"
      @cancel="relationModalVisible = false"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="源实体" required>
          <a-select v-model="relationForm.sourceEntityId" placeholder="选择源实体" @change="onRelationSourceChange">
            <a-select-option v-for="e in currentModelEntities" :key="e.id" :value="e.id">
              {{ e.entityName }} ({{ e.entityCode }})
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="目标实体" required>
          <a-select v-model="relationForm.targetEntityId" placeholder="选择目标实体" @change="onRelationTargetChange">
            <a-select-option v-for="e in currentModelEntities" :key="e.id" :value="e.id">
              {{ e.entityName }} ({{ e.entityCode }})
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="关系类型" required>
          <a-select v-model="relationForm.relationType" placeholder="选择关系类型">
            <a-select-option value="ONE_TO_ONE">一对一 (1:1)</a-select-option>
            <a-select-option value="ONE_TO_MANY">一对多 (1:N)</a-select-option>
            <a-select-option value="MANY_TO_MANY">多对多 (M:N)</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="关系名称">
          <a-input v-model="relationForm.relationName" placeholder="如：包含航段" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="relationForm.description" :rows="2" placeholder="关系描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- ========== 派生逻辑模型弹窗 ========== -->
    <a-modal
      :visible="deriveModalVisible"
      title="派生为逻辑模型"
      :mask-closable="false"
      :confirm-loading="deriving"
      @ok="executeDerive"
      @cancel="deriveModalVisible = false"
    >
      <a-alert message="系统将自动把概念实体转换为逻辑表，实体编码转为表名" type="info" show-icon style="margin-bottom: 16px" />
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="逻辑模型名称" required>
          <a-input v-model="deriveForm.logicalModelName" placeholder="如：飞行域逻辑模型_DWD" />
        </a-form-item>
        <a-form-item label="目标分层" required>
          <a-select v-model="deriveForm.layerCode" placeholder="选择数仓分层">
            <a-select-option value="ODS">ODS 贴源层</a-select-option>
            <a-select-option value="DWD">DWD 明细层</a-select-option>
            <a-select-option value="DWS">DWS 汇总层</a-select-option>
            <a-select-option value="DIM">DIM 维度层</a-select-option>
            <a-select-option value="ADS">ADS 应用层</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import conceptModelService from '../data/conceptModelService'
import businessDomainService from '../data/businessDomainService'
import businessTermService from '../data/businessTermService'

export default {
  name: 'ConceptModelDesigner',
  data() {
    return {
      loading: false,
      saving: false,
      deriving: false,
      searchKeyword: '',
      modelList: [],
      currentModel: null,
      domainTree: [],
      domainRootOptions: [],
      // 业务域ID → 名称映射（用于术语按业务域分组）
      domainNameMap: {},
      // 业务术语下拉选项（与「数据标准 → 业务术语管理 → 术语字典」同源）
      termOptions: [],
      // ER 图实例
      erChart: null,
      // 模型弹窗
      modelModalVisible: false,
      editingModelId: null,
      modelForm: { modelName: '', subjectArea: '', businessDomainId: null, description: '' },
      // 实体弹窗
      entityModalVisible: false,
      editingEntityId: null,
      entityForm: { entityName: '', entityCode: '', businessTermId: null, businessTermName: '', description: '' },
      // 关系弹窗
      relationModalVisible: false,
      editingRelationId: null,
      relationForm: { sourceEntityId: null, targetEntityId: null, relationType: 'ONE_TO_MANY', relationName: '', description: '' },
      // 派生弹窗
      deriveModalVisible: false,
      deriveForm: { logicalModelName: '', layerCode: 'DWD' },
      // 表格列定义
      entityColumns: [
        { title: '实体名称', dataIndex: 'entityName', key: 'entityName', width: 120 },
        { title: '编码', dataIndex: 'entityCode', key: 'entityCode', width: 140 },
        { title: '业务术语', dataIndex: 'businessTermName', key: 'businessTermName', width: 120 },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
        { title: '操作', key: 'action', width: 140, scopedSlots: { customRender: 'action' }, align: 'center' }
      ],
      relationColumns: [
        { title: '源实体', dataIndex: 'sourceEntityName', key: 'sourceEntityName', width: 100 },
        { title: '关系', dataIndex: 'relationName', key: 'relationName', width: 120 },
        { title: '目标实体', dataIndex: 'targetEntityName', key: 'targetEntityName', width: 100 },
        { title: '类型', dataIndex: 'relationType', key: 'relationType', width: 100, scopedSlots: { customRender: 'relationType' } },
        { title: '基数', dataIndex: 'cardinality', key: 'cardinality', width: 80 },
        { title: '操作', key: 'action', width: 80, scopedSlots: { customRender: 'action' }, align: 'center' }
      ]
    }
  },

  computed: {
    currentModelEntities() {
      return (this.currentModel && this.currentModel.entities) || []
    },
    // 当前所选业务域（根节点）下的所有主题域（SUBJECT）节点
    subjectOptions() {
      if (!this.modelForm.businessDomainId) return []
      const domain = this.domainTree.find(n => n.id === this.modelForm.businessDomainId)
      if (!domain) return []
      return (domain.children || []).filter(c => c.nodeType === 'SUBJECT')
    },
    // 业务术语按业务域分组（与术语字典的业务域分类一致）
    termGroups() {
      const groups = []
      const groupMap = {}
      const list = this.termOptions || []
      if (!list.length) return groups
      list.forEach(t => {
        const domainName = this.domainNameMap[t.domainId] || '未归属数据架构'
        if (!groupMap[domainName]) {
          groupMap[domainName] = { domainName, terms: [] }
          groups.push(groupMap[domainName])
        }
        groupMap[domainName].terms.push(t)
      })
      return groups
    }
  },

  mounted() {
    this.loadModels()
    this.loadDomainList()
    this.loadTermOptions()
  },

  beforeDestroy() {
    if (this.erChart) {
      this.erChart.dispose()
      this.erChart = null
    }
  },

  methods: {
    // ====== 模型管理 ======

    async loadModels() {
      this.loading = true
      try {
        const res = await conceptModelService.list({ keyword: this.searchKeyword })
        this.modelList = res.data || []
        // 如果有模型且当前未选中，自动选中第一个
        if (this.modelList.length > 0 && !this.currentModel) {
          await this.selectModel(this.modelList[0])
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('模型列表加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    async loadDomainList() {
      try {
        const tree = await businessDomainService.getTree()
        this.domainTree = tree
        this.domainRootOptions = (tree || []).filter(n => n.nodeType === 'DOMAIN').map(n => ({ id: n.id, name: n.name }))
        this.domainNameMap = this.buildDomainNameMap(tree || [])
      } catch (e) {
        this.domainTree = []
        this.domainRootOptions = []
        this.domainNameMap = {}
      }
    },

    // 递归构建 业务域ID → 名称 映射（含全部层级节点，用于术语按业务域分组）
    buildDomainNameMap(nodes, map) {
      // 统一收敛到 businessDomainService.buildNameMap
      return businessDomainService.buildNameMap(nodes, map)
    },

    // 业务域变化时清空主题域（主题域选项随业务域联动刷新）
    onBusinessDomainChange() {
      this.modelForm.subjectArea = ''
    },

    // 加载业务术语清单（与「数据标准 → 业务术语管理 → 术语字典」同源）
    async loadTermOptions() {
      try {
        const res = await businessTermService.getList({ pageNum: 1, pageSize: 500 })
        this.termOptions = (res && res.data) || []
      } catch (e) {
        this.termOptions = []
      }
    },

    // 选择业务术语后回填术语名称
    onTermChange(value) {
      const term = this.termOptions.find(t => t.id === value)
      this.entityForm.businessTermName = term ? term.termName : ''
    },

    // 术语下拉模糊搜索：按术语名称/编码匹配
    filterTermOption(input, option) {
      const kw = (input || '').trim().toLowerCase()
      if (!kw) return true
      const children = option.componentOptions && option.componentOptions.children
      const text = Array.isArray(children)
        ? children.map(c => (c && c.text) || '').join(' ')
        : (children && children.text) || ''
      return text.toLowerCase().indexOf(kw) !== -1
    },

    async selectModel(model) {
      this.loading = true
      try {
        const detail = await conceptModelService.getDetail(model.id)
        this.currentModel = detail || model
        this.$nextTick(() => {
          this.renderERChart()
        })
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('模型详情加载失败')
        }
        this.currentModel = model
      } finally {
        this.loading = false
      }
    },

    openCreateModel() {
      this.editingModelId = null
      this.modelForm = { modelName: '', subjectArea: '', businessDomainId: null, description: '' }
      this.modelModalVisible = true
    },

    openEditModel() {
      if (!this.currentModel) return
      this.editingModelId = this.currentModel.id
      this.modelForm = {
        modelName: this.currentModel.modelName,
        subjectArea: this.currentModel.subjectArea,
        businessDomainId: this.currentModel.businessDomainId,
        description: this.currentModel.description || ''
      }
      this.modelModalVisible = true
    },

    async saveModel() {
      if (!this.modelForm.modelName.trim()) { this.$message.warning('请输入模型名称'); return }
      if (!this.modelForm.businessDomainId) { this.$message.warning('请选择数据架构'); return }
      this.saving = true
      try {
        const domain = this.domainRootOptions.find(d => d.id === this.modelForm.businessDomainId)
        const payload = {
          ...this.modelForm,
          businessDomainName: domain ? domain.name : ''
        }
        if (this.editingModelId) {
          payload.id = this.editingModelId
          const res = await conceptModelService.update(payload)
          if (res && res.success === false) { this.$message.error(res.message || '更新失败'); return }
          this.$message.success('更新成功')
        } else {
          const res = await conceptModelService.create(payload)
          if (res && res.success === false) { this.$message.error(res.message || '创建失败'); return }
          this.$message.success('创建成功')
        }
        this.modelModalVisible = false
        await this.loadModels()
        // 编辑后刷新当前选中模型详情（loadModels 仅刷新列表，currentModel 引用仍是旧对象）
        if (this.currentModel) {
          await this.selectModel(this.currentModel)
        }
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('保存失败') }
      } finally {
        this.saving = false
      }
    },

    confirmDeleteModel() {
      if (!this.currentModel) return
      this.$confirm({
        title: '确认删除',
        content: `确定删除概念模型「${this.currentModel.modelName}」？所有实体和关系将一并删除。`,
        onOk: async () => {
          try {
            const res = await conceptModelService.remove(this.currentModel.id)
            if (res && res.success === false) { this.$message.error(res.message || '删除失败'); return }
            this.$message.success('删除成功')
            this.currentModel = null
            await this.loadModels()
          } catch (e) {
            if (!e || !e.__mockMode) { this.$message.error('删除失败') }
          }
        }
      })
    },

    // ====== 实体管理 ======

    openAddEntity() {
      this.editingEntityId = null
      this.entityForm = { entityName: '', entityCode: '', businessTermId: null, businessTermName: '', description: '' }
      // 每次打开弹窗重新拉取术语清单，确保与术语字典最新数据同步
      this.loadTermOptions()
      this.entityModalVisible = true
    },

    editEntity(record) {
      this.editingEntityId = record.id
      this.entityForm = { ...record }
      this.loadTermOptions()
      this.entityModalVisible = true
    },

    async saveEntity() {
      if (!this.entityForm.entityName.trim()) { this.$message.warning('请输入实体名称'); return }
      if (!this.entityForm.entityCode.trim()) { this.$message.warning('请输入实体编码'); return }
      this.saving = true
      try {
        if (this.editingEntityId) {
          const res = await conceptModelService.updateEntity(this.currentModel.id, this.entityForm)
          if (res && res.success === false) { this.$message.error(res.message || '更新失败'); return }
          this.$message.success('更新成功')
        } else {
          const res = await conceptModelService.createEntity(this.currentModel.id, this.entityForm)
          if (res && res.success === false) { this.$message.error(res.message || '添加失败'); return }
          this.$message.success('添加成功')
        }
        this.entityModalVisible = false
        // 刷新模型详情
        await this.selectModel(this.currentModel)
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('保存失败') }
      } finally {
        this.saving = false
      }
    },

    async deleteEntity(record) {
      try {
        const res = await conceptModelService.removeEntity(this.currentModel.id, record.id)
        if (res && res.success === false) { this.$message.error(res.message || '删除失败'); return }
        this.$message.success('删除成功')
        await this.selectModel(this.currentModel)
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('删除失败') }
      }
    },

    // ====== 关系管理 ======

    openAddRelation() {
      if (!this.currentModelEntities.length) {
        this.$message.warning('请先添加实体')
        return
      }
      this.editingRelationId = null
      this.relationForm = { sourceEntityId: null, targetEntityId: null, relationType: 'ONE_TO_MANY', relationName: '', description: '' }
      this.relationModalVisible = true
    },

    openEditRelation(record) {
      this.editingRelationId = record.id
      this.relationForm = {
        sourceEntityId: record.sourceEntityId,
        targetEntityId: record.targetEntityId,
        relationType: record.relationType || 'ONE_TO_MANY',
        relationName: record.relationName || '',
        description: record.description || '',
        sourceEntityName: record.sourceEntityName || '',
        targetEntityName: record.targetEntityName || ''
      }
      this.relationModalVisible = true
    },

    onRelationSourceChange(value) {
      const entity = this.currentModelEntities.find(e => e.id === value)
      if (entity) this.relationForm.sourceEntityName = entity.entityName
    },

    onRelationTargetChange(value) {
      const entity = this.currentModelEntities.find(e => e.id === value)
      if (entity) this.relationForm.targetEntityName = entity.entityName
    },

    async saveRelation() {
      if (!this.relationForm.sourceEntityId) { this.$message.warning('请选择源实体'); return }
      if (!this.relationForm.targetEntityId) { this.$message.warning('请选择目标实体'); return }
      // 递归关系（自关联）是 ER 概念模型的合法构件（如「员工 管理 员工」），允许 源 === 目标
      // 重复关系校验（遵循 ER 规范）：
      //   同一实体对（无向，A→B 与 B→A 视为同一对）下，同名关系或均未命名时的同类型关系视为重复 —— 阻断
      //   同一实体对的不同名称/语义关系（如「属于」1:N 与「负责」1:1）—— 允许
      const src = this.relationForm.sourceEntityId
      const tgt = this.relationForm.targetEntityId
      const newName = (this.relationForm.relationName || '').trim()
      for (const r of (this.currentModel.relations || [])) {
        if (this.editingRelationId && r.id === this.editingRelationId) continue
        const samePair = (r.sourceEntityId === src && r.targetEntityId === tgt) ||
                         (r.sourceEntityId === tgt && r.targetEntityId === src)
        if (!samePair) continue
        const rName = (r.relationName || '').trim()
        if (newName && rName && newName === rName) {
          this.$message.warning('该实体对已存在同名关系「' + rName + '」，请勿重复添加')
          return
        }
        if (!newName && !rName && r.relationType === this.relationForm.relationType) {
          this.$message.warning('该实体对已存在同类型的未命名关系，请填写关系名称或更换关系类型')
          return
        }
      }
      this.saving = true
      try {
        const cardinalityMap = { ONE_TO_ONE: '1:1', ONE_TO_MANY: '1:N', MANY_TO_MANY: 'M:N' }
        const payload = {
          ...this.relationForm,
          cardinality: cardinalityMap[this.relationForm.relationType] || ''
        }
        let res
        if (this.editingRelationId) {
          payload.id = this.editingRelationId
          res = await conceptModelService.updateRelation(this.currentModel.id, payload)
          if (res && res.success === false) { this.$message.error(res.message || '更新失败'); return }
          this.$message.success('关系更新成功')
        } else {
          res = await conceptModelService.createRelation(this.currentModel.id, payload)
          if (res && res.success === false) { this.$message.error(res.message || '添加失败'); return }
          this.$message.success('关系添加成功')
        }
        this.relationModalVisible = false
        await this.selectModel(this.currentModel)
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('保存失败') }
      } finally {
        this.saving = false
      }
    },

    async deleteRelation(record) {
      try {
        const res = await conceptModelService.removeRelation(this.currentModel.id, record.id)
        if (res && res.success === false) { this.$message.error(res.message || '删除失败'); return }
        this.$message.success('删除成功')
        await this.selectModel(this.currentModel)
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('删除失败') }
      }
    },

    // ====== 派生逻辑模型 ======

    openDeriveDialog() {
      if (!this.currentModel) return
      if (!this.currentModelEntities.length) {
        this.$message.warning('模型中暂无实体，无法派生')
        return
      }
      this.deriveForm = {
        logicalModelName: this.currentModel.modelName.replace('概念模型', '逻辑模型'),
        layerCode: 'DWD'
      }
      this.deriveModalVisible = true
    },

    async executeDerive() {
      if (!this.deriveForm.logicalModelName.trim()) { this.$message.warning('请输入逻辑模型名称'); return }
      this.deriving = true
      try {
        const res = await conceptModelService.deriveToLogical(
          this.currentModel.id,
          this.deriveForm.logicalModelName,
          this.deriveForm.layerCode
        )
        if (res && res.success === false) { this.$message.error(res.message || '派生失败'); return }
        this.$message.success('派生成功，请前往逻辑建模模块查看')
        this.deriveModalVisible = false
        // 通知父组件跳转到逻辑建模
        this.$emit('navigate', { path: 'logical-model' })
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('派生失败') }
      } finally {
        this.deriving = false
      }
    },

    // ====== ER 图渲染 ======

    renderERChart() {
      if (!this.$refs.erChartRef) return
      if (!this.currentModel || !this.currentModel.entities || this.currentModel.entities.length === 0) return

      if (this.erChart) {
        this.erChart.dispose()
      }
      this.erChart = echarts.init(this.$refs.erChartRef)

      const entities = this.currentModel.entities
      const relations = this.currentModel.relations || []

      // 节点：每个实体一个节点
      const nodes = entities.map((e, idx) => {
        const angle = (idx / entities.length) * 2 * Math.PI
        const radius = 200
        return {
          id: String(e.id),
          name: e.entityName + '\n(' + e.entityCode + ')',
          x: 400 + radius * Math.cos(angle),
          y: 300 + radius * Math.sin(angle),
          symbolSize: 60,
          category: idx % 3,
          label: { show: true, fontSize: 12, fontWeight: 'bold' },
          itemStyle: {
            color: ['#6366f1', '#0ea5e9', '#f59e0b'][idx % 3],
            borderColor: '#fff',
            borderWidth: 2
          }
        }
      })

      // 连线：每条关系一条连线
      const links = relations.map(r => ({
        source: String(r.sourceEntityId),
        target: String(r.targetEntityId),
        label: {
          show: true,
          formatter: r.cardinality || r.relationName || '',
          fontSize: 10,
          color: '#666'
        },
        lineStyle: {
          color: r.relationType === 'ONE_TO_ONE' ? '#10b981' : r.relationType === 'ONE_TO_MANY' ? '#3b82f6' : '#f59e0b',
          width: 2,
          curveness: 0.2
        }
      }))

      // 分类
      const categories = [
        { name: '核心实体' },
        { name: '关联实体' },
        { name: '辅助实体' }
      ]

      const option = {
        tooltip: {
          formatter: function(params) {
            if (params.dataType === 'edge') {
              return params.data.label.formatter
            }
            return params.data.name.replace('\n', '<br/>')
          }
        },
        legend: {
          data: categories.map(c => c.name),
          bottom: 10,
          textStyle: { fontSize: 11 }
        },
        animationDuration: 1000,
        animationEasingUpdate: 'cubicInOut',
        series: [{
          type: 'graph',
          layout: 'none',
          data: nodes,
          links: links,
          categories: categories,
          roam: true,
          draggable: true,
          label: { show: true },
          edgeSymbol: ['none', 'arrow'],
          edgeSymbolSize: [0, 8],
          emphasis: {
            focus: 'adjacency',
            lineStyle: { width: 3 }
          }
        }]
      }

      this.erChart.setOption(option)

      // 响应窗口大小变化
      window.addEventListener('resize', this.handleChartResize)
    },

    handleChartResize() {
      if (this.erChart) {
        this.erChart.resize()
      }
    },

    // ====== 工具方法 ======

    getRelationColor(type) {
      const map = { ONE_TO_ONE: 'green', ONE_TO_MANY: 'blue', MANY_TO_MANY: 'orange' }
      return map[type] || 'default'
    },

    getRelationLabel(type) {
      const map = { ONE_TO_ONE: '1:1', ONE_TO_MANY: '1:N', MANY_TO_MANY: 'M:N' }
      return map[type] || type
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.concept-model-designer {
  height: 100%;
  background: @bg-color-page;
  padding: @space-lg;
  overflow-y: auto;
}

.designer-layout {
  display: flex;
  gap: 12px;
  margin-top: 12px;
  min-height: calc(100% - 60px);
}

.left-panel {
  width: 280px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 6px;
  border: 1px solid @border-color-split;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  .panel-header {
    padding: 10px 12px;
    border-bottom: 1px solid @border-color-split;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 600;
    font-size: 13px;
  }

  .model-list {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
  }

  .model-item {
    padding: 10px 12px;
    border-radius: 4px;
    cursor: pointer;
    margin-bottom: 4px;
    transition: background 0.2s;

    &:hover {
      background: #f0f5ff;
    }

    &.active {
      background: #e6f7ff;
      border-left: 3px solid @brand-primary;
    }

    .model-item-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }

    .model-item-name {
      font-weight: 600;
      font-size: 13px;
    }

    .model-item-meta {
      font-size: 11px;
      color: #999;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 4px;
    }

    .model-item-path {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      min-width: 0;
    }

    .path-tag {
      font-size: 11px;
      line-height: 16px;
      padding: 0 4px;
      margin: 0;
      max-width: 100px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .path-arrow {
      font-size: 10px;
      color: #bbb;
      flex-shrink: 0;
    }

    .entity-count {
      flex-shrink: 0;
    }
  }
}

.center-panel {
  flex: 1;
  background: #fff;
  border-radius: 6px;
  border: 1px solid @border-color-split;
  padding: 16px;
  overflow-y: auto;

  .model-info-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;

    .model-title {
      font-size: 16px;
      font-weight: 700;
      color: @text-color;
    }

    .model-actions {
      margin-left: auto;
    }
  }

  .model-desc {
    font-size: 12px;
    color: #888;
    margin-bottom: 16px;
    padding: 8px 12px;
    background: #fafafa;
    border-radius: 4px;
  }
}

.er-chart-container {
  position: relative;
  margin-bottom: 16px;
  border: 1px solid @border-color-split;
  border-radius: 4px;
  background: #fafbfc;

  .er-chart {
    width: 100%;
    height: 400px;
  }
}

.entity-table-section,
.relation-table-section {
  margin-top: 16px;

  .section-title {
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 8px;
    color: @text-color;
    padding-left: 8px;
    border-left: 3px solid @brand-primary;
  }
}

.no-model-selected {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 400px;
}
</style>
