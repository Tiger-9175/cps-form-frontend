<template>
  <div class="overview-cards">
    <a-card class="score-card">
      <div class="card-label">总体治理评分</div>
      <div class="card-value">
        <span class="score-num" :style="{ color: gradeColor }">
          {{ summary?.totalScore ?? '--' }}
        </span>
        <a-tag :color="gradeColor" class="grade-tag">
          {{ summary?.scoreGrade ?? '--' }}
        </a-tag>
      </div>
      <div class="card-footer">
        {{ summary?.snapshotDate || '暂无数据' }}
      </div>
    </a-card>
    <a-card class="score-card">
      <div class="card-label">较上期变化</div>
      <div class="card-value">
        <span :style="{ color: changeColor, fontSize: '36px', fontWeight: 700 }">
          {{ changeText }}
        </span>
      </div>
      <div class="card-footer">
        <span v-if="rankingData?.rankings?.length">
          排名 {{ myRank }} / {{ rankingData.rankings.length }}
        </span>
        <span v-else style="visibility:hidden">占位</span>
      </div>
    </a-card>
    <a-card class="score-card">
      <div class="card-label">待处理改进</div>
      <div class="card-value">
        <span :style="{ color: summary?.improvementOpen > 0 ? '#EF4444' : '#059669', fontSize: '36px', fontWeight: 700 }">
          {{ summary?.improvementOpen ?? 0 }} 项
        </span>
      </div>
      <div class="card-footer">
        共 {{ summary?.improvementCount ?? 0 }} 项建议
      </div>
    </a-card>
  </div>
</template>

<script>
export default {
  name: 'ScoreOverviewCards',
  props: {
    summary: { type: Object, default: null },
    rankingData: { type: Object, default: () => ({}) },
    /** [Phase2] 当前选中组织的 orgCode，用于计算当前排名 */
    orgCode: { type: String, default: undefined }
  },
  computed: {
    gradeColor() {
      const map = { A: '#059669', B: '#2563EB', C: '#F59E0B', D: '#F59E0B', E: '#EF4444' }
      return map[this.summary?.scoreGrade] || '#94A3B8'
    },
    changeText() {
      const v = this.summary?.changeFromLast
      if (v == null) return '--'
      const sign = v > 0 ? '↑' : v < 0 ? '↓' : ''
      return `${sign}${Math.abs(v)}`
    },
    changeColor() {
      const v = this.summary?.changeFromLast
      if (v == null) return '#94A3B8'
      return v >= 0 ? '#059669' : '#EF4444'
    },
    myRank() {
      // [Phase2] 从排名列表中查找当前组织的排名位置
      const rankings = this.rankingData?.rankings || []
      if (!rankings.length || !this.orgCode) return '--'
      const idx = rankings.findIndex(r => r.orgCode === this.orgCode)
      return idx >= 0 ? idx + 1 : '--'
    }
  }
}
</script>

<style scoped lang="less">
@import '../../styles/variables.less';
.overview-cards {
  display: flex;
  gap: 16px;
  margin-bottom: 0;
}
.score-card {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  border-radius: @card-radius;
}
.card-label {
  font-size: 13px;
  color: @text-color-muted;
  margin-bottom: 8px;
  flex-shrink: 0;
}
.card-value {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
}
.score-num { font-size: 40px; font-weight: 700; }
.grade-tag { font-size: 18px; padding: 4px 12px; border-radius: 4px; line-height: 1.6; }
.card-footer {
  font-size: 12px;
  color: @text-color-disabled;
  margin-top: auto;
  padding-top: 8px;
  min-height: 20px;
  width: 100%;
}
</style>
