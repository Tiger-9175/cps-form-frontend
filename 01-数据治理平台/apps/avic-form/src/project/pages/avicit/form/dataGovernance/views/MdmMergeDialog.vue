<!--
  MDM 记录合并对话框
  功能：字段级对比源记录与目标记录，支持逐字段选择保留值，生成黄金记录
  @since 2026-08-04
-->
<template>
  <a-modal
    :visible="visible"
    title="记录合并 — 字段级对比"
    width="900px"
    :confirmLoading="submitting"
    :maskClosable="false"
    @ok="handleMerge"
    @cancel="handleCancel"
  >
    <a-alert type="info" showIcon style="margin-bottom: 16px">
      <template slot="message">将候选记录合并到当前记录，生成黄金记录</template>
      <template slot="description">
        当前记录（目标）：{{ targetRecord ? (targetRecord.recordName || targetRecord.RECORD_NAME) : '-' }}
        <br/>
        候选记录（源）：{{ sourceRecord ? (sourceRecord.recordName || sourceRecord.RECORD_NAME) : '-' }}
        <br/>
        相似度：{{ similarity ? (similarity * 100).toFixed(1) + '%' : '-' }}
        <span v-if="matchRuleDesc"> | 匹配规则：{{ matchRuleDesc }}</span>
      </template>
    </a-alert>

    <!-- 合并策略 -->
    <a-radio-group v-model="mergeStrategy" style="margin-bottom: 16px" @change="applyStrategy">
      <a-radio value="MANUAL">逐字段选择（推荐）</a-radio>
      <a-radio value="TARGET">全部保留目标记录</a-radio>
      <a-radio value="SOURCE">全部保留源记录</a-radio>
    </a-radio-group>

    <!-- 字段对比表 -->
    <a-table
      :columns="mergeColumns"
      :data-source="fieldComparisons"
      :pagination="false"
      size="small"
      rowKey="field"
      :scroll="{ y: 360 }"
    >
      <template slot="targetValue" slot-scope="text, row">
        <div :class="{ 'field-selected': row.selection === 'TARGET' }">
          <a-tag v-if="row.isKey" color="gold" style="margin-right: 4px">关键</a-tag>
          <span>{{ formatValue(row.targetValue) }}</span>
        </div>
      </template>
      <template slot="sourceValue" slot-scope="text, row">
        <div :class="{ 'field-selected': row.selection === 'SOURCE' }">
          <a-tag v-if="row.isKey" color="gold" style="margin-right: 4px">关键</a-tag>
          <span>{{ formatValue(row.sourceValue) }}</span>
        </div>
      </template>
      <template slot="diff" slot-scope="text, row">
        <a-tag v-if="row.hasDiff" color="orange">差异</a-tag>
        <a-tag v-else color="green">一致</a-tag>
      </template>
      <template slot="selection" slot-scope="text, row">
        <a-radio-group
          v-model="row.selection"
          size="small"
          :disabled="row.hasDiff === false"
          @change="onSelectionChange(row)"
        >
          <a-radio value="TARGET">目标</a-radio>
          <a-radio value="SOURCE">源</a-radio>
        </a-radio-group>
      </template>
      <template slot="finalValue" slot-scope="text, row">
        <a-input
          v-if="row.selection === 'CUSTOM'"
          v-model="row.finalValue"
          size="small"
          style="width: 100%"
          placeholder="自定义值"
        />
        <span v-else>{{ formatValue(row.finalValue) }}</span>
      </template>
    </a-table>

    <!-- 自定义合并值操作 -->
    <div style="margin-top: 12px">
      <a-button size="small" type="link" @click="showCustomInput = !showCustomInput">
        {{ showCustomInput ? '收起' : '展开' }}自定义值输入
      </a-button>
    </div>
  </a-modal>
</template>

<script>
import { mdmService } from '../data/mdmService'

export default {
  name: 'MdmMergeDialog',
  props: {
    visible: { type: Boolean, default: false },
    targetRecord: { type: Object, default: null },
    sourceRecord: { type: Object, default: null },
    attributes: { type: Array, default: () => [] },
    similarity: { type: Number, default: null },
    matchRuleDesc: { type: String, default: '' }
  },
  data() {
    return {
      submitting: false,
      mergeStrategy: 'MANUAL',
      showCustomInput: false,
      fieldComparisons: [],
      mergeColumns: [
        { title: '字段', dataIndex: 'fieldName', key: 'fieldName', width: 120 },
        { title: '目标记录值', dataIndex: 'targetValue', key: 'targetValue', scopedSlots: { customRender: 'targetValue' } },
        { title: '源记录值', dataIndex: 'sourceValue', key: 'sourceValue', scopedSlots: { customRender: 'sourceValue' } },
        { title: '差异', dataIndex: 'diff', key: 'diff', width: 80, scopedSlots: { customRender: 'diff' } },
        { title: '选择', dataIndex: 'selection', key: 'selection', width: 160, scopedSlots: { customRender: 'selection' } },
        { title: '最终值', dataIndex: 'finalValue', key: 'finalValue', width: 180, scopedSlots: { customRender: 'finalValue' } }
      ]
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.initComparison()
      }
    }
  },
  methods: {
    initComparison() {
      this.mergeStrategy = 'MANUAL'
      this.showCustomInput = false

      // 解析两条记录的 attributesJson
      const targetAttrs = this.parseAttrs(this.targetRecord)
      const sourceAttrs = this.parseAttrs(this.sourceRecord)

      // 合并所有字段键
      const allKeys = new Set([...Object.keys(targetAttrs), ...Object.keys(sourceAttrs)])
      // 加上属性定义中的字段
      this.attributes.forEach(attr => allKeys.add(attr.attrCode))

      // 构建字段对比列表
      this.fieldComparisons = Array.from(allKeys).map(key => {
        const attrDef = this.attributes.find(a => a.attrCode === key)
        const targetValue = targetAttrs[key]
        const sourceValue = sourceAttrs[key]
        const hasDiff = !this.valueEquals(targetValue, sourceValue)
        const selection = hasDiff ? 'TARGET' : 'TARGET' // 默认保留目标
        const finalValue = targetValue
        return {
          field: key,
          fieldName: attrDef ? attrDef.attrName : key,
          isKey: attrDef ? attrDef.isKeyAttr : false,
          targetValue,
          sourceValue,
          hasDiff,
          selection,
          finalValue
        }
      })
    },

    parseAttrs(record) {
      if (!record) return {}
      try {
        return JSON.parse(record.attributesJson || record.ATTRIBUTES_JSON || '{}')
      } catch (e) {
        return {}
      }
    },

    valueEquals(v1, v2) {
      const s1 = this.normalize(v1)
      const s2 = this.normalize(v2)
      return s1 === s2
    },

    normalize(v) {
      if (v === null || v === undefined) return ''
      const s = String(v).trim()
      // 数值归一化
      if (s.endsWith('.0')) {
        const n = Number(s)
        if (!isNaN(n)) return String(Math.floor(n))
      }
      return s
    },

    formatValue(v) {
      if (v === null || v === undefined || v === '') return '-'
      return String(v)
    },

    applyStrategy(e) {
      const strategy = e.target.value
      this.fieldComparisons.forEach(row => {
        if (strategy === 'TARGET') {
          row.selection = 'TARGET'
          row.finalValue = row.targetValue
        } else if (strategy === 'SOURCE') {
          row.selection = 'SOURCE'
          row.finalValue = row.sourceValue
        }
        // MANUAL 保持现有选择
      })
    },

    onSelectionChange(row) {
      if (row.selection === 'TARGET') {
        row.finalValue = row.targetValue
      } else if (row.selection === 'SOURCE') {
        row.finalValue = row.sourceValue
      }
    },

    async handleMerge() {
      if (!this.targetRecord || !this.sourceRecord) {
        this.$message.warning('请选择源记录和目标记录')
        return
      }

      this.submitting = true
      try {
        // 构造 resolutionJson：字段级合并方案
        const resolution = {}
        this.fieldComparisons.forEach(row => {
          resolution[row.field] = {
            targetValue: row.targetValue,
            sourceValue: row.sourceValue,
            selection: row.selection,
            finalValue: row.finalValue
          }
        })

        const sourceId = this.sourceRecord.id || this.sourceRecord.ID
        const targetId = this.targetRecord.id || this.targetRecord.ID

        await mdmService.mergeRecords({
          sourceRecordId: sourceId,
          targetRecordId: targetId,
          mergeType: this.mergeStrategy,
          similarity: this.similarity,
          matchRuleDesc: this.matchRuleDesc,
          resolutionJson: JSON.stringify(resolution),
          operator: 'admin'
        })

        this.$message.success('合并成功，黄金记录已生成')
        this.$emit('success')
        this.$emit('update:visible', false)
      } catch (e) {
        this.$message.error('合并失败：' + (e.message || ''))
      } finally {
        this.submitting = false
      }
    },

    handleCancel() {
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';

.field-selected {
  background-color: #e6f7ff;
  padding: 4px 8px;
  border-radius: 2px;
  border-left: 3px solid #1890ff;
}
</style>
