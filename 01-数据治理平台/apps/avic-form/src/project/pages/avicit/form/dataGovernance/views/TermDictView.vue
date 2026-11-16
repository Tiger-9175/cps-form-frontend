<!--
  术语字典管理
  功能：数据架构分类树（与元数据管理「数据架构管理」同源） + 术语列表 CRUD + 搜索/筛选
  数据源：businessDomainService（数据架构）、businessTermService（术语）
-->
<template>
  <div class="term-dict-view">
    <a-row :gutter="16">
      <!-- 左侧业务域分类树（样式与元数据管理「业务域管理」一致） -->
      <a-col :span="5">
        <div class="domain-tree-panel">
          <div class="panel-header">
            <span class="panel-title">数据架构分类</span>
          </div>
          <div class="tree-wrapper">
            <a-spin :spinning="domainLoading">
              <a-tree
                :tree-data="domainTreeData"
                :selected-keys="selectedDomainKeys"
                @select="onDomainSelect"
              >
                <template slot="title" slot-scope="node">
                  <span class="tree-node-title">
                    <component :is="getNodeIconComponent(node.nodeType)" class="tree-icon" />
                    <span>{{ node.title }}</span>
                    <a-tag v-if="node.nodeType" :color="getNodeTypeColor(node.nodeType)" class="tree-node-tag">
                      {{ getNodeTypeLabel(node.nodeType) }}
                    </a-tag>
                  </span>
                </template>
              </a-tree>
              <a-empty v-if="!domainTreeData.length && !domainLoading" description="暂无数据架构" />
            </a-spin>
          </div>
        </div>
      </a-col>

      <!-- 右侧术语列表 -->
      <a-col :span="19">
        <a-card :bordered="false" size="small">
          <!-- 搜索栏 -->
          <a-row :gutter="12" style="margin-bottom: 16px;">
            <a-col :span="9">
              <a-input-search
                v-model="searchKeyword"
                placeholder="搜索术语名称/编码/定义..."
                @search="onSearch"
                allow-clear
              />
            </a-col>
            <a-col :span="5">
              <a-select v-model="statusFilter" placeholder="状态筛选" allow-clear @change="onSearch">
                <a-select-option value="PENDING">待审核</a-select-option>
                <a-select-option value="APPROVED">已通过</a-select-option>
                <a-select-option value="REJECTED">已驳回</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="10" style="text-align: right;">
              <a-button type="primary" icon="plus" @click="showCreateModal">新建术语</a-button>
            </a-col>
          </a-row>

          <!-- 术语列表 -->
          <a-table
            :columns="columns"
            :data-source="termList"
            :loading="loading"
            :pagination="pagination"
            :row-key="record => record.id"
            size="middle"
            @change="handleTableChange"
          >
            <template slot="definition" slot-scope="text">
              <span class="text-ellipsis" :title="text">{{ text || '-' }}</span>
            </template>
            <template slot="domainName" slot-scope="text">
              <a-tag v-if="text" color="blue">{{ text }}</a-tag>
              <span v-else>-</span>
            </template>
            <template slot="status" slot-scope="text">
              <a-tag :color="getStatusColor(text)">{{ getStatusLabel(text) }}</a-tag>
            </template>
            <template slot="action" slot-scope="text, record">
              <a-button type="link" size="small" @click="showEditModal(record)">编辑</a-button>
              <a-button v-if="record.status === 'PENDING'" type="link" size="small" style="color:#52c41a" @click="handleApprove(record)">通过</a-button>
              <a-button v-if="record.status === 'PENDING'" type="link" size="small" style="color:#faad14" @click="handleReject(record)">驳回</a-button>
              <a-popconfirm title="确定删除该术语?" @confirm="handleDelete(record)">
                <a-button type="link" size="small" style="color:#ff4d4f">删除</a-button>
              </a-popconfirm>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <!-- 新建/编辑术语弹窗 -->
    <a-modal
      :title="isEdit ? '编辑术语' : '新建术语'"
      :visible="modalVisible"
      :confirm-loading="submitLoading"
      :mask-closable="false"
      @ok="handleSubmit"
      @cancel="modalVisible = false"
    >
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="术语编码" required>
          <a-input v-model="formData.termCode" placeholder="如：FLIGHT" />
        </a-form-item>
        <a-form-item label="术语名称" required>
          <a-input v-model="formData.termName" placeholder="请输入术语名称" />
        </a-form-item>
        <a-form-item label="所属数据架构" required>
          <a-select
            v-model="formData.domainId"
            placeholder="选择数据架构"
            allow-clear
            show-search
            option-filter-prop="children"
            style="width: 100%"
          >
            <a-select-option v-for="d in domainOptions" :key="d.id" :value="d.id">
              {{ d.name }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="定义说明">
          <a-textarea v-model="formData.definition" :rows="3" placeholder="请输入术语定义说明" />
        </a-form-item>
        <a-form-item label="申请人">
          <a-input v-model="formData.applicant" placeholder="请输入申请人" />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model="formData.status" style="width: 100%">
            <a-select-option value="PENDING">待审核</a-select-option>
            <a-select-option value="APPROVED">已通过</a-select-option>
            <a-select-option value="REJECTED">已驳回</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import businessDomainService from '../data/businessDomainService'
import businessTermService from '../data/businessTermService'

export default {
  name: 'TermDictView',
  data() {
    return {
      loading: false,
      domainLoading: false,
      submitLoading: false,
      // 搜索筛选
      searchKeyword: '',
      statusFilter: undefined,
      selectedDomainId: undefined,
      selectedDomainKeys: [],
      // 业务域树（与元数据管理同源）
      domainTree: [],
      domainTreeData: [],
      domainOptions: [],
      domainNameMap: {},
      // 术语数据
      termList: [],
      pagination: {
        current: 1,
        pageSize: 10,
        total: 0,
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: total => '共 ' + total + ' 条'
      },
      columns: [
        { title: '编码', dataIndex: 'termCode', key: 'termCode', width: 120 },
        { title: '名称', dataIndex: 'termName', key: 'termName', width: 140 },
        { title: '定义说明', dataIndex: 'definition', key: 'definition', width: 200, scopedSlots: { customRender: 'definition' } },
        { title: '数据架构', dataIndex: 'domainName', key: 'domainName', width: 120, scopedSlots: { customRender: 'domainName' } },
        { title: '状态', dataIndex: 'status', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 220 }
      ],
      // 弹窗
      modalVisible: false,
      isEdit: false,
      editingId: null,
      formData: {
        termCode: '',
        termName: '',
        definition: '',
        domainId: undefined,
        applicant: '',
        status: 'PENDING'
      }
    }
  },
  mounted() {
    this.loadDomainTree()
    this.loadTerms()
  },
  activated() {
    this.loadDomainTree()
    this.loadTerms()
  },
  methods: {
    getStatusColor(status) {
      var map = { 'PENDING': 'orange', 'APPROVED': 'green', 'REJECTED': 'red' }
      return map[status] || 'default'
    },
    getStatusLabel(status) {
      var map = { 'PENDING': '待审核', 'APPROVED': '已通过', 'REJECTED': '已驳回' }
      return map[status] || status
    },

    // ====== 业务域 ======
    async loadDomainTree() {
      this.domainLoading = true
      try {
        const tree = await businessDomainService.getTree()
        this.domainTree = tree || []
        this.domainTreeData = this.mapDomainTree(this.domainTree)
        this.domainNameMap = this.buildDomainNameMap(this.domainTree)
      } catch (e) {
        // 2026-09-01 移除"降级到 Mock 树"逻辑：
        //   原实现在接口异常时静默塞入 businessDomainService 的 MOCK_TREE（11 个硬编码假业务域），
        //   页面看起来完全正常，用户会基于假业务域做归属判断且毫无察觉——数据治理平台不可接受。
        //   现改为：置空并明确报错，让故障可见。
        console.error('[TermDictView] 数据架构树加载失败', e)
        this.domainTree = []
        this.domainTreeData = []
        this.domainNameMap = {}
        this.$message.error('数据架构树加载失败，请检查后端服务')
      } finally {
        this.domainLoading = false
      }
      // 业务域下拉（层级扁平化，父级 / 子级 展示）
      try {
        this.domainOptions = await businessDomainService.getList()
      } catch (e) {
        // 同上：不再降级到 MOCK_LIST 假数据，置空并报错
        console.error('[TermDictView] 数据架构列表加载失败', e)
        this.domainOptions = []
      }
    },

    mapDomainTree(nodes) {
      // 统一收敛到 businessDomainService.toTreeData（id→key、name→title）
      return businessDomainService.toTreeData(nodes)
    },

    // ====== 树节点类型样式（与业务域管理 BusinessDomainView 保持一致）======
    getNodeTypeLabel(nodeType) {
      const map = {
        'DOMAIN': '数据架构',
        'FLOW_GROUP': '流程组',
        'FLOW': '流程',
        'SUBJECT': '主题域',
        'TOPIC': '数据主题',
        'ENTITY': '数据实体'
      }
      return map[nodeType] || nodeType || '-'
    },

    getNodeTypeColor(nodeType) {
      const map = {
        'DOMAIN': 'purple',
        'FLOW_GROUP': 'cyan',
        'FLOW': 'blue',
        'SUBJECT': 'geekblue',
        'TOPIC': 'gold',
        'ENTITY': 'green'
      }
      return map[nodeType] || 'default'
    },

    getNodeIconComponent(nodeType) {
      const iconMap = {
        'DOMAIN': { name: 'apartment', color: '#722ed1' },
        'FLOW_GROUP': { name: 'share-alt', color: '#13c2c2' },
        'FLOW': { name: 'fork', color: '#1890ff' },
        'SUBJECT': { name: 'cluster', color: '#2f54eb' },
        'TOPIC': { name: 'folder-open', color: '#faad14' },
        'ENTITY': { name: 'table', color: '#52c41a' }
      }
      const cfg = iconMap[nodeType] || iconMap['DOMAIN']
      return {
        functional: true,
        render: (h) => h('a-icon', {
          attrs: { type: cfg.name },
          style: { color: cfg.color, fontSize: '14px' }
        })
      }
    },

    buildDomainNameMap(nodes, map) {
      // 统一收敛到 businessDomainService.buildNameMap
      return businessDomainService.buildNameMap(nodes, map)
    },

    onDomainSelect(selectedKeys) {
      this.selectedDomainKeys = selectedKeys || []
      this.selectedDomainId = this.selectedDomainKeys.length ? this.selectedDomainKeys[0] : undefined
      this.pagination.current = 1
      this.loadTerms()
    },

    // ====== 术语 ======
    async loadTerms() {
      this.loading = true
      try {
        const res = await businessTermService.getList({
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize,
          keyword: this.searchKeyword,
          status: this.statusFilter,
          domainId: this.selectedDomainId
        })
        this.termList = (res.data || []).map(item => ({
          ...item,
          domainName: this.domainNameMap[item.domainId] || ''
        }))
        this.pagination.total = res.total || 0
      } catch (e) {
        this.termList = []
        this.pagination.total = 0
      } finally {
        this.loading = false
      }
    },

    onSearch() {
      this.pagination.current = 1
      this.loadTerms()
    },

    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadTerms()
    },

    showCreateModal() {
      this.isEdit = false
      this.editingId = null
      this.formData = {
        termCode: 'TERM-' + Date.now().toString(36).toUpperCase().substring(0, 6),
        termName: '',
        definition: '',
        domainId: this.selectedDomainId || undefined,
        applicant: '',
        status: 'PENDING'
      }
      this.modalVisible = true
    },

    showEditModal(record) {
      this.isEdit = true
      this.editingId = record.id
      this.formData = {
        termCode: record.termCode || '',
        termName: record.termName || '',
        definition: record.definition || '',
        domainId: record.domainId || undefined,
        applicant: record.applicant || '',
        status: record.status || 'PENDING'
      }
      this.modalVisible = true
    },

    async handleSubmit() {
      if (!this.formData.termCode.trim()) { this.$message.warning('请输入术语编码'); return }
      if (!this.formData.termName.trim()) { this.$message.warning('请输入术语名称'); return }
      if (!this.formData.domainId) { this.$message.warning('请选择数据架构'); return }
      this.submitLoading = true
      try {
        const payload = {
          termCode: this.formData.termCode.trim(),
          termName: this.formData.termName.trim(),
          definition: this.formData.definition || '',
          domainId: this.formData.domainId,
          applicant: this.formData.applicant || '',
          status: this.formData.status || 'PENDING'
        }
        if (this.isEdit && this.editingId) {
          await businessTermService.update(this.editingId, payload)
          this.$message.success('术语更新成功')
        } else {
          await businessTermService.create(payload)
          this.$message.success('术语创建成功')
        }
        this.modalVisible = false
        this.loadTerms()
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('保存失败') }
      } finally {
        this.submitLoading = false
      }
    },

    async handleApprove(record) {
      try {
        await businessTermService.approve(record.id)
        this.$message.success('已审核通过')
        this.loadTerms()
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('操作失败') }
      }
    },

    async handleReject(record) {
      try {
        await businessTermService.reject(record.id, '驳回')
        this.$message.success('已驳回')
        this.loadTerms()
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('操作失败') }
      }
    },

    async handleDelete(record) {
      try {
        await businessTermService.remove(record.id)
        this.$message.success('删除成功')
        this.loadTerms()
      } catch (e) {
        if (!e || !e.__mockMode) { this.$message.error('删除失败') }
      }
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.term-dict-view {
  padding: 0;
}

/* ====== 左侧业务域分类面板（样式复刻自 BusinessDomainView）====== */
.domain-tree-panel {
  background: @bg-color;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  border: 1px solid @border-color;
  display: flex;
  flex-direction: column;
  overflow: hidden;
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
}

.tree-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: @space-md;
  max-height: 620px;
}

.tree-node-title {
  display: inline-flex;
  align-items: center;
  gap: @space-sm;

  .tree-icon {
    font-size: 14px;
    color: @brand-primary;
  }
}

.tree-node-tag {
  font-size: 11px;
  line-height: 16px;
  padding: 0 6px;
  margin-left: 2px;
}

::v-deep .ant-tree {
  background: transparent;
}

.text-ellipsis {
  display: inline-block;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
