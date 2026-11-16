<!--
  预警规则配置页面视图组件
  功能：
    1. 预警规则列表（CRUD）：质量/安全/治理/性能四类规则
    2. 支持启用/禁用切换、规则测试
    3. 新建/编辑弹窗：规则名称/类型/严重级别/条件配置/通知渠道
    4. 测试结果弹窗：显示命中状态、匹配记录数、示例数据
    5. 支持分页、按类型/严重级别/启用状态筛选
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="alert-rule-view">
    <!-- 操作栏 -->
    <div class="page-section-actions">
      <a-button type="primary" icon="plus" size="small" @click="openCreateModal">
        新建规则
      </a-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-row">
      <a-card :bordered="false" size="small" class="stat-card stat-card--red">
        <a-statistic title="严重级" :value="stats.critical" :value-style="{ color: '#EF4444' }">
          <template #prefix><a-icon type="fire" style="color:#EF4444" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--orange">
        <a-statistic title="高级" :value="stats.high" :value-style="{ color: '#F59E0B' }">
          <template #prefix><a-icon type="warning" style="color:#F59E0B" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--blue">
        <a-statistic title="中级" :value="stats.medium" :value-style="{ color: '#2563EB' }">
          <template #prefix><a-icon type="info-circle" style="color:#2563EB" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--green">
        <a-statistic title="低级" :value="stats.low" :value-style="{ color: '#52C41A' }">
          <template #prefix><a-icon type="check-circle" style="color:#52C41A" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--gray">
        <a-statistic title="启用中" :value="stats.enabled" :value-style="{ color: '#475569' }">
          <template #prefix><a-icon type="thunderbolt" style="color:#475569" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--purple">
        <a-statistic title="规则总数" :value="stats.total" :value-style="{ color: '#8B5CF6' }">
          <template #prefix><a-icon type="rule" style="color:#8B5CF6" /></template>
        </a-statistic>
      </a-card>
    </div>

    <!-- 筛选工具栏 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">规则类型：</span>
          <a-select v-model="typeFilter" placeholder="全部类型" style="width:140px;" allowClear @change="onFilterChange">
            <a-select-option value="QUALITY">数据质量</a-select-option>
            <a-select-option value="SECURITY">数据安全</a-select-option>
            <a-select-option value="GOVERNANCE">治理合规</a-select-option>
            <a-select-option value="PERFORMANCE">性能监控</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">严重级别：</span>
          <a-select v-model="severityFilter" placeholder="全部级别" style="width:120px;" allowClear @change="onFilterChange">
            <a-select-option value="CRITICAL">严重</a-select-option>
            <a-select-option value="HIGH">高</a-select-option>
            <a-select-option value="MEDIUM">中</a-select-option>
            <a-select-option value="LOW">低</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">状态：</span>
          <a-radio-group v-model="enabledFilter" @change="onFilterChange" button-style="solid" size="small">
            <a-radio-button value="">全部</a-radio-button>
            <a-radio-button value="1">启用</a-radio-button>
            <a-radio-button value="0">禁用</a-radio-button>
          </a-radio-group>
        </a-col>
        <a-col flex="auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 条规则</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 规则列表 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="name" title="规则名称" min-width="180">
          <template #default="{ row }">
            <span class="rule-name-cell">{{ row.name }}</span>
          </template>
        </vxe-column>
        <vxe-column field="ruleType" title="类型" width="100" align="center">
          <template #default="{ row }">
            <a-tag :color="typeColor(row.ruleType)">
              <a-icon :type="typeIcon(row.ruleType)" style="margin-right:2px;" />
              {{ typeLabel(row.ruleType) }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="severity" title="严重级别" width="100" align="center">
          <template #default="{ row }">
            <a-badge :color="severityColor(row.severity)" :text="severityLabel(row.severity)" />
          </template>
        </vxe-column>
        <vxe-column field="conditionJson" title="条件配置" min-width="200" show-overflow="title">
          <template #default="{ row }">
            <a-tag class="condition-tag">{{ formatCondition(row.conditionJson) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="notifyChannels" title="通知渠道" width="180">
          <template #default="{ row }">
            <a-space :size="4">
              <a-tag v-for="ch in parseChannels(row.notifyChannels)" :key="ch" :color="channelColor(ch)" size="small">
                {{ channelLabel(ch) }}
              </a-tag>
            </a-space>
          </template>
        </vxe-column>
        <vxe-column field="enabled" title="状态" width="90" align="center">
          <template #default="{ row }">
            <a-switch
              :checked="row.enabled"
              size="small"
              @change="val => onToggle(row, val)"
              checkedChildren="启"
              unCheckedChildren="禁"
            />
          </template>
        </vxe-column>
        <vxe-column field="updateTime" title="更新时间" width="150" />
        <vxe-column title="操作" width="220" fixed="right">
          <template #default="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="openEditModal(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-button size="small" type="link" @click="onTest(row)">
                <a-icon type="experiment" />测试
              </a-button>
              <a-popconfirm title="确认删除此规则？" @confirm="onDelete(row.id)">
                <a-button size="small" type="link" style="color:#ff4d4f;">
                  <a-icon type="delete" />删除
                </a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器：所有统计报表统一显示分页器 -->
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="filteredList.length"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
        style="margin-top: 16px; text-align: right;"
      />
    </a-card>

    <!-- 新建/编辑弹窗 -->
    <a-modal
      :title="isEdit ? '编辑规则' : '新建规则'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="onSave"
      @cancel="modalVisible = false"
      width="640px"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="规则名称" required>
          <a-input v-model="form.name" placeholder="请输入规则名称" allow-clear />
        </a-form-item>
        <a-form-item label="规则类型" required>
          <a-select v-model="form.ruleType">
            <a-select-option value="QUALITY">数据质量</a-select-option>
            <a-select-option value="SECURITY">数据安全</a-select-option>
            <a-select-option value="GOVERNANCE">治理合规</a-select-option>
            <a-select-option value="PERFORMANCE">性能监控</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="严重级别" required>
          <a-select v-model="form.severity">
            <a-select-option value="CRITICAL">严重</a-select-option>
            <a-select-option value="HIGH">高</a-select-option>
            <a-select-option value="MEDIUM">中</a-select-option>
            <a-select-option value="LOW">低</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="条件配置" required>
          <a-row :gutter="8">
            <a-col :span="9">
              <a-select v-model="form.metric" placeholder="指标">
                <a-select-option value="nullRate">空值率</a-select-option>
                <a-select-option value="lastUpdateDays">更新天数</a-select-option>
                <a-select-option value="securityRiskCount">安全风险数</a-select-option>
                <a-select-option value="apiErrorRate">API错误率</a-select-option>
                <a-select-option value="tableSize">表数据量</a-select-option>
                <a-select-option value="qualityIssueCount">质量问题数</a-select-option>
                <a-select-option value="governanceScore">治理评分</a-select-option>
                <a-select-option value="duplicatePkCount">重复主键数</a-select-option>
                <a-select-option value="collectFailRate">采集失败率</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="6">
              <a-select v-model="form.operator" placeholder="运算符">
                <a-select-option value=">">&gt;</a-select-option>
                <a-select-option value="<">&lt;</a-select-option>
                <a-select-option value=">=">&gt;=</a-select-option>
                <a-select-option value="<=">&lt;=</a-select-option>
                <a-select-option value="==">==</a-select-option>
              </a-select>
            </a-col>
            <a-col :span="9">
              <a-input-number v-model="form.threshold" placeholder="阈值" :min="0" :step="0.01" style="width:100%" />
            </a-col>
          </a-row>
        </a-form-item>
        <a-form-item label="规则描述">
          <a-textarea v-model="form.description" :rows="2" placeholder="可选描述" />
        </a-form-item>
        <a-form-item label="通知渠道">
          <a-checkbox-group v-model="form.notifyChannels">
            <a-checkbox value="WEB">站内信</a-checkbox>
            <a-checkbox value="EMAIL">邮件</a-checkbox>
            <a-checkbox value="WECHAT">企业微信</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item label="启用">
          <a-switch v-model="form.enabled" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 测试结果 -->
    <a-modal
      :title="'规则测试 - ' + (testResult.ruleName || '')"
      :visible="testVisible"
      :footer="null"
      width="640px"
      @cancel="testVisible = false"
    >
      <template v-if="testResult.ruleName">
        <!-- error=true（指标未实现/查询失败）时展示错误态，避免被误读为“规则未命中” -->
        <a-result
          :status="testResult.error ? 'error' : (testResult.matched ? 'warning' : 'success')"
          :title="testResult.error ? '规则无法评估' : (testResult.matched ? '规则命中' : '规则未命中')"
          :sub-title="testResult.error ? (testResult.message || '') : ('匹配记录数：' + testResult.matchedCount)"
        >
          <template v-if="!testResult.error" #extra>
            <a-descriptions :column="2" bordered size="small">
              <a-descriptions-item label="测试表">{{ testResult.sampleRecord ? testResult.sampleRecord.tableName : '—' }}</a-descriptions-item>
              <a-descriptions-item label="当前值">{{ testResult.sampleRecord ? testResult.sampleRecord.value : '—' }}</a-descriptions-item>
              <a-descriptions-item label="阈值">{{ testResult.sampleRecord ? testResult.sampleRecord.threshold : '—' }}</a-descriptions-item>
              <a-descriptions-item label="状态">
                <a-badge :status="testResult.matched ? 'error' : 'success'" :text="testResult.matched ? '超出阈值' : '正常'" />
              </a-descriptions-item>
            </a-descriptions>
            <!-- 命中记录列表（最多5条） -->
            <div v-if="testResult.sampleRecords && testResult.sampleRecords.length" style="margin-top:16px;text-align:left;">
              <div style="font-weight:600;margin-bottom:8px;">命中记录示例（{{ testResult.sampleRecords.length }} 条）</div>
              <a-table
                :data-source="testResult.sampleRecords"
                :columns="sampleRecordColumns"
                :pagination="false"
                size="small"
                :row-key="(record, index) => index"
                bordered
              />
            </div>
          </template>
        </a-result>
      </template>
    </a-modal>
  </div>
</template>

<script>
import { getRules, createRule, updateRule, deleteRule, testRule } from '../data/alertRuleService'
import { normalizePage } from '../utils/pageResult'

export default {
  name: 'AlertRuleConfigView',
  components: {},
  data() {
    return {
      // 全量规则列表
      allRules: [],
      // 兼容旧字段
      dataSource: [],
      loading: false,
      // 筛选条件
      typeFilter: '',
      severityFilter: '',
      enabledFilter: '',
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      pagination: { current: 1, pageSize: 10, total: 0 },
      // 弹窗状态
      modalVisible: false,
      saving: false,
      isEdit: false,
      editId: null,
      // 测试弹窗
      testVisible: false,
      testResult: {},
      // 表单数据
      form: this.getDefaultForm()
    }
  },
  computed: {
    /**
     * 按筛选条件过滤后的规则列表
     */
    filteredList() {
      let list = [...this.allRules]
      if (this.typeFilter) {
        list = list.filter(r => r.ruleType === this.typeFilter)
      }
      if (this.severityFilter) {
        list = list.filter(r => r.severity === this.severityFilter)
      }
      if (this.enabledFilter === '1') {
        list = list.filter(r => r.enabled)
      } else if (this.enabledFilter === '0') {
        list = list.filter(r => !r.enabled)
      }
      return list.sort((a, b) => b.id - a.id)
    },
    /**
     * 当前页展示的规则列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    },
    /**
     * 统计信息
     */
    stats() {
      return {
        total: this.allRules.length,
        critical: this.allRules.filter(r => r.severity === 'CRITICAL').length,
        high: this.allRules.filter(r => r.severity === 'HIGH').length,
        medium: this.allRules.filter(r => r.severity === 'MEDIUM').length,
        low: this.allRules.filter(r => r.severity === 'LOW').length,
        enabled: this.allRules.filter(r => r.enabled).length
      }
    },
    /**
     * 测试结果命中记录的动态列（根据 sampleRecords 第一条数据的 key 派生）
     */
    sampleRecordColumns() {
      var list = this.testResult.sampleRecords || []
      if (!list.length) return []
      var first = list[0] || {}
      var titleMap = {
        tableName: '表名',
        columnName: '列名',
        severity: '严重级别',
        description: '描述',
        issueType: '问题类型',
        title: '标题',
        riskLevel: '风险级别',
        status: '状态',
        numRows: '数据行数',
        snapshotTime: '快照时间',
        snapshotDate: '快照日期',
        score: '评分',
        grade: '等级',
        orgName: '组织'
      }
      return Object.keys(first).map(function(key) {
        return {
          title: titleMap[key] || key,
          dataIndex: key,
          key: key,
          ellipsis: true,
          width: 140
        }
      })
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    /**
     * 获取空的表单数据对象
     */
    getDefaultForm() {
      return {
        name: '',
        ruleType: 'QUALITY',
        severity: 'MEDIUM',
        metric: '',
        operator: '>',
        threshold: 0,
        description: '',
        notifyChannels: ['WEB'],
        enabled: true
      }
    },
    /**
     * 加载规则列表（GET /alert-rules）
     */
    async loadData() {
      this.loading = true
      try {
        const res = await getRules({ pageNum: this.pageNum, pageSize: this.pageSize })
        // ApiResponse 无 code 字段（只有 success/data），原判断恒为 false → 规则列表永不加载。
        // 用 normalizePage 兼容 data=数组 / data=PageResult 两种分页结构。
        const page = normalizePage(res)
        this.allRules = page.data || []
        this.dataSource = this.allRules
        this.pagination.total = page.total || 0
      } finally {
        this.loading = false
      }
    },
    /**
     * 筛选条件变化时重置页码
     */
    onFilterChange() {
      this.pageNum = 1
    },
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
    /**
     * 兼容旧版 a-table 的分页变化回调
     */
    onTableChange(pag) {
      this.pageNum = pag.current
      this.pageSize = pag.pageSize
    },
    /**
     * 打开新建弹窗
     */
    openCreateModal() {
      this.isEdit = false
      this.editId = null
      this.form = this.getDefaultForm()
      this.modalVisible = true
    },
    /**
     * 打开编辑弹窗
     */
    openEditModal(record) {
      this.isEdit = true
      this.editId = record.id
      let cond = {}
      try { cond = JSON.parse(record.conditionJson) } catch (_) { console.error('解析条件JSON失败:', _) }
      this.form = {
        name: record.name,
        ruleType: record.ruleType,
        severity: record.severity,
        metric: cond.metric || '',
        operator: cond.operator || '>',
        threshold: cond.threshold || 0,
        description: record.description || '',
        notifyChannels: (record.notifyChannels || 'WEB').split(',').filter(Boolean),
        enabled: record.enabled
      }
      this.modalVisible = true
    },
    /**
     * 保存规则（新建或编辑）
     * Mock 模式：本地修改 allRules
     * 生产模式：调用后端接口
     */
    async onSave() {
      if (!this.form.name || !this.form.metric) {
        this.$message.warning('请填写必要信息')
        return
      }
      this.saving = true
      try {
        const payload = {
          name: this.form.name,
          ruleType: this.form.ruleType,
          severity: this.form.severity,
          conditionJson: JSON.stringify({
            metric: this.form.metric,
            operator: this.form.operator,
            threshold: this.form.threshold
          }),
          description: this.form.description,
          // 后端契约 enabled 为 Integer(1/0)，开关值为 Boolean，必须转换，否则 400（JSON parse error: Integer out of VALUE_TRUE）
          enabled: this.form.enabled ? 1 : 0,
          notifyChannels: this.form.notifyChannels.join(',')
        }
        if (this.isEdit) {
          const res = await updateRule(this.editId, payload)
          if (res) this.$message.success('更新成功')
        } else {
          const res = await createRule(payload)
          if (res) this.$message.success('创建成功')
        }
        this.loadData()
        this.modalVisible = false
      } catch (_) {
        this.$message.error('操作失败')
      } finally {
        this.saving = false
      }
    },
    /**
     * 切换启用状态（PUT /alert-rules/{id}，enabled 契约 1/0）
     */
    async onToggle(record, val) {
      try {
        await updateRule(record.id, { enabled: val ? 1 : 0 })
        record.enabled = val
        this.$message.success('已更新')
      } catch (_) { console.error('更新规则状态失败:', _) }
    },
    /**
     * 删除规则（DELETE /alert-rules/{id}）
     */
    async onDelete(id) {
      try {
        const res = await deleteRule(id)
        if (res) {
          this.$message.success('已删除')
          this.loadData()
        }
      } catch (_) { console.error('删除规则失败:', _) }
    },
    /**
     * 测试规则
     * Mock 模式：根据条件生成模拟测试结果
     * 生产模式：调用后端接口
     */
    async onTest(record) {
      // 生产模式：调用后端接口
      // 注意：平台 ApiResponse 的字段是 success/message/data，没有 code —— 原实现判断
      // res.code === 0 永远不成立，导致点「测试」没有任何反应。
      try {
        const res = await testRule(record.id)
        const data = res && res.data
        if (!data) {
          this.$message.warning((res && res.message) || '未获取到规则测试结果')
          return
        }
        this.testResult = data
        this.testVisible = true
        if (data.error) {
          // 指标未实现 / 查询失败：必须明确提示，不能显示成“规则未命中”
          this.$message.warning(data.message || '规则无法评估')
        }
      } catch (_) {
        console.error('测试规则失败:', _)
        this.$message.error('规则测试失败，请稍后重试')
      }
    },
    /**
     * 规则类型颜色
     */
    typeColor(type) {
      const map = { QUALITY: 'blue', SECURITY: 'red', GOVERNANCE: 'purple', PERFORMANCE: 'orange' }
      return map[type] || 'default'
    },
    /**
     * 规则类型图标
     */
    typeIcon(type) {
      const map = { QUALITY: 'safety-certificate', SECURITY: 'lock', GOVERNANCE: 'audit', PERFORMANCE: 'dashboard' }
      return map[type] || 'warning'
    },
    /**
     * 规则类型标签
     */
    typeLabel(type) {
      const map = { QUALITY: '质量', SECURITY: '安全', GOVERNANCE: '治理', PERFORMANCE: '性能' }
      return map[type] || type
    },
    /**
     * 严重级别颜色
     */
    severityColor(sev) {
      const map = { CRITICAL: '#EF4444', HIGH: '#F59E0B', MEDIUM: '#2563EB', LOW: '#52C41A' }
      return map[sev] || '#94A3B8'
    },
    /**
     * 严重级别标签
     */
    severityLabel(sev) {
      const map = { CRITICAL: '严重', HIGH: '高', MEDIUM: '中', LOW: '低' }
      return map[sev] || sev
    },
    /**
     * 解析通知渠道字符串为数组
     */
    parseChannels(channels) {
      if (!channels) return []
      if (Array.isArray(channels)) return channels
      return channels.split(',').filter(Boolean)
    },
    /**
     * 通知渠道颜色
     */
    channelColor(ch) {
      const map = { WEB: 'blue', EMAIL: 'cyan', WECHAT: 'green' }
      return map[ch] || 'default'
    },
    /**
     * 通知渠道标签
     */
    channelLabel(ch) {
      const map = { WEB: '站内信', EMAIL: '邮件', WECHAT: '企微' }
      return map[ch] || ch
    },
    /**
     * 格式化条件 JSON 为可读字符串
     */
    formatCondition(json) {
      try {
        const c = JSON.parse(json)
        const metricMap = {
          nullRate: '空值率', lastUpdateDays: '更新天数', securityRiskCount: '安全风险数',
          apiErrorRate: 'API错误率', tableSize: '表数据量', qualityIssueCount: '质量问题数',
          governanceScore: '治理评分', duplicatePkCount: '重复主键数', collectFailRate: '采集失败率',
          permExpireDays: '权限到期天数', standardCoverage: '标准覆盖率', metaMissingRate: '元数据缺失率',
          missingFkCount: '外键缺失数', pendingApprovalDays: '审批超期天数', unmaskedSensitiveCount: '未脱敏敏感字段数'
        }
        const metric = metricMap[c.metric] || c.metric
        return metric + ' ' + (c.operator || '>') + ' ' + c.threshold + (c.period ? ' (' + c.period + ')' : '')
      } catch (_) {
        return json
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.alert-rule-view {
  padding: @space-lg;
}

/* 统计卡片行 */
.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
  flex-wrap: wrap;
}

/* 筛选工具栏 */
.filter-card {
  margin-bottom: @space-md;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.filter-label {
  color: @text-color-secondary;
  font-size: @font-size-body;
  margin-right: @space-xs;
}

.result-count {
  color: @text-color-muted;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
}

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.rule-name-cell {
  color: @text-color;
  font-weight: @font-weight-semibold;
}

.condition-tag {
  font-family: @font-family-data;
  font-size: @font-size-body;
}

/* vxe-table 表头样式（设计令牌） */
.alert-rule-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.alert-rule-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.alert-rule-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
