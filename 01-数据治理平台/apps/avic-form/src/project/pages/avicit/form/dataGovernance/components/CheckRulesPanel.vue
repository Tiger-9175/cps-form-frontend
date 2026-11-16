<!--
  检查规则配置组件（V3.0.2 增强版）
  P0-1: 支持自定义 SQL 规则（CUSTOM_SQL）
  P0-2: CHECK_LOGIC_DESC 可编辑 + 写入库
  P1-1: 支持阈值规则（NULL_RATE / DUPLICATE_RATE / VALUE_RANGE / ROW_COUNT）
  P1-2: 规则名称/类型允许编辑
  P2:   规则模板机制（克隆功能）
  规则类型：缺少外键、孤立表、命名违规、类型不匹配、缺少索引、自定义SQL、空值率、重复率、值域检查、行数检查
--><template>
  <div class="check-rules-panel glass-effect">
    <div class="panel-header">
      <a-icon type="warning" class="panel-icon" />
      <span>检查规则配置</span>
    </div>

    <div class="config-content">
      <!-- 【S1】配置一致性健康度：暴露两类"静默失效"（声明了没规则 / 有规则没声明） -->
      <a-alert
        v-if="consistency && !consistency.healthy"
        type="warning"
        show-icon
        style="margin-bottom: 12px;"
      >
        <template slot="message">
          <span>配置一致性告警：<b>{{ (consistency.declaredNoRule || []).length + (consistency.enabledNoDeclared || []).length }}</b> 项检查不会生效</span>
        </template>
        <template slot="description">
          <div v-if="(consistency.declaredNoRule || []).length">
            <b>① 监控条目已声明，但规则表中无该类型（引擎取不到规则，永不执行）</b>
            <div v-for="d in consistency.declaredNoRule" :key="'nr-' + d.ruleType" style="margin-left: 12px;">
              {{ d.ruleType }} —— 被 {{ d.declaredItems }} 个条目声明
            </div>
          </div>
          <div v-if="(consistency.enabledNoDeclared || []).length" style="margin-top: 6px;">
            <b>② 规则已启用，但没有任何监控条目声明该检查项（按「没配就不查」也不会执行）</b>
            <div v-for="d in consistency.enabledNoDeclared" :key="'nd-' + d.ruleType" style="margin-left: 12px;">
              {{ d.ruleName || d.ruleType }}（{{ d.ruleType }}）
            </div>
          </div>
          <div style="margin-top: 6px; color: #8c8c8c;">
            原因：检查类型由规则表决定、作用对象由监控条目 CHECK_ITEMS 决定，两边不一致时系统会静默跳过。
          </div>
        </template>
      </a-alert>

      <!-- 顶部操作栏 -->
      <div class="toolbar">
        <a-space>
          <a-button type="primary" @click="showAddModal">
            <a-icon type="plus" />新增规则
          </a-button>
          <a-select
            v-model="statusFilter"
            style="width: 150px;"
            placeholder="按启用状态过滤"
            allow-clear
            @change="onFilterChange"
          >
            <a-select-option value="">全部状态</a-select-option>
            <a-select-option value="1">启用</a-select-option>
            <a-select-option value="0">禁用</a-select-option>
          </a-select>
          <a-select
            v-model="typeFilter"
            style="width: 150px;"
            placeholder="按规则类型过滤"
            allow-clear
            @change="onFilterChange"
          >
            <a-select-option value="">全部类型</a-select-option>
            <a-select-option value="MISSING_FK">缺少外键</a-select-option>
            <a-select-option value="ORPHAN_TABLE">孤立表</a-select-option>
            <a-select-option value="NAMING_CONVENTION">命名违规</a-select-option>
            <a-select-option value="TYPE_MISMATCH">类型不匹配</a-select-option>
            <a-select-option value="MISSING_INDEX">缺少索引</a-select-option>
            <a-select-option value="CUSTOM_SQL">自定义SQL</a-select-option>
            <a-select-option value="NULL_RATE">空值率</a-select-option>
            <a-select-option value="DUPLICATE_RATE">重复率</a-select-option>
            <a-select-option value="VALUE_RANGE">值域检查</a-select-option>
            <a-select-option value="ROW_COUNT">行数检查</a-select-option>
            <a-select-option value="FORMAT">格式检查</a-select-option>
            <a-select-option value="VOLUME_ANOMALY">量级突变</a-select-option>
            <a-select-option value="MISSING_PRIMARY_KEY">缺少主键</a-select-option>
            <a-select-option value="MISSING_COMMENT">缺少注释</a-select-option>
          </a-select>
          <a-button @click="loadRules">
            <a-icon type="reload" />刷新
          </a-button>
        </a-space>
        <span class="rule-count">共 {{ filteredAllList.length }} 条</span>
      </div>

      <!-- 规则配置列表 -->
      <vxe-table
        :data="pagedList"
        border
        stripe
        :row-config="{ isHover: true }"
        max-height="520"
        show-overflow="title"
      >
        <vxe-column field="ruleName" title="规则名称" min-width="140"></vxe-column>
        <vxe-column field="ruleType" title="规则类型" width="130">
          <template v-slot="{ row }">
            <a-tag :color="getRuleTypeTagColor(row.ruleType)">
              <a-icon :type="getRuleTypeIcon(row.ruleType)" style="margin-right: 2px;" />
              {{ getRuleTypeText(row.ruleType) }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="checkLogicDesc" title="检查逻辑" min-width="200" show-overflow="title">
          <template v-slot="{ row }">
            <span v-if="row.checkLogicDesc">{{ row.checkLogicDesc }}</span>
            <span v-else>{{ getDefaultCheckLogic(row.ruleType) }}</span>
          </template>
        </vxe-column>
        <vxe-column field="description" title="描述" min-width="140" show-overflow="title"></vxe-column>
        <vxe-column field="tablespaceFilter" title="限定表空间" width="130">
          <template v-slot="{ row }">
            <span v-if="row.tablespaceFilter">{{ row.tablespaceFilter }}</span>
            <span v-else style="color: #999;">全部</span>
          </template>
        </vxe-column>
        <vxe-column field="tableFilter" title="限定表" width="130">
          <template v-slot="{ row }">
            <span v-if="row.tableFilter">{{ row.tableFilter }}</span>
            <span v-else style="color: #999;">全部</span>
          </template>
        </vxe-column>
        <vxe-column field="columnPattern" title="字段模式" width="130">
          <template v-slot="{ row }">
            <span v-if="row.columnPattern">{{ row.columnPattern }}</span>
            <span v-else style="color: #999;">默认</span>
          </template>
        </vxe-column>
        <vxe-column field="severity" title="严重级别" width="100">
          <template v-slot="{ row }">
            <a-tag :color="getSeverityTagColor(row.severity)">
              {{ getSeverityText(row.severity) }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="enabled" title="启用状态" width="100">
          <template v-slot="{ row }">
            <a-switch
              :checked="row.enabled === 1"
              @change="handleToggleEnabled(row)"
              checkedChildren="启用"
              unCheckedChildren="禁用"
            />
          </template>
        </vxe-column>
        <vxe-column title="操作" width="240" fixed="right">
          <template v-slot="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="showEditModal(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-button size="small" type="link" @click="handleClone(row)">
                <a-icon type="copy" />复制
              </a-button>
              <a-button size="small" type="link" style="color: #ff4d4f;" @click="handleDelete(row.id)">
                <a-icon type="delete" />删除
              </a-button>
            </a-space>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器：所有统计报表统一显示分页器，避免数据量增长后页面无限拉伸 -->
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="filteredAllList.length"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
        style="margin-top: 16px; text-align: right;"
      />
    </div>

    <!-- 新增/编辑弹窗（V3.0.2：规则名称/类型允许编辑，检查逻辑可编辑，新增自定义SQL/阈值配置） -->
    <a-modal
      :visible="modalVisible"
      :title="modalTitle"
      @cancel="modalVisible = false"
      @ok="handleSave"
      :confirm-loading="saving"
      okText="保存"
      cancelText="取消"
      width="640px"
    >
      <a-form-model
        :model="formData"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-model-item label="规则名称">
          <a-input v-model="formData.ruleName" placeholder="输入规则名称" allow-clear />
        </a-form-model-item>
        <a-form-model-item label="规则类型">
          <a-select v-model="formData.ruleType" placeholder="选择规则类型" @change="onRuleTypeChange">
            <a-select-option value="MISSING_FK">缺少外键</a-select-option>
            <a-select-option value="ORPHAN_TABLE">孤立表</a-select-option>
            <a-select-option value="NAMING_CONVENTION">命名违规</a-select-option>
            <a-select-option value="TYPE_MISMATCH">类型不匹配</a-select-option>
            <a-select-option value="MISSING_INDEX">缺少索引</a-select-option>
            <a-select-option value="CUSTOM_SQL">自定义SQL</a-select-option>
            <a-select-option value="NULL_RATE">空值率</a-select-option>
            <a-select-option value="DUPLICATE_RATE">重复率</a-select-option>
            <a-select-option value="VALUE_RANGE">值域检查</a-select-option>
            <a-select-option value="ROW_COUNT">行数检查</a-select-option>
            <a-select-option value="FORMAT">格式检查</a-select-option>
            <a-select-option value="VOLUME_ANOMALY">量级突变</a-select-option>
            <a-select-option value="MISSING_PRIMARY_KEY">缺少主键</a-select-option>
            <a-select-option value="MISSING_COMMENT">缺少注释</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="检查逻辑">
          <a-textarea
            v-model="formData.checkLogicDesc"
            :placeholder="getDefaultCheckLogic(formData.ruleType) || '描述该规则的检查逻辑'"
            :auto-size="{ minRows: 2, maxRows: 4 }"
          />
        </a-form-model-item>
        <a-form-model-item label="描述">
          <a-input v-model="formData.description" placeholder="输入规则描述（可选）" allow-clear />
        </a-form-model-item>

        <!-- 自定义 SQL（仅 CUSTOM_SQL 类型显示） -->
        <a-form-model-item label="自定义SQL" v-if="formData.ruleType === 'CUSTOM_SQL'">
          <a-textarea
            v-model.trim="formData.customSql"
            placeholder="输入 SELECT 语句，返回的每一行视为一个违规项&#10;例如：SELECT TABLE_NAME, COLUMN_NAME FROM ALL_TAB_COLUMNS WHERE DATA_TYPE = 'LONG'"
            :auto-size="{ minRows: 4, maxRows: 8 }"
            style="font-family: monospace;"
          />
          <div style="color: #999; font-size: 12px; margin-top: 4px;">
            必须以 SELECT 开头；支持跨表查询；结果集中的每一行将被视为一个违规记录
          </div>
        </a-form-model-item>

        <!-- 阈值配置（仅阈值类型显示） -->
        <a-form-model-item v-if="isThresholdType(formData.ruleType)" label="阈值配置">
          <a-input-group compact style="width: 100%;">
            <a-input-number
              v-model="thresholdValue"
              :min="0"
              :max="100"
              :step="0.1"
              style="width: 40%;"
              placeholder="阈值"
            />
            <a-select v-model="thresholdUnit" style="width: 30%;" disabled>
              <a-select-option value="%">%</a-select-option>
            </a-select>
          </a-input-group>
          <div style="color: #999; font-size: 12px; margin-top: 4px;">
            {{ getThresholdHint(formData.ruleType) }}
          </div>
          <!-- VALUE_RANGE 特殊配置：数值范围 / 枚举值域 -->
          <div v-if="formData.ruleType === 'VALUE_RANGE'" style="margin-top: 8px;">
            <a-input-group compact>
              <a-input-number v-model="rangeMin" placeholder="最小值（可选）" style="width: 40%;" />
              <a-input style="width: 20%; text-align: center; background: #f5f5f5;" value="~" disabled />
              <a-input-number v-model="rangeMax" placeholder="最大值（可选）" style="width: 40%;" />
            </a-input-group>
            <a-input
              v-model.trim="rangeEnumText"
              placeholder="枚举值域（逗号分隔，如 1,0 或 kg,t,m）"
              style="margin-top: 8px;"
              allow-clear
            />
            <div style="color: #999; font-size: 12px; margin-top: 4px;">
              枚举与范围二选一，<b>枚举优先</b>；两者都留空时按字段绑定的数据标准（ENUM_VALUES / MIN-MAX）自动校验
            </div>
          </div>
          <!-- ROW_COUNT 特殊配置：行数阈值 -->
          <div v-if="formData.ruleType === 'ROW_COUNT'" style="margin-top: 8px;">
            <a-input-number v-model="rowCountThreshold" :min="0" :step="100000" placeholder="行数上限" style="width: 100%;"
              :formatter="value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')"
              :parser="value => value.replace(/,/g, '')"
            />
          </div>
          <!-- FORMAT 特殊配置：规则级正则 -->
          <div v-if="formData.ruleType === 'FORMAT'" style="margin-top: 8px;">
            <a-input v-model.trim="formatPattern" placeholder="规则级正则（可选），如 ^P[0-9]{3}$" allow-clear />
            <div style="color: #999; font-size: 12px; margin-top: 4px;">
              留空则按字段绑定的数据标准 REGEX_PATTERN 校验；上方阈值表示<b>不合格率上限</b>（0 = 只要有 1 行不符合格式即报告）
            </div>
          </div>
          <!-- VOLUME_ANOMALY 特殊配置：绝对增量门槛 -->
          <div v-if="formData.ruleType === 'VOLUME_ANOMALY'" style="margin-top: 8px;">
            <a-input-number v-model="volumeMinDelta" :min="0" :step="100" placeholder="绝对增量门槛（行）" style="width: 100%;" />
            <div style="color: #999; font-size: 12px; margin-top: 4px;">
              依据 TABLE_GROWTH_SNAPSHOT 最近两次快照比较；<b>变化率与绝对增量同时满足</b>才告警，上方阈值表示变化率上限（%）
            </div>
          </div>
        </a-form-model-item>

        <!-- 【S1】「限定表空间」表单项隐藏：实测 11 条规则该字段全为空、从未生效
             （实际生效的只有下方「限定表」TABLE_FILTER）。列保留以兼容历史数据，后端逻辑不动。 -->
        <a-form-model-item v-if="false" label="限定表空间">
          <a-input v-model="formData.tablespaceFilter" placeholder="逗号分隔，空=全部（可选）" allow-clear />
        </a-form-model-item>
        <a-form-model-item label="限定表">
          <a-input v-model="formData.tableFilter" placeholder="逗号分隔，空=全部（可选）" allow-clear />
        </a-form-model-item>
        <a-form-model-item label="字段模式" v-if="!isSqlOnlyType(formData.ruleType)">
          <a-input v-model="formData.columnPattern" placeholder="字段名匹配正则（如 _ID$），空=默认（可选）" allow-clear />
        </a-form-model-item>
        <a-form-model-item label="严重级别">
          <a-select v-model="formData.severity" placeholder="选择严重级别">
            <a-select-option value="HIGH">高</a-select-option>
            <a-select-option value="MEDIUM">中</a-select-option>
            <a-select-option value="LOW">低</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="启用状态" v-if="!isEdit">
          <a-switch
            :checked="formData.enabled === 1"
            @change="formData.enabled = formData.enabled === 1 ? 0 : 1"
            checkedChildren="启用"
            unCheckedChildren="禁用"
          />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import qualityService from '../data/qualityService'
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import { sourceCheckRules } from '@projectPages/avicit/form/dataGovernance/mock/data'
import { getRuleTypeVisual, getSeverityVisual, getDefaultCheckLogic as getDefaultCheckLogicFromMap } from '../utils/status-visual'

/**
 * 阈值规则类型列表
 * A5 扩展：FORMAT（格式检查）、VOLUME_ANOMALY（量级突变）也使用阈值配置面板
 */
const THRESHOLD_TYPES = ['NULL_RATE', 'DUPLICATE_RATE', 'VALUE_RANGE', 'ROW_COUNT', 'FORMAT', 'VOLUME_ANOMALY']

/**
 * 纯 SQL 类型（不需要表空间/表/字段过滤器）
 */
const SQL_ONLY_TYPES = ['CUSTOM_SQL']

export default {
  name: 'CheckRulesPanel',
  data() {
    return {
      ruleList: [],
      loading: false,
      saving: false,
      modalVisible: false,
      isEdit: false,
      isClone: false,
      cloneSourceId: null,
      modalTitle: '新增规则',
      statusFilter: '',
      typeFilter: '',
      // 【S1】配置一致性校验结果（两个差集），驱动顶部健康度提示条
      consistency: null,
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      thresholdValue: 10,
      thresholdUnit: '%',
      rangeMin: null,
      rangeMax: null,
      rowCountThreshold: 10000000,
      // A5 新增：FORMAT 规则级正则（留空则按字段绑定的数据标准 REGEX_PATTERN 校验）
      formatPattern: '',
      // A5 新增：VALUE_RANGE 枚举值域（逗号分隔；与 min/max 二选一，枚举优先）
      rangeEnumText: '',
      // A5 新增：VOLUME_ANOMALY 绝对增量门槛（行），避免小表正常波动被误判
      volumeMinDelta: 100,
      formData: this.getEmptyForm()
    }
  },
  /**
   * 计算属性：过滤+分页后的规则列表
   */
  computed: {
    /**
     * 经筛选后的完整列表（未分页）
     */
    filteredAllList() {
      let list = [...this.ruleList]
      if (this.statusFilter === '1') {
        list = list.filter(r => r.enabled === 1)
      } else if (this.statusFilter === '0') {
        list = list.filter(r => r.enabled === 0)
      }
      if (this.typeFilter) {
        list = list.filter(r => r.ruleType === this.typeFilter)
      }
      return list.sort((a, b) => b.id - a.id)
    },
    /**
     * 过滤后的规则列表（兼容旧代码，返回完整过滤结果）
     */
    filteredList() {
      return this.filteredAllList
    },
    /**
     * 当前页展示的规则列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredAllList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadRules()
    this.loadConsistency()
  },
  methods: {
    /**
     * 【S1】加载配置一致性校验结果（两个差集）。
     *
     * <p>暴露两类"静默失效"：条目声明了却无规则、规则启用了却无任何条目声明。
     * 加载失败不打断主功能（仅置空，不弹错）。</p>
     */
    loadConsistency() {
      if (USE_MOCK_DATA) {
        this.consistency = null
        return
      }
      qualityService.getRulesConsistency()
        .then(res => {
          this.consistency = (res && res.data) ? res.data : res
        })
        .catch(() => {
          this.consistency = null
        })
    },

    /**
     * 获取空的表单数据对象
     * @returns {Object} 包含所有规则字段的空表单对象
     */
    getEmptyForm() {
      return {
        id: null,
        ruleName: '',
        ruleType: '',
        description: '',
        checkLogicDesc: '',
        tablespaceFilter: '',
        tableFilter: '',
        columnPattern: '',
        severity: 'MEDIUM',
        enabled: 1,
        customSql: '',
        thresholdConfig: ''
      }
    },

    /**
     * 加载规则列表
     * Mock 模式：直接从 mock 数据源加载（刷新按钮可用）
     * 生产模式：调用后端接口
     */
    async loadRules() {
      this.loading = true
      try {
        if (USE_MOCK_DATA) {
          // Mock 模式：直接从 mock 数据源加载（支持刷新按钮重新加载）
          this.ruleList = [...sourceCheckRules]
          this.$message.success('已刷新 ' + this.ruleList.length + ' 条规则')
          return
        }
        // 生产模式：调用后端接口
        this.ruleList = await qualityService.getRules()
      } catch {
        this.$message.error('加载规则列表失败')
      } finally {
        this.loading = false
      }
    },

    /**
     * 打开新增规则弹窗
     */
    showAddModal() {
      this.isEdit = false
      this.isClone = false
      this.modalTitle = '新增规则'
      this.formData = this.getEmptyForm()
      this.resetThresholdState()
      this.modalVisible = true
    },

    /**
     * 打开编辑规则弹窗（P1-2: 允许编辑名称和类型）
     * @param {Object} record - 要编辑的规则记录对象
     */
    showEditModal(record) {
      this.isEdit = true
      this.isClone = false
      this.modalTitle = '编辑规则'
      this.formData = { ...this.getEmptyForm(), ...record }
      this.parseThresholdConfigForEdit(record)
      this.modalVisible = true
    },

    /**
     * 复制规则（P2: 规则模板机制）
     * @param {Object} record - 要复制的规则记录对象
     */
    handleClone(record) {
      this.isEdit = false
      this.isClone = true
      this.cloneSourceId = record.id
      this.modalTitle = '复制规则'
      this.formData = {
        ...this.getEmptyForm(),
        ...record,
        id: null,
        ruleName: (record.ruleName || '') + ' (副本)',
        enabled: 1
      }
      this.parseThresholdConfigForEdit(record)
      this.modalVisible = true
    },

    /**
     * 解析已有的 thresholdConfig 回填到阈值编辑组件
     * P2-3 修复：原实现把 config.threshold 同时赋给 thresholdValue 和 rowCountThreshold，
     * 导致编辑 ROW_COUNT 规则时回填到百分比阈值、编辑 NULL_RATE/DUPLICATE_RATE 时回填到行数阈值。
     * 现按规则类型分别回填：
     *   - NULL_RATE / DUPLICATE_RATE → thresholdValue（百分比阈值）
     *   - ROW_COUNT                  → rowCountThreshold（行数阈值）
     *   - VALUE_RANGE                → rangeMin / rangeMax（从 config.min / config.max 读取）
     * @param {Object} record - 规则记录
     */
    parseThresholdConfigForEdit(record) {
      this.resetThresholdState()
      if (!record.thresholdConfig) return
      try {
        const config = JSON.parse(record.thresholdConfig)
        const ruleType = record.ruleType
        if (ruleType === 'VALUE_RANGE') {
          if (config.min != null) this.rangeMin = config.min
          if (config.max != null) this.rangeMax = config.max
          // A5：枚举值域回显
          if (Array.isArray(config.enum)) this.rangeEnumText = config.enum.join(',')
          if (config.threshold != null) this.thresholdValue = config.threshold
        } else if (ruleType === 'ROW_COUNT') {
          if (config.threshold != null) {
            this.rowCountThreshold = config.threshold
          }
        } else if (ruleType === 'FORMAT') {
          // A5：规则级正则（留空表示按数据标准校验）
          if (config.pattern) this.formatPattern = config.pattern
          if (config.threshold != null) this.thresholdValue = config.threshold
        } else if (ruleType === 'VOLUME_ANOMALY') {
          // A5：变化率阈值 + 绝对增量门槛
          if (config.threshold != null) this.thresholdValue = config.threshold
          if (config.minDelta != null) this.volumeMinDelta = config.minDelta
        } else {
          // NULL_RATE / DUPLICATE_RATE 或其它阈值类型 → 百分比阈值
          if (config.threshold != null) {
            this.thresholdValue = config.threshold
          }
        }
      } catch (e) {
        // ignore parse error
      }
    },

    /**
     * 重置阈值编辑状态
     */
    resetThresholdState() {
      this.thresholdValue = 10
      this.thresholdUnit = '%'
      this.rangeMin = null
      this.rangeMax = null
      this.rowCountThreshold = 10000000
      // A5 新增字段一并重置
      this.formatPattern = ''
      this.rangeEnumText = ''
      this.volumeMinDelta = 100
    },

    /**
     * 规则类型变更时，重置关联字段
     * @param {string} newType - 新的规则类型
     */
    onRuleTypeChange(newType) {
      // 切换类型时自动填充检查逻辑描述
      const defaultLogic = getDefaultCheckLogicFromMap(newType)
      if (defaultLogic && !this.formData.checkLogicDesc) {
        this.formData.checkLogicDesc = defaultLogic
      }
      // 重置阈值状态
      this.resetThresholdState()
      // A5：按规则类型给出更贴合语义的默认阈值
      if (newType === 'FORMAT') {
        this.thresholdValue = 0      // 不合格率上限 0%：只要有 1 行不符合格式即报告
      } else if (newType === 'VOLUME_ANOMALY') {
        this.thresholdValue = 50     // 行数变化率上限 50%
        this.volumeMinDelta = 100    // 绝对增量门槛 100 行
      }
      // 非 SQL 类型清空 customSql
      if (!SQL_ONLY_TYPES.includes(newType)) {
        this.formData.customSql = ''
      }
    },

    /**
     * 判断是否为阈值类型
     * @param {string} ruleType - 规则类型
     * @returns {boolean}
     */
    isThresholdType(ruleType) {
      return THRESHOLD_TYPES.includes(ruleType || this.formData.ruleType)
    },

    /**
     * 判断是否为纯 SQL 类型（隐藏表空间/表/字段过滤器）
     * @param {string} ruleType - 规则类型
     * @returns {boolean}
     */
    isSqlOnlyType(ruleType) {
      return SQL_ONLY_TYPES.includes(ruleType || this.formData.ruleType)
    },

    /**
     * 获取阈值配置的提示文本
     * @param {string} ruleType - 规则类型
     * @returns {string}
     */
    getThresholdHint(ruleType) {
      const hints = {
        NULL_RATE: '当字段空值率超过设定百分比时报告',
        DUPLICATE_RATE: '当字段重复值占比超过设定百分比时报告',
        VALUE_RANGE: '枚举值域优先于数值范围；两者都留空则按字段绑定的数据标准校验',
        ROW_COUNT: '当表的行数超过设定值时报告（建议万级别数据设置千万行阈值）',
        FORMAT: '阈值表示不合格率上限（0 = 只要有 1 行不符合格式即报告）；正则留空则按数据标准校验',
        VOLUME_ANOMALY: '阈值表示行数变化率上限（%），需与下方绝对增量门槛同时满足才告警'
      }
      return hints[ruleType] || ''
    },

    /**
     * 构建阈值配置 JSON
     * @returns {string} JSON 字符串
     */
    buildThresholdConfig() {
      const ruleType = this.formData.ruleType
      if (ruleType === 'VALUE_RANGE') {
        const config = {}
        if (this.rangeMin != null && this.rangeMin !== '') config.min = Number(this.rangeMin)
        if (this.rangeMax != null && this.rangeMax !== '') config.max = Number(this.rangeMax)
        // A5：枚举值域（与范围二选一，服务端枚举优先）
        const enums = (this.rangeEnumText || '')
          .split(/[,，\n]/)
          .map(v => v.trim())
          .filter(v => v !== '')
        if (enums.length > 0) config.enum = enums
        config.threshold = this.thresholdValue
        return JSON.stringify(config)
      }
      if (ruleType === 'ROW_COUNT') {
        return JSON.stringify({ threshold: this.rowCountThreshold })
      }
      if (ruleType === 'FORMAT') {
        // A5：pattern 可选——留空则按字段绑定数据标准的 REGEX_PATTERN 校验
        const config = {}
        if (this.formatPattern) config.pattern = this.formatPattern
        config.threshold = this.thresholdValue
        return JSON.stringify(config)
      }
      if (ruleType === 'VOLUME_ANOMALY') {
        // A5：变化率阈值 + 绝对增量门槛（双门槛，避免小表正常波动误判）
        return JSON.stringify({ threshold: this.thresholdValue, minDelta: this.volumeMinDelta })
      }
      // NULL_RATE / DUPLICATE_RATE
      return JSON.stringify({ threshold: this.thresholdValue })
    },

    /**
     * 生成下一个规则 ID（Mock 模式本地生成）
     * @returns {number}
     */
    nextId() {
      if (this.ruleList.length === 0) return 1
      return Math.max(...this.ruleList.map(r => r.id || 0)) + 1
    },

    /**
     * 保存规则（新增或更新）
     * Mock 模式：直接更新本地 ruleList
     * 生产模式：调用后端接口
     * @returns {Promise<void>}
     */
    async handleSave() {
      if (!this.formData.ruleName) {
        this.$message.warning('请输入规则名称')
        return
      }
      if (!this.formData.ruleType) {
        this.$message.warning('请选择规则类型')
        return
      }
      // 自定义 SQL 类型校验
      if (this.formData.ruleType === 'CUSTOM_SQL') {
        if (!this.formData.customSql || !this.formData.customSql.trim()) {
          this.$message.warning('请输入自定义 SQL 语句')
          return
        }
        const sql = this.formData.customSql.trim().toUpperCase()
        if (!sql.startsWith('SELECT')) {
          this.$message.warning('SQL 必须以 SELECT 开头')
          return
        }
      }

      // 构建阈值配置
      if (THRESHOLD_TYPES.includes(this.formData.ruleType)) {
        this.formData.thresholdConfig = this.buildThresholdConfig()
      }

      this.saving = true
      try {
        // Mock 模式：直接更新本地 ruleList
        if (USE_MOCK_DATA) {
          if (this.isEdit) {
            // 编辑模式：找到对应记录并更新
            const idx = this.ruleList.findIndex(r => r.id === this.formData.id)
            if (idx >= 0) {
              this.ruleList.splice(idx, 1, { ...this.formData })
            }
            this.$message.success('更新成功')
          } else {
            // 新增/克隆模式：生成新 ID 并追加
            const newRule = { ...this.formData, id: this.nextId() }
            this.ruleList.push(newRule)
            this.$message.success(this.isClone ? '复制成功' : '新增成功')
          }
          this.modalVisible = false
          return
        }

        // 生产模式：调用后端接口
        if (this.isEdit) {
          const res = await qualityService.updateRule(this.formData.id, this.formData)
          if (!res.success) {
            this.$message.error(res.message || '更新失败')
            return
          }
          this.$message.success('更新成功')
        } else if (this.isClone) {
          // 克隆模式：提交完整表单作为新规则（P2: 模板机制）
          const formForCreate = { ...this.formData }
          delete formForCreate.id  // 确保作为新规则创建
          const res = await qualityService.addRule(formForCreate)
          if (!res.success) {
            this.$message.error(res.message || '复制失败')
            return
          }
          this.$message.success('复制成功')
        } else {
          const res = await qualityService.addRule(this.formData)
          if (!res.success) {
            this.$message.error(res.message || '新增失败')
            return
          }
          this.$message.success('新增成功')
        }
        this.modalVisible = false
        await this.loadRules()
      } catch {
        this.$message.error('保存失败')
      } finally {
        this.saving = false
      }
    },

    /**
     * 删除规则
     * Mock 模式：直接从本地 ruleList 删除
     * @param {number} id - 要删除的规则ID
     */
    handleDelete(id) {
      this.$confirm({
        title: '确认删除',
        content: '确定要删除该规则吗？删除后不可恢复。',
        okType: 'danger',
        okText: '确认删除',
        cancelText: '取消',
        onOk: async () => {
          // Mock 模式：直接从本地删除
          if (USE_MOCK_DATA) {
            const idx = this.ruleList.findIndex(r => r.id === id)
            if (idx >= 0) {
              this.ruleList.splice(idx, 1)
            }
            this.$message.success('删除成功')
            return
          }
          // 生产模式：调用后端接口
          try {
            const res = await qualityService.deleteRule(id)
            if (!res.success) {
              this.$message.error(res.message || '删除失败')
              return
            }
            this.$message.success('删除成功')
            await this.loadRules()
          } catch {
            this.$message.error('删除失败')
          }
        }
      })
    },

    /**
     * 切换规则启用/禁用状态
     * Mock 模式：直接更新本地 ruleList
     * @param {Object} rule - 规则对象
     */
    async handleToggleEnabled(rule) {
      const newEnabled = rule.enabled === 1 ? 0 : 1
      // Mock 模式：直接更新本地状态
      if (USE_MOCK_DATA) {
        rule.enabled = newEnabled
        this.$message.success(newEnabled === 1 ? '已启用' : '已禁用')
        return
      }
      // 生产模式：调用后端接口
      try {
        const res = await qualityService.toggleRule(rule.id, { enabled: newEnabled })
        if (!res.success) {
          this.$message.error(res.message || '切换失败')
          return
        }
        this.$message.success(newEnabled === 1 ? '已启用' : '已禁用')
        await this.loadRules()
      } catch {
        this.$message.error('切换失败')
      }
    },

    /**
     * 分页页码变化
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /**
     * 筛选条件变化时重置页码到第1页
     */
    onFilterChange() {
      this.pageNum = 1
    },

    /**
     * 获取规则类型的标签颜色
     * @param {string} ruleType - 规则类型
     * @returns {string} 标签颜色
     */
    getRuleTypeTagColor(ruleType) {
      return getRuleTypeVisual(ruleType).tagColor
    },
    /**
     * 获取规则类型的显示文本
     * @param {string} ruleType - 规则类型
     * @returns {string} 规则类型中文文本
     */
    getRuleTypeText(ruleType) {
      return getRuleTypeVisual(ruleType).text
    },
    /**
     * 获取规则类型的图标
     * @param {string} ruleType - 规则类型
     * @returns {string} 图标名称
     */
    getRuleTypeIcon(ruleType) {
      return getRuleTypeVisual(ruleType).icon
    },
    /**
     * 获取严重级别的标签颜色
     * @param {string} severity - 严重级别（HIGH/MEDIUM/LOW）
     * @returns {string} 标签颜色
     */
    getSeverityTagColor(severity) {
      return getSeverityVisual(severity).tagColor
    },
    /**
     * 获取严重级别的显示文本
     * @param {string} severity - 严重级别（HIGH/MEDIUM/LOW）
     * @returns {string} 严重级别中文文本
     */
    getSeverityText(severity) {
      return getSeverityVisual(severity).text
    },
    /**
     * 获取规则类型的默认检查逻辑描述
     * @param {string} ruleType - 规则类型
     * @returns {string} 默认检查逻辑描述文本
     */
    getDefaultCheckLogic(ruleType) {
      return getDefaultCheckLogicFromMap(ruleType)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.check-rules-panel {
  border: 1px solid @warning-color;
  border-radius: @card-radius;
  background: rgba(250, 173, 20, 0.02);
  margin-bottom: @space-md;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: @space-sm;
  padding: @space-sm @space-lg;
  border-bottom: 1px solid rgba(250, 173, 20, 0.2);
  font-weight: @font-weight-semibold;
  font-size: @font-size-h2;
  background: rgba(250, 173, 20, 0.05);
  color: @text-color;
}
.panel-icon {
  color: @warning-color;
  font-size: 18px;
}
.config-content {
  padding: @space-lg;
}
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: @space-lg;
  padding: @space-md @space-lg;
  background: @bg-color-light;
  border-radius: @card-radius;
  border: 1px solid @border-color;
}
.rule-count {
  font-size: @font-size-body;
  color: @text-color-muted;
  font-weight: @font-weight-semibold;
}

/* vxe-table 表头样式（设计令牌）—— ::v-deep 穿透 scoped 作用域 */
.check-rules-panel ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.check-rules-panel ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}
</style>
