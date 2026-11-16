<!--
  落标缺口（M1 统一绑定模型，2026-11-09）
  功能：列出「已挂数据元/术语、但没有对应数据标准」的字段。
  背景：统一绑定表把标准/数据元/术语收敛到 DG_DATA_STANDARD_BINDING，
        使「有语义锚点却缺标准约束」这类缺口第一次可被查询出来。
  数据源：GET /standard-binding/gaps/no-standard?tableName=
-->
<template>
  <div class="standard-gap">
    <a-alert
      :type="total > 0 ? 'warning' : 'success'"
      show-icon
      style="margin-bottom: 12px;"
      :message="total > 0 ? ('共 ' + total + ' 个字段存在「有语义锚点但缺数据标准」的缺口') : '当前无落标缺口'"
      :description="total > 0
        ? '这些字段已绑定数据元或业务术语，但没有对应的数据标准约束 —— 语义上说得清、规则上管不住。建议为其绑定标准条目。'
        : '所有已挂语义锚点的字段都已有对应数据标准。'"
    />

    <div class="gap-toolbar">
      <a-input-search
        v-model="tableName"
        placeholder="按表名查询（留空 = 全库扫描）"
        allow-clear
        style="width: 320px;"
        @search="loadGaps"
      />
      <a-button size="small" icon="reload" style="margin-left: 8px;" @click="loadGaps">刷新</a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="pagedGaps"
      :loading="loading"
      :pagination="pagination"
      size="small"
      row-key="rowKey"
      :scroll="{ x: 760 }"
      @change="onTableChange"
    >
      <template slot="anchorTypes" slot-scope="text, record">
        <a-tag v-if="record.DE_CNT" color="purple">数据元 {{ record.DE_CNT }}</a-tag>
        <a-tag v-if="record.TERM_CNT" color="green">术语 {{ record.TERM_CNT }}</a-tag>
        <span v-if="!record.DE_CNT && !record.TERM_CNT" class="gap-empty">—</span>
      </template>
      <template slot="suggestion" slot-scope="text, record">
        <span class="gap-suggestion">
          {{ suggestStandard(record) }}
        </span>
      </template>
    </a-table>
  </div>
</template>

<script>
import { get } from '../utils/request'

export default {
  name: 'StandardGapView',
  data() {
    return {
      loading: false,
      tableName: '',
      gaps: [],
      pageNum: 1,
      pageSize: 20,
      columns: [
        { title: '表名', dataIndex: 'TABLE_NAME', key: 'TABLE_NAME', width: 200 },
        { title: '字段名', dataIndex: 'COLUMN_NAME', key: 'COLUMN_NAME', width: 200 },
        { title: '已有锚点', key: 'anchorTypes', scopedSlots: { customRender: 'anchorTypes' }, width: 200 },
        { title: '建议补的标准类型', key: 'suggestion', scopedSlots: { customRender: 'suggestion' } }
      ]
    }
  },
  computed: {
    total() {
      return (this.gaps || []).length
    },
    pagedGaps() {
      const start = (this.pageNum - 1) * this.pageSize
      return (this.gaps || []).slice(start, start + this.pageSize)
    },
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: t => '共 ' + t + ' 条'
      }
    }
  },
  mounted() {
    this.loadGaps()
  },
  activated() {
    this.loadGaps()
  },
  methods: {
    /** 拉取缺口清单（服务端返回 { total, items }） */
    async loadGaps() {
      this.loading = true
      try {
        const res = await get('/standard-binding/gaps/no-standard', {
          tableName: (this.tableName || '').trim()
        })
        const data = (res && res.data) || {}
        const items = data.items || []
        this.gaps = items.map((it, idx) => ({
          ...it,
          DE_CNT: Number(it.DE_CNT || 0),
          TERM_CNT: Number(it.TERM_CNT || 0),
          ANCHOR_CNT: Number(it.ANCHOR_CNT || 0),
          rowKey: (it.TABLE_NAME || '') + '|' + (it.COLUMN_NAME || '') + '|' + idx
        }))
        this.pageNum = 1
      } catch (e) {
        this.gaps = []
        this.$message.error('落标缺口加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    onTableChange(pag) {
      this.pageNum = pag.current
      this.pageSize = pag.pageSize
    },
    /**
     * 按已有锚点类型给绑定建议：
     * 有数据元 → 优先绑“值域/格式”类标准；有术语 → 优先绑“命名/口径”类标准。
     */
    suggestStandard(record) {
      const tips = []
      if (record.DE_CNT) tips.push('数据元已定义类型/长度，建议补「值域或格式」标准')
      if (record.TERM_CNT) tips.push('术语已定义业务含义，建议补「命名或口径」标准')
      return tips.join('；') || '—'
    }
  }
}
</script>

<style scoped>
.standard-gap {
  padding: 0;
}
.gap-toolbar {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}
.gap-empty {
  color: #d9d9d9;
}
.gap-suggestion {
  color: #8c8c8c;
  font-size: 12px;
}
</style>
