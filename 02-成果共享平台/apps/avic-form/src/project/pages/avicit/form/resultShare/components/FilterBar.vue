<!--
  FilterBar —— 动态筛选区（由字段定义 isFilterable 驱动）
  默认只展示前 4 个筛选项，其余折叠在「展开更多筛选」下。
  产出统一查询条件：{ keyword, filters: [{ fieldKey, op, values }] }
-->
<template>
  <div class="filter-bar">
    <!-- 关键词（恒显示） -->
    <div class="filter-item">
      <span class="filter-label">关键词</span>
      <a-input
        v-model="local.keyword"
        placeholder="成果编号 / 名称 / 负责人"
        allow-clear
        style="width: 240px"
        @pressEnter="emitChange"
      />
    </div>

    <!-- 动态筛选项 -->
    <div
      v-for="(def, idx) in visibleFilterDefs"
      :key="def.fieldKey"
      v-show="expanded || idx < 4"
      class="filter-item"
    >
      <span class="filter-label">{{ def.fieldName }}</span>

      <!-- 选项型 -->
      <a-select
        v-if="isOptionType(def.fieldType)"
        v-model="local.values[def.fieldKey]"
        :options="optionsOf(def)"
        :mode="isMulti(def.fieldType) ? 'multiple' : 'default'"
        :placeholder="'全部'"
        allow-clear
        show-search
        option-filter-prop="label"
        :style="{ width: isMulti(def.fieldType) ? '220px' : '170px' }"
        @change="emitChange"
      />

      <!-- 日期型 -->
      <a-date-picker
        v-else-if="def.fieldType === 'DATE'"
        v-model="local.values[def.fieldKey]"
        value-format="YYYY-MM-DD"
        placeholder="选择日期"
        style="width: 170px"
        @change="emitChange"
      />
      <a-date-picker
        v-else-if="def.fieldType === 'DATETIME'"
        v-model="local.values[def.fieldKey]"
        show-time
        value-format="YYYY-MM-DD HH:mm:ss"
        placeholder="选择时间"
        style="width: 200px"
        @change="emitChange"
      />

      <!-- 数字 -->
      <a-input-number
        v-else-if="def.fieldType === 'NUMBER'"
        v-model="local.values[def.fieldKey]"
        :placeholder="'输入数值'"
        style="width: 150px"
        @change="emitChange"
      />

      <!-- 文本 -->
      <a-input
        v-else
        v-model="local.values[def.fieldKey]"
        :placeholder="'输入' + def.fieldName"
        allow-clear
        style="width: 170px"
        @pressEnter="emitChange"
      />
    </div>

    <div class="filter-actions">
      <a-button type="primary" @click="emitChange">
        <a-icon type="search" /> 查询
      </a-button>
      <a-button @click="onReset">重置</a-button>
      <span
        v-if="visibleFilterDefs.length > 4"
        class="filter-more"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起筛选' : '展开更多筛选' }}
        <a-icon :type="expanded ? 'up' : 'down'" />
      </span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'FilterBar',
  props: {
    /** 可筛选字段定义（已过滤 isFilterable） */
    fieldDefs: { type: Array, default: () => [] },
    /** { fieldKey: [{value,label}] } */
    optionsMap: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      expanded: false,
      local: {
        keyword: '',
        values: {}
      }
    }
  },
  computed: {
    visibleFilterDefs() {
      return (this.fieldDefs || []).filter(d => d.fieldType !== 'ATTACHMENT')
    }
  },
  methods: {
    isOptionType(type) {
      return type === 'SELECT' || type === 'MULTI_SELECT' || type === 'TAGS' || type === 'USER' || type === 'ORG'
    },
    isMulti(type) {
      return type === 'MULTI_SELECT' || type === 'TAGS'
    },
    optionsOf(def) {
      return this.optionsMap[def.fieldKey] || []
    },
    /** 类型 → 后端过滤操作符（契约 §12.3） */
    opOf(type) {
      if (type === 'TEXT') return 'LIKE'
      if (type === 'MULTI_SELECT' || type === 'TAGS') return 'IN'
      return 'EQ'
    },
    buildQuery() {
      const filters = []
      this.visibleFilterDefs.forEach(def => {
        const v = this.local.values[def.fieldKey]
        if (v === undefined || v === null || v === '') return
        if (Array.isArray(v) && !v.length) return
        filters.push({
          fieldKey: def.fieldKey,
          op: this.opOf(def.fieldType),
          values: Array.isArray(v) ? v : [v]
        })
      })
      return { keyword: this.local.keyword || '', filters }
    },
    emitChange() {
      this.$emit('change', this.buildQuery())
    },
    onReset() {
      this.local = { keyword: '', values: {} }
      this.$emit('reset')
      this.$emit('change', { keyword: '', filters: [] })
    }
  }
}
</script>
