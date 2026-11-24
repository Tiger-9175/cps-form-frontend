<!--
  MDM 匹配规则管理面板
  功能：管理域的自定义匹配规则（精确/模糊/加权），支持 CRUD
  @since 2026-08-04
-->
<template>
  <a-drawer
    :visible="visible"
    title="匹配规则管理"
    placement="right"
    width="780"
    @close="handleClose"
  >
    <template v-if="domain">
      <a-alert type="info" showIcon style="margin-bottom: 16px">
        <template slot="message">为「{{ domain.domainName || domain.DOMAIN_NAME }}」配置匹配规则</template>
        <template slot="description">
          匹配规则用于重复识别引擎的第三层（自定义规则匹配）。支持精确匹配（EXACT）、模糊匹配（FUZZY）和加权匹配。
        </template>
      </a-alert>

      <div style="margin-bottom: 12px">
        <a-button type="primary" size="small" icon="plus" @click="showRuleModal()">新增规则</a-button>
        <a-button size="small" icon="reload" @click="loadRules" style="margin-left: 8px">刷新</a-button>
      </div>

      <a-table
        :columns="columns"
        :data-source="rules"
        row-key="id"
        :loading="loading"
        :pagination="false"
        size="small"
      >
        <template slot="ruleType" slot-scope="text">
          <a-tag :color="ruleTypeColor(text)">{{ ruleTypeText(text) }}</a-tag>
        </template>
        <template slot="enabled" slot-scope="text">
          <a-tag :color="text === 1 ? 'green' : ''">{{ text === 1 ? '启用' : '停用' }}</a-tag>
        </template>
        <template slot="fuzzyThreshold" slot-scope="text">
          {{ text ? (text * 100).toFixed(0) + '%' : '-' }}
        </template>
        <template slot="action" slot-scope="text, record">
          <a-button type="link" size="small" @click="showRuleModal(record)">编辑</a-button>
          <a-popconfirm title="确定删除此规则？" @confirm="handleDelete(record)">
            <a-button type="link" size="small" style="color: #f5222d">删除</a-button>
          </a-popconfirm>
        </template>
      </a-table>
    </template>

    <!-- 新增/编辑规则弹窗 -->
    <a-modal
      :visible="ruleModalVisible"
      :title="isEdit ? '编辑匹配规则' : '新增匹配规则'"
      width="560px"
      @ok="handleSubmit"
      @cancel="ruleModalVisible = false"
      :confirmLoading="submitting"
    >
      <a-form-model :model="ruleForm" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-model-item label="规则名称" required>
          <a-input v-model="ruleForm.ruleName" placeholder="如：税号精确匹配" />
        </a-form-model-item>
        <a-form-model-item label="规则类型" required>
          <a-radio-group v-model="ruleForm.ruleType">
            <a-radio value="EXACT">精确匹配</a-radio>
            <a-radio value="FUZZY">模糊匹配</a-radio>
          </a-radio-group>
        </a-form-model-item>
        <a-form-model-item label="匹配属性" required>
          <a-select
            v-model="matchAttrArr"
            mode="multiple"
            placeholder="选择参与匹配的属性字段"
            style="width: 100%"
          >
            <a-select-option v-for="attr in attributes" :key="attr.attrCode" :value="attr.attrCode">
              {{ attr.attrName }} ({{ attr.attrCode }})
            </a-select-option>
          </a-select>
          <div style="font-size: 12px; color: #999; margin-top: 4px">
            多个属性表示组合匹配，全部一致才算命中
          </div>
        </a-form-model-item>
        <a-form-model-item v-if="ruleForm.ruleType === 'FUZZY'" label="相似度阈值">
          <a-slider v-model="thresholdPercent" :min="50" :max="100" :marks="{ 50: '50%', 80: '80%', 85: '85%', 100: '100%' }" />
          <div style="font-size: 12px; color: #999">低于此阈值的不会被识别为重复</div>
        </a-form-model-item>
        <a-form-model-item v-if="ruleForm.ruleType === 'FUZZY'" label="权重配置">
          <a-textarea
            v-model="ruleForm.weightConfig"
            :rows="2"
            placeholder='{"name":0.6,"tax_id":0.4}'
            style="font-family: monospace"
          />
          <div style="font-size: 12px; color: #999">JSON 格式，各属性权重之和应为 1.0</div>
        </a-form-model-item>
        <a-form-model-item label="优先级">
          <a-input-number v-model="ruleForm.priority" :min="0" :max="99" />
          <span style="margin-left: 8px; color: #999">数字越小优先级越高</span>
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-radio-group v-model="ruleForm.enabled">
            <a-radio :value="1">启用</a-radio>
            <a-radio :value="0">停用</a-radio>
          </a-radio-group>
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </a-drawer>
</template>

<script>
import { mdmService } from '../data/mdmService'

export default {
  name: 'MdmMatchRulePanel',
  props: {
    visible: { type: Boolean, default: false },
    domain: { type: Object, default: null },
    attributes: { type: Array, default: () => [] }
  },
  data() {
    return {
      loading: false,
      submitting: false,
      rules: [],
      ruleModalVisible: false,
      isEdit: false,
      ruleForm: {
        id: null,
        domainId: null,
        ruleName: '',
        ruleType: 'EXACT',
        matchAttributes: '',
        fuzzyThreshold: 0.85,
        weightConfig: '',
        enabled: 1,
        priority: 1
      },
      matchAttrArr: [],
      thresholdPercent: 85,
      columns: [
        { title: '规则名称', dataIndex: 'ruleName', key: 'ruleName', width: 180 },
        { title: '类型', dataIndex: 'ruleType', key: 'ruleType', width: 100, scopedSlots: { customRender: 'ruleType' } },
        { title: '匹配属性', dataIndex: 'matchAttributes', key: 'matchAttributes', ellipsis: true },
        { title: '阈值', dataIndex: 'fuzzyThreshold', key: 'fuzzyThreshold', width: 80, scopedSlots: { customRender: 'fuzzyThreshold' } },
        { title: '优先级', dataIndex: 'priority', key: 'priority', width: 70 },
        { title: '状态', dataIndex: 'enabled', key: 'enabled', width: 80, scopedSlots: { customRender: 'enabled' } },
        { title: '操作', key: 'action', width: 130, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  watch: {
    visible(val) {
      if (val && this.domain) {
        this.loadRules()
      }
    },
    thresholdPercent(val) {
      this.ruleForm.fuzzyThreshold = val / 100
    }
  },
  methods: {
    async loadRules() {
      this.loading = true
      try {
        const domainId = this.domain.id || this.domain.ID
        this.rules = await mdmService.getMatchRules(domainId)
      } catch (e) {
        this.$message.error('加载匹配规则失败')
        this.rules = []
      } finally {
        this.loading = false
      }
    },

    showRuleModal(record) {
      if (record) {
        this.isEdit = true
        this.ruleForm = { ...record }
        this.matchAttrArr = record.matchAttributes ? record.matchAttributes.split(',') : []
        this.thresholdPercent = record.fuzzyThreshold ? Math.round(record.fuzzyThreshold * 100) : 85
      } else {
        this.isEdit = false
        this.ruleForm = {
          id: null,
          domainId: this.domain.id || this.domain.ID,
          ruleName: '',
          ruleType: 'EXACT',
          matchAttributes: '',
          fuzzyThreshold: 0.85,
          weightConfig: '',
          enabled: 1,
          priority: this.rules.length + 1
        }
        this.matchAttrArr = []
        this.thresholdPercent = 85
      }
      this.ruleModalVisible = true
    },

    async handleSubmit() {
      if (!this.ruleForm.ruleName) {
        this.$message.warning('请输入规则名称')
        return
      }
      if (this.matchAttrArr.length === 0) {
        this.$message.warning('请选择匹配属性')
        return
      }
      this.ruleForm.matchAttributes = this.matchAttrArr.join(',')
      this.ruleForm.domainId = this.domain.id || this.domain.ID

      this.submitting = true
      try {
        if (this.isEdit) {
          await mdmService.updateMatchRule(this.ruleForm.id, this.ruleForm)
          this.$message.success('更新成功')
        } else {
          await mdmService.createMatchRule(this.ruleForm)
          this.$message.success('创建成功')
        }
        this.ruleModalVisible = false
        this.loadRules()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || ''))
      } finally {
        this.submitting = false
      }
    },

    async handleDelete(record) {
      try {
        await mdmService.deleteMatchRule(record.id)
        this.$message.success('删除成功')
        this.loadRules()
      } catch (e) {
        this.$message.error('删除失败')
      }
    },

    ruleTypeText(type) {
      const map = { EXACT: '精确', FUZZY: '模糊' }
      return map[type] || type
    },

    ruleTypeColor(type) {
      const map = { EXACT: 'blue', FUZZY: 'orange' }
      return map[type] || 'default'
    },

    handleClose() {
      this.$emit('update:visible', false)
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';
</style>
