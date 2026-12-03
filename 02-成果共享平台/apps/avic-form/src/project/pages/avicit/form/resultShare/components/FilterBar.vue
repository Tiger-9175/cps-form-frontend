<!--
  FilterBar —— 动态筛选区（由字段定义 isFilterable 驱动）
  默认只展示前 4 个筛选项，其余折叠在「展开更多筛选」下。
  产出统一查询条件：{ keyword, filters: [{ fieldKey, op, values }] }

  日期 / 日期时间筛选支持手动选择粒度：按年 / 按年月 / 按年月日，
  统一转换为 BETWEEN 区间（左闭右闭），复用后端既有过滤契约。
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

      <!-- 日期 / 日期时间：粒度可选 按年 / 按年月 / 按年月日 -->
      <template v-else-if="def.fieldType === 'DATE' || def.fieldType === 'DATETIME'">
        <a-select
          :value="granularityOf(def)"
          :options="granularityOptions"
          style="width: 96px"
          @change="onGranularityChange(def, $event)"
        />
        <!--
          按年：antdv 1.x 的年面板选中只触发 panelChange（不走 Picker 的 select→change），
          因此这里受控 open，并在 panelChange 里手动回填年份、收起面板。
        -->
        <a-date-picker
          v-if="granularityOf(def) === 'YEAR'"
          :value="local.values[def.fieldKey]"
          mode="year"
          format="YYYY"
          value-format="YYYY"
          placeholder="选择年份"
          style="width: 110px"
          :open="!!yearPickerOpen[def.fieldKey]"
          @openChange="onYearOpenChange(def, $event)"
          @panelChange="(value, mode) => onYearPanelChange(def, value, mode)"
          @change="onYearValueChange(def, $event)"
        />
        <!-- 按年月：月选择器选择月份即回填 -->
        <a-month-picker
          v-else-if="granularityOf(def) === 'MONTH'"
          v-model="local.values[def.fieldKey]"
          format="YYYY-MM"
          value-format="YYYY-MM"
          placeholder="选择月份"
          style="width: 120px"
          @change="emitChange"
        />
        <!-- 按年月日 -->
        <a-date-picker
          v-else
          v-model="local.values[def.fieldKey]"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          placeholder="选择日期"
          style="width: 150px"
          @change="emitChange"
        />
      </template>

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
/** 两位补零（避免依赖 String.prototype.padStart，兼容旧内核） */
function pad2(n) {
  return n < 10 ? '0' + n : String(n)
}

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
      },
      /** 日期字段的查询粒度：fieldKey → YEAR / MONTH / DAY（默认 DAY，即按年月日） */
      granularity: {},
      /** 按年选择器的受控展开状态：fieldKey → boolean */
      yearPickerOpen: {},
      granularityOptions: [
        { value: 'YEAR', label: '按年' },
        { value: 'MONTH', label: '按年月' },
        { value: 'DAY', label: '按年月日' }
      ]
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

    // ===== 日期 / 日期时间：按年 / 按年月 / 按年月日 =====

    granularityOf(def) {
      return this.granularity[def.fieldKey] || 'DAY'
    },
    onGranularityChange(def, val) {
      this.$set(this.granularity, def.fieldKey, val)
      // 粒度变了，原值的格式不再匹配（如 "2024-01-15" 当作年份），清空该字段
      this.$set(this.local.values, def.fieldKey, undefined)
      this.$set(this.yearPickerOpen, def.fieldKey, false)
      this.emitChange()
    },
    /** 按年选择器：受控展开/收起 */
    onYearOpenChange(def, open) {
      this.$set(this.yearPickerOpen, def.fieldKey, !!open)
    },
    /**
     * 按年选择器：年面板选中只触发 panelChange（antdv 1.x 不会走 Picker 的 select→change），
     * 这里手动把年份回填到筛选值并收起面板。
     *
     * @param mode 面板切换类型；'decade' 表示只是翻年代页，不能当作选中年份
     */
    onYearPanelChange(def, value, mode) {
      if (mode === 'decade') {
        return
      }
      if (!value || typeof value.format !== 'function') {
        return
      }
      this.$set(this.local.values, def.fieldKey, value.format('YYYY'))
      this.$set(this.yearPickerOpen, def.fieldKey, false)
      this.emitChange()
    },
    /**
     * 年选择器的 change：主要处理清空（allowClear → change(null)）。
     * 若某些版本选中年份也会走 change，这里做同值去重，避免重复查询。
     */
    onYearValueChange(def, val) {
      if (val === null || val === undefined || val === '') {
        if (this.local.values[def.fieldKey] === undefined) return
        this.$set(this.local.values, def.fieldKey, undefined)
        this.emitChange()
        return
      }
      if (typeof val !== 'string' || val === this.local.values[def.fieldKey]) return
      this.$set(this.local.values, def.fieldKey, val)
      this.emitChange()
    },
    /**
     * 日期粒度 → 后端 BETWEEN 区间（左闭右闭，含边界）。
     * 复用既有 BETWEEN 契约，无需后端新增字段；DATE / DATETIME 都按 VALUE_DATE 比较。
     */
    dateRangeOf(def, value) {
      const g = this.granularityOf(def)
      const s = String(value == null ? '' : value)
      if (g === 'YEAR') {
        const y = parseInt(s.slice(0, 4), 10)
        if (!y) return null
        return [y + '-01-01 00:00:00', y + '-12-31 23:59:59']
      }
      if (g === 'MONTH') {
        const y = parseInt(s.slice(0, 4), 10)
        const m = parseInt(s.slice(5, 7), 10)
        if (!y || !m) return null
        // new Date(y, m, 0)：m 为 1 基，day=0 即上个月最后一天
        const last = new Date(y, m, 0).getDate()
        return [y + '-' + pad2(m) + '-01 00:00:00',
          y + '-' + pad2(m) + '-' + pad2(last) + ' 23:59:59']
      }
      const d = s.slice(0, 10)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null
      return [d + ' 00:00:00', d + ' 23:59:59']
    },

    buildQuery() {
      const filters = []
      this.visibleFilterDefs.forEach(def => {
        const v = this.local.values[def.fieldKey]
        if (v === undefined || v === null || v === '') return
        if (Array.isArray(v) && !v.length) return
        // 日期/日期时间：按所选粒度转成区间查询
        if (def.fieldType === 'DATE' || def.fieldType === 'DATETIME') {
          const range = this.dateRangeOf(def, v)
          if (range) {
            filters.push({ fieldKey: def.fieldKey, op: 'BETWEEN', values: range })
          }
          return
        }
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
      this.granularity = {}
      this.yearPickerOpen = {}
      this.$emit('reset')
      this.$emit('change', { keyword: '', filters: [] })
    }
  }
}
</script>
