<!--
  忽略规则 — 「监控配置」栏目页签（P1-8）
  功能：维护质量问题抑制规则。命中规则的（表+字段+问题类型）在检查时不再报告。
  设计要点：
    - 规则支持「停用」而非只能删除——便于临时关闭观察影响，保留可追溯性
    - 检查引擎只消费 ENABLED=1 的规则，停用规则不影响检查结果
  布局约定（团队前端规范）：
    - 列宽超容器 → X 轴横向滚动（:scroll="{ x }"）
    - 行数不确定 → 分页
-->
<template>
  <div class="ignore-rule">
    <!-- 概览 -->
    <a-row :gutter="16" class="rule-stats">
      <a-col :span="8">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">规则总数</div>
          <div class="stat-value">{{ rules.length }}</div>
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">生效中</div>
          <div class="stat-value success">{{ enabledCount }}</div>
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">已停用</div>
          <div class="stat-value muted">{{ rules.length - enabledCount }}</div>
        </a-card>
      </a-col>
    </a-row>

    <a-card :bordered="false">
      <!-- 工具栏 -->
      <div class="rule-toolbar">
        <a-input-search
          v-model="keyword"
          placeholder="表名 / 字段 / 忽略原因"
          style="width: 260px"
          @search="handleSearch"
        />
        <a-space>
          <a-button icon="sync" :loading="loading" @click="loadRules">刷新</a-button>
          <a-button type="primary" icon="plus" @click="openAddModal">新增规则</a-button>
        </a-space>
      </div>

      <a-alert
        class="rule-tip"
        type="info"
        show-icon
        message="忽略规则说明"
        description="命中规则的（表+字段+问题类型）在质量检查时不再产生问题。停用后规则保留但不再生效，便于临时关闭观察影响。"
      />

      <a-table
        row-key="id"
        :columns="columns"
        :data-source="filteredRules"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 1500 }"
        size="middle"
      >
        <template slot="issueType" slot-scope="text, record">
          <a-tag color="blue">{{ issueTypeText(record.issueType) }}</a-tag>
        </template>
        <template slot="enabled" slot-scope="text, record">
          <a-tag :color="record.enabled ? 'green' : 'default'">
            {{ record.enabled ? '生效中' : '已停用' }}
          </a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a-button type="link" size="small" @click="handleToggle(record)">
            {{ record.enabled ? '停用' : '启用' }}
          </a-button>
          <a-divider type="vertical" />
          <a-popconfirm title="确认删除该忽略规则？删除后对应问题会重新出现在检查结果中。" @confirm="handleDelete(record)">
            <a-button type="link" size="small" class="danger-link">删除</a-button>
          </a-popconfirm>
        </template>
      </a-table>
    </a-card>

    <!-- 新增规则弹窗 -->
    <a-modal
      v-model="addVisible"
      title="新增忽略规则"
      :width="620"
      :confirm-loading="submitting"
      @ok="handleAdd"
      @cancel="addVisible = false"
    >
      <a-form-model ref="addForm" :model="addForm" :rules="addRules" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-model-item label="表名" prop="tableName">
          <a-input v-model="addForm.tableName" placeholder="如 OPERATION_LOG" />
        </a-form-model-item>
        <a-form-model-item label="字段名" prop="columnName">
          <a-input v-model="addForm.columnName" placeholder="留空表示忽略该表的整类问题（表级）" />
        </a-form-model-item>
        <a-form-model-item label="问题类型" prop="issueType">
          <a-select v-model="addForm.issueType" placeholder="请选择问题类型">
            <a-select-option v-for="t in issueTypes" :key="t.value" :value="t.value">{{ t.label }}</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="忽略原因" prop="ignoreReason">
          <a-textarea v-model="addForm.ignoreReason" :rows="3" placeholder="请说明为何可接受该问题（将作为审计依据）" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import qualityService from '../data/qualityService'

export default {
  name: 'IgnoreRuleView',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      submitting: false,
      addVisible: false,
      keyword: '',
      rules: [],
      addForm: { tableName: '', columnName: '', issueType: undefined, ignoreReason: '' },
      addRules: {
        tableName: [{ required: true, message: '请输入表名', trigger: 'blur' }],
        issueType: [{ required: true, message: '请选择问题类型', trigger: 'change' }],
        ignoreReason: [{ required: true, message: '请填写忽略原因', trigger: 'blur' }]
      },
      issueTypes: [
        { value: 'MISSING_FOREIGN_KEY', label: '缺少外键' },
        { value: 'ORPHAN_TABLE', label: '孤立表' },
        { value: 'NAMING_CONVENTION', label: '命名违规' },
        { value: 'TYPE_MISMATCH', label: '类型不匹配' },
        { value: 'MISSING_INDEX', label: '缺少索引' },
        { value: 'MISSING_PRIMARY_KEY', label: '缺少主键' },
        { value: 'MISSING_COMMENT', label: '缺少注释' },
        { value: 'NULL_RATE', label: '空值率' },
        { value: 'UNIQUENESS', label: '唯一性冲突' },
        { value: 'VALUE_RANGE', label: '值域越界' },
        { value: 'FORMAT', label: '格式不符' },
        { value: 'CUSTOM_SQL', label: '自定义SQL' }
      ],
      columns: [
        { title: '表名', dataIndex: 'tableName', width: 220, ellipsis: true },
        { title: '字段名', dataIndex: 'columnName', width: 180, ellipsis: true },
        { title: '问题类型', dataIndex: 'issueType', width: 160, scopedSlots: { customRender: 'issueType' } },
        { title: '忽略原因', dataIndex: 'ignoreReason', ellipsis: true },
        { title: '创建人', dataIndex: 'createBy', width: 120 },
        { title: '创建时间', dataIndex: 'createTime', width: 180 },
        { title: '状态', dataIndex: 'enabled', width: 110, scopedSlots: { customRender: 'enabled' } },
        { title: '操作', width: 160, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    enabledCount() {
      return this.rules.filter(r => r.enabled).length
    },
    /** 关键字过滤（规则量级小，前端过滤即可；分页由表格承担） */
    filteredRules() {
      const kw = (this.keyword || '').trim().toUpperCase()
      if (!kw) {
        return this.rules
      }
      return this.rules.filter(r => {
        const hay = [r.tableName, r.columnName, r.ignoreReason].filter(Boolean).join(' ').toUpperCase()
        return hay.indexOf(kw) >= 0
      })
    },
    pagination() {
      return {
        pageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: total => `共 ${total} 条规则`
      }
    }
  },
  created() {
    this.loadRules()
  },
  methods: {
    /** 加载忽略规则（后端返回全部，含停用） */
    loadRules() {
      this.loading = true
      qualityService
        .listIgnoreRules()
        .then(list => {
          this.rules = (list || []).map(r => ({
            ...r,
            // 后端 enabled 为 NUMBER，统一转布尔便于渲染
            enabled: Number(r.enabled === undefined || r.enabled === null ? 1 : r.enabled) === 1
          }))
        })
        .finally(() => {
          this.loading = false
        })
    },

    handleSearch() {
      // 前端过滤，无需重新请求
    },

    openAddModal() {
      this.addForm = { tableName: '', columnName: '', issueType: undefined, ignoreReason: '' }
      this.addVisible = true
    },

    /** 新增规则 */
    handleAdd() {
      this.$refs.addForm.validate(valid => {
        if (!valid) {
          return
        }
        this.submitting = true
        qualityService
          .addIgnoreRule(this.addForm)
          .then(() => {
            this.$message.success('规则已新增')
            this.addVisible = false
            this.loadRules()
          })
          .finally(() => {
            this.submitting = false
          })
      })
    },

    /** 启用/停用 */
    handleToggle(record) {
      const target = record.enabled ? 0 : 1
      qualityService.toggleIgnoreRule(record.id, target).then(() => {
        this.$message.success(target === 1 ? '已启用' : '已停用（该规则不再参与检查抑制）')
        this.loadRules()
      })
    },

    /** 删除 */
    handleDelete(record) {
      qualityService.deleteIgnoreRuleById(record.id).then(() => {
        this.$message.success('已删除')
        this.loadRules()
      })
    },

    /** 问题类型中文名 */
    issueTypeText(type) {
      const hit = this.issueTypes.find(t => t.value === type)
      return hit ? hit.label : (type || '-')
    }
  }
}
</script>

<style scoped>
.ignore-rule {
  padding: 0;
}
.rule-stats {
  margin-bottom: 16px;
}
.stat-card {
  text-align: center;
}
.stat-label {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}
.stat-value {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 600;
}
.stat-value.success {
  color: #52c41a;
}
.stat-value.muted {
  color: rgba(0, 0, 0, 0.35);
}
.rule-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.rule-tip {
  margin-bottom: 12px;
}
.danger-link {
  color: #ff4d4f;
}
</style>
