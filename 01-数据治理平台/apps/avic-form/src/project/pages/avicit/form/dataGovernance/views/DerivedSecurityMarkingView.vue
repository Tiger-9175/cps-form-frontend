<!--
  标准派生安全打标（Phase 4：下游派生规则）
  从数据元敏感等级（sensitiveLevel）+ 密级映射派生 GB/T 43697 安全分类分级打标
-->
<template>
  <div class="derived-security-marking">
    <a-alert type="info" show-icon style="margin: 8px 0;">
      <template slot="message">
        <strong>派生打标</strong> · 从数据元基座自动派生 GB/T 43697 安全分类分级
      </template>
      <template slot="description">
        <div>派生依据：数据元的 <b>敏感等级（sensitiveLevel）</b> → 密级（内部/秘密/机密）→ 安全分类（个人信息类/组织经营类）× 安全级别（L1/L2/L3）。</div>
        <div>来源基座：数据元目录（DataElementList），个人识别特征自动归入「个人信息类」。</div>
      </template>
    </a-alert>

    <a-card :bordered="false" size="small" style="margin-top: 8px;">
      <a-table
        :columns="columns"
        :data-source="derivedMarkings"
        :loading="loading"
        row-key="elementId"
        :pagination="{ pageSize: 10 }"
        size="middle"
        :scroll="{ x: 820 }"
      >
        <template slot="elementId" slot-scope="text, record">
          <span style="font-family: monospace;">{{ text }}</span>
          <span style="color: #888;">（{{ record.elementName }}）</span>
        </template>
        <template slot="sensitiveLevel" slot-scope="text">
          <a-tag :color="sensitiveColor(text)">{{ text }}</a-tag>
        </template>
        <template slot="gradeName" slot-scope="text">
          <a-tag v-if="text && text !== '未映射'" color="purple">{{ text }}</a-tag>
          <span v-else style="color: #bbb;">未映射</span>
        </template>
        <template slot="categoryName" slot-scope="text">
          <a-tag color="cyan">{{ text }}</a-tag>
        </template>
        <template slot="levelName" slot-scope="text, record">
          <a-tag color="geekblue">{{ record.levelCode }} {{ text }}</a-tag>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'

export default {
  name: 'DerivedSecurityMarkingView',
  data() {
    return {
      loading: false,
      derivedMarkings: []
    }
  },
  computed: {
    columns() {
      return [
        { title: '数据元', dataIndex: 'elementId', key: 'elementId', scopedSlots: { customRender: 'elementId' }, width: 200 },
        { title: '敏感等级', dataIndex: 'sensitiveLevel', key: 'sensitiveLevel', scopedSlots: { customRender: 'sensitiveLevel' }, width: 100 },
        { title: '密级', dataIndex: 'gradeName', key: 'gradeName', scopedSlots: { customRender: 'gradeName' }, width: 100 },
        { title: '安全分类', dataIndex: 'categoryName', key: 'categoryName', scopedSlots: { customRender: 'categoryName' }, width: 140 },
        { title: '安全级别', dataIndex: 'levelName', key: 'levelName', scopedSlots: { customRender: 'levelName' }, width: 160 }
      ]
    }
  },
  mounted() {
    loadStaticData(this, 'DerivedSecurityMarkingView')
  },
  methods: {
    sensitiveColor(level) {
      if (level === '敏感') return 'red'
      if (level === '重要') return 'orange'
      return 'blue'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.derived-security-marking {
  padding: @space-lg;
}
</style>
