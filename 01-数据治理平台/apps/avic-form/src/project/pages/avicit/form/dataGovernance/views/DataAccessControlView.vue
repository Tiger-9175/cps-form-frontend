<!--
  数据行列级访问控制页面
  功能：选择数据表后管理该表的行级策略和列级策略
  样式规范：航枢设计令牌（.page-section-header + .page-title + .page-section-actions）
-->
<template>
  <div class="data-access-control-page"><div v-if="!selectedTable" class="empty-hint">
      <a-empty description="请先选择数据表" />
    </div>

    <a-row v-else :gutter="16" style="margin-top: 16px;">
      <!-- 左：行级策略 -->
      <a-col :span="12">
        <a-card :bordered="false" size="small" title="行级访问策略">
          <template slot="extra">
            <a-button type="primary" size="small" icon="plus" @click="openRowModal(null)">新增策略</a-button>
          </template>
          <a-table
            :columns="rowColumns"
            :data-source="rowPolicies"
            :loading="loading"
            :pagination="false"
            row-key="id"
            size="middle"
          >
            <span slot="rowPolicyName" slot-scope="text, record">{{ record.policyName }}</span>
            <span slot="rowRoleCode" slot-scope="text, record">
              <a-tag color="blue">{{ record.roleCode }}</a-tag>
            </span>
            <span slot="rowStatus" slot-scope="text, record">
              <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="record.status === 'ACTIVE' ? '启用' : '停用'" />
            </span>
            <span slot="rowAction" slot-scope="text, record">
              <a-space>
                <a-button type="link" size="small" @click="openRowModal(record)">编辑</a-button>
                <a-button type="link" size="small" @click="viewRowDetail(record)">详情</a-button>
                <a-popconfirm
                  title="确定删除该行策略？"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="deleteRowPolicy(record.id)"
                >
                  <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
                </a-popconfirm>
              </a-space>
            </span>
          </a-table>
          <div v-if="rowPolicies.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
            <a-empty description="暂无行级策略" />
          </div>
        </a-card>
      </a-col>

      <!-- 右：列级策略 -->
      <a-col :span="12">
        <a-card :bordered="false" size="small" title="列级访问策略">
          <template slot="extra">
            <a-button type="primary" size="small" icon="plus" @click="openColModal(null)">新增策略</a-button>
          </template>
          <a-table
            :columns="colColumns"
            :data-source="columnPolicies"
            :loading="loading"
            :pagination="false"
            row-key="id"
            size="middle"
          >
            <span slot="colColumnName" slot-scope="text, record">{{ record.columnName }}</span>
            <span slot="colAccessLevel" slot-scope="text, record">
              <a-tag :color="getAccessLevelColor(record.accessLevel)">{{ getAccessLevelLabel(record.accessLevel) }}</a-tag>
            </span>
            <span slot="colRoleCode" slot-scope="text, record">
              <a-tag color="blue">{{ record.roleCode }}</a-tag>
            </span>
            <span slot="colStatus" slot-scope="text, record">
              <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="record.status === 'ACTIVE' ? '启用' : '停用'" />
            </span>
            <span slot="colAction" slot-scope="text, record">
              <a-space>
                <a-button type="link" size="small" @click="openColModal(record)">编辑</a-button>
                <a-button type="link" size="small" @click="viewColDetail(record)">详情</a-button>
                <a-popconfirm
                  title="确定删除该列策略？"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="deleteColPolicy(record.id)"
                >
                  <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
                </a-popconfirm>
              </a-space>
            </span>
          </a-table>
          <div v-if="columnPolicies.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
            <a-empty description="暂无列级策略" />
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 行策略弹窗 -->
    <a-modal
      :title="rowForm.id ? '编辑行策略' : '新增行策略'"
      :visible="rowModalVisible"
      :confirm-loading="submitting"
      @ok="submitRowPolicy"
      @cancel="rowModalVisible = false"
      ok-text="保存"
      cancel-text="取消"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="策略名称" required>
          <a-input v-model="rowForm.policyName" placeholder="输入策略名称" />
        </a-form-item>
        <a-form-item label="数据表" required>
          <a-input v-model="rowForm.tableName" disabled />
        </a-form-item>
        <a-form-item label="过滤条件" required>
          <a-textarea v-model="rowForm.filterCondition" placeholder="例如: dept_id = ${currentDeptId}" :rows="3" />
        </a-form-item>
        <a-form-item label="角色编码" required>
          <a-input v-model="rowForm.roleCode" placeholder="输入角色编码" />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model="rowForm.status">
            <a-select-option value="ACTIVE">启用</a-select-option>
            <a-select-option value="INACTIVE">停用</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="rowForm.description" placeholder="策略描述" :rows="2" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 列策略弹窗 -->
    <a-modal
      :title="colForm.id ? '编辑列策略' : '新增列策略'"
      :visible="colModalVisible"
      :confirm-loading="submitting"
      @ok="submitColPolicy"
      @cancel="colModalVisible = false"
      ok-text="保存"
      cancel-text="取消"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="数据表" required>
          <a-input v-model="colForm.tableName" disabled />
        </a-form-item>
        <a-form-item label="字段名称" required>
          <a-input v-model="colForm.columnName" placeholder="输入字段名" />
        </a-form-item>
        <a-form-item label="访问级别" required>
          <a-select v-model="colForm.accessLevel">
            <a-select-option value="VISIBLE">可见</a-select-option>
            <a-select-option value="MASKED">脱敏</a-select-option>
            <a-select-option value="HIDDEN">隐藏</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="角色编码" required>
          <a-input v-model="colForm.roleCode" placeholder="输入角色编码" />
        </a-form-item>
        <a-form-item label="状态">
          <a-select v-model="colForm.status">
            <a-select-option value="ACTIVE">启用</a-select-option>
            <a-select-option value="INACTIVE">停用</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="colForm.description" placeholder="策略描述" :rows="2" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 行策略详情抽屉 -->
    <a-drawer
      title="行策略详情"
      :visible="rowDetailVisible"
      :width="480"
      @close="rowDetailVisible = false"
    >
      <a-descriptions v-if="rowDetailData" :column="1" size="small" bordered>
        <a-descriptions-item label="策略名称">{{ rowDetailData.policyName }}</a-descriptions-item>
        <a-descriptions-item label="数据表">{{ rowDetailData.tableName }}</a-descriptions-item>
        <a-descriptions-item label="过滤条件">{{ rowDetailData.filterCondition }}</a-descriptions-item>
        <a-descriptions-item label="角色编码">{{ rowDetailData.roleCode }}</a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-badge :status="rowDetailData.status === 'ACTIVE' ? 'success' : 'default'" :text="rowDetailData.status === 'ACTIVE' ? '启用' : '停用'" />
        </a-descriptions-item>
        <a-descriptions-item label="描述">{{ rowDetailData.description || '-' }}</a-descriptions-item>
        <a-descriptions-item label="创建时间">{{ rowDetailData.createTime || '-' }}</a-descriptions-item>
      </a-descriptions>
    </a-drawer>

    <!-- 列策略详情抽屉 -->
    <a-drawer
      title="列策略详情"
      :visible="colDetailVisible"
      :width="480"
      @close="colDetailVisible = false"
    >
      <a-descriptions v-if="colDetailData" :column="1" size="small" bordered>
        <a-descriptions-item label="数据表">{{ colDetailData.tableName }}</a-descriptions-item>
        <a-descriptions-item label="字段名称">{{ colDetailData.columnName }}</a-descriptions-item>
        <a-descriptions-item label="访问级别">
          <a-tag :color="getAccessLevelColor(colDetailData.accessLevel)">{{ getAccessLevelLabel(colDetailData.accessLevel) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="角色编码">{{ colDetailData.roleCode }}</a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-badge :status="colDetailData.status === 'ACTIVE' ? 'success' : 'default'" :text="colDetailData.status === 'ACTIVE' ? '启用' : '停用'" />
        </a-descriptions-item>
        <a-descriptions-item label="描述">{{ colDetailData.description || '-' }}</a-descriptions-item>
        <a-descriptions-item label="创建时间">{{ colDetailData.createTime || '-' }}</a-descriptions-item>
      </a-descriptions>
    </a-drawer>
  </div>
</template>

<script>
import securityService from '@projectPages/avicit/form/dataGovernance/data/securityService'

const { RowAccessPolicy, ColumnAccessPolicy } = securityService

export default {
  name: 'DataAccessControlView',
  components: {},

  data() {
    return {
      loading: false,
      submitting: false,
      selectedTable: '',
      tableNameOptions: [],
      rowPolicies: [],
      columnPolicies: [],
      rowColumns: [
        { title: '策略名称', key: 'rowPolicyName', width: 140, scopedSlots: { customRender: 'rowPolicyName' } },
        { title: '过滤条件', dataIndex: 'filterCondition', key: 'filterCondition', width: 200, ellipsis: true },
        { title: '角色', key: 'rowRoleCode', width: 100, scopedSlots: { customRender: 'rowRoleCode' } },
        { title: '状态', key: 'rowStatus', width: 80, scopedSlots: { customRender: 'rowStatus' } },
        { title: '操作', key: 'rowAction', width: 180, scopedSlots: { customRender: 'rowAction' }, align: 'center' }
      ],
      colColumns: [
        { title: '字段名', key: 'colColumnName', width: 120, scopedSlots: { customRender: 'colColumnName' } },
        { title: '访问级别', key: 'colAccessLevel', width: 80, scopedSlots: { customRender: 'colAccessLevel' } },
        { title: '角色', key: 'colRoleCode', width: 100, scopedSlots: { customRender: 'colRoleCode' } },
        { title: '状态', key: 'colStatus', width: 80, scopedSlots: { customRender: 'colStatus' } },
        { title: '操作', key: 'colAction', width: 180, scopedSlots: { customRender: 'colAction' }, align: 'center' }
      ],
      // 行策略新增/编辑
      rowModalVisible: false,
      rowForm: { id: null, tableName: '', policyName: '', filterCondition: '', roleCode: '', status: 'ACTIVE', description: '' },
      // 列策略新增/编辑
      colModalVisible: false,
      colForm: { id: null, tableName: '', columnName: '', accessLevel: 'VISIBLE', roleCode: '', status: 'ACTIVE', description: '' },
      // 详情
      rowDetailVisible: false,
      rowDetailData: null,
      colDetailVisible: false,
      colDetailData: null
    }
  },

  mounted() {
    this.loadTableOptions()
  },

  methods: {
    filterTableOption(input, option) {
      const label = option.componentOptions.children[0].text || ''
      return label.toLowerCase().indexOf(input.toLowerCase()) >= 0
    },

    async loadTableOptions() {
      try {
        // 从行/列策略中提取表名作为下拉选项
        const [rowRes, colRes] = await Promise.all([
          RowAccessPolicy.list('', '', 1, 1000),
          ColumnAccessPolicy.list('', '', 1, 1000)
        ])
        const tableNames = new Set()
        ;[...(rowRes.data || []), ...(colRes.data || [])].forEach(p => {
          if (p.tableName) tableNames.add(p.tableName)
        })
        this.tableNameOptions = Array.from(tableNames).map(name => ({
          value: name,
          label: name
        }))
        // 首次加载时自动选中第一张表
        if (!this.selectedTable && this.tableNameOptions.length > 0) {
          this.selectedTable = this.tableNameOptions[0].value
          await this.loadPolicies()
        }
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('表列表加载失败')
        }
      }
    },

    onTableChange(value) {
      this.selectedTable = value
      this.rowPolicies = []
      this.columnPolicies = []
      if (value) {
        this.loadPolicies()
      }
    },

    async loadPolicies() {
      if (!this.selectedTable) return
      this.loading = true
      try {
        const [rowRes, colRes] = await Promise.all([
          RowAccessPolicy.list('', '', 1, 1000),
          ColumnAccessPolicy.getByTable(this.selectedTable, 1, 1000)
        ])
        const targetTable = this.selectedTable
        this.rowPolicies = (rowRes.data || [])
          .filter(p => !targetTable || p.tableName === targetTable)
          .map(p => ({
            ...p,
            policyName: p.policyName || p.name,
            roleCode: p.roleCode || 'DATA_ADMIN',
            status: p.status === 'ENABLED' ? 'ACTIVE' : (p.status === 'DISABLED' ? 'INACTIVE' : p.status || 'ACTIVE')
          }))
        this.columnPolicies = (colRes.data || [])
          .filter(p => !targetTable || p.tableName === targetTable)
          .map(p => ({
            ...p,
            policyName: p.policyName || p.name,
            roleCode: p.roleCode || 'DATA_ADMIN',
            status: p.status === 'ENABLED' ? 'ACTIVE' : (p.status === 'DISABLED' ? 'INACTIVE' : p.status || 'ACTIVE')
          }))
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('策略加载失败')
        }
      } finally {
        this.loading = false
      }
    },

    // 行策略操作
    openRowModal(record) {
      if (record) {
        this.rowForm = { ...record }
      } else {
        this.rowForm = { id: null, tableName: this.selectedTable, policyName: '', filterCondition: '', roleCode: '', status: 'ACTIVE', description: '' }
      }
      this.rowModalVisible = true
    },

    async submitRowPolicy() {
      if (!this.rowForm.policyName) { this.$message.warning('请输入策略名称'); return }
      if (!this.rowForm.filterCondition) { this.$message.warning('请输入过滤条件'); return }
      if (!this.rowForm.roleCode) { this.$message.warning('请输入角色编码'); return }
      this.submitting = true
      try {
        const payload = {
          tableName: this.rowForm.tableName,
          name: this.rowForm.policyName,
          policyName: this.rowForm.policyName,
          filterCondition: this.rowForm.filterCondition,
          roleCode: this.rowForm.roleCode,
          status: this.rowForm.status,
          description: this.rowForm.description
        }
        if (this.rowForm.id) {
          const res = await RowAccessPolicy.update(this.rowForm.id, payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '编辑失败')
            return
          }
          this.$message.success('编辑成功')
        } else {
          const res = await RowAccessPolicy.create(payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '新增失败')
            return
          }
          this.$message.success('新增成功')
        }
        this.rowModalVisible = false
        await this.refreshRowPolicies()
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('保存失败')
        }
      } finally {
        this.submitting = false
      }
    },

    async refreshRowPolicies() {
      await this.loadPolicies()
    },

    viewRowDetail(record) {
      this.rowDetailData = record
      this.rowDetailVisible = true
    },

    async deleteRowPolicy(id) {
      try {
        const res = await RowAccessPolicy.del(id)
        if (res && res.success === false) {
          this.$message.error(res.message || '删除失败')
          return
        }
        this.$message.success('删除成功')
        await this.refreshRowPolicies()
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('删除失败')
        }
      }
    },

    // 列策略操作
    openColModal(record) {
      if (record) {
        this.colForm = { ...record }
      } else {
        this.colForm = { id: null, tableName: this.selectedTable, columnName: '', accessLevel: 'VISIBLE', roleCode: '', status: 'ACTIVE', description: '' }
      }
      this.colModalVisible = true
    },

    async submitColPolicy() {
      if (!this.colForm.columnName) { this.$message.warning('请输入字段名称'); return }
      if (!this.colForm.roleCode) { this.$message.warning('请输入角色编码'); return }
      this.submitting = true
      try {
        const payload = {
          tableName: this.colForm.tableName,
          columnName: this.colForm.columnName,
          accessLevel: this.colForm.accessLevel,
          roleCode: this.colForm.roleCode,
          status: this.colForm.status,
          description: this.colForm.description
        }
        if (this.colForm.id) {
          const res = await ColumnAccessPolicy.update(this.colForm.id, payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '编辑失败')
            return
          }
          this.$message.success('编辑成功')
        } else {
          const res = await ColumnAccessPolicy.create(payload)
          if (res && res.success === false) {
            this.$message.error(res.message || '新增失败')
            return
          }
          this.$message.success('新增成功')
        }
        this.colModalVisible = false
        await this.refreshColPolicies()
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('保存失败')
        }
      } finally {
        this.submitting = false
      }
    },

    async refreshColPolicies() {
      try {
        await this.loadPolicies()
      } catch (e) {
        // 静默处理
      }
    },

    viewColDetail(record) {
      this.colDetailData = record
      this.colDetailVisible = true
    },

    async deleteColPolicy(id) {
      try {
        const res = await ColumnAccessPolicy.del(id)
        if (res && res.success === false) {
          this.$message.error(res.message || '删除失败')
          return
        }
        this.$message.success('删除成功')
        await this.refreshColPolicies()
      } catch (e) {
        if (!e || !e.__mockMode) {
          this.$message.error('删除失败')
        }
      }
    },

    getAccessLevelColor(level) {
      const map = { VISIBLE: 'green', MASKED: 'orange', HIDDEN: 'red', RESTRICTED: 'red', READONLY: 'blue' }
      return map[level] || 'default'
    },

    getAccessLevelLabel(level) {
      const map = { VISIBLE: '可见', MASKED: '脱敏', HIDDEN: '隐藏', RESTRICTED: '受限', READONLY: '只读' }
      return map[level] || level
    }
  }
}
</script>

<style lang="less" scoped>
.data-access-control-page {
  padding: 0;

  .empty-hint {
    text-align: center;
    padding: 48px 0;
  }
}
</style>
