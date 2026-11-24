<!--
  MDM 域详情抽屉
  @since 2026-08-06
-->
<template>
  <a-drawer
    title="主数据域详情"
    placement="right"
    :visible="visible"
    @close="$emit('close')"
    width="640"
  >
    <template v-if="domain">
      <a-descriptions :column="1" bordered size="small">
        <a-descriptions-item label="域编码">{{ domain.domainCode || domain.DOMAIN_CODE }}</a-descriptions-item>
        <a-descriptions-item label="域名称">{{ domain.domainName || domain.DOMAIN_NAME }}</a-descriptions-item>
        <a-descriptions-item label="描述">{{ domain.description || domain.DESCRIPTION || '-' }}</a-descriptions-item>
        <a-descriptions-item label="所属数据架构">
          <a-tag v-if="domain.businessDomainCode" color="cyan">
            {{ domain.businessDomainName || domain.businessDomainCode }}
          </a-tag>
          <span v-else style="color: #ccc">未关联</span>
        </a-descriptions-item>
        <a-descriptions-item label="安全分级">
          <a-tag v-if="domain.securityGradeCode" :color="securityGradeColor(domain.securityGradeCode)">
            {{ domain.securityGradeName || domain.securityGradeCode }}
          </a-tag>
          <span v-else style="color: #ccc">未分级</span>
        </a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag :color="(domain.status || domain.STATUS) === 'ENABLED' ? 'green' : ''">
            {{ (domain.status || domain.STATUS) === 'ENABLED' ? '启用' : '停用' }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="关联元数据表">
          <template v-if="metaTable">
            <a-tag color="blue">{{ metaTable.tableName }}</a-tag>
            <span style="margin-left: 4px; color: #666">{{ metaTable.businessName || '' }}</span>
            <a-button type="link" size="small" style="margin-left: 8px" @click="$emit('navigate-table-meta')">
              <a-icon type="link" /> 查看
            </a-button>
          </template>
          <span v-else style="color: #ccc">未关联</span>
        </a-descriptions-item>
        <a-descriptions-item label="数据标准">
          <template v-if="standardItem">
            <a-tag color="purple">{{ standardItem.itemCode }}</a-tag>
            <span style="margin-left: 4px; color: #666">{{ standardItem.itemName }}</span>
            <a-tag style="margin-left: 8px" :color="standardItem.status === 'ACTIVE' ? 'green' : ''">
              {{ standardItem.status === 'ACTIVE' ? '启用' : standardItem.status }}
            </a-tag>
          </template>
          <span v-else style="color: #ccc">未引用</span>
        </a-descriptions-item>
        <a-descriptions-item label="资产分类目录">
          <template v-if="domain.assetCatalogId">
            <a-tag color="orange">{{ domain.assetCatalogName || '-' }}</a-tag>
            <span style="margin-left: 4px; color: #999; font-size: 12px">
              GB/T 47949 · {{ assetCatalogPathText }}
            </span>
            <a-button type="link" size="small" style="margin-left: 8px" @click="$emit('navigate-asset-classification')">
              <a-icon type="link" /> 查看
            </a-button>
          </template>
          <span v-else style="color: #ccc">未关联</span>
        </a-descriptions-item>
      </a-descriptions>

      <a-divider orientation="left">
        属性定义
        <a-button type="link" size="small" @click="$emit('add-attr')">
          <a-icon type="plus" /> 新增属性
        </a-button>
      </a-divider>
      <a-table
        :columns="attrColumns"
        :data-source="attributes"
        row-key="id"
        :pagination="false"
        size="small"
      >
        <template slot="dataType" slot-scope="text">
          <a-tag>{{ text }}</a-tag>
        </template>
        <template slot="flags" slot-scope="text, record">
          <a-tag v-if="isImported(record)" color="cyan">表导入</a-tag>
          <a-tag v-if="record.isUnique || record.IS_UNIQUE" color="blue">唯一</a-tag>
          <a-tag v-if="record.isMandatory || record.IS_MANDATORY" color="red">必填</a-tag>
          <a-tag v-if="record.isKeyAttr || record.IS_KEY_ATTR" color="gold">关键</a-tag>
        </template>
        <template slot="attrAction" slot-scope="text, record">
          <a-tooltip :title="isImported(record) ? '该属性由关联元数据表自动导入，不可编辑' : ''">
            <a-button type="link" size="small" :disabled="isImported(record)" @click="$emit('edit-attr', record)">
              编辑
            </a-button>
          </a-tooltip>
          <a-popconfirm title="确定删除此属性？" @confirm="$emit('delete-attr', record)">
            <a-button type="link" size="small" style="color: #f5222d">删除</a-button>
          </a-popconfirm>
        </template>
      </a-table>

      <a-divider orientation="left">
        编码规则
        <a-button v-if="codeRule" type="link" size="small" @click="$emit('config-code-rule', codeRule)">
          <a-icon type="edit" /> 编辑规则
        </a-button>
        <a-button v-else type="link" size="small" @click="$emit('config-code-rule', null)">
          <a-icon type="plus" /> 配置规则
        </a-button>
      </a-divider>
      <a-descriptions v-if="codeRule" :column="1" bordered size="small">
        <a-descriptions-item label="规则名称">{{ codeRule.ruleName || codeRule.RULE_NAME }}</a-descriptions-item>
        <a-descriptions-item label="编码模式">
          <code>{{ codeRule.rulePattern || codeRule.RULE_PATTERN }}</code>
        </a-descriptions-item>
        <a-descriptions-item label="前缀">{{ codeRule.prefix || codeRule.PREFIX || '-' }}</a-descriptions-item>
        <a-descriptions-item label="包含域码">{{ (codeRule.includeDomain || codeRule.INCLUDE_DOMAIN) ? '是' : '否' }}</a-descriptions-item>
        <a-descriptions-item label="序列长度">{{ codeRule.seqLength || codeRule.SEQ_LENGTH || '-' }}</a-descriptions-item>
        <a-descriptions-item label="当前序列号">{{ codeRule.currentSeq || codeRule.CURRENT_SEQ }}</a-descriptions-item>
        <a-descriptions-item label="包含日期">{{ (codeRule.includeDate || codeRule.INCLUDE_DATE) ? '是' : '否' }}</a-descriptions-item>
        <a-descriptions-item label="预览">
          <code style="color: #1890ff">{{ codePreview }}</code>
        </a-descriptions-item>
      </a-descriptions>
      <a-empty v-else description="未配置编码规则" />

      <a-divider orientation="left">
        质量规则
        <span style="font-size: 12px; color: #999; font-weight: normal; margin-left: 8px">
          {{ qualityRuleSummary }}
        </span>
        <a-button
          type="link"
          size="small"
          :loading="qualityCheckLoading"
          style="margin-left: 8px"
          @click="$emit('execute-quality-check')"
        >
          <a-icon type="play-circle" /> 执行检查
        </a-button>
      </a-divider>
      <a-table
        v-if="qualityRules && qualityRules.length > 0"
        :columns="qualityRuleColumns"
        :data-source="qualityRules"
        row-key="id"
        :pagination="false"
        size="small"
      >
        <template slot="dimension" slot-scope="text">
          <a-tag :color="dimensionColor(text)">{{ text }}</a-tag>
        </template>
        <template slot="severity" slot-scope="text">
          <a-tag :color="text === 'STRONG' ? 'red' : 'orange'">
            {{ text === 'STRONG' ? '阻断' : '告警' }}
          </a-tag>
        </template>
        <template slot="lastCheckStatus" slot-scope="text">
          <a-tag :color="text === 'PASS' ? 'green' : text === 'WARN' ? 'orange' : 'red'">
            {{ text === 'PASS' ? '通过' : text === 'WARN' ? '告警' : '失败' }}
          </a-tag>
        </template>
      </a-table>
      <a-empty v-else description="未配置质量规则" />
    </template>
  </a-drawer>
</template>

<script>
const GRADE_COLOR_MAP = { CORE: 'red', INTERNAL: 'orange', GENERAL: 'blue', PUBLIC: 'green' }
const DIMENSION_COLOR_MAP = { '唯一性': 'blue', '完整性': 'green', '准确性': 'purple', '一致性': 'cyan', '波动性': 'orange' }

export default {
  name: 'MdmDomainDetailDrawer',
  props: {
    visible: { type: Boolean, default: false },
    domain: { type: Object, default: null },
    attributes: { type: Array, default: () => [] },
    codeRule: { type: Object, default: null },
    qualityRules: { type: Array, default: () => [] },
    qualityCheckLoading: { type: Boolean, default: false },
    metaTable: { type: Object, default: null },
    standardItem: { type: Object, default: null },
    codePreview: { type: String, default: '' }
  },
  data() {
    return {
      attrColumns: [
        { title: '属性编码', dataIndex: 'attrCode', key: 'attrCode', width: 120, customRender: (t, r) => t || r.ATTR_CODE },
        { title: '属性名称', dataIndex: 'attrName', key: 'attrName', customRender: (t, r) => t || r.ATTR_NAME },
        { title: '类型', dataIndex: 'dataType', key: 'dataType', width: 80, scopedSlots: { customRender: 'dataType' } },
        { title: '标记', key: 'flags', width: 160, scopedSlots: { customRender: 'flags' } },
        { title: '操作', key: 'attrAction', width: 130, scopedSlots: { customRender: 'attrAction' } }
      ],
      qualityRuleColumns: [
        { title: '规则名称', dataIndex: 'ruleName', key: 'ruleName', ellipsis: true },
        { title: '维度', dataIndex: 'ruleDimension', key: 'ruleDimension', width: 80, scopedSlots: { customRender: 'dimension' } },
        { title: '强度', dataIndex: 'ruleSeverity', key: 'ruleSeverity', width: 60, scopedSlots: { customRender: 'severity' } },
        { title: '最后检查', dataIndex: 'lastCheckStatus', key: 'lastCheckStatus', width: 80, scopedSlots: { customRender: 'lastCheckStatus' } }
      ]
    }
  },
  computed: {
    qualityRuleSummary() {
      if (!this.qualityRules || this.qualityRules.length === 0) return ''
      const total = this.qualityRules.length
      const passCount = this.qualityRules.filter(r => r.lastCheckStatus === 'PASS').length
      const strongCount = this.qualityRules.filter(r => r.ruleSeverity === 'STRONG').length
      return `${total} 条规则（${strongCount} 阻断） · ${passCount} 通过`
    },
    assetCatalogPathText() {
      if (!this.domain || !this.domain.assetCatalogId) return '未关联'
      return this.domain.assetCatalogPath || ''
    }
  },
  methods: {
    isImported(record) {
      const s = (record && (record.sourceType || record.SOURCE_TYPE)) || 'MANUAL'
      return s === 'META_TABLE'
    },
    securityGradeColor(code) {
      return GRADE_COLOR_MAP[code] || ''
    },
    dimensionColor(dim) {
      return DIMENSION_COLOR_MAP[dim] || ''
    }
  }
}
</script>

<style lang="less" scoped>
@import '../mdm-table.less';
</style>
