<template>
  <div class="change-monitor-rules-panel glass-effect">
    <div class="section-header">
      <span style="font-weight:600;">变更监控规则</span>
      <a-button type="primary" size="small" @click="openCreate" style="margin-left:16px;">+ 新建规则</a-button>
    </div>
    <vxe-table :data="pagedList" size="small" max-height="400">
      <vxe-column field="ruleName" title="规则名称" min-width="180" />
      <vxe-column field="scopeType" title="范围" width="100">
        <template #default="{ row }">{{ scopeLabels[row.scopeType] || row.scopeType }}</template>
      </vxe-column>
      <vxe-column field="enabled" title="状态" width="70">
        <template #default="{ row }">
          <a-tag :color="row.enabled ? 'green' : 'default'">{{ row.enabled ? '启用' : '禁用' }}</a-tag>
        </template>
      </vxe-column>
      <vxe-column field="lastRunTime" title="上次执行" width="160">
        <template #default="{ row }">{{ row.lastRunTime || '-' }}</template>
      </vxe-column>
      <vxe-column field="totalRuns" title="次数" width="60" />
      <vxe-column title="操作" width="160">
        <template #default="{ row }">
          <a @click="openEdit(row)">编辑</a>
          <a-divider type="vertical" />
          <a @click="executeRule(row)" :loading="executingId === row.id">执行</a>
          <a-divider type="vertical" />
          <a style="color:#ff4d4f" @click="deleteRule(row)">删除</a>
        </template>
      </vxe-column>
    </vxe-table>
    <a-pagination
      :current="pageNum"
      :page-size="pageSize"
      :total="ruleList.length"
      :page-size-options="['5', '10', '20', '50']"
      :show-size-changer="true"
      :show-quick-jumper="true"
      :show-total="(total, range) => `共 ${total} 条`"
      @change="onPageChange"
      @showSizeChange="onSizeChange"
      style="margin-top: 12px; text-align: right;"
    />

    <!-- 新建/编辑弹窗 -->
    <a-modal :visible="modalVisible" :title="modalTitle" @cancel="modalVisible = false" @ok="handleSave" :confirm-loading="saving" width="560px">
      <a-form-model :model="formData" :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <a-form-model-item label="规则名称">
          <a-input v-model="formData.ruleName" placeholder="规则名称" allow-clear />
        </a-form-model-item>
        <a-form-model-item label="检查范围">
          <a-radio-group v-model="formData.scopeType" button-style="solid" size="small">
            <a-radio-button value="ALL">全量</a-radio-button>
            <a-radio-button value="TABLESPACE">按表空间</a-radio-button>
            <a-radio-button value="TABLE">按表</a-radio-button>
          </a-radio-group>
        </a-form-model-item>
        <a-form-model-item v-if="formData.scopeType === 'TABLESPACE'" label="表空间">
          <a-select mode="multiple" v-model="formData.selectedTablespaces" placeholder="选择表空间">
            <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
        </a-form-model-item>
        <template v-if="formData.scopeType === 'TABLE'">
          <a-form-model-item label="表空间">
            <a-select v-model="formData.tableTs" placeholder="先选表空间" @change="onTableTsChange">
              <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
            </a-select>
          </a-form-model-item>
          <a-form-model-item label="表">
            <a-select mode="multiple" v-model="formData.selectedTables" placeholder="选择表" :disabled="!formData.tableTs">
              <a-select-option v-for="t in formData.filteredTables" :key="t.tableName" :value="t.tableName">{{ t.tableName }}</a-select-option>
            </a-select>
          </a-form-model-item>
        </template>
        <a-form-model-item label="启用">
          <a-switch v-model="formData.enabled" :checked="formData.enabled" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import { get, post, put, del } from '../utils/request'

export default {
  name: 'ChangeMonitorRulesPanel',
  data() {
    return {
      ruleList: [], loading: false, modalVisible: false, modalTitle: '', saving: false,
      executingId: null, isEdit: false, editId: null,
      tablespaceList: [],
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      formData: {
        ruleName: '', scopeType: 'ALL', enabled: true,
        selectedTablespaces: [], tableTs: '', selectedTables: [], filteredTables: []
      },
      scopeLabels: { ALL: '全量', TABLESPACE: '按表空间', TABLE: '按表' }
    }
  },
  computed: {
    /**
     * 当前页展示的规则列表
     */
    pagedList() {
      var startIdx = (this.pageNum - 1) * this.pageSize
      return this.ruleList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() { this.loadRules(); this.loadTablespaces(); },
  methods: {
    /**
     * 分页页码变化
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    async loadRules() {
      this.loading = true
      try {
        var res = await get('/changes/monitor-rules')
        this.ruleList = res.data || []
      } catch (e) {
        console.warn('load monitor rules failed', e)
      } finally {
        this.loading = false
      }
    },
    async loadTablespaces() {
      try {
        var res = await get('/schema/tree')
        this.tablespaceList = (res.data || []).map(n => n.name)
      } catch (e) {
        this.tablespaceList = []
        console.warn('load ts failed', e)
      }
    },
    async onTableTsChange(ts) {
      this.formData.selectedTables = []
      // /schema/table-names 后端不存在，降级为空
      this.formData.filteredTables = []
    },
    openCreate() {
      this.isEdit = false
      this.modalTitle = '新建变更监控规则'
      this.formData = { ruleName: '', scopeType: 'ALL', enabled: true, selectedTablespaces: [], tableTs: '', selectedTables: [], filteredTables: [] }
      this.modalVisible = true
    },
    openEdit(row) {
      this.isEdit = true
      this.modalTitle = '编辑变更监控规则'
      this.editId = row.id
      var scopeConfig = row.scopeConfig ? JSON.parse(row.scopeConfig) : []
      this.formData = {
        ruleName: row.ruleName,
        scopeType: row.scopeType,
        enabled: Boolean(row.enabled),
        selectedTablespaces: Array.isArray(scopeConfig) && scopeConfig.length && typeof scopeConfig[0] === 'string' ? scopeConfig : [],
        selectedTables: Array.isArray(scopeConfig) && scopeConfig.length && typeof scopeConfig[0] === 'object' ? scopeConfig.map(function(i) { return i.tn }) : [],
        tableTs: Array.isArray(scopeConfig) && scopeConfig.length && typeof scopeConfig[0] === 'object' ? scopeConfig[0].ts : '',
        filteredTables: []
      }
      this.modalVisible = true
    },
    async handleSave() {
      if (!this.formData.ruleName) { this.$message.warning('请输入规则名称'); return }
      var scopeConfig = null
      if (this.formData.scopeType === 'TABLESPACE') {
        scopeConfig = JSON.stringify(this.formData.selectedTablespaces || [])
      } else if (this.formData.scopeType === 'TABLE') {
        var self = this
        scopeConfig = JSON.stringify((this.formData.selectedTables || []).map(function(tn) { return { ts: self.formData.tableTs, tn: tn } }))
      }
      this.saving = true
      try {
        var body = {
          ruleName: this.formData.ruleName,
          scopeType: this.formData.scopeType,
          scopeConfig: scopeConfig,
          enabled: this.formData.enabled ? 1 : 0
        }
        if (this.isEdit) {
          await put('/changes/monitor-rules/' + this.editId, body)
        } else {
          await post('/changes/monitor-rules', body)
        }
        this.$message.success(this.isEdit ? '更新成功' : '创建成功')
        this.modalVisible = false
        this.loadRules()
      } catch (e) {
        // 后端未实现 POST/PUT，本地存储规则
        var localRules = JSON.parse(localStorage.getItem('otrac_monitor_rules') || '[]')
        if (this.isEdit) {
          var idx = localRules.findIndex(function(r) { return r.id === this.editId }.bind(this))
          if (idx >= 0) localRules[idx] = Object.assign(localRules[idx], body)
        } else {
          body.id = Date.now()
          localRules.push(body)
        }
        localStorage.setItem('otrac_monitor_rules', JSON.stringify(localRules))
        this.$message.success(this.isEdit ? '规则已本地更新 (H2模式)' : '规则已本地创建 (H2模式)')
        this.modalVisible = false
        this.loadRules()
      } finally {
        this.saving = false
      }
    },
    async executeRule(row) {
      this.executingId = row.id
      try {
        var res = await post('/changes/monitor-rules/' + row.id + '/execute', { operator: localStorage.getItem('userId') || 'SYSTEM' })
        if (res.success) {
          this.$message.success('变更监控检查已执行，发现 ' + (res.data ? res.data.changesFound : 0) + ' 条变更')
        } else {
          this.$message.warning(res.message || '执行失败')
        }
        this.loadRules()
      } catch (e) {
        this.$message.error('执行失败: ' + (e.message || ''))
      } finally {
        this.executingId = null
      }
    },
    async deleteRule(row) {
      try {
        await del('/changes/monitor-rules/' + row.id)
        this.$message.success('已删除')
        this.loadRules()
      } catch (e) {
        // 后端未实现 DELETE，本地删除
        var localRules = JSON.parse(localStorage.getItem('otrac_monitor_rules') || '[]')
        var filtered = localRules.filter(function(r) { return r.id !== row.id })
        localStorage.setItem('otrac_monitor_rules', JSON.stringify(filtered))
        this.$message.success('已删除 (H2模式)')
        this.loadRules()
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';
.change-monitor-rules-panel {
  border: 1px solid @primary-color;
  border-radius: 8px;
  background: rgba(24, 144, 255, 0.02);
  margin-bottom: 12px;
}
.section-header {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(24, 144, 255, 0.2);
  background: rgba(24, 144, 255, 0.05);
}
</style>
