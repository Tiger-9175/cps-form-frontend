<template>
  <div class="diagnose-page"><a-card v-if="diagnoseResult.summary" :bordered="false" class="summary-card">
      <a-row :gutter="24">
        <a-col :span="8">
          <a-statistic
            title="综合健康度"
            :value="diagnoseResult.summary.healthScore || 0"
            suffix="分"
            :value-style="{ color: getHealthColor(diagnoseResult.summary.healthScore) }"
          />
        </a-col>
        <a-col :span="8">
          <a-statistic
            title="发现问题数"
            :value="diagnoseResult.summary.issueCount || 0"
            :value-style="{ color: '#cf1322' }"
          />
        </a-col>
        <a-col :span="8">
          <a-statistic
            title="需关注维度"
            :value="diagnoseResult.summary.atRiskDimensions || 0"
            :value-style="{ color: '#fa8c16' }"
          />
        </a-col>
      </a-row>
    </a-card>

    <a-card
      title="诊断问题列表"
      :bordered="false"
      class="issues-card"
      style="margin-top: 16px;"
    >
      <a-empty v-if="!issues.length && !loading" description="暂无诊断结果，请选择组织并开始诊断" />

      <div v-else class="issue-list">
        <a-card
          v-for="(issue, index) in issues"
          :key="index"
          class="issue-card"
          size="small"
          :bordered="true"
        >
          <div class="issue-header">
            <div class="issue-left">
              <a-tag :color="getSeverityColor(issue.severity)">
                {{ getSeverityLabel(issue.severity) }}
              </a-tag>
              <span class="issue-type">{{ issue.type || issue.issueType }}</span>
            </div>
            <span class="issue-dimension">
              {{ issue.dimension || issue.dimensionName }}
            </span>
          </div>
          <p class="issue-desc">{{ issue.description || issue.detail }}</p>
          <div class="issue-footer">
            <a-tag
              v-for="tag in (issue.tags || [])"
              :key="tag"
              class="issue-tag"
            >{{ tag }}</a-tag>
            <a-space style="margin-left: auto;">
              <a-button
                v-if="issue.suggestion"
                size="small"
                type="link"
                @click="showSuggestion(issue)"
              >
                查看建议
              </a-button>
              <a-button
                v-if="issue.actionUrl"
                size="small"
                type="primary"
                ghost
                @click="handleAction(issue)"
              >
                去处理
              </a-button>
            </a-space>
          </div>
        </a-card>
      </div>
    </a-card>

    <a-modal
      v-model="suggestionVisible"
      title="改进建议"
      :footer="null"
    >
      <p v-if="currentIssue">{{ currentIssue.suggestion }}</p>
    </a-modal>
  </div>
</template>

<script>
import governanceScoreService from '../data/governanceScoreService'

export default {
  name: 'DiagnoseView',
  components: {},

  data() {
    return {
      loading: false,
      filters: {
        orgCode: '',
        orgLevel: 'DEPT'
      },
      diagnoseResult: {
        summary: null
      },
      issues: [],
      suggestionVisible: false,
      currentIssue: null
    }
  },

  mounted() {
  },

  methods: {
    /**
     * 加载智能诊断结果
     */
    async loadDiagnose() {
      if (!this.filters.orgCode) {
        this.$message.warning('请输入组织编码')
        return
      }
      this.loading = true
      try {
        const res = await governanceScoreService.getDiagnose({
          orgCode: this.filters.orgCode,
          orgLevel: this.filters.orgLevel
        })
        const data = res.data || res
        this.diagnoseResult.summary = data.summary || {
          healthScore: 0,
          issueCount: 0,
          atRiskDimensions: 0
        }
        this.issues = data.issues || data.items || []
      } catch (e) {
        this.$message.error('诊断查询失败')
        this.issues = []
      } finally {
        this.loading = false
      }
    },

    /**
     * 显示改进建议弹窗
     * @param {Object} issue - 问题对象
     */
    showSuggestion(issue) {
      this.currentIssue = issue
      this.suggestionVisible = true
    },

    /**
     * 处理操作按钮点击
     * @param {Object} issue - 问题对象
     */
    handleAction(issue) {
      if (!issue.actionUrl) return
      const actionMap = {
        '/governance/standard-catalog': { path: 'standard-manage' },
        '/data-quality/issues': { path: 'quality-govern' },
        '/data-security/mask-policy': { path: 'security-policy', params: { activeTab: 'mask' } },
        '/catalog/table-meta': { path: 'meta-workspace' }
      }
      const target = actionMap[issue.actionUrl]
      if (target) {
        this.$emit('navigate', { path: target.path, params: target.params })
      }
    },

    /**
     * 获取严重程度标签颜色
     * @param {string} severity - 严重程度
     * @returns {string} 颜色名称
     */
    getSeverityColor(severity) {
      const map = { CRITICAL: 'red', HIGH: 'orange', MEDIUM: 'blue', LOW: 'default' }
      return map[severity] || 'default'
    },

    /**
     * 获取严重程度中文标签
     * @param {string} severity - 严重程度
     * @returns {string} 中文标签
     */
    getSeverityLabel(severity) {
      const map = { CRITICAL: '严重', HIGH: '高危', MEDIUM: '中危', LOW: '低危' }
      return map[severity] || severity || '未知'
    },

    /**
     * 获取健康度分数对应的颜色
     * @param {number} score - 健康度分数
     * @returns {string} 颜色值
     */
    getHealthColor(score) {
      if (score >= 80) return '#52c41a'
      if (score >= 60) return '#fa8c16'
      return '#cf1322'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.diagnose-page {
  padding: 0;

  .summary-card {
    margin-top: 16px;
  }

  .issues-card {
    .issue-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
  }

  .issue-card {
    .issue-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .issue-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .issue-type {
      font-size: 14px;
      font-weight: 600;
      color: #1a1a2e;
    }

    .issue-dimension {
      font-size: 12px;
      color: @text-color-muted;
    }

    .issue-desc {
      color: @text-color-secondary;
      font-size: 13px;
      margin-bottom: 10px;
      line-height: 1.6;
    }

    .issue-footer {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .issue-tag {
      font-size: 12px;
    }
  }
}
</style>
