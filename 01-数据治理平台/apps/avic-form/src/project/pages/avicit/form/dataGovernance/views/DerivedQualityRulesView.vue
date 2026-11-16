<!--
  标准派生质量规则（P0-2，2026-11-09 重构）
  ------------------------------------------------------------
  数据源变更：原读 GET /quality/rules/derived（只预览、不落库、不定位字段），
             现读 GET /quality/rules 并过滤 sourceType='DERIVED'，展示**已落库**的规则。
  生成方式：POST /quality/rules/generate-from-elements（dryRun 预览 → 确认后落库）
  ------------------------------------------------------------
  规则类型说明（必须与执行器 QualityCheckService#dispatchRuleCheck 对齐）：
    FORMAT      格式校验（含长度，长度以 ^.{a,b}$ 正则表达）
    VALUE_RANGE 值域校验（码表码值展开为 enum）
    其余类型见 RULE_TYPE_LABELS
-->
<template>
  <div class="derived-quality-rules">
    <a-alert type="info" show-icon style="margin: 8px 0;">
      <template slot="message">
        <strong>标准派生规则</strong> · 由数据元自动派生并落库，可直接被检查任务执行
      </template>
      <template slot="description">
        <div>
          派生依据：数据元的 <b>数据格式</b> → 格式校验（含长度，转为 <code>^.{a,b}$</code> 正则）；
          <b>值域引用</b> → 值域校验（码表有效码值展开为枚举）。
        </div>
        <div>
          规则落库时同步补齐监控条目，确保检查引擎（条目驱动模式）能真正执行；
          重复生成会按「数据元 + 表 + 字段 + 类型」自动跳过。
        </div>
      </template>
    </a-alert>

    <!-- 覆盖率看板（P0-2 度量出口）：覆盖率与完备率必须分开看 -->
    <div class="coverage-panel" v-if="coverage">
      <a-row :gutter="12">
        <a-col :span="6">
          <a-statistic title="数据元锚点" :value="coverage.anchorTotal" />
        </a-col>
        <a-col :span="6">
          <a-statistic title="可生成规则" :value="coverage.generatable" />
        </a-col>
        <a-col :span="6">
          <a-statistic title="已覆盖" :value="coverage.covered" :value-style="{ color: '#3f8600' }" />
        </a-col>
        <a-col :span="6">
          <a-statistic title="缺定义（无法生成）" :value="coverage.undefinable" :value-style="{ color: '#cf1322' }" />
        </a-col>
      </a-row>

      <div class="coverage-bars">
        <div class="bar-row">
          <span class="bar-label">规则覆盖率</span>
          <a-progress
            class="bar-progress"
            :percent="coverage.coverageRate"
            :status="coverage.coverageRate >= 100 ? 'success' : 'active'"
            size="small"
          />
          <span class="bar-hint">已生成 {{ coverage.covered }} / 应生成 {{ coverage.generatable }}</span>
        </div>
        <div class="bar-row">
          <span class="bar-label">数据元完备率</span>
          <a-progress class="bar-progress" :percent="coverage.definitionRate" stroke-color="#722ed1" size="small" />
          <span class="bar-hint">可生成 {{ coverage.generatable }} / 全部锚点 {{ coverage.anchorTotal }}</span>
        </div>
      </div>

      <a-collapse v-if="coverage.gaps && coverage.gaps.length" :bordered="false" class="gap-collapse">
        <a-collapse-panel :header="'缺口明细（' + coverage.gaps.length + '）'">
          <a-table
            :columns="gapColumns"
            :data-source="coverage.gaps"
            :pagination="{ pageSize: 8, showTotal: t => '共 ' + t + ' 条' }"
            size="small"
            row-key="gapKey"
          >
            <template slot="gapReason" slot-scope="text">
              <a-tag :color="text.indexOf('缺') >= 0 ? 'red' : 'orange'">{{ text }}</a-tag>
            </template>
          </a-table>
        </a-collapse-panel>
      </a-collapse>
    </div>

    <div class="generate-bar">
      <a-button type="primary" size="small" icon="thunderbolt" :loading="generating" @click="generateFromElements">
        从数据元生成规则
      </a-button>
      <a-button size="small" icon="reload" :loading="loading" @click="loadDerivedRules">刷新</a-button>
      <span class="generate-tip">
        当前已落库 <b>{{ derivedRules.length }}</b> 条派生规则
      </span>
    </div>

    <a-card :bordered="false" size="small" style="margin-top: 8px;">
      <a-table
        :columns="columns"
        :data-source="derivedRules"
        :loading="loading"
        row-key="id"
        :pagination="{ pageSize: 10, showSizeChanger: true, showTotal: t => '共 ' + t + ' 条' }"
        size="middle"
        :scroll="{ x: 1100 }"
      >
        <template slot="ruleType" slot-scope="text">
          <a-tag :color="typeColor(text)">{{ typeText(text) }}</a-tag>
        </template>
        <template slot="target" slot-scope="text, record">
          <span v-if="record.tableFilter" class="target-cell">
            <span style="font-family: monospace;">{{ record.tableFilter }}</span>
            <span v-if="record.columnPattern" style="color: #888;">.{{ record.columnPattern }}</span>
          </span>
          <span v-else style="color: #bfbfbf;">全库</span>
        </template>
        <template slot="threshold" slot-scope="text">
          <span class="threshold-cell" :title="text">{{ formatThreshold(text) }}</span>
        </template>
        <template slot="enabled" slot-scope="text">
          <a-badge :status="isEnabled(text) ? 'processing' : 'default'" :text="isEnabled(text) ? '启用' : '停用'" />
        </template>
        <template slot="severity" slot-scope="text">
          <a-tag :color="severityColor(text)">{{ severityText(text) }}</a-tag>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import { get, post } from '../utils/request'

/**
 * 规则类型中文映射（键必须与后端 DataGovernanceConstants 的常量值一致）
 */
const RULE_TYPE_LABELS = {
  FORMAT: '格式校验',
  VALUE_RANGE: '值域校验',
  NULL_RATE: '空值率',
  DUPLICATE_RATE: '重复率',
  ROW_COUNT: '行数校验',
  VOLUME_ANOMALY: '数据量波动',
  NAMING_CONVENTION: '命名规范',
  TYPE_MISMATCH: '类型一致性',
  MISSING_FOREIGN_KEY: '缺失外键',
  MISSING_PRIMARY_KEY: '缺失主键',
  MISSING_COMMENT: '缺失注释',
  ORPHAN_TABLE: '孤立表',
  CUSTOM_SQL: '自定义 SQL'
}

const TYPE_COLORS = {
  FORMAT: 'blue',
  VALUE_RANGE: 'orange',
  NULL_RATE: 'red',
  DUPLICATE_RATE: 'purple',
  NAMING_CONVENTION: 'cyan',
  MISSING_FOREIGN_KEY: 'geekblue',
  MISSING_PRIMARY_KEY: 'volcano',
  ORPHAN_TABLE: 'magenta',
  CUSTOM_SQL: 'default'
}

export default {
  name: 'DerivedQualityRulesView',
  data() {
    return {
      loading: false,
      generating: false,
      derivedRules: [],
      // 覆盖率看板数据（GET /quality/rules/coverage）
      coverage: null
    }
  },
  computed: {
    columns() {
      return [
        { title: '规则名称', dataIndex: 'ruleName', key: 'ruleName', width: 260, ellipsis: true },
        { title: '规则类型', dataIndex: 'ruleType', key: 'ruleType', scopedSlots: { customRender: 'ruleType' }, width: 110 },
        { title: '检查对象', key: 'target', scopedSlots: { customRender: 'target' }, width: 220 },
        { title: '检查逻辑', dataIndex: 'checkLogicDesc', key: 'checkLogicDesc', ellipsis: true },
        { title: '阈值配置', dataIndex: 'thresholdConfig', key: 'thresholdConfig', scopedSlots: { customRender: 'threshold' }, width: 200 },
        { title: '严重级别', dataIndex: 'severity', key: 'severity', scopedSlots: { customRender: 'severity' }, width: 90 },
        { title: '状态', dataIndex: 'enabled', key: 'enabled', scopedSlots: { customRender: 'enabled' }, width: 90 }
      ]
    },
    /** 缺口明细列 */
    gapColumns() {
      return [
        { title: '表.字段', dataIndex: 'targetLabel', key: 'targetLabel', width: 300, ellipsis: true },
        { title: '数据元', dataIndex: 'elementName', key: 'elementName', width: 140 },
        { title: '数据元编码', dataIndex: 'elementCode', key: 'elementCode', width: 130 },
        { title: '应生成类型', dataIndex: 'needType', key: 'needType', width: 120 },
        { title: '原因', dataIndex: 'reason', key: 'reason', scopedSlots: { customRender: 'gapReason' } }
      ]
    }
  },
  mounted() {
    this.loadDerivedRules()
    this.loadCoverage()
  },
  activated() {
    this.loadDerivedRules()
    this.loadCoverage()
  },
  methods: {
    /**
     * 加载已落库的派生规则（sourceType='DERIVED'）。
     * 不再使用 /quality/rules/derived：那是纯预览接口，与落库结果不是同一份数据。
     */
    async loadDerivedRules() {
      this.loading = true
      try {
        const res = await get('/quality/rules')
        const all = (res && res.data) || []
        this.derivedRules = all.filter(r => (r.sourceType || '').toUpperCase() === 'DERIVED')
      } catch (e) {
        this.derivedRules = []
        this.$message.error('派生规则加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    /**
     * 加载覆盖率看板（GET /quality/rules/coverage）。
     * 与列表分开请求：覆盖率的统计口径是「锚点 vs 规则」，不是规则列表本身。
     */
    async loadCoverage() {
      try {
        const res = await get('/quality/rules/coverage')
        const d = (res && res.data) || null
        if (!d) {
          this.coverage = null
          return
        }
        d.gaps = (d.gaps || []).map((g, i) => ({
          ...g,
          gapKey: (g.tableName || '') + '|' + (g.columnName || '') + '|' + i,
          targetLabel: (g.tableName || '') + '.' + (g.columnName || '')
        }))
        this.coverage = d
      } catch (e) {
        this.coverage = null
      }
    },
    /** 规则类型 → 中文 */
    typeText(type) {
      if (!type) return '-'
      return RULE_TYPE_LABELS[type] || type
    },
    typeColor(type) {
      return TYPE_COLORS[type] || 'default'
    },
    severityColor(severity) {
      if (severity === 'HIGH') return 'red'
      if (severity === 'MEDIUM') return 'orange'
      return 'blue'
    },
    severityText(severity) {
      if (severity === 'HIGH') return '高'
      if (severity === 'MEDIUM') return '中'
      if (severity === 'LOW') return '低'
      return severity || '-'
    },
    isEnabled(val) {
      return '1' === val || 'Y' === String(val).toUpperCase() || 'true' === String(val).toLowerCase()
    },
    /** 阈值配置的人读形式（过长截断，title 显示原文） */
    formatThreshold(text) {
      if (!text) return '—'
      const s = String(text)
      if (s.indexOf('"pattern"') >= 0) {
        try {
          const o = JSON.parse(s)
          return '正则：' + (o.pattern || '')
        } catch (e) {
          return s.length > 40 ? s.slice(0, 40) + '…' : s
        }
      }
      if (s.indexOf('"enum"') >= 0) {
        try {
          const o = JSON.parse(s)
          const arr = o.enum || o.values || []
          return '枚举 ' + arr.length + ' 个值：' + arr.slice(0, 6).join('/') + (arr.length > 6 ? '…' : '')
        } catch (e) {
          return s.length > 40 ? s.slice(0, 40) + '…' : s
        }
      }
      return s.length > 40 ? s.slice(0, 40) + '…' : s
    },
    /**
     * P0-2：从数据元锚点生成质量规则。
     * 先 dryRun 预览，用户确认后再落库，避免一次性写入大量规则。
     */
    async generateFromElements() {
      this.generating = true
      try {
        const preview = await post('/quality/rules/generate-from-elements', { dryRun: true })
        const d = (preview && preview.data) || {}
        if (d.error) {
          this.$message.error(d.error)
          return
        }
        const gen = Number(d.generated || 0)
        const skip = Number(d.skipped || 0)
        if (gen === 0) {
          this.$message.info('没有可生成的新规则：' +
            (skip > 0 ? '已有 ' + skip + ' 条同源规则存在' : '未找到可派生的数据元锚点'))
          return
        }
        const self = this
        this.$confirm({
          title: '确认生成质量规则',
          content: '将基于数据元锚点新增 ' + gen + ' 条规则' +
            (skip > 0 ? '（另有 ' + skip + ' 条已存在，自动跳过）' : '') +
            '，并同步补齐监控条目以保证可执行。',
          okText: '生成',
          cancelText: '取消',
          onOk() {
            return self.doGenerate()
          }
        })
      } catch (e) {
        this.$message.error('预览失败，请稍后重试')
      } finally {
        this.generating = false
      }
    },
    /** 确认后真正落库，并刷新列表 */
    async doGenerate() {
      try {
        const res = await post('/quality/rules/generate-from-elements', { dryRun: false })
        const d = (res && res.data) || {}
        if (d.error) {
          this.$message.error(d.error)
          return
        }
        this.$message.success('生成完成：新增规则 ' + (d.generated || 0) + ' 条，' +
          '跳过 ' + (d.skipped || 0) + ' 条，补齐监控条目 ' + (d.monitorItemsAdded || 0) + ' 条')
        await this.loadDerivedRules()
        await this.loadCoverage()
      } catch (e) {
        this.$message.error('生成失败，请稍后重试')
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.derived-quality-rules {
  padding: @space-lg;
}

.generate-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  padding: 10px 12px;
  background: #fafafa;
  border-radius: 4px;
}

/* 覆盖率看板 */
.coverage-panel {
  margin-top: 8px;
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 4px;
}
.coverage-bars {
  margin-top: 14px;
}
.bar-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 4px;
}
.bar-label {
  width: 90px;
  font-size: 12px;
  color: #595959;
  flex: none;
}
.bar-progress {
  flex: 1;
  margin-bottom: 0;
}
.bar-hint {
  font-size: 12px;
  color: #8c8c8c;
  white-space: nowrap;
  flex: none;
}
.gap-collapse {
  margin-top: 10px;
  background: transparent;
}

.generate-tip {
  color: #595959;
  font-size: 12px;
}

.target-cell {
  display: inline-block;
}

.threshold-cell {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #595959;
  font-size: 12px;
}
</style>
