<template>
  <div class="metric-admin">
    <div class="admin-head">
      <div class="admin-desc">
        指标字典：业务术语到口径的权威定义。SQL 来源给出数仓表达式；API 来源直连指标平台接口({month} 为月份占位符)。
        保存后立即刷新语义缓存并参与路由。<br />
        建议按指标平台目录契约补齐<strong>指标编码 / 业务域 / 单位 / 典型问法</strong>：
        编码做跨系统稳定标识，业务域消歧同名指标，典型问法作为相似度锚点——未精确命中时据此给出候选供用户点选。
      </div>
      <a-button type="primary" icon="plus" @click="openCreate">新建指标</a-button>
    </div>

    <a-alert v-if="pendingVersions.length" type="warning" show-icon class="pending-alert">
      <template slot="message">
        有 {{ pendingVersions.length }} 条指标草稿待审批，审批通过后才会进入指标字典并参与问数
      </template>
      <template slot="description">
        <div v-for="v in pendingVersions" :key="v.id" class="pending-row">
          <span class="pending-name">
            <b>{{ v.metricName }}</b>
            <span v-if="v.metricCode" class="code-tag">{{ v.metricCode }}</span>
          </span>
          <span class="pending-meta">{{ v.applicantName || '—' }} · {{ fmtTime(v.applyTime) }} · v{{ v.versionNo }}</span>
          <span class="pending-actions">
            <a class="op-link" @click="approveVersion(v)">通过</a>
            <a-divider type="vertical" />
            <a class="op-link danger" @click="rejectVersion(v)">驳回</a>
          </span>
        </div>
      </template>
    </a-alert>

    <a-table
      :columns="columns"
      :data-source="metrics"
      :loading="loading"
      row-key="metricName"
      :pagination="false"
      size="middle"
    >
      <template slot="metricName" slot-scope="text, record">
        <b>{{ text }}</b>
        <span v-if="record.metricCode" class="code-tag">{{ record.metricCode }}</span>
        <div v-if="record.domain || record.unit" class="metric-sub">
          {{ record.domain || '未分域' }}<span v-if="record.unit"> · 单位 {{ record.unit }}</span>
        </div>
      </template>
      <template slot="source" slot-scope="text">
        <a-tag :color="text === 'API' ? 'purple' : 'blue'">{{ text }}</a-tag>
      </template>
      <template slot="expr" slot-scope="text, record">
        <code v-if="record.source === 'SQL'" class="mono">{{ text || '——' }}</code>
        <div v-else class="endpoint-cell" :title="record.endpoint">{{ record.endpoint || '——' }}</div>
      </template>
      <template slot="action" slot-scope="text, record">
        <a class="op-link" @click="openEdit(record)">编辑</a>
        <template v-if="record.source === 'API'">
          <a-divider type="vertical" />
          <a class="op-link" @click="testMetric(record)">
            {{ testingName === record.metricName ? '测试中…' : '测试接口' }}
          </a>
        </template>
        <a-divider type="vertical" />
        <a class="op-link" @click="openVersions(record)">版本</a>
        <a-divider type="vertical" />
        <a class="op-link" @click="openQuality(record)">质量</a>
        <a-divider type="vertical" />
        <a class="op-link" @click="openSemantic(record)">语义</a>
        <a-divider type="vertical" />
        <a class="op-link danger" @click="remove(record)">删除</a>
      </template>
    </a-table>

    <!-- 新建/编辑弹窗：横向双列 + 弹窗内滚动，避免超出视口 -->
    <a-modal
      :title="editing ? '编辑指标' : '新建指标'"
      :visible="modalVisible"
      :confirm-loading="saving"
      :width="960"
      centered
      :mask-closable="false"
      :body-style="modalBodyStyle"
      @ok="save"
      @cancel="modalVisible = false"
    >
      <a-form layout="vertical" class="metric-form">
        <div class="metric-form-grid">
          <a-form-item label="指标名" required>
            <a-input v-model="form.metricName" placeholder="如：现场问题及时完成率" :maxlength="100" />
          </a-form-item>
          <a-form-item label="指标编码">
            <a-input v-model="form.metricCode" placeholder="稳定编码，如：MFG_ISSUE_DONE_RATE" :maxlength="64" />
          </a-form-item>

          <a-form-item label="同义词" class="span-2">
            <a-input v-model="form.synonyms" placeholder="逗号分隔，如：现场问题按时完成率,现场问题整改及时率" :maxlength="500" />
          </a-form-item>

          <a-form-item label="业务域">
            <a-input v-model="form.domain" placeholder="如：生产制造 / 交易 / 质量" :maxlength="64" />
          </a-form-item>
          <a-form-item label="单位">
            <a-input v-model="form.unit" placeholder="如：元 / 万元 / 单 / %" :maxlength="32" />
          </a-form-item>

          <a-form-item label="来源" required class="span-2">
            <a-radio-group v-model="form.source">
              <a-radio value="SQL">SQL(数仓口径)</a-radio>
              <a-radio value="API">API(指标平台)</a-radio>
            </a-radio-group>
          </a-form-item>

          <template v-if="form.source === 'SQL'">
            <a-form-item label="数据源">
              <a-select v-model="form.datasource">
                <a-select-option value="lcqd">lcqd（本地/数仓）</a-select-option>
                <a-select-option value="dg">dg（数据治理）</a-select-option>
                <a-select-option value="rs">rs（结果共享）</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item label="SQL 模板" required class="span-2">
              <a-input
                v-model="form.expr"
                type="textarea"
                :rows="6"
                :maxlength="1000"
                placeholder="SELECT DEPT_NAME AS 单位名称 FROM LCQD.XXX WHERE ENABLED = 1；支持 :month/:startDate/:endDate"
              />
              <div class="sql-hint">
                仅允许单条 SELECT/WITH；只读数据源；最多 500 行；试运行最长 60 秒（问数执行 10 秒）；不允许注释和写操作。
              </div>
              <div class="sql-preview-bar">
                <a-button
                  size="small"
                  icon="play-circle"
                  :loading="sqlPreviewing"
                  :disabled="!form.expr.trim()"
                  @click="previewSql"
                >试运行（前 20 行）</a-button>
              </div>
            </a-form-item>
          </template>
          <a-form-item v-else label="接口地址" required class="span-2">
            <a-input v-model="form.endpoint" placeholder="http://指标平台/api?name=xxx&month={month}" />
          </a-form-item>

          <a-form-item v-if="form.source === 'API'" label="字段映射" class="span-2">
            <div class="mapping-toolbar">
              <a-button
                size="small"
                icon="eye"
                :loading="previewing"
                :disabled="!form.endpoint.trim()"
                @click="loadFields"
              >获取字段预览</a-button>
              <a class="ms-add" @click="addFieldRow">+ 手动添加字段</a>
              <span v-if="mappingRows.length" class="ms-count">已载入 {{ mappingRows.length }} 个字段</span>
            </div>
            <div v-if="mappingRows.length" class="mapping-table">
              <div class="mt-row mt-head">
                <span class="mt-col-field">接口字段</span>
                <span class="mt-col-label">中文含义(留空则原样展示)</span>
                <span class="mt-col-op"></span>
              </div>
              <div v-for="(r, i) in mappingRows" :key="i" class="mt-row">
                <span class="mt-col-field">
                  <a-input v-if="!r.field" v-model="r.field" size="small" placeholder="英文字段名" />
                  <span v-else class="mono">{{ r.field }}</span>
                </span>
                <span class="mt-col-label"><a-input v-model="r.label" size="small" placeholder="如：完成率" /></span>
                <span class="mt-col-op"><a class="op-link danger" @click="removeFieldRow(i)">删除</a></span>
              </div>
            </div>
            <div v-if="sampleLines.length" class="mapping-sample">
              <div class="ms-row"><span class="ms-label">样例</span>{{ previewHeader }}</div>
              <div v-for="(line, i) in sampleLines" :key="i" class="ms-row">
                <span class="ms-label">{{ i + 1 }}</span>{{ line }}
              </div>
            </div>
            <div v-else-if="!mappingRows.length" class="mapping-sample">
              <div class="ms-row"><span class="ms-label">样例</span>接口返回 {"statMonth":"2026-09","doneRate":89.2,"workshop":"4车间"}</div>
              <div class="ms-row"><span class="ms-label">填入</span><code>statMonth:月份,doneRate:完成率,workshop:车间</code></div>
              <div class="ms-row"><span class="ms-label">效果</span>用户端列名显示为 月份 / 完成率 / 车间；未登记映射的列按接口原样展示</div>
            </div>
          </a-form-item>

          <a-form-item label="典型问法" class="span-2">
            <a-input
              v-model="form.sampleQuestions"
              type="textarea"
              :rows="2"
              :maxlength="1000"
              placeholder="逗号或换行分隔，如：现场问题及时完成率是多少,近6月现场问题趋势"
            />
          </a-form-item>

          <a-form-item label="可切维度">
            <a-input v-model="form.dimensions" placeholder="英文字段:中文名，如：channel:渠道,province:省份" :maxlength="500" />
          </a-form-item>
          <a-form-item label="时间字段">
            <a-input v-model="form.timeField" placeholder="结果集时间列，如：statMonth" :maxlength="64" />
          </a-form-item>

          <a-form-item label="时间粒度">
            <a-input v-model="form.granularity" placeholder="支持的粒度，如：日,月,季,年" :maxlength="64" />
          </a-form-item>
          <a-form-item label="结果角色">
            <a-input v-model="form.resultRoles" placeholder="如：statMonth:time,amount:measure" :maxlength="500" />
          </a-form-item>

          <a-form-item label="缺省口径">
            <a-input v-model="form.defaults" placeholder="如：timeRange=近6月,channel=全部" :maxlength="1000" />
          </a-form-item>
          <a-form-item label="数据时效">
            <a-input v-model="form.freshness" placeholder="如：实时 / T+1" :maxlength="64" />
          </a-form-item>

          <a-form-item label="口径负责人">
            <a-input v-model="form.dataOwner" placeholder="如：财务部 张三" :maxlength="64" />
          </a-form-item>
          <a-form-item label="描述">
            <a-input v-model="form.description" type="textarea" :rows="2" :maxlength="500" placeholder="业务含义说明" />
          </a-form-item>

          <a-form-item label="过滤条件" class="span-2">
            <a-input v-model="form.filters" type="textarea" :rows="2" :maxlength="1000" placeholder="固化口径，分号分隔，如：amount>0;channel in ('线上','线下')" />
          </a-form-item>
          <a-form-item label="参数映射" class="span-2">
            <a-input v-model="form.paramMapping" type="textarea" :rows="2" :maxlength="1000" placeholder="槽位→入参，逗号分隔，如：timeRange.start=beginDate,channel=channelCode" />
          </a-form-item>
          <a-form-item label="变更说明" class="span-2">
            <a-input v-model="form.changeSummary" placeholder="提交审批时说明改动原因（可选）" :maxlength="500" />
          </a-form-item>
        </div>
      </a-form>
    </a-modal>

    <!-- SQL 模板试运行结果 -->
    <a-modal
      title="SQL 试运行（前 20 行）"
      :visible="sqlPreviewVisible"
      :footer="null"
      width="760px"
      @cancel="sqlPreviewVisible = false"
    >
      <a-table
        :columns="sqlPreviewColumns"
        :data-source="sqlPreviewRows"
        :pagination="false"
        size="small"
        :scroll="{ x: 'max-content', y: 360 }"
      />
    </a-modal>

    <!-- 指标版本与审批 -->
    <a-drawer
      title="指标版本与审批"
      :width="780"
      :visible="versionsVisible"
      @close="versionsVisible = false"
    >
      <div class="version-head">
        <b>{{ versionMetricName }}</b>
        <span class="version-tip">提交后需审批通过才生效；回滚会生成一条新版本</span>
      </div>
      <a-table
        :columns="versionColumns"
        :data-source="versions"
        :loading="versionsLoading"
        row-key="id"
        size="small"
        :pagination="false"
      >
        <template slot="status" slot-scope="text">
          <a-tag :color="versionColor(text)">{{ versionLabel(text) }}</a-tag>
        </template>
        <template slot="time" slot-scope="text">{{ fmtTime(text) }}</template>
        <template slot="actions" slot-scope="text, record">
          <template v-if="record.status === 'PENDING'">
            <a class="op-link" @click="approveVersion(record)">通过</a>
            <a-divider type="vertical" />
            <a class="op-link danger" @click="rejectVersion(record)">驳回</a>
            <a-divider type="vertical" />
          </template>
          <a v-if="record.status === 'APPROVED'" class="op-link" @click="rollbackVersion(record)">回滚</a>
        </template>
      </a-table>
    </a-drawer>

    <MetricSemanticDialog
      :visible="semanticVisible"
      :metric="semanticMetric"
      @close="semanticVisible = false"
    />
    <MetricQualityDialog
      :visible="qualityVisible"
      :metric="qualityMetric"
      @close="qualityVisible = false"
    />
  </div>
</template>

<script>
import {
  fetchMetrics,
  saveMetric,
  deleteMetric,
  previewFields,
  previewSql,
  testMetric as testMetricApi,
  fetchMetricVersions,
  fetchPendingMetricVersions,
  approveMetricVersion,
  rejectMetricVersion,
  rollbackMetricVersion
} from '../data/chatbiMetaService'
import MetricSemanticDialog from './MetricSemanticDialog.vue'
import MetricQualityDialog from './MetricQualityDialog.vue'

export default {
  name: 'MetricAdmin',
  components: { MetricSemanticDialog, MetricQualityDialog },
  data() {
    return {
      loading: false,
      saving: false,
      metrics: [],
      pendingVersions: [],
      testingName: '',
      versionsVisible: false,
      versions: [],
      versionsLoading: false,
      versionMetricName: '',
      semanticVisible: false,
      semanticMetric: null,
      qualityVisible: false,
      qualityMetric: null,
      versionColumns: [
        { title: '版本', dataIndex: 'versionNo', key: 'versionNo', width: 70, customRender: t => 'v' + t },
        { title: '状态', dataIndex: 'status', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '申请人', dataIndex: 'applicantName', key: 'applicantName', width: 100, ellipsis: true },
        { title: '申请时间', dataIndex: 'applyTime', key: 'applyTime', width: 145, scopedSlots: { customRender: 'time' } },
        { title: '审批人', dataIndex: 'approverName', key: 'approverName', width: 100, ellipsis: true },
        { title: '审批时间', dataIndex: 'approveTime', key: 'approveTime', width: 145, scopedSlots: { customRender: 'time' } },
        { title: '说明', dataIndex: 'changeSummary', key: 'changeSummary', ellipsis: true },
        { title: '操作', key: 'actions', width: 130, scopedSlots: { customRender: 'actions' } }
      ],
      modalVisible: false,
      /** 弹窗内容过高时在窗体内滚动，不再依赖缩放浏览器 */
      modalBodyStyle: { maxHeight: '64vh', overflowY: 'auto' },
      editing: false,
      form: this.emptyForm(),
      /** 字段映射可视化编辑：[{field, label}]，保存时拼接为 field:label,field:label */
      mappingRows: [],
      previewing: false,
      sqlPreviewing: false,
      sqlPreviewVisible: false,
      sqlPreviewColumns: [],
      sqlPreviewRows: [],
      /** 预览返回的样例数据(表头 + 前3行文本行) */
      previewHeader: '',
      sampleLines: [],
      columns: [
        { title: '指标名', dataIndex: 'metricName', key: 'metricName', scopedSlots: { customRender: 'metricName' } },
        { title: '同义词', dataIndex: 'synonyms', key: 'synonyms', ellipsis: true },
        { title: '来源', dataIndex: 'source', key: 'source', width: 90, scopedSlots: { customRender: 'source' } },
        { title: '口径 / 接口', dataIndex: 'expr', key: 'expr', ellipsis: true, scopedSlots: { customRender: 'expr' } },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
        { title: '操作', key: 'action', width: 180, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    emptyForm() {
      return {
        metricName: '', metricCode: '', synonyms: '', domain: '', unit: '',
        sampleQuestions: '', source: 'SQL', expr: '', datasource: 'lcqd', endpoint: '', columnMapping: '', description: '',
        // 指标契约 v2：决定分级路由能否直接执行，编辑时必须回填，否则保存会清空
        dimensions: '', timeField: '', granularity: '', filters: '', paramMapping: '',
        resultRoles: '', defaults: '', freshness: '', dataOwner: '',
        changeSummary: ''
      }
    },
    notifyError(prefix, e) {
      if (e && e.__notified) return
      const msg = (e && e.message) || '未知错误'
      this.$message.error(prefix + msg)
    },
    async load() {
      this.loading = true
      try {
        this.metrics = await fetchMetrics()
      } catch (e) {
        this.notifyError('指标加载失败: ', e)
      } finally {
        this.loading = false
      }
      try {
        this.pendingVersions = await fetchPendingMetricVersions()
      } catch (e) {
        this.pendingVersions = []
      }
    },
    openSemantic(record) {
      this.semanticMetric = record
      this.semanticVisible = true
    },
    openQuality(record) {
      this.qualityMetric = record
      this.qualityVisible = true
    },
    async testMetric(record) {
      if (this.testingName) return
      this.testingName = record.metricName
      try {
        const r = await testMetricApi(record.metricName)
        const cols = r.columns || []
        this.$message.success(`接口正常：${r.latencyMs}ms，${cols.length} 列 / ${r.rowCount} 行`)
      } catch (e) {
        this.notifyError('接口异常: ', e)
      } finally {
        this.testingName = ''
      }
    },
    /** 前端 SQL 规范校验：与后端 ChatBiSqlGuard 保持同一底线 */
    validateSqlTemplate(sql) {
      let s = (sql || '').trim()
      if (!s) return '请填写 SQL 模板'
      if (s.endsWith(';')) s = s.slice(0, -1).trim()
      if (s.length > 1000) return 'SQL 模板不能超过 1000 字符'
      if (!/^(select|with)\b/i.test(s)) return 'SQL 模板必须以 SELECT 或 WITH 开头'
      if (s.includes(';')) return 'SQL 模板只允许单条语句，不能包含分号'
      if (s.includes('--') || s.includes('/*') || s.includes('*/')) return 'SQL 模板不允许注释'
      if (/\b(insert|update|delete|merge|drop|alter|truncate|create|grant|revoke|begin|call|execute|commit|rollback)\b/i.test(s)) {
        return 'SQL 模板包含禁止的写操作关键字'
      }
      return ''
    },
    async previewSql() {
      const sql = (this.form.expr || '').trim()
      const invalid = this.validateSqlTemplate(sql)
      if (invalid) {
        this.$message.warning(invalid)
        return
      }
      this.sqlPreviewing = true
      try {
        const r = await previewSql(sql, this.form.datasource)
        const cols = (r.columns || []).map(c => ({ title: c, dataIndex: c, key: c, ellipsis: true }))
        const rows = (r.rows || []).map((row, i) => {
          const obj = { key: i }
          cols.forEach((c, j) => { obj[c.dataIndex] = row[j] })
          return obj
        })
        this.sqlPreviewColumns = cols
        this.sqlPreviewRows = rows
        this.sqlPreviewVisible = true
        this.$message.success(`试运行成功：${rows.length} 行，${r.elapsedMs}ms`)
      } catch (e) {
        this.notifyError('试运行失败: ', e)
      } finally {
        this.sqlPreviewing = false
      }
    },
    openCreate() {
      this.editing = false
      this.form = this.emptyForm()
      this.mappingRows = []
      this.previewHeader = ''
      this.sampleLines = []
      this.modalVisible = true
    },
    openEdit(record) {
      this.editing = true
      this.form = { ...this.emptyForm(), ...record }
      this.mappingRows = this.parseMapping(this.form.columnMapping)
      this.previewHeader = ''
      this.sampleLines = []
      this.modalVisible = true
    },
    /** 已保存的映射串解析为编辑行(兼容中英文冒号) */
    parseMapping(str) {
      if (!str) return []
      return str.split(/[,,\n]/)
        .map(s => s.trim())
        .filter(Boolean)
        .map(s => {
          let idx = s.indexOf('：')
          if (idx < 0) idx = s.indexOf(':')
          if (idx <= 0) return { field: s, label: '' }
          return { field: s.slice(0, idx).trim(), label: s.slice(idx + 1).trim() }
        })
    },
    /** 调接口预览字段：预览字段 ∪ 已有映射行(去重合并，接口临时不可用时已配映射仍可编辑) */
    async loadFields() {
      if (!this.form.endpoint.trim() || this.previewing) return
      this.previewing = true
      try {
        const r = await previewFields(this.form.endpoint.trim())
        const fields = r.fields || []
        const exist = {}
        this.mappingRows.forEach(row => { exist[row.field.toLowerCase()] = row })
        fields.forEach(f => {
          if (!exist[String(f).toLowerCase()]) {
            this.mappingRows.push({ field: String(f), label: '' })
            exist[String(f).toLowerCase()] = true
          }
        })
        this.previewHeader = (r.fields || []).join(' | ')
        this.sampleLines = (r.sampleRows || []).map(row => (row || []).join(' | '))
      } catch (e) {
        this.notifyError('字段预览失败: ', e)
      } finally {
        this.previewing = false
      }
    },
    addFieldRow() {
      this.mappingRows.push({ field: '', label: '' })
    },
    removeFieldRow(i) {
      this.mappingRows.splice(i, 1)
    },
    /** 编辑行拼接为映射串：字段与含义都非空才纳入 */
    buildMapping() {
      return this.mappingRows
        .map(r => ({ field: (r.field || '').trim(), label: (r.label || '').trim() }))
        .filter(r => r.field && r.label)
        .map(r => `${r.field}:${r.label}`)
        .join(',')
    },
    async save() {
      if (!this.form.metricName.trim()) {
        this.$message.warning('指标名必填')
        return
      }
      if (this.form.source === 'SQL') {
        const invalid = this.validateSqlTemplate(this.form.expr)
        if (invalid) {
          this.$message.warning(invalid)
          return
        }
      }
      if (this.form.source === 'API' && !this.form.endpoint.trim()) {
        this.$message.warning('API 来源必须填写接口地址')
        return
      }
      // 仅拦截"含义有值但字段名为空"；预览载入的行含义留空是合法语义(该列原样展示)，空行会被 buildMapping 忽略
      const half = this.mappingRows.some(r => !(r.field || '').trim() && (r.label || '').trim())
      if (half) {
        this.$message.warning('存在只填了中文含义但字段名为空的行，请补全字段名或删除该行')
        return
      }
      if (this.form.source === 'API') {
        this.form.columnMapping = this.buildMapping()
      }
      this.saving = true
      try {
        const version = await saveMetric(this.form)
        this.$message.success(`已提交审批（v${version.versionNo || '-'}），审批通过后生效`)
        this.modalVisible = false
        this.load()
        this.openVersions(version)
      } catch (e) {
        this.notifyError('提交失败: ', e)
      } finally {
        this.saving = false
      }
    },
    async openVersions(record) {
      this.versionMetricName = record.metricName
      this.versionsVisible = true
      await this.loadVersions()
    },
    async loadVersions() {
      if (!this.versionMetricName) return
      this.versionsLoading = true
      try {
        this.versions = await fetchMetricVersions(this.versionMetricName)
      } catch (e) {
        this.notifyError('版本加载失败: ', e)
      } finally {
        this.versionsLoading = false
      }
    },
    versionLabel(status) {
      if (status === 'PENDING') return '待审批'
      if (status === 'APPROVED') return '已通过'
      if (status === 'REJECTED') return '已驳回'
      return status || '-'
    },
    versionColor(status) {
      if (status === 'PENDING') return 'orange'
      if (status === 'APPROVED') return 'green'
      if (status === 'REJECTED') return 'red'
      return 'default'
    },
    fmtTime(v) {
      return v ? String(v).replace('T', ' ').slice(0, 19) : '—'
    },
    approveVersion(v) {
      this.$confirm({
        title: `通过 v${v.versionNo}？`,
        content: '通过后立即写入指标字典并刷新语义缓存。',
        onOk: async () => {
          try {
            await approveMetricVersion(v.id)
            this.$message.success('已通过并生效')
            await this.loadVersions()
            this.load()
          } catch (e) {
            this.notifyError('审批失败: ', e)
          }
        }
      })
    },
    rejectVersion(v) {
      this.$confirm({
        title: `驳回 v${v.versionNo}？`,
        content: '驳回后线上指标保持不变。',
        okText: '驳回',
        okType: 'danger',
        onOk: async () => {
          try {
            await rejectMetricVersion(v.id, '审批驳回')
            this.$message.success('已驳回')
            await this.loadVersions()
            this.load()
          } catch (e) {
            this.notifyError('驳回失败: ', e)
          }
        }
      })
    },
    rollbackVersion(v) {
      this.$confirm({
        title: `回滚到 v${v.versionNo}？`,
        content: '将用该版本快照覆盖线上指标，并生成一条新的已通过版本。',
        onOk: async () => {
          try {
            await rollbackMetricVersion(v.id)
            this.$message.success('已回滚')
            await this.loadVersions()
            this.load()
          } catch (e) {
            this.notifyError('回滚失败: ', e)
          }
        }
      })
    },
    remove(record) {
      this.$confirm({
        title: `确认删除指标「${record.metricName}」？`,
        content: '删除后该业务术语不再参与语义路由与 Prompt 注入。',
        okText: '删除',
        okType: 'danger',
        onOk: async () => {
          try {
            await deleteMetric(record.metricName)
            this.$message.success('已删除')
            this.load()
          } catch (e) {
            this.notifyError('删除失败: ', e)
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.pending-alert {
  margin-bottom: 12px;
}

.pending-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 0;
  font-size: 12.5px;
}

.pending-name {
  min-width: 180px;
}

.pending-meta {
  flex: 1;
  color: #8b8fa3;
  font-size: 12px;
}

.pending-actions {
  white-space: nowrap;
}

.version-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
}

.version-tip {
  font-size: 12px;
  color: #8b8fa3;
}

.sql-hint {
  margin-top: 4px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #8b8fa3;
}

.sql-preview-bar {
  margin-top: 6px;
}

/* 弹窗表单：横向双列，长文本/映射类字段占满整行 */
.metric-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 20px;
}

.metric-form-grid .span-2 {
  grid-column: 1 / -1;
}

.metric-form .ant-form-item {
  margin-bottom: 12px;
}

@media (max-width: 900px) {
  .metric-form-grid {
    grid-template-columns: 1fr;
  }

  .metric-form-grid .span-2 {
    grid-column: auto;
  }
}

.admin-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 14px;
}

.admin-desc {
  font-size: 12.5px;
  color: #64748b;
  line-height: 1.7;
  flex: 1;
}

.mono {
  font-family: Consolas, monospace;
  font-size: 12px;
  color: #2563eb;
}

.code-tag {
  margin-left: 8px;
  font-family: Consolas, monospace;
  font-size: 11px;
  color: #6d28d9;
  background: rgba(124, 58, 237, 0.08);
  border: 1px solid rgba(124, 58, 237, 0.18);
  border-radius: 999px;
  padding: 1px 7px;
  vertical-align: 1px;
}

.metric-sub {
  font-size: 11.5px;
  color: #94a3b8;
  margin-top: 3px;
}

.endpoint-cell {
  font-size: 12px;
  color: #7c3aed;
  word-break: break-all;
}

.op-link {
  font-size: 12.5px;
}

.op-link.danger {
  color: #dc2626;
}

.mapping-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.ms-add {
  font-size: 12px;
}

.ms-count {
  font-size: 11.5px;
  color: #9ca3af;
}

.mapping-table {
  border: 1px solid #e8eaf3;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 8px;
}

.mt-row {
  display: grid;
  grid-template-columns: minmax(130px, 1fr) minmax(150px, 1.4fr) 40px;
  gap: 8px;
  padding: 5px 10px;
  align-items: center;
}

.mt-row + .mt-row {
  border-top: 1px dashed #eef0f7;
}

.mt-head {
  background: #f8fafc;
  font-size: 11.5px;
  color: #6b7280;
  padding-top: 6px;
  padding-bottom: 6px;
}

.mt-col-op {
  text-align: center;
}

.mono {
  font-family: Consolas, monospace;
  font-size: 12px;
  color: #2563eb;
  word-break: break-all;
}

.mapping-sample {
  font-size: 11.5px;
  color: #6b7280;
  line-height: 1.7;
  margin-top: 6px;
  padding: 7px 10px;
  background: #f8fafc;
  border: 1px solid #e8eaf3;
  border-radius: 8px;
}

.ms-row {
  word-break: break-all;
}

.ms-label {
  display: inline-block;
  min-width: 30px;
  font-weight: 600;
  color: #4f46e5;
  margin-right: 6px;
}

.ms-row code {
  font-family: Consolas, monospace;
  font-size: 11.5px;
  color: #7c3aed;
  background: #f1edfd;
  padding: 1px 5px;
  border-radius: 4px;
}
</style>
