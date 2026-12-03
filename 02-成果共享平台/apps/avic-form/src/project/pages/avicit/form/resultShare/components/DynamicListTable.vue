<!--
  DynamicListTable —— 动态列表（vxe-table 3.6.17）
  ★ columns 由 fieldDefs 运行时生成；超宽必 X 轴滚动；超长必分页；列宽取 listWidth
  数据行结构（契约 §7.2）：{ id, resultCode, resultName, valuesMap:{fieldKey:值}, attachCount:{fieldKey:n} }
  ★ 分页统一用 a-pagination（vxe-table 3.6.17 免费版不含 vxe-pager）
-->
<template>
  <div class="dynamic-list-table">
    <vxe-table
      ref="grid"
      :key="'grid-' + columnsSignature"
      :data="rows"
      :loading="loading"
      :scroll-x="{ enabled: true }"
      :row-config="{ isHover: true, keyField: 'id' }"
      :sort-config="{ remote: true }"
      border
      size="small"
      show-overflow="title"
      :max-height="maxHeight"
      @checkbox-change="onCheckboxChange"
      @checkbox-all="onCheckboxChange"
      @sort-change="onSortChange"
    >
      <vxe-column v-if="selectable" type="checkbox" width="46" fixed="left" align="center" />

      <vxe-column
        v-for="col in dynamicColumns"
        :key="col.field"
        :field="col.field"
        :title="col.title"
        :width="col.width"
        :min-width="col.minWidth"
        :sortable="col.sortable"
        :fixed="col.fixed"
        align="left"
      >
        <template #default="{ row }">
          <!-- 附件：数量徽标 -->
          <a-badge
            v-if="col.fieldType === 'ATTACHMENT'"
            :count="attachCountOf(row, col.field)"
            :number-style="{ backgroundColor: '#2563EB' }"
            show-zero
          />

          <!-- 多值：标签 -->
          <template v-else-if="col.multi">
            <a-tag
              v-for="v in arrayOf(row, col.field)"
              :key="String(v)"
              class="cell-tag"
            >{{ labelFor(col.fieldKey, v) }}</a-tag>
            <span v-if="!arrayOf(row, col.field).length" class="text-muted">-</span>
          </template>

          <!-- 选项型：显示显示名 -->
          <span v-else-if="col.optionBased">{{ labelFor(col.fieldKey, valueOf(row, col.field)) || '-' }}</span>

          <!-- 普通文本 -->
          <span v-else>{{ displayValue(row, col) }}</span>
        </template>
      </vxe-column>

      <!-- 状态列：成果维护常显，便于一眼看出草稿/已发布/已下架 -->
      <vxe-column v-if="showStatus" title="状态" width="92" fixed="right" align="center">
        <template #default="{ row }">
          <a-tag :color="statusColorOf(row)">{{ statusTextOf(row) }}</a-tag>
        </template>
      </vxe-column>

      <vxe-column v-if="showAction" title="操作" :width="actionWidth" fixed="right" align="center">
        <template #default="{ row }">
          <a-button v-if="showDetail" type="link" size="small" @click="$emit('detail', row)">
            <a-icon type="eye" />查看
          </a-button>
          <!-- 发布 / 下架：状态流转 -->
          <a-button
            v-if="showPublish"
            type="link"
            size="small"
            :class="{ 'warn-link': isPublished(row) }"
            @click="onToggleStatus(row)"
          >
            <a-icon :type="isPublished(row) ? 'rollback' : 'check-circle'" />
            {{ isPublished(row) ? '下架' : '发布' }}
          </a-button>
          <a-button v-if="showEdit" type="link" size="small" @click="$emit('edit', row)">
            <a-icon type="edit" />编辑
          </a-button>
          <a-popconfirm
            v-if="showRemove"
            title="确认删除该成果？可在回收站恢复"
            ok-text="删除"
            cancel-text="取消"
            @confirm="$emit('remove', row)"
          >
            <a-button type="link" size="small" class="danger-link">
              <a-icon type="delete" />删除
            </a-button>
          </a-popconfirm>
        </template>
      </vxe-column>

      <template #empty>
        <div class="table-empty">
          <a-empty description="未找到符合条件的成果" />
        </div>
      </template>
    </vxe-table>

    <!-- ④ 分页区 -->
    <div class="pager-bar">
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="total"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(t) => `共 ${t} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
      />
    </div>
  </div>
</template>

<script>
import { listWidthOf, isMultiValue, labelOf, isAttachment } from '../utils/fieldType'

export default {
  name: 'DynamicListTable',
  props: {
    /** 字段定义（本组件内部按 status/showInList 过滤并排序） */
    fieldDefs: { type: Array, default: () => [] },
    rows: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    /** { fieldKey: [{value,label}] } */
    optionsMap: { type: Object, default: () => ({}) },
    pageNum: { type: Number, default: 1 },
    pageSize: { type: Number, default: 20 },
    total: { type: Number, default: 0 },
    selectable: { type: Boolean, default: false },
    showAction: { type: Boolean, default: true },
    showDetail: { type: Boolean, default: true },
    showEdit: { type: Boolean, default: true },
    showRemove: { type: Boolean, default: false },
    /** 显示「状态」列（草稿 / 已发布 / 已下架） */
    showStatus: { type: Boolean, default: false },
    /** 显示「发布 / 下架」按钮（emit status-change {row, status}） */
    showPublish: { type: Boolean, default: false },
    maxHeight: { type: [String, Number], default: 560 }
  },
  computed: {
    /** ★ 列表列字段：启用 + showInList，按 sortNo */
    listDefs() {
      return (this.fieldDefs || [])
        .filter(d => d.status === 'ENABLED' && d.showInList)
        .sort((a, b) => a.sortNo - b.sortNo)
    },
    /** ★ 运行时列数组（vxe-table 渲染依据），列宽取字段定义 listWidth */
    dynamicColumns() {
      return this.listDefs.map(def => ({
        field: def.fieldKey,
        fieldKey: def.fieldKey,
        fieldType: def.fieldType,
        title: def.fieldName,
        width: listWidthOf(def),
        minWidth: 90,
        multi: isMultiValue(def.fieldType),
        optionBased: def.fieldType === 'SELECT' || def.fieldType === 'USER' || def.fieldType === 'ORG',
        sortable: ['TEXT', 'NUMBER', 'DATE', 'DATETIME', 'SELECT'].indexOf(def.fieldType) !== -1
      }))
    },
    columnsSignature() {
      return this.listDefs.map(d => d.fieldKey).join('_') || 'none'
    },
    actionWidth() {
      let n = 0
      if (this.showDetail) n++
      if (this.showEdit) n++
      if (this.showPublish) n++
      if (this.showRemove) n++
      return Math.max(80, n * 72 + 16)
    }
  },
  methods: {
    valueOf(row, field) {
      if (!row) return ''
      if (row.valuesMap && row.valuesMap[field] !== undefined) return row.valuesMap[field]
      return row[field]
    },
    arrayOf(row, field) {
      const v = this.valueOf(row, field)
      if (Array.isArray(v)) return v
      if (v === null || v === undefined || v === '') return []
      return String(v).split(',').filter(Boolean)
    },
    attachCountOf(row, field) {
      if (!row || !row.attachCount) return 0
      return row.attachCount[field] || 0
    },
    labelFor(fieldKey, value) {
      const def = this.listDefs.find(d => d.fieldKey === fieldKey) || { fieldKey }
      return labelOf(def, value, this.optionsMap)
    },
    displayValue(row, col) {
      const v = this.valueOf(row, col.field)
      if (v === null || v === undefined || v === '') return '-'
      if (isAttachment(col.fieldType)) return v
      return v
    },
    onPageChange(pageNum, pageSize) {
      this.$emit('page-change', { pageNum, pageSize })
    },
    onSizeChange(current, size) {
      this.$emit('page-change', { pageNum: 1, pageSize: size })
    },
    isPublished(row) {
      return !!row && row.status === 'PUBLISHED'
    },
    statusTextOf(row) {
      const s = row && row.status
      if (s === 'PUBLISHED') return '已发布'
      if (s === 'UNPUBLISHED') return '已下架'
      return '草稿'
    },
    /**
     * 状态标签色。
     * ★ 草稿必须返回 ''（不传 color），不能返回 'default'：
     *   antdv 的非预设色会给标签加 ant-tag-has-color（文字强制白色），
     *   而 'default' 不是合法 CSS 颜色 → 背景不生效 → 白字白底看不见。
     */
    statusColorOf(row) {
      const s = row && row.status
      if (s === 'PUBLISHED') return 'green'
      if (s === 'UNPUBLISHED') return 'orange'
      return ''
    },
    /** 已发布 → 下架；草稿/已下架 → 发布 */
    onToggleStatus(row) {
      this.$emit('status-change', {
        row,
        status: this.isPublished(row) ? 'UNPUBLISHED' : 'PUBLISHED'
      })
    },
    onSortChange(e) {
      this.$emit('sort-change', { field: e.field, order: e.order })
    },
    onCheckboxChange() {
      this.$emit('selection-change', this.getSelection())
    },
    /** 供父组件获取勾选行 */
    getSelection() {
      const grid = this.$refs.grid
      if (!grid || typeof grid.getCheckboxRecords !== 'function') return []
      return grid.getCheckboxRecords() || []
    },
    clearSelection() {
      const grid = this.$refs.grid
      if (grid && typeof grid.clearCheckboxRow === 'function') grid.clearCheckboxRow()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.dynamic-list-table {
  .cell-tag {
    margin: 0 4px 2px 0;
  }

  .table-empty {
    padding: 32px 0;
  }

  .danger-link {
    color: @error-color;

    &:hover { color: #ff7875; }
  }

  /* 下架：警示色而非危险色 */
  .warn-link {
    color: @warning-color;

    &:hover { color: #ffc53d; }
  }
}
</style>
