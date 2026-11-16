<!--
  逻辑模型设计器（LogicalModelDesigner）
  三层建模体系第二层 — 面向数据架构师，使用抽象数据类型设计表结构

  布局：左侧模型列表 | 中间逻辑表设计器（字段编辑） | 右侧标签体系挂载面板
  功能：模型管理、逻辑表管理、字段设计（抽象类型）、标签体系挂载、规范化校验、派生物理模型
-->
<template>
  <div class="logical-model-designer">
    <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->

    <!-- 三栏布局 -->
    <div class="designer-layout">
      <!-- ========== 左侧：模型列表 ========== -->
      <div class="left-panel">
        <div class="panel-header">
          <span>模型列表</span>
          <a-input-search v-model="searchKeyword" placeholder="搜索..." size="small" allowClear style="width:120px" @search="loadModels" />
        </div>
        <a-spin :spinning="loading">
          <div class="model-list">
            <div v-for="layer in layerGroups" :key="layer.code" class="layer-group">
              <div class="layer-group-title" :style="{ color: layer.color }">
                <a-icon type="database" /> {{ layer.name }} ({{ layer.models.length }})
              </div>
              <div
                v-for="m in layer.models"
                :key="m.id"
                class="model-item"
                :class="{ active: currentModel && currentModel.id === m.id }"
                @click="selectModel(m)"
              >
                <div class="model-item-name">{{ m.modelName }}</div>
                <div class="model-item-meta">
                  <a-tag :color="m.status === 'PUBLISHED' ? 'green' : 'gold'" size="small">
                    {{ m.status === 'PUBLISHED' ? '已发布' : '草稿' }}
                  </a-tag>
                  <span v-if="m.conceptModelName" style="font-size:10px;color:#999;margin-left:4px">← {{ m.conceptModelName }}</span>
                </div>
              </div>
            </div>
            <a-empty v-if="!modelList.length" description="暂无模型" :image-style="{ height: '50px' }" />
          </div>
        </a-spin>
      </div>

      <!-- ========== 中间：逻辑表设计器 ========== -->
      <div class="center-panel">
        <a-spin :spinning="detailLoading">
          <template v-if="currentModel">
            <!-- 模型信息栏 -->
            <div class="model-info-bar">
              <span class="model-title">{{ currentModel.modelName }}</span>
              <a-tag :color="getLayerColor(currentModel.layerCode)">{{ currentModel.layerCode }}</a-tag>
              <a-tag :color="currentModel.status === 'PUBLISHED' ? 'green' : 'gold'">
                {{ currentModel.status === 'PUBLISHED' ? '已发布' : '草稿' }}
              </a-tag>
              <a-tag color="purple">{{ currentModel.normalizationLevel || '3NF' }}</a-tag>
              <span class="model-actions">
                <a-button-group size="small">
                  <a-button icon="edit" @click="openEditModel">编辑</a-button>
                  <a-button icon="plus" @click="openAddTable">添加表</a-button>
                  <a-button icon="arrow-right" type="primary" @click="openDeriveDialog">派生物理模型</a-button>
                  <a-button icon="delete" style="color:#ff4d4f" @click="confirmDeleteModel" />
                </a-button-group>
              </span>
            </div>
            <div class="model-desc">
              {{ currentModel.description || '暂无描述' }}
              <span v-if="currentModel.conceptModelName" style="margin-left:12px;color:#6366f1">
                源概念模型：{{ currentModel.conceptModelName }}
              </span>
            </div>

            <!-- 逻辑表设计器 -->
            <div class="table-designer-section">
              <a-collapse v-if="currentModel.tables && currentModel.tables.length" v-model="activeTableKeys" accordion>
                <a-collapse-panel v-for="t in currentModel.tables" :key="String(t.id)" :header="t.tableName + (t.tableAlias ? ' - ' + t.tableAlias : '')">
                  <!-- 表基本信息 -->
                  <div class="table-edit-bar">
                    <a-row :gutter="8">
                      <a-col :span="6"><a-input v-model="t.tableName" size="small" placeholder="表名" /></a-col>
                      <a-col :span="5"><a-input v-model="t.tableAlias" size="small" placeholder="中文名" /></a-col>
                      <a-col :span="8"><a-input v-model="t.description" size="small" placeholder="描述" /></a-col>
                      <a-col :span="3">
                        <a-button size="small" type="primary" icon="save" @click="saveTableInfo(t)">保存</a-button>
                      </a-col>
                      <a-col :span="2">
                        <a-popconfirm title="删除表及其所有字段和标签？" @confirm="deleteTable(t)">
                          <a-button size="small" type="danger" icon="delete" />
                        </a-popconfirm>
                      </a-col>
                    </a-row>
                  </div>

                  <!-- 字段编辑表格 -->
                  <a-table
                    :data-source="t.fields || []"
                    :pagination="false"
                    size="small"
                    row-key="id"
                    bordered
                    class="field-table"
                    :scroll="{ x: 'max-content' }"
                  >
                    <a-table-column title="#" data-index="sortOrder" width="42" align="center" />
                    <a-table-column title="字段名" data-index="fieldName" width="140">
                      <template #default="text, record"><a-input v-model="record.fieldName" size="small" style="width:120px" /></template>
                    </a-table-column>
                    <a-table-column title="中文名" data-index="fieldAlias" width="120">
                      <template #default="text, record"><a-input v-model="record.fieldAlias" size="small" style="width:100px" /></template>
                    </a-table-column>
                    <a-table-column title="抽象类型" data-index="abstractType" width="130">
                      <template #default="text, record">
                        <a-select v-model="record.abstractType" size="small" style="width:120px">
                          <a-select-option v-for="at in abstractTypes" :key="at.value" :value="at.value">{{ at.label }}</a-select-option>
                        </a-select>
                      </template>
                    </a-table-column>
                    <a-table-column title="长度" data-index="fieldLength" width="70">
                      <template #default="text, record"><a-input-number v-model="record.fieldLength" size="small" :min="0" style="width:55px" /></template>
                    </a-table-column>
                    <a-table-column title="键/可空" width="150" align="center">
                      <template #default="text, record">
                        <span class="flag-group">
                          <a-checkbox :checked="record.isPrimaryKey === 1" @change="e => record.isPrimaryKey = e.target.checked ? 1 : 0">主键</a-checkbox>
                          <a-checkbox :checked="record.isForeignKey === 1" @change="e => record.isForeignKey = e.target.checked ? 1 : 0">外键</a-checkbox>
                          <a-checkbox :checked="record.isNullable === 1" @change="e => record.isNullable = e.target.checked ? 1 : 0">可空</a-checkbox>
                        </span>
                      </template>
                    </a-table-column>
                    <a-table-column title="业务规则" data-index="businessRule" width="140">
                      <template #default="text, record"><a-input v-model="record.businessRule" size="small" style="width:120px" placeholder="规则" /></template>
                    </a-table-column>
                    <a-table-column title="字段锚点" data-index="anchorKey" width="200">
                      <template #default="text, record">
                        <a-select
                          v-model="record.anchorKey"
                          size="small"
                          style="width:180px"
                          show-search
                          allow-clear
                          placeholder="选择物理字段锚点"
                          :filter-option="filterAnchorOption"
                          :dropdownMatchSelectWidth="false"
                          :dropdownStyle="{ minWidth: '360px' }"
                          option-label-prop="label"
                          @change="onAnchorChange($event, record)"
                        >
                          <a-select-opt-group
                            v-for="g in anchorGroups"
                            :key="g.tableName"
                            :label="g.tableName + (g.tablespace ? ' · ' + g.tablespace : '')"
                          >
                            <a-select-option
                              v-for="ak in g.fields"
                              :key="ak.anchorKey"
                              :value="ak.anchorKey"
                              :label="ak.anchorKey"
                              :title="ak.anchorKey"
                            >
                              {{ ak.columnName }} · {{ ak.comment }}
                            </a-select-option>
                          </a-select-opt-group>
                        </a-select>
                        <div v-if="record.anchorKey" class="anchor-binding-tags">
                          <template v-if="record.anchorBindings && record.anchorBindings.length">
                            <a-tag
                              v-for="b in record.anchorBindings"
                              :key="b.ID"
                              :color="b.IS_COMPLIANT === 1 ? 'green' : (b.IS_COMPLIANT === 2 ? 'red' : 'orange')"
                              size="small"
                            >{{ b.ITEM_NAME }}</a-tag>
                          </template>
                          <a-tag v-else-if="record.anchorBindings" color="default" size="small">未绑标准</a-tag>
                        </div>
                      </template>
                    </a-table-column>
                    <a-table-column title="操作" width="56" align="center">
                      <template #default="text, record, index">
                        <a-button size="small" type="danger" shape="circle" icon="delete" @click="removeField(t, index)" />
                      </template>
                    </a-table-column>
                  </a-table>

                  <div class="field-actions">
                    <a-button size="small" type="dashed" icon="plus" @click="addField(t)">添加字段</a-button>
                    <a-button size="small" type="primary" icon="save" @click="saveFields(t)">保存字段</a-button>
                    <span class="oracle-preview-hint">
                      <a-icon type="info-circle" /> Oracle映射：
                      <span v-for="(f, i) in (t.fields || []).slice(0, 3)" :key="f.id" class="oracle-type-tag">
                        {{ f.fieldName }}→{{ getOracleType(f.abstractType) }}
                      </span>
                      <span v-if="(t.fields || []).length > 3">...</span>
                    </span>
                  </div>
                </a-collapse-panel>
              </a-collapse>
              <a-empty v-else description="暂无逻辑表，点击「添加表」开始设计" />
            </div>
          </template>

          <div v-else class="no-model-selected">
            <a-empty description="选择左侧模型或新建模型开始设计" />
          </div>
        </a-spin>
      </div>

      <!-- ========== 右侧：标签体系挂载面板 ========== -->
      <div class="right-panel">
        <template v-if="currentModel && selectedTable">
          <div class="panel-header">标签体系 — {{ selectedTable.tableName }}</div>
          <div class="tag-sections">
            <!-- 业务标签 -->
            <div class="tag-section">
              <div class="tag-section-title">业务标签</div>
              <a-select
                v-model="businessTagCodes"
                mode="multiple"
                placeholder="选择业务标签"
                style="width: 100%"
                size="small"
                @change="onTagChange"
              >
                <a-select-option v-for="t in businessTags" :key="t.tagCode" :value="t.tagCode">{{ t.tagName }}</a-select-option>
              </a-select>
            </div>

            <!-- 技术标签 -->
            <div class="tag-section">
              <div class="tag-section-title">技术标签</div>
              <a-select
                v-model="technicalTagCodes"
                mode="multiple"
                placeholder="选择技术标签"
                style="width: 100%"
                size="small"
                @change="onTagChange"
              >
                <a-select-option v-for="t in technicalTags" :key="t.tagCode" :value="t.tagCode">{{ t.tagName }}</a-select-option>
              </a-select>
            </div>

            <!-- 数据负责人 -->
            <div class="tag-section">
              <div class="tag-section-title">数据负责人</div>
              <a-input v-model="ownerUser" size="small" placeholder="负责人姓名" @blur="onOwnerChange" />
            </div>

            <!-- 已挂载标签预览 -->
            <div class="tag-section">
              <div class="tag-section-title">已挂载标签 ({{ getAllTags().length }})</div>
              <div class="tag-preview">
                <a-tag
                  v-for="tag in getAllTags()"
                  :key="tag.tagType + tag.tagCode"
                  :color="tag.tagColor || 'blue'"
                  size="small"
                  style="margin-bottom: 4px"
                >
                  {{ tag.tagName }}
                </a-tag>
                <span v-if="getAllTags().length === 0" style="color:#999;font-size:12px">暂无标签</span>
              </div>
            </div>

            <!-- 规范化校验 -->
            <div class="tag-section">
              <div class="tag-section-title">规范化校验</div>
              <a-button size="small" block icon="audit" @click="validateNormalization" :loading="validating">执行校验</a-button>
              <div v-if="validationResults.length" class="validation-list">
                <div v-for="(v, i) in validationResults" :key="i" class="validation-item" :class="v.severity">
                  <a-icon :type="v.severity === 'ERROR' ? 'close-circle' : v.severity === 'WARN' ? 'exclamation-circle' : 'check-circle'" />
                  {{ v.message }}
                </div>
              </div>
            </div>
          </div>
        </template>
        <div v-else class="no-table-selected">
          <a-empty description="选择中间面板的表进行标签挂载" :image-style="{ height: '50px' }" />
        </div>
      </div>
    </div>

    <!-- ========== 弹窗：新建/编辑模型 ========== -->
    <a-modal :visible="modelModalVisible" :title="editingModelId ? '编辑模型' : '新建逻辑模型'" :mask-closable="false" :confirm-loading="saving" @ok="saveModel" @cancel="modelModalVisible = false">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="模型名称" required>
          <a-input v-model="modelForm.modelName" placeholder="如：飞行域逻辑模型_DWD" />
        </a-form-item>
        <a-form-item label="数仓分层" required>
          <a-select v-model="modelForm.layerCode" placeholder="选择分层">
            <a-select-option v-for="l in layerOptions" :key="l.value" :value="l.value">{{ l.label }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="数据架构">
          <a-tree-select
            v-model="modelForm.businessDomainId"
            :tree-data="domainTreeData"
            placeholder="选择数据架构"
            allow-clear
            show-search
            tree-node-filter-prop="title"
            tree-default-expand-all
          />
        </a-form-item>
        <a-form-item label="数据负责人">
          <a-input v-model="modelForm.ownerUser" placeholder="负责人" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="modelForm.description" :rows="2" placeholder="模型描述" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- ========== 弹窗：添加表 ========== -->
    <a-modal :visible="tableModalVisible" title="添加逻辑表" :mask-closable="false" :confirm-loading="saving" @ok="saveNewTable" @cancel="tableModalVisible = false">
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="表名" required>
          <a-input v-model="newTable.tableName" placeholder="如：dwd_flight_detail" />
        </a-form-item>
        <a-form-item label="中文名">
          <a-input v-model="newTable.tableAlias" placeholder="航班明细表" />
        </a-form-item>
        <a-form-item label="描述">
          <a-input v-model="newTable.description" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- ========== 弹窗：派生物理模型 ========== -->
    <a-modal :visible="deriveModalVisible" title="派生为物理模型" :mask-closable="false" :confirm-loading="deriving" @ok="executeDerive" @cancel="deriveModalVisible = false">
      <a-alert message="系统将自动把抽象类型映射为 Oracle 类型（STRING→VARCHAR2, INTEGER→NUMBER 等）" type="info" show-icon style="margin-bottom:16px" />
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="物理模型名称" required>
          <a-input v-model="deriveForm.physicalModelName" placeholder="如：飞行域物理模型_DWD" />
        </a-form-item>
      </a-form>
      <div class="type-mapping-preview">
        <div class="mapping-title">类型映射预览：</div>
        <div class="mapping-grid">
          <div class="mapping-item">STRING → VARCHAR2(255)</div>
          <div class="mapping-item">INTEGER → NUMBER(10)</div>
          <div class="mapping-item">DECIMAL → NUMBER(15,2)</div>
          <div class="mapping-item">BOOLEAN → NUMBER(1)</div>
          <div class="mapping-item">DATE → DATE</div>
          <div class="mapping-item">TIMESTAMP → TIMESTAMP</div>
          <div class="mapping-item">TEXT → CLOB</div>
          <div class="mapping-item">BINARY → BLOB</div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import logicalModelService, { ABSTRACT_TYPES } from '../data/logicalModelService'
import businessDomainService from '../data/businessDomainService'
import businessTagService from '../data/businessTagService'
import schemaService from '../data/schemaService'
import { STANDARD } from '../data/standardService'

const layerOptions = [
  { value: 'ODS', label: 'ODS 贴源层' },
  { value: 'DWD', label: 'DWD 明细层' },
  { value: 'DWS', label: 'DWS 汇总层' },
  { value: 'DIM', label: 'DIM 维度层' },
  { value: 'ADS', label: 'ADS 应用层' }
]

export default {
  name: 'LogicalModelDesigner',
  data() {
    return {
      loading: false,
      detailLoading: false,
      saving: false,
      deriving: false,
      validating: false,
      searchKeyword: '',
      modelList: [],
      currentModel: null,
      selectedTable: null,
      activeTableKeys: [],
      domainList: [],
      domainTreeData: [],
      // 标签字典
      businessTags: [],
      technicalTags: [],
      // 标签选择值
      businessTagCodes: [],
      technicalTagCodes: [],
      ownerUser: '',
      // 校验结果
      validationResults: [],
      // 弹窗
      modelModalVisible: false,
      editingModelId: null,
      modelForm: { modelName: '', layerCode: 'DWD', businessDomainId: null, ownerUser: '', description: '' },
      tableModalVisible: false,
      newTable: { tableName: '', tableAlias: '', description: '' },
      deriveModalVisible: false,
      deriveForm: { physicalModelName: '' },
      // 常量
      layerOptions,
      abstractTypes: ABSTRACT_TYPES,
      // 字段锚点（来自元数据 Schema 浏览器，非 mock）
      fieldAnchorList: []
    }
  },

  computed: {
    layerGroups() {
      const groups = {}
      this.modelList.forEach(m => {
        const lc = m.layerCode || 'OTHER'
        if (!groups[lc]) groups[lc] = []
        groups[lc].push(m)
      })
      const colorMap = { ODS: '#94a3b8', DWD: '#2563eb', DWS: '#059669', DIM: '#8b5cf6', ADS: '#f59e0b' }
      const nameMap = { ODS: 'ODS 贴源层', DWD: 'DWD 明细层', DWS: 'DWS 汇总层', DIM: 'DIM 维度层', ADS: 'ADS 应用层' }
      return Object.keys(groups).map(code => ({
        code,
        name: nameMap[code] || code,
        color: colorMap[code] || '#999',
        models: groups[code]
      }))
    },
    // 字段锚点候选（物理字段锚点，来自元数据 Schema 浏览器，按表名分组便于查看）
    anchorGroups() {
      const groups = []
      const map = {}
      ;(this.fieldAnchorList || []).forEach(a => {
        if (!map[a.tableName]) {
          map[a.tableName] = { tableName: a.tableName, tablespace: a.tablespace, fields: [] }
          groups.push(map[a.tableName])
        }
        map[a.tableName].fields.push(a)
      })
      return groups
    }
  },

  mounted() {
    this.loadModels()
    this.loadDomainList()
    this.loadTagDicts()
    this.loadFieldAnchors()
  },

  // keep-alive 缓存下，从概念建模派生逻辑模型后切回本页不会触发 mounted，
  // 需在组件被重新激活时刷新模型列表，才能立即看到新派生的模型。
  activated() {
    // 首次挂载时 mounted 已加载过，跳过以避免重复请求
    if (this.hasActivated) {
      this.loadModels()
    }
    this.hasActivated = true
  },

  methods: {
    // ====== 模型管理 ======

    async loadModels() {
      this.loading = true
      try {
        const res = await logicalModelService.list({ keyword: this.searchKeyword })
        this.modelList = res.data || []
        if (this.modelList.length > 0 && !this.currentModel) {
          await this.selectModel(this.modelList[0])
        }
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('模型列表加载失败')
      } finally {
        this.loading = false
      }
    },

    async loadDomainList() {
      try {
        const tree = await businessDomainService.getTree()
        this.domainList = this.flattenDomainTree(tree)
        this.domainTreeData = businessDomainService.toTreeSelect(tree)
      } catch (e) {
        this.domainList = []
        this.domainTreeData = []
      }
    },

    flattenDomainTree(nodes, prefix = '') {
      let result = []
      ;(nodes || []).forEach(n => {
        const label = prefix ? `${prefix} / ${n.name}` : n.name
        result.push({ id: n.id, name: n.name, label, nodeType: n.nodeType })
        if (n.children && n.children.length) {
          result = result.concat(this.flattenDomainTree(n.children, label))
        }
      })
      return result
    },

    async loadTagDicts() {
      try {
        // 加载业务/技术标签
        const tags = await businessTagService.getList()
        const tagList = tags || []
        this.businessTags = tagList.filter(t => t.tagType === 'BUSINESS')
        this.technicalTags = tagList.filter(t => t.tagType === 'TECHNICAL')
      } catch (e) {
        // 静默处理
      }
    },

    async loadFieldAnchors() {
      try {
        this.fieldAnchorList = await schemaService.getFieldAnchors()
      } catch (e) {
        this.fieldAnchorList = []
      }
    },

    // 字段锚点变化时，反向查询该锚点已绑定的数据标准并联动展示
    async onAnchorChange(val, record) {
      if (!val) {
        this.$set(record, 'anchorBindings', [])
        return
      }
      const anchor = (this.fieldAnchorList || []).find(a => a.anchorKey === val)
      if (!anchor) {
        this.$set(record, 'anchorBindings', [])
        return
      }
      try {
        const bindings = await STANDARD.getStandardsByAnchor(anchor.tableName, anchor.columnName, anchor.tablespace)
        this.$set(record, 'anchorBindings', bindings || [])
      } catch (e) {
        this.$set(record, 'anchorBindings', [])
      }
    },

    async selectModel(model) {
      this.detailLoading = true
      try {
        const detail = await logicalModelService.getDetail(model.id)
        this.currentModel = detail || model
        this.selectedTable = null
        this.activeTableKeys = []
        // 监听折叠面板展开，自动选中表
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('模型详情加载失败')
        this.currentModel = model
      } finally {
        this.detailLoading = false
      }
    },

    openCreateModel() {
      this.editingModelId = null
      this.modelForm = { modelName: '', layerCode: 'DWD', businessDomainId: null, ownerUser: '', description: '' }
      this.modelModalVisible = true
    },

    openEditModel() {
      if (!this.currentModel) return
      this.editingModelId = this.currentModel.id
      this.modelForm = {
        modelName: this.currentModel.modelName,
        layerCode: this.currentModel.layerCode,
        businessDomainId: this.currentModel.businessDomainId,
        ownerUser: this.currentModel.ownerUser || '',
        description: this.currentModel.description || ''
      }
      this.modelModalVisible = true
    },

    async saveModel() {
      if (!this.modelForm.modelName.trim()) { this.$message.warning('请输入模型名称'); return }
      this.saving = true
      try {
        const domain = this.domainList.find(d => d.id === this.modelForm.businessDomainId)
        const payload = {
          ...this.modelForm,
          businessDomainName: domain ? domain.name : ''
        }
        if (this.editingModelId) {
          payload.id = this.editingModelId
          const res = await logicalModelService.update(payload)
          if (res && res.success === false) { this.$message.error(res.message || '更新失败'); return }
          this.$message.success('更新成功')
        } else {
          const res = await logicalModelService.create(payload)
          if (res && res.success === false) { this.$message.error(res.message || '创建失败'); return }
          this.$message.success('创建成功')
        }
        this.modelModalVisible = false
        await this.loadModels()
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('保存失败')
      } finally {
        this.saving = false
      }
    },

    confirmDeleteModel() {
      if (!this.currentModel) return
      this.$confirm({
        title: '确认删除',
        content: `确定删除逻辑模型「${this.currentModel.modelName}」？所有表、字段和标签将一并删除。`,
        onOk: async () => {
          try {
            const res = await logicalModelService.remove(this.currentModel.id)
            if (res && res.success === false) { this.$message.error(res.message || '删除失败'); return }
            this.$message.success('删除成功')
            this.currentModel = null
            await this.loadModels()
          } catch (e) {
            if (!e || !e.__mockMode) this.$message.error('删除失败')
          }
        }
      })
    },

    // ====== 表管理 ======

    openAddTable() {
      this.newTable = { tableName: '', tableAlias: '', description: '' }
      this.tableModalVisible = true
    },

    async saveNewTable() {
      if (!this.newTable.tableName.trim()) { this.$message.warning('请输入表名'); return }
      this.saving = true
      try {
        const res = await logicalModelService.createTable(this.currentModel.id, this.newTable)
        if (res && res.success === false) { this.$message.error(res.message || '添加失败'); return }
        this.$message.success('添加成功')
        this.tableModalVisible = false
        await this.selectModel(this.currentModel)
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('添加失败')
      } finally {
        this.saving = false
      }
    },

    async saveTableInfo(table) {
      try {
        const res = await logicalModelService.updateTable(this.currentModel.id, table)
        if (res && res.success === false) { this.$message.error(res.message || '保存失败'); return }
        this.$message.success('表信息已保存')
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('保存失败')
      }
    },

    async deleteTable(table) {
      try {
        const res = await logicalModelService.removeTable(this.currentModel.id, table.id)
        if (res && res.success === false) { this.$message.error(res.message || '删除失败'); return }
        this.$message.success('删除成功')
        if (this.selectedTable && this.selectedTable.id === table.id) {
          this.selectedTable = null
        }
        await this.selectModel(this.currentModel)
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('删除失败')
      }
    },

    // ====== 字段管理 ======

    addField(table) {
      if (!table.fields) table.fields = []
      table.fields.push({
        id: null,
        tableId: table.id,
        fieldName: '',
        fieldAlias: '',
        abstractType: 'STRING',
        fieldLength: 255,
        isPrimaryKey: 0,
        isForeignKey: 0,
        isNullable: 1,
        businessRule: '',
        anchorKey: '',
        sortOrder: table.fields.length + 1
      })
    },

    removeField(table, index) {
      table.fields.splice(index, 1)
    },

    async saveFields(table) {
      if (!table.fields || !table.fields.length) { this.$message.warning('暂无字段'); return }
      // 验证字段名
      for (const f of table.fields) {
        if (!f.fieldName || !f.fieldName.trim()) { this.$message.warning('存在未填写字段名的字段'); return }
      }
      try {
        const res = await logicalModelService.saveFields(this.currentModel.id, table.id, table.fields)
        if (res && res.success === false) { this.$message.error(res.message || '保存失败'); return }
        this.$message.success('字段已保存')
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('保存失败')
      }
    },

    // ====== 标签管理 ======

    onTableSelect(table) {
      this.selectedTable = table
      // 加载已有标签到选择器
      this.businessTagCodes = []
      this.technicalTagCodes = []
      this.ownerUser = this.currentModel.ownerUser || ''
      if (table.tags) {
        table.tags.forEach(t => {
          if (t.tagType === 'BUSINESS') this.businessTagCodes.push(t.tagCode)
          else if (t.tagType === 'TECHNICAL') this.technicalTagCodes.push(t.tagCode)
        })
      }
    },

    async onTagChange() {
      if (!this.selectedTable) return
      const tags = []
      this.businessTagCodes.forEach(code => {
        const t = this.businessTags.find(x => x.tagCode === code)
        tags.push({ tagType: 'BUSINESS', tagCode: code, tagName: t ? t.tagName : '', tagColor: t ? t.tagColor : 'blue' })
      })
      this.technicalTagCodes.forEach(code => {
        const t = this.technicalTags.find(x => x.tagCode === code)
        tags.push({ tagType: 'TECHNICAL', tagCode: code, tagName: t ? t.tagName : '', tagColor: t ? t.tagColor : 'green' })
      })
      try {
        const res = await logicalModelService.saveTags(this.currentModel.id, this.selectedTable.id, tags)
        if (res && res.success === false) { this.$message.error(res.message || '标签保存失败'); return }
        this.selectedTable.tags = tags
        this.$message.success('标签已更新')
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('标签保存失败')
      }
    },

    async onOwnerChange() {
      // 数据负责人是模型级属性
      if (!this.currentModel) return
      try {
        const res = await logicalModelService.update({ ...this.currentModel, ownerUser: this.ownerUser })
        if (res && res.success === false) { this.$message.error('保存失败'); return }
        this.currentModel.ownerUser = this.ownerUser
        this.$message.success('负责人已更新')
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('保存失败')
      }
    },

    getAllTags() {
      return (this.selectedTable && this.selectedTable.tags) || []
    },

    // ====== 规范化校验 ======

    validateNormalization() {
      this.validating = true
      const results = []
      if (!this.currentModel || !this.currentModel.tables) {
        this.validationResults = [{ severity: 'ERROR', message: '无表数据可校验' }]
        this.validating = false
        return
      }
      let hasPk = true
      let hasNoFields = false
      this.currentModel.tables.forEach(t => {
        if (!t.fields || t.fields.length === 0) {
          hasNoFields = true
          results.push({ severity: 'WARN', message: `表 ${t.tableName} 无字段定义` })
        }
        const pkFields = (t.fields || []).filter(f => f.isPrimaryKey === 1)
        if (pkFields.length === 0 && t.fields && t.fields.length > 0) {
          hasPk = false
          results.push({ severity: 'WARN', message: `表 ${t.tableName} 未定义主键` })
        }
        if (pkFields.length > 1) {
          results.push({ severity: 'INFO', message: `表 ${t.tableName} 使用复合主键（${pkFields.length}列）` })
        }
      })
      if (hasPk && !hasNoFields) {
        results.unshift({ severity: 'OK', message: '规范化校验通过：所有表均定义了主键' })
      }
      this.validationResults = results
      this.validating = false
      this.$message.info('规范化校验完成')
    },

    // ====== 派生物理模型 ======

    openDeriveDialog() {
      if (!this.currentModel) return
      if (!this.currentModel.tables || !this.currentModel.tables.length) {
        this.$message.warning('模型中暂无表，无法派生')
        return
      }
      this.deriveForm = {
        physicalModelName: this.currentModel.modelName.replace('逻辑模型', '物理模型')
      }
      this.deriveModalVisible = true
    },

    async executeDerive() {
      if (!this.deriveForm.physicalModelName.trim()) { this.$message.warning('请输入物理模型名称'); return }
      this.deriving = true
      try {
        const res = await logicalModelService.deriveToPhysical(
          this.currentModel.id,
          this.deriveForm.physicalModelName
        )
        if (res && res.success === false) { this.$message.error(res.message || '派生失败'); return }
        this.$message.success('派生成功，请前往物理建模模块查看')
        this.deriveModalVisible = false
        this.$emit('navigate', { path: 'model-design' })
      } catch (e) {
        if (!e || !e.__mockMode) this.$message.error('派生失败')
      } finally {
        this.deriving = false
      }
    },

    // ====== 工具方法 ======

    filterAnchorOption(input, option) {
      const propsData = (option.componentOptions && option.componentOptions.propsData) || {}
      const value = propsData.value ? String(propsData.value) : ''
      const children = (option.componentOptions && option.componentOptions.children) || []
      const text = children.map(c => (c && c.text) || '').join(' ')
      const haystack = (value + ' ' + text).toLowerCase()
      return haystack.indexOf((input || '').toLowerCase()) >= 0
    },

    getLayerColor(code) {
      const map = { ODS: '#94a3b8', DWD: '#2563eb', DWS: '#059669', DIM: '#8b5cf6', ADS: '#f59e0b' }
      return map[code] || '#999'
    },

    getOracleType(abstractType) {
      const type = ABSTRACT_TYPES.find(t => t.value === abstractType)
      if (!type) return abstractType
      let result = type.oracleType
      if (type.defaultLength) {
        result += '(' + type.defaultLength
        if (type.defaultScale) result += ',' + type.defaultScale
        result += ')'
      }
      return result
    }
  },

  watch: {
    activeTableKeys(keys) {
      if (!keys || !this.currentModel || !this.currentModel.tables) return
      // accordion 模式下 activeKey 为单个表 id（字符串/数字），非 accordion 模式为数组
      const key = Array.isArray(keys) ? keys[0] : keys
      if (!key) return
      const table = this.currentModel.tables.find(t => String(t.id) === String(key))
      if (table) this.onTableSelect(table)
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.logical-model-designer {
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
  width: 260px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 6px;
  border: 1px solid @border-color-split;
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

  .model-list { flex: 1; overflow-y: auto; padding: 8px; }

  .layer-group { margin-bottom: 8px; }
  .layer-group-title {
    font-size: 12px; font-weight: 600; padding: 4px 8px;
    display: flex; align-items: center; gap: 4px;
  }

  .model-item {
    padding: 8px 12px; border-radius: 4px; cursor: pointer; margin-bottom: 4px;
    &:hover { background: #f0f5ff; }
    &.active { background: #e6f7ff; border-left: 3px solid @brand-primary; }
    .model-item-name { font-weight: 600; font-size: 12px; margin-bottom: 4px; }
    .model-item-meta { display: flex; align-items: center; }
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
    display: flex; align-items: center; gap: 8px; margin-bottom: 8px;
    .model-title { font-size: 16px; font-weight: 700; }
    .model-actions { margin-left: auto; }
  }

  .model-desc {
    font-size: 12px; color: #888; margin-bottom: 16px;
    padding: 8px 12px; background: #fafafa; border-radius: 4px;
  }
}

.table-edit-bar { margin-bottom: 12px; }

.field-table { margin-bottom: 8px; }

.anchor-binding-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  margin-top: 4px;
}

.flag-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.field-actions {
  display: flex; align-items: center; gap: 8px; margin-top: 8px;
  .oracle-preview-hint {
    font-size: 11px; color: #888; margin-left: auto;
    .oracle-type-tag {
      background: #f0f9ff; padding: 2px 6px; border-radius: 3px; margin-right: 4px;
      color: #0284c7; font-family: 'SF Mono', monospace;
    }
  }
}

.right-panel {
  width: 280px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 6px;
  border: 1px solid @border-color-split;
  display: flex;
  flex-direction: column;

  .panel-header {
    padding: 10px 12px;
    border-bottom: 1px solid @border-color-split;
    font-weight: 600;
    font-size: 13px;
  }

  .tag-sections { flex: 1; overflow-y: auto; padding: 12px; }

  .tag-section { margin-bottom: 16px; }
  .tag-section-title {
    font-size: 12px; font-weight: 600; margin-bottom: 6px; color: @text-color;
    padding-left: 6px; border-left: 3px solid @brand-primary;
  }

  .tag-preview {
    display: flex; flex-wrap: wrap; gap: 4px;
  }

  .validation-list {
    margin-top: 8px;
    .validation-item {
      padding: 4px 8px; font-size: 11px; margin-bottom: 4px; border-radius: 3px;
      &.ERROR { background: #fff2f0; color: #ff4d4f; }
      &.WARN { background: #fffbe6; color: #faad14; }
      &.OK { background: #f6ffed; color: #52c41a; }
      &.INFO { background: #e6f7ff; color: #1890ff; }
    }
  }

  .no-table-selected {
    display: flex; align-items: center; justify-content: center;
    height: 200px; flex: 1;
  }
}

.no-model-selected {
  display: flex; align-items: center; justify-content: center; height: 400px;
}

.type-mapping-preview {
  margin-top: 16px; padding: 12px; background: #fafafa; border-radius: 4px;
  .mapping-title { font-size: 12px; font-weight: 600; margin-bottom: 8px; }
  .mapping-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
    .mapping-item {
      font-size: 11px; color: #666; font-family: 'SF Mono', monospace;
      background: #fff; padding: 2px 8px; border-radius: 3px;
    }
  }
}
</style>
