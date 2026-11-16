<template>
  <a-card :title="'组织排名 - ' + levelLabel" size="small">
    <a-table
      :columns="columns"
      :data-source="rankings"
      :pagination="false"
      size="small"
      row-key="orgCode"
      :scroll="{ x: 'max-content' }"
    >
      <span slot="rank" slot-scope="text, record">
        <span :class="'rank-' + record.rank">
          {{ record.rank }}
          <span v-if="record.prevRank && record.prevRank !== record.rank" class="rank-change">
            {{ record.rank < record.prevRank ? '↑' : '↓' }}
          </span>
        </span>
      </span>
      <span slot="orgName" slot-scope="text, record">
        <a @click="$emit('drill', record.orgCode)">{{ record.orgName || record.orgCode || '-' }}</a>
      </span>
      <span slot="grade" slot-scope="text, record">
        <a-tag :color="gradeColor(record.grade)">{{ record.grade || '-' }}</a-tag>
      </span>
    </a-table>
  </a-card>
</template>

<script>
export default {
  name: 'ScoreRankingTable',
  props: {
    rankings: { type: Array, default: () => [] },
    orgLevel: { type: String, default: 'DEPT' }
  },
  computed: {
    levelLabel() {
      return { DEPT: '部门', OFFICE: '办所', SECTION: '科室' }[this.orgLevel] || this.orgLevel
    },
    columns() {
      return [
        { title: '排名', dataIndex: 'rank', key: 'rank', width: 70, align: 'center', scopedSlots: { customRender: 'rank' } },
        { title: this.levelLabel + '名称', dataIndex: 'orgName', key: 'orgName', ellipsis: true, scopedSlots: { customRender: 'orgName' } },
        { title: '评分', dataIndex: 'score', width: 80, align: 'center' },
        { title: '等级', dataIndex: 'grade', key: 'grade', width: 60, align: 'center', scopedSlots: { customRender: 'grade' } },
        { title: '表数', dataIndex: 'tableCount', width: 60, align: 'center' }
      ]
    }
  },
  methods: {
    gradeColor(g) {
      const map = { A: '#059669', B: '#2563EB', C: '#F59E0B', D: '#F59E0B', E: '#EF4444' }
      return map[g] || '#94A3B8'
    }
  }
}
</script>

<style scoped>
::v-deep .ant-card-body {
  max-height: 420px !important;
  overflow-y: auto !important;
}
.rank-1 { color: #EF4444; font-weight: 700; }
.rank-2 { color: #F59E0B; font-weight: 700; }
.rank-3 { color: #F59E0B; font-weight: 700; }
.rank-change { font-size: 11px; margin-left: 2px; }
</style>
