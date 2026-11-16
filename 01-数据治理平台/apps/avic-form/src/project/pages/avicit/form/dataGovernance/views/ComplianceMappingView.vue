<!--
  合规要求映射页面
  功能：法规条款与治理项映射管理，左侧法规树 + 右侧条款详情与映射表格
  样式规范：航枢设计令牌（.page-section-header + .page-title + .page-section-actions）
-->
<template>
  <div class="compliance-mapping-page"><a-row :gutter="16" style="margin-top: 16px;">
      <!-- 左侧：法规树 -->
      <a-col :span="7">
        <a-card :bordered="false" size="small" title="法规条款目录">
          <template slot="extra">
            <a-input-search
              placeholder="搜索法规"
              style="width: 160px;"
              @search="onSearchRegulation"
            />
          </template>
          <a-tree
            :tree-data="regulationTree"
            :default-expand-all="false"
            :selected-keys="selectedKeys"
            :replace-fields="{ children: 'children', title: 'title', key: 'id' }"
            @select="onTreeSelect"
          />
          <div v-if="regulationTree.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
            <a-empty description="暂无法规数据" />
          </div>
        </a-card>
      </a-col>

      <!-- 右侧：条款详情 + 映射表格 -->
      <a-col :span="17">
        <div v-if="!selectedRegulation" class="empty-hint">
          <a-empty description="请在左侧选择法规条款" />
        </div>
        <template v-else>
          <!-- 条款原文 -->
          <a-card :bordered="false" size="small" title="条款详情" class="article-detail-card">
            <a-descriptions :column="1" size="small" bordered>
              <a-descriptions-item label="法规名称">{{ selectedRegulation.name || '-' }}</a-descriptions-item>
              <a-descriptions-item label="条款编号">
                <a-tag color="blue">{{ selectedRegulation.code || '-' }}</a-tag>
              </a-descriptions-item>
              <a-descriptions-item label="条款原文">{{ selectedRegulation.description || '-' }}</a-descriptions-item>
            </a-descriptions>
          </a-card>

          <!-- 治理项映射 -->
          <a-card :bordered="false" size="small" title="治理项映射" style="margin-top: 16px;">
            <template slot="extra">
              <a-space>
                <a-button type="primary" size="small" icon="plus" @click="openMappingModal(null)">新增映射</a-button>
              </a-space>
            </template>
            <a-table
              :columns="mappingColumns"
              :data-source="mappings"
              :loading="loading"
              :pagination="false"
              row-key="id"
              size="middle"
            >
              <span slot="mapItemType" slot-scope="text, record">{{ getItemTypeLabel(record.itemType) }}</span>
              <span slot="mapItemName" slot-scope="text, record">{{ record.itemName || record.itemId }}</span>
              <span slot="mapCoverage" slot-scope="text, record">
                <a-tag :color="getCoverageColor(record.coverageStatus)">{{ getCoverageLabel(record.coverageStatus) }}</a-tag>
              </span>
              <span slot="mapAction" slot-scope="text, record">
                <a-space>
                  <a-button type="link" size="small" @click="openMappingModal(record)">编辑</a-button>
                  <a-popconfirm
                    title="确定删除该映射？"
                    ok-text="确定"
                    cancel-text="取消"
                    @confirm="deleteMapping(record.id)"
                  >
                    <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
                  </a-popconfirm>
                </a-space>
              </span>
            </a-table>
            <div v-if="mappings.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
              <a-empty description="暂无治理项映射" />
            </div>
          </a-card>
        </template>
      </a-col>
    </a-row>

    <!-- 新增/编辑映射弹窗 -->
    <a-modal
      :title="mappingForm.id ? '编辑映射' : '新增映射'"
      :visible="mappingModalVisible"
      :confirm-loading="submitting"
      @ok="submitMapping"
      @cancel="mappingModalVisible = false"
      ok-text="保存"
      cancel-text="取消"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="条款">
          <a-input :value="selectedRegulation ? (selectedRegulation.regulationName + ' - ' + selectedRegulation.articleNo) : ''" disabled />
        </a-form-item>
        <a-form-item label="治理项类型" required>
          <a-select v-model="mappingForm.itemType" placeholder="选择治理项类型">
            <a-select-option value="QUALITY_RULE">质量规则</a-select-option>
            <a-select-option value="STANDARD">数据标准</a-select-option>
            <a-select-option value="SECURITY_POLICY">安全策略</a-select-option>
            <a-select-option value="AUDIT_LOG">审计日志</a-select-option>
            <a-select-option value="DATA_CLASSIFICATION">数据分级分类</a-select-option>
            <a-select-option value="RETENTION_POLICY">数据保留策略</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="治理项" required>
          <a-select v-model="mappingForm.itemId" placeholder="选择具体治理项">
            <a-select-option value="1">默认治理项-1</a-select-option>
            <a-select-option value="2">默认治理项-2</a-select-option>
            <a-select-option value="3">默认治理项-3</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="覆盖状态" required>
          <a-select v-model="mappingForm.coverageStatus">
            <a-select-option value="FULLY_COVERED">完全覆盖</a-select-option>
            <a-select-option value="PARTIAL">部分覆盖</a-select-option>
            <a-select-option value="NOT_COVERED">未覆盖</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="差距描述">
          <a-textarea v-model="mappingForm.gapDescription" placeholder="描述覆盖差距及改进计划" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>

import securityService from '@projectPages/avicit/form/dataGovernance/data/securityService'

const { ComplianceRequirement, ComplianceItemMapping } = securityService

export default {
  name: 'ComplianceMappingView',
  components: {},

  data() {
    return {
      loading: false,
      submitting: false,
      regulationTree: [],
      selectedRegulation: null,
      selectedKeys: [],
      mappings: [],
      mappingColumns: [
        { title: '治理项类型', key: 'mapItemType', width: 120, scopedSlots: { customRender: 'mapItemType' } },
        { title: '治理项名称', key: 'mapItemName', width: 160, scopedSlots: { customRender: 'mapItemName' } },
        { title: '覆盖状态', key: 'mapCoverage', width: 100, scopedSlots: { customRender: 'mapCoverage' } },
        { title: '差距描述', dataIndex: 'gapDescription', key: 'gapDescription', width: 200, ellipsis: true },
        { title: '操作', key: 'mapAction', width: 140, scopedSlots: { customRender: 'mapAction' }, align: 'center' }
      ],
      mappingModalVisible: false,
      mappingForm: { id: null, requirementId: null, itemType: '', itemId: null, coverageStatus: 'PARTIAL', gapDescription: '' }
    }
  },

  mounted() {
    this.loadData()
  },

  methods: {
    onSearchRegulation(val) {
      this.$message.info('搜索法规: ' + val)
    },

    onTreeSelect(selectedKeys, e) {
      if (e.node && !e.node.dataRef.children) {
        this.selectedKeys = selectedKeys
        this.selectedRegulation = e.node.dataRef.data || e.node.dataRef
        // 提取真实 requirementId（树节点 id 可能为 'article-1' 格式）
        const reqId = this.selectedRegulation.id || (e.node.dataRef.id || '').replace('article-', '')
        this.loadMappings(reqId)
      }
    },

    async loadData() {
      this.loading = true
      try {
        const res = await ComplianceRequirement.list('', '', 1, 1000)
        const requirements = res.data || []
        // 按 category 分组构建法规树
        const categoryMap = {
          PIPL: '个人信息保护法 (PIPL)',
          DSL: '数据安全法 (DSL)',
          CSL: '网络安全法 (CSL)',
          GB_STANDARD: '国家标准 (GB/T)'
        }
        const grouped = {}
        requirements.forEach(r => {
          const cat = r.category || 'OTHER'
          if (!grouped[cat]) grouped[cat] = []
          grouped[cat].push(r)
        })
        this.regulationTree = Object.keys(grouped).map(cat => ({
          id: cat,
          key: cat,
          title: categoryMap[cat] || cat,
          children: grouped[cat].map(r => ({
            id: 'article-' + r.id,
            key: 'article-' + r.id,
            title: r.name + ' (' + r.code + ')',
            children: [],
            isLeaf: true,
            data: r
          }))
        }))
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('数据加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    async loadMappings(requirementId) {
      this.loading = true
      try {
        const res = await ComplianceItemMapping.getByRequirementId(requirementId, 1, 1000)
        this.mappings = (res.data || []).map(m => ({
          id: m.id,
          requirementId: m.requirementId,
          itemType: m.controlItem || m.itemType || 'OTHER',
          itemName: m.itemName || (m.tableName + '.' + m.columnName),
          coverageStatus: m.controlStatus === 'COMPLIANT' ? 'FULLY_COVERED'
            : m.controlStatus === 'NON_COMPLIANT' ? 'NOT_COVERED'
            : m.controlStatus === 'PENDING' ? 'PARTIAL'
            : (m.coverageStatus || 'PARTIAL'),
          gapDescription: m.controlStatus === 'COMPLIANT' ? '' : (m.gapDescription || '待完善: ' + (m.description || ''))
        }))
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('映射加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    openMappingModal(record) {
      if (record) {
        this.mappingForm = { ...record }
      } else {
        this.mappingForm = {
          id: null,
          requirementId: this.selectedRegulation ? this.selectedRegulation.id : null,
          itemType: '',
          itemId: null,
          coverageStatus: 'PARTIAL',
          gapDescription: ''
        }
      }
      this.mappingModalVisible = true
    },

    async submitMapping() {
      if (!this.mappingForm.itemType) { this.$message.warning('请选择治理项类型'); return }
      if (!this.mappingForm.itemId) { this.$message.warning('请选择治理项'); return }
      this.submitting = true
      try {
        const payload = {
          requirementId: this.mappingForm.requirementId,
          controlItem: this.mappingForm.itemType,
          itemType: this.mappingForm.itemType,
          itemId: this.mappingForm.itemId,
          itemName: this.mappingForm.itemName || ('治理项-' + this.mappingForm.itemId),
          coverageStatus: this.mappingForm.coverageStatus,
          controlStatus: this.mappingForm.coverageStatus === 'FULLY_COVERED' ? 'COMPLIANT'
            : this.mappingForm.coverageStatus === 'NOT_COVERED' ? 'NON_COMPLIANT'
            : 'PENDING',
          gapDescription: this.mappingForm.gapDescription,
          description: this.mappingForm.gapDescription
        }
        if (this.mappingForm.id) {
          const res = await ComplianceItemMapping.update(this.mappingForm.id, payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '编辑失败')
            return
          }
          this.$message.success('编辑成功')
        } else {
          const res = await ComplianceItemMapping.create(payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '新增失败')
            return
          }
          this.$message.success('新增成功')
        }
        this.mappingModalVisible = false
        // 刷新映射列表
        const reqId = this.mappingForm.requirementId
        if (reqId) {
          const listRes = await ComplianceItemMapping.getByRequirementId(reqId, 1, 1000)
          this.mappings = (listRes.data || []).map(m => ({
            id: m.id,
            requirementId: m.requirementId,
            itemType: m.controlItem || m.itemType || 'OTHER',
            itemName: m.itemName || (m.tableName + '.' + m.columnName),
            coverageStatus: m.controlStatus === 'COMPLIANT' ? 'FULLY_COVERED'
              : m.controlStatus === 'NON_COMPLIANT' ? 'NOT_COVERED'
              : m.controlStatus === 'PENDING' ? 'PARTIAL'
              : (m.coverageStatus || 'PARTIAL'),
            gapDescription: m.controlStatus === 'COMPLIANT' ? '' : (m.gapDescription || '待完善: ' + (m.description || ''))
          }))
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('保存失败')
        }
      } finally {
        this.submitting = false
      }
    },

    async deleteMapping(id) {
      try {
        const res = await ComplianceItemMapping.del(id)
        if (res && res.success === false) {
          this.$message.error(res.message || '删除失败')
          return
        }
        this.$message.success('删除成功')
        // 本地移除
        const idx = this.mappings.findIndex(m => m.id === id)
        if (idx >= 0) this.mappings.splice(idx, 1)
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('删除失败')
        }
      }
    },

    getItemTypeLabel(type) {
      const map = {
        QUALITY_RULE: '质量规则',
        STANDARD: '数据标准',
        SECURITY_POLICY: '安全策略',
        AUDIT_LOG: '审计日志',
        DATA_CLASSIFICATION: '分级分类',
        RETENTION_POLICY: '保留策略',
        '动态脱敏': '动态脱敏',
        '脱敏+访问控制': '脱敏+访问控制',
        '静态脱敏': '静态脱敏',
        '访问控制': '访问控制'
      }
      return map[type] || type
    },

    getCoverageColor(status) {
      const map = { FULLY_COVERED: 'green', PARTIAL: 'orange', NOT_COVERED: 'red', FULL: 'green', NONE: 'red' }
      return map[status] || 'default'
    },

    getCoverageLabel(status) {
      const map = { FULLY_COVERED: '完全覆盖', PARTIAL: '部分覆盖', NOT_COVERED: '未覆盖', FULL: '完全覆盖', NONE: '未覆盖' }
      return map[status] || status
    }
  }
}
</script>

<style lang="less" scoped>
.compliance-mapping-page {
  padding: 0;

  .empty-hint {
    text-align: center;
    padding: 48px 0;
  }

  .article-detail-card {
    /deep/ .ant-card-body {
      padding: 16px;
    }
  }
}
</style>
