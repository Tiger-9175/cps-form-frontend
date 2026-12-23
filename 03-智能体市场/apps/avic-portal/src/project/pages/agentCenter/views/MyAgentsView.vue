<template>
  <div class="my-agents-container agent-workspace">
    <!-- 头部 -->
    <div class="page-header">
      <div class="header-left workspace-heading">
        <h2>我的智能体</h2>
        <p class="subtitle">管理应用配置、发布状态和标签。</p>
      </div>
      <div class="header-actions">
        <a-button icon="bar-chart" @click="openUsage">用量看板</a-button>
        <a-button icon="tags" @click="openTagManage">标签维护</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">新建智能体</a-button>
      </div>
    </div>

    <!-- 状态筛选 + 表格视图设置 -->
    <div class="filter-bar workspace-toolbar">
      <a-radio-group :value="statusFilter" button-style="solid" @change="onStatusChange">
        <a-radio-button value="">全部</a-radio-button>
        <a-radio-button value="PUBLISHED">已发布</a-radio-button>
        <a-radio-button value="OFFLINE">已下架</a-radio-button>
        <a-radio-button value="DRAFT">草稿</a-radio-button>
      </a-radio-group>

      <div class="filter-right">
        <a-popover v-model="colSettingVisible" trigger="click" placement="bottomRight" title="显示列">
          <template slot="content">
            <div class="col-setting">
              <a-checkbox-group :value="colKeys" @change="onColChange">
                <div class="col-setting-item" v-for="c in columns" :key="c.key">
                  <a-checkbox :value="c.key">{{ c.title }}</a-checkbox>
                </div>
              </a-checkbox-group>
              <div class="col-setting-foot">
                <a @click="resetCols">恢复默认</a>
              </div>
            </div>
          </template>
          <a-button icon="setting">列设置</a-button>
        </a-popover>
        <a-radio-group :value="rowDensity" button-style="solid" size="small" @change="onDensityChange">
          <a-radio-button value="loose">宽松</a-radio-button>
          <a-radio-button value="compact">紧凑</a-radio-button>
        </a-radio-group>
      </div>
    </div>

    <!-- 列表 -->
    <a-spin :spinning="loading">
      <a-table
        :class="['agents-table', rowDensity === 'compact' ? 'density-compact' : 'density-loose']"
        :columns="visibleColumns"
        :data-source="agents"
        :row-key="r => r.id"
        :pagination="pagination"
        :loading="loading"
        :scroll="{ x: 1730 }"
        size="middle"
        @change="onTableChange"
      >
        <template slot="agent" slot-scope="text, record">
          <div class="agent-cell">
            <div class="agent-avatar" :style="{ background: avatarGradient(record.agentName) }">{{ (record.agentName || 'A').charAt(0) }}</div>
            <div>
              <div class="agent-name">{{ record.agentName }}</div>
              <div class="agent-code">
                <span v-if="record.accessMode === 'MARKET_TOOL'" class="listing-type">超市应用</span>
                <span v-if="record.agentCode">{{ record.agentCode }}</span>
              </div>
            </div>
          </div>
        </template>
        <template slot="status" slot-scope="text, record">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template slot="agentUrl" slot-scope="text, record">
          <a-tooltip :title="record.agentUrl" v-if="record.agentUrl">
            <a class="url-cell" @click="openUrl(record)">{{ shortenUrl(record.agentUrl) }}</a>
          </a-tooltip>
          <span v-else class="muted">-</span>
        </template>
        <template slot="rating" slot-scope="text, record">
          <span v-if="record.rating > 0" class="rating-cell"><a-icon type="star" theme="filled" /> {{ Number(record.rating).toFixed(1) }}</span>
          <span v-else class="muted">-</span>
        </template>
        <template slot="updateTime" slot-scope="text, record">{{ formatDate(record.updateTime) }}</template>
        <template slot="action" slot-scope="text, record">
          <a @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a v-if="record.status !== 'PUBLISHED'" @click="handlePublish(record)">发布</a>
          <a v-if="record.status === 'PUBLISHED'" @click="handleOffline(record)">下架</a>
          <a-divider type="vertical" />
          <a class="danger" @click="handleDelete(record)">删除</a>
        </template>
      </a-table>
    </a-spin>

    <!-- 新建 / 编辑抽屉 -->
    <a-drawer
      :visible="formVisible"
      :title="editingId ? '编辑智能体' : '新建智能体'"
      width="620"
      :mask-closable="false"
      wrapClassName="agent-form-drawer"
      @close="formVisible = false"
    >
      <div class="register-tip" v-if="!editingId && form.accessMode === 'EMBED_CHAT'">
        <a-icon type="info-circle" style="color:#8b5cf6" />
        填写智能体访问地址（如 Dify 分享链接 <code>http://localhost/workflow/xxx</code>），并绑定该 Dify 应用的 API Key（<code>app-xxx</code>），这样用户在市场里可直接在平台内对话。
      </div>
      <a-form layout="vertical" class="form-body" :class="{ 'is-market-form': form.accessMode === 'MARKET_TOOL' }">
        <div class="form-section-title">基础信息</div>
        <a-form-item label="智能体名称" required :validate-status="errors.agentName ? 'error' : ''" :help="errors.agentName">
          <a-input v-model="form.agentName" placeholder="如：NL2SQL 数据查询助手" />
        </a-form-item>
        <a-form-item label="排序" :validate-status="errors.sortNo ? 'error' : ''" :help="errors.sortNo">
          <a-input-number v-model="form.sortNo" :min="0" :max="999999999" :precision="0"
            placeholder="如 10" style="width: 100%" />
          <div class="form-tip">首页和智能体市场按数字从小到大展示，留空排在最后。同号按智能体 ID 排序。</div>
        </a-form-item>
        <a-form-item label="分类">
          <a-select v-model="form.category" placeholder="请选择分类" allow-clear>
            <a-select-option v-for="t in tagList" :key="t.id" :value="t.tagName">{{ t.tagName }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model="form.description" :rows="3" placeholder="一句话介绍这个智能体能做什么" />
        </a-form-item>

        <div class="form-section-title">访问配置</div>
        <a-form-item label="应用模式">
          <!-- 超市应用和普通智能体使用不同的启动服务，已有记录不可跨目录转换。 -->
          <a-radio-group
            v-model="form.accessMode"
            button-style="solid"
            :disabled="editingId && form.accessMode === 'MARKET_TOOL'"
          >
            <a-radio-button value="EXTERNAL_BROWSER">系统浏览器打开</a-radio-button>
            <a-radio-button value="NEW_TAB">当前浏览器新页签</a-radio-button>
            <a-radio-button value="PORTAL_TAB">门户页卡</a-radio-button>
            <a-radio-button value="EMBED_CHAT">平台内对话</a-radio-button>
            <a-radio-button
              value="MARKET_TOOL"
              :disabled="!!editingId && form.accessMode !== 'MARKET_TOOL'"
            >
              超市应用
            </a-radio-button>
          </a-radio-group>
          <div class="form-tip">
            <template v-if="form.accessMode === 'EXTERNAL_BROWSER'">
              点击使用时在系统默认浏览器中弹出独立窗口（无法指定 IE 或 Chrome，由操作系统默认浏览器决定）。
            </template>
            <template v-else-if="form.accessMode === 'NEW_TAB'">
              点击使用时在当前浏览器打开新页签。
            </template>
            <template v-else-if="form.accessMode === 'PORTAL_TAB'">
              使用 CPS 已配置的菜单路径跳转，例如 /caidan。无需填写域名或端口。
            </template>
            <template v-else-if="form.accessMode === 'MARKET_TOOL'">
              发布后通过 CPS 启动。可直达应用，也可使用已登记的 CPS 免密客户端。
            </template>
            <template v-else>
              在平台内以对话窗体使用，需要绑定 Dify 应用密钥。
            </template>
          </div>
        </a-form-item>

        <template v-if="form.accessMode !== 'EMBED_CHAT'">
          <a-form-item
            :label="isPortalTab ? '门户菜单路径' : '智能体访问地址'"
            :required="form.accessMode === 'MARKET_TOOL' || isPortalTab"
            :validate-status="errors.agentUrl ? 'error' : ''"
            :help="errors.agentUrl"
          >
            <a-input v-model="form.agentUrl" :placeholder="isPortalTab ? '如 /caidan' : '如 https://example.com/workflow/xxx'" />
            <div class="form-tip">
              <a v-if="form.agentUrl" @click="openUrl(form)">{{ isPortalTab ? '在门户内预览' : '在新窗口预览' }}</a>
              <span v-else-if="form.accessMode === 'MARKET_TOOL'">填写应用入口，免密不可用时可通过此地址登录。</span>
              <span v-else-if="isPortalTab">填写以 / 开头的菜单路径，可带查询参数。</span>
              <span v-else>可留空；填写后能预览该地址是否可访问</span>
            </div>
          </a-form-item>
        </template>

        <market-tool-fields
          v-if="form.accessMode === 'MARKET_TOOL'"
          v-model="form.marketSettings"
          :login-mode="form.marketLoginMode"
          :client-id="form.marketClientId"
          :client-error="errors.marketClientId"
          :models="marketModels"
          :loading="marketSettingsLoading"
          :error="marketSettingsError"
          @login-mode="form.marketLoginMode = $event"
          @client-id="form.marketClientId = $event"
          @reload="loadMarketSettings"
        />

        <template v-if="form.accessMode === 'EMBED_CHAT'">
          <a-form-item
            label="Dify 应用密钥"
            :validate-status="errors.difyAppKey ? 'error' : ''"
            :help="errors.difyAppKey"
          >
            <a-input-password
              v-model="form.difyAppKey"
              :placeholder="editingId ? '留空表示不修改；如需更换请输入完整 app-xxx 密钥' : 'Dify 应用 API Key，如 app-xxxxxxxx（可留空）'"
              autocomplete="new-password"
            />
            <div class="form-tip">
              <template v-if="editingId">
                已绑定的密钥只显示脱敏值，留空即保持不变；填写则覆盖为新密钥。
              </template>
              <template v-else>
                可留空；未绑定密钥时，用户在平台内点开将无法对话（会给出明确提示）。
              </template>
            </div>
          </a-form-item>
          <a-form-item label="Dify 服务地址" :validate-status="errors.difyBaseUrl ? 'error' : ''" :help="errors.difyBaseUrl">
            <a-input v-model="form.difyBaseUrl" placeholder="如 http://168.168.2.62/v1（留空使用全局配置）" />
            <div class="form-tip">不带协议时会自动补 http://，尾部斜杠会被自动去掉。</div>
          </a-form-item>
          <a-form-item label="允许上传附件">
            <a-switch v-model="form.allowAttachment" />
            <span class="form-switch-text">开启后，用户在平台内对话时可附带文件</span>
            <div class="form-tip">
              部分 Dify 工作流以附件作为输入（如上传文档后解析、总结），需按该应用的编排人工开启；
              关闭时对话界面不显示上传入口，后端也会拒绝附件请求。
            </div>
          </a-form-item>
        </template>

        <div class="form-section-title">高级设置（可选）</div>
        <a-form-item label="系统提示词">
          <a-textarea v-model="form.systemPrompt" :rows="3" placeholder="覆盖 Dify 应用的系统提示词（留空使用 Dify 应用自身配置）" />
        </a-form-item>
        <a-form-item label="能力标签">
          <a-select v-model="form.capabilities" mode="tags" placeholder="输入能力标签后回车，如：NL2SQL、数据血缘" :token-separators="[',', '，']" />
        </a-form-item>
      </a-form>
      <div class="drawer-footer">
        <a-button @click="formVisible = false">取消</a-button>
        <a-button type="primary" :loading="submitting" :disabled="form.accessMode === 'MARKET_TOOL' && !marketSettingsReady" @click="handleSubmit">
          {{ editingId ? '保存' : (form.accessMode === 'MARKET_TOOL' ? '保存草稿' : '注册并发布') }}
        </a-button>
      </div>
    </a-drawer>

    <!-- 标签维护弹窗（精致卡片网格，固定宽度居中） -->
    <a-modal
      :visible="tagVisible"
      title="标签维护"
      width="560"
      centered
      :mask-closable="false"
      :footer="null"
      wrapClassName="tag-manage-modal"
      @cancel="tagVisible = false"
    >
      <div class="tag-manage">
        <div class="tag-manage-toolbar">
          <a-input-group compact class="tag-add-group">
            <a-input v-model="tagNameInput" placeholder="输入新标签名称" style="width: calc(100% - 76px)" @pressEnter="handleAddTag" />
            <a-button type="primary" icon="plus" :loading="tagSubmitting" @click="handleAddTag">添加</a-button>
          </a-input-group>
          <a-input-search v-model="tagFilter" placeholder="搜索标签" allow-clear style="width: 160px" />
        </div>
        <div class="tag-manage-countbar">
          <span>共 <b>{{ tagList.length }}</b> 个标签</span>
          <span class="tag-manage-hint">点击卡片右侧图标可删除</span>
        </div>
        <a-spin :spinning="tagLoading">
          <div class="tag-manage-grid" v-if="filteredTags.length">
            <div class="tag-manage-card" v-for="t in filteredTags" :key="t.id">
              <template v-if="editingTagId === t.id">
                <div class="tag-manage-edit">
                  <a-input v-model="editingTagName" size="small" placeholder="标签名称" @pressEnter="saveTag(t)" />
                  <a-button size="small" type="primary" :loading="tagSubmitting" @click="saveTag(t)">保存</a-button>
                  <a-button size="small" @click="cancelEditTag">取消</a-button>
                </div>
              </template>
              <template v-else>
                <div class="tag-manage-name">
                  <a-icon type="tag" class="tag-manage-ic" />
                  <span :title="t.tagName">{{ t.tagName }}</span>
                </div>
                <div class="tag-manage-right">
                  <span class="tag-manage-used" :class="{ used: t.agentCount > 0 }" :title="(t.agentCount || 0) + ' 个智能体使用该标签'">{{ t.agentCount || 0 }}</span>
                  <a class="tag-manage-act" title="上移" @click="moveTag(t, -1)"><a-icon type="arrow-up" /></a>
                  <a class="tag-manage-act" title="下移" @click="moveTag(t, 1)"><a-icon type="arrow-down" /></a>
                  <a class="tag-manage-act" title="重命名" @click="startEditTag(t)"><a-icon type="edit" /></a>
                  <a-popconfirm
                    :title="t.agentCount > 0 ? '该标签正被 ' + t.agentCount + ' 个智能体使用，删除后其分类文本不受影响，确认删除？' : '确认删除该标签？'"
                    ok-text="删除"
                    cancel-text="取消"
                    @confirm="handleDeleteTag(t)"
                  >
                    <a class="tag-manage-del" title="删除"><a-icon type="delete" /></a>
                  </a-popconfirm>
                </div>
              </template>
            </div>
          </div>
          <a-empty v-else-if="!tagLoading" :description="tagList.length ? '未匹配到标签' : '暂无标签，请先添加'" :image-style="{ height: '40px' }" />
        </a-spin>
      </div>
    </a-modal>

    <!-- 用量看板兜底抽屉：菜单已授权时优先跳独立子菜单，这里只在路由未生成时使用 -->
    <a-drawer
      title="用量看板"
      placement="right"
      width="92vw"
      :visible="usageVisible"
      wrapClassName="agent-usage-drawer"
      @close="usageVisible = false"
    >
      <UsageDashboard v-if="usageVisible" />
    </a-drawer>
  </div>
</template>

<script>
import agentService from '../data/agentService'
import { notifyCatalogChange } from '../utils/agentCards'
import { isPortalPath, openAgentPortalTab } from '../utils/agentPortalTab'
import { currentUserId } from '../utils/userContext'
import UsageDashboard from './UsageDashboard'
import MarketToolFields from '../components/MarketToolFields.vue'
import '../styles/agent-workspace.css'

const initialMarketSettings = () => ({ monitorEnabled: true, capacityModels: [], capacitySlots: 0, noticeEnabled: true })

export default {
  name: 'MyAgentsView',
  components: { UsageDashboard, MarketToolFields },
  data() {
    const allColKeys = ['agent', 'sortNo', 'category', 'description', 'agentUrl', 'publisherName', 'status', 'rating', 'reviewCount', 'useCount', 'favoriteCount', 'updateTime', 'action']
    return {
      loading: false,
      submitting: false,
      agents: [],
      statusFilter: '',
      page: 1,
      size: 10,
      total: 0,
      // 表格视图设置（列显隐 / 行高密度）
      defaultColKeys: allColKeys,
      colKeys: allColKeys.slice(),
      rowDensity: 'loose',
      colSettingVisible: false,
      // 标签（分类）字典，取自后端 /agent-market/tags
      tagList: [],
      // 用量看板抽屉（v-if 控制，每次打开重新拉取统计）
      usageVisible: false,
      // 标签维护弹窗
      tagVisible: false,
      tagLoading: false,
      tagSubmitting: false,
      tagNameInput: '',
      tagFilter: '',
      // 标签重命名
      editingTagId: null,
      editingTagName: '',
      columns: [
        { title: '智能体', key: 'agent', scopedSlots: { customRender: 'agent' }, width: 180, fixed: 'left' },
        { title: '排序', dataIndex: 'sortNo', key: 'sortNo', width: 80, customRender: value => value == null ? '—' : value },
        { title: '分类', dataIndex: 'category', key: 'category', width: 110, ellipsis: true },
        { title: '描述', dataIndex: 'description', key: 'description', width: 200, ellipsis: true },
        { title: '访问地址', key: 'agentUrl', scopedSlots: { customRender: 'agentUrl' }, width: 210 },
        { title: '发布人', dataIndex: 'publisherName', key: 'publisherName', width: 110, ellipsis: true },
        { title: '状态', key: 'status', scopedSlots: { customRender: 'status' }, width: 90 },
        { title: '平均分', key: 'rating', scopedSlots: { customRender: 'rating' }, width: 90 },
        { title: '评论数', dataIndex: 'reviewCount', key: 'reviewCount', width: 80 },
        { title: '使用次数', dataIndex: 'useCount', key: 'useCount', width: 90 },
        { title: '收藏数', dataIndex: 'favoriteCount', key: 'favoriteCount', width: 80 },
        { title: '更新时间', key: 'updateTime', scopedSlots: { customRender: 'updateTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 170, fixed: 'right' }
      ],
      // 新建 / 编辑表单
      formVisible: false,
      editingId: null,
      errors: {},
      marketModels: [],
      marketSettingsLoading: false,
      marketSettingsReady: false,
      marketSettingsError: false,
      form: this.emptyForm()
    }
  },
  computed: {
    isPortalTab() {
      return this.form.accessMode === 'PORTAL_TAB'
    },
    pagination() {
      return {
        current: this.page,
        pageSize: this.size,
        total: this.total,
        showSizeChanger: false,
        showQuickJumper: true,
        showTotal: t => `共 ${t} 条`
      }
    },
    filteredTags() {
      const kw = (this.tagFilter || '').trim().toLowerCase()
      if (!kw) return this.tagList
      return this.tagList.filter(t => (t.tagName || '').toLowerCase().includes(kw))
    },
    visibleColumns() {
      return this.columns.filter(c => this.colKeys.indexOf(c.key) >= 0)
    }
  },
  watch: {
    'form.accessMode'(mode) {
      if (mode === 'MARKET_TOOL') this.loadMarketSettings()
    }
  },
  async mounted() {
    // 访问控制由门户菜单权限承担，页面不再按角色做前置拦截
    this.fetchList()
    this.loadTags()
  },
  methods: {
    emptyForm() {
      return {
        agentName: '',
        category: '',
        sortNo: null,
        description: '',
        // 默认平台内对话；可切换为外部浏览器/新页签
        accessMode: 'EMBED_CHAT',
        agentUrl: '',
        marketClientId: '',
        marketLoginMode: 'direct',
        marketSettings: initialMarketSettings(),
        difyAppKey: '',
        difyBaseUrl: '',
        // 默认不允许上传附件：只有确认 Dify 应用支持附件输入后才由管理员开启
        allowAttachment: false,
        systemPrompt: '',
        capabilities: []
      }
    },
    getCurrentUserId() {
      // 统一走 userContext（$sdk → 微前端 props → vuex → localStorage）。
      // 取不到返回空串而非 'anonymous'：按 anonymous 过滤会把脏数据当成「我的智能体」。
      return currentUserId()
    },
    async fetchList() {
      this.loading = true
      try {
        // 维护页同时查询普通智能体和超市应用，公开目录仍按各自的接口取数。
        const params = {
          pageNum: this.page,
          pageSize: this.size,
          status: this.statusFilter || undefined,
          orderBy: 'sortNo',
          scope: 'all'
        }
        const res = await agentService.list(params)
        this.agents = (res && res.data) || []
        this.total = (res && res.total) || 0
      } catch (e) {
        this.agents = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    onStatusChange(e) {
      this.statusFilter = e.target.value
      this.page = 1
      this.fetchList()
    },
    onColChange(keys) {
      let next = (keys || []).slice()
      // 至少保留「智能体」列，避免整表空列
      if (!next.length || next.indexOf('agent') < 0) next.unshift('agent')
      this.colKeys = next
    },
    resetCols() {
      this.colKeys = this.defaultColKeys.slice()
    },
    onDensityChange(e) {
      this.rowDensity = e.target.value
    },
    onTableChange(pagination) {
      this.page = pagination.current
      this.size = pagination.pageSize
      this.fetchList()
    },
    statusText(status) {
      return { PUBLISHED: '已发布', OFFLINE: '已下架', DRAFT: '草稿' }[status] || status || '-'
    },
    statusColor(status) {
      return { PUBLISHED: 'green', OFFLINE: 'default', DRAFT: 'orange' }[status] || 'default'
    },
    shortenUrl(url) {
      if (!url) return ''
      let s = String(url).replace(/^https?:\/\//, '')
      return s.length > 30 ? s.slice(0, 30) + '…' : s
    },
    async openUrl(agent) {
      if (agent.accessMode === 'PORTAL_TAB') {
        if (await openAgentPortalTab(this.$router, agent, this.$message)) this.formVisible = false
        return
      }
      const url = (agent.agentUrl || '').trim()
      if (url) window.open(url, '_blank')
    },
    formatDate(t) {
      if (!t) return '-'
      const s = String(t)
      if (/^\d+$/.test(s) && s.length >= 10) {
        const d = new Date(Number(s))
        const p = n => (n < 10 ? '0' : '') + n
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
      }
      return s.length >= 16 ? s.slice(0, 16) : s
    },
    /** 头像渐变：按名称 hash 生成固定色 */
    avatarGradient(name) {
      const s = String(name || 'A')
      let h = 0
      for (let i = 0; i < s.length; i++) {
        h = (h * 31 + s.charCodeAt(i)) % 360
      }
      return 'linear-gradient(135deg, hsl(' + h + ', 68%, 58%), hsl(' + ((h + 45) % 360) + ', 72%, 48%))'
    },
    // ===== 标签（分类）维护 =====
    async loadTags() {
      try {
        const res = await agentService.listTags()
        this.tagList = ((res && res.data) || []).map(t => ({
          id: t.id,
          tagName: t.tagName,
          sort: t.sort,
          agentCount: t.agentCount || 0
        }))
      } catch (e) {
        this.tagList = []
      }
    },
    /**
     * 打开用量看板：优先跳到独立子菜单（全宽页，可深链、可刷新）。
     * 菜单尚未授权/路由未生成时回退到抽屉，保证入口始终可用。
     */
    openUsage() {
      const target = '/acusagedashboard'
      try {
        const resolved = this.$router && this.$router.resolve({ path: target })
        const matched = resolved && resolved.route && resolved.route.matched
        if (matched && matched.length > 0) {
          this.$router.push({ path: target, query: { platform: 'admin' } })
          return
        }
      } catch (e) {
        // 路由未注册时 resolve 可能抛错，直接走抽屉兜底
      }
      this.usageVisible = true
    },
    openTagManage() {
      this.tagNameInput = ''
      this.tagFilter = ''
      this.tagVisible = true
      this.loadTags()
    },
    async handleAddTag() {
      const name = (this.tagNameInput || '').trim()
      if (!name) {
        this.$message.warning('请输入标签名称')
        return
      }
      if (this.tagList.some(t => t.tagName === name)) {
        this.$message.warning('该标签已存在')
        return
      }
      this.tagSubmitting = true
      try {
        await agentService.addTag(name)
        this.$message.success('新增成功')
        this.tagNameInput = ''
        this.loadTags()
      } catch (e) {
        // 拦截器已提示错误
      } finally {
        this.tagSubmitting = false
      }
    },
    async handleDeleteTag(tag) {
      try {
        await agentService.deleteTag(tag.id)
        this.$message.success('已删除')
        this.loadTags()
      } catch (e) {
        // 拦截器已提示错误
      }
    },
    startEditTag(t) {
      this.editingTagId = t.id
      this.editingTagName = t.tagName
    },
    cancelEditTag() {
      this.editingTagId = null
      this.editingTagName = ''
    },
    async saveTag(t) {
      const name = (this.editingTagName || '').trim()
      if (!name) {
        this.$message.warning('请输入标签名称')
        return
      }
      this.tagSubmitting = true
      try {
        await agentService.updateTag(t.id, { tagName: name, sort: t.sort || 0 })
        this.$message.success('已保存')
        this.cancelEditTag()
        this.loadTags()
      } catch (e) {
        // 拦截器已提示错误
      } finally {
        this.tagSubmitting = false
      }
    },
    async moveTag(t, dir) {
      const idx = this.tagList.findIndex(x => x.id === t.id)
      const target = idx + dir
      if (idx < 0 || target < 0 || target >= this.tagList.length) return
      const list = this.tagList.slice()
      const tmp = list[idx]
      list[idx] = list[target]
      list[target] = tmp
      try {
        for (let i = 0; i < list.length; i++) {
          await agentService.updateTag(list[i].id, { tagName: list[i].tagName, sort: i })
        }
        this.loadTags()
      } catch (e) {
        // 拦截器已提示错误
      }
    },
    openCreate() {
      this.editingId = null
      this.resetMarketSettings()
      this.form = this.emptyForm()
      this.formVisible = true
    },
    openEdit(agent) {
      this.editingId = agent.id
      this.resetMarketSettings()
      this.form = {
        agentName: agent.agentName || '',
        category: agent.category || '',
        sortNo: agent.sortNo == null ? null : Number(agent.sortNo),
        description: agent.description || '',
        // 老数据没有 accessMode：有密钥按平台内对话，否则按地址打开
        accessMode: agent.accessMode || (agent.chatEnabled !== false ? 'EMBED_CHAT' : 'NEW_TAB'),
        agentUrl: agent.agentUrl || '',
        marketClientId: agent.marketClientId || '',
        marketLoginMode: agent.marketClientId ? 'oidc' : 'direct',
        marketSettings: initialMarketSettings(),
        // 详情接口只返回脱敏密钥（app-xxxx******），回填会把它当成新密钥提交，故留空表示不修改
        difyAppKey: '',
        difyBaseUrl: agent.difyBaseUrl || '',
        allowAttachment: agent.allowAttachment === true,
        systemPrompt: agent.systemPrompt || '',
        capabilities: this.parseCapabilities(agent.capabilities)
      }
      this.formVisible = true
      if (this.form.accessMode === 'MARKET_TOOL') this.loadMarketSettings()
    },
    resetMarketSettings() {
      this.errors = {}
      this.marketModels = []
      this.marketSettingsReady = false
      this.marketSettingsError = false
      this.marketSettingsLoading = false
    },
    async loadMarketSettings() {
      if (this.marketSettingsLoading || this.marketSettingsReady) return
      const form = this.form
      this.marketSettingsLoading = true
      this.marketSettingsError = false
      try {
        const response = await agentService.marketSettings(this.editingId)
        if (form !== this.form) return
        if (!response || !response.data || !response.data.settings) {
          this.marketSettingsError = true
          return
        }
        const { models, settings } = response.data
        this.marketModels = Array.from(new Set([...(models || []), ...(settings.capacityModels || [])]))
        form.marketSettings = { ...initialMarketSettings(), ...settings }
        this.marketSettingsReady = true
      } catch (e) {
        if (form === this.form) this.marketSettingsError = true
      } finally {
        if (form === this.form) this.marketSettingsLoading = false
      }
    },
    parseCapabilities(caps) {
      if (!caps) return []
      try {
        var arr = typeof caps === 'string' ? JSON.parse(caps) : caps
        return Array.isArray(arr) ? arr : []
      } catch (e) {
        return []
      }
    },
    async handleSubmit() {
      const e = {}
      if (!this.form.agentName || !this.form.agentName.trim()) {
        e.agentName = '请输入智能体名称'
      }
      const url = (this.form.agentUrl || '').trim()
      const sortNo = this.form.sortNo == null || this.form.sortNo === '' ? null : Number(this.form.sortNo)
      if (sortNo != null && (!Number.isInteger(sortNo) || sortNo < 0 || sortNo > 999999999)) {
        e.sortNo = '请输入 0 至 999999999 的整数'
      }
      const marketTool = this.form.accessMode === 'MARKET_TOOL'
      if (marketTool && !this.marketSettingsReady) return
      if (this.isPortalTab) {
        if (!isPortalPath(url)) e.agentUrl = '请填写门户菜单路径，例如 /caidan'
      } else if (url && !/^https?:\/\//i.test(url)) {
        e.agentUrl = '访问地址需以 http:// 或 https:// 开头'
      }
      const marketClientId = this.form.marketLoginMode === 'oidc' ? (this.form.marketClientId || '').trim() : ''
      if (marketTool && !url) {
        e.agentUrl = '请输入应用访问地址'
      }
      if (marketTool && this.form.marketLoginMode === 'oidc' && !/^[A-Za-z0-9_.-]{1,128}$/.test(marketClientId)) {
        e.marketClientId = '请输入有效的客户端 ID'
      }
      const appKey = (this.form.difyAppKey || '').trim()
      if (appKey && appKey.indexOf('*') >= 0) {
        e.difyAppKey = '请输入完整的密钥，不能提交脱敏后的值'
      } else if (appKey && !/^app-/.test(appKey)) {
        e.difyAppKey = '密钥格式不正确，应以 app- 开头'
      } else if (appKey && appKey.length < 16) {
        e.difyAppKey = '密钥长度过短，请确认已完整复制（可留空）'
      }
      if (Object.keys(e).length) {
        this.errors = e
        this.$message.warning('请检查表单填写')
        return
      }
      this.errors = {}
      const data = {
        agentName: this.form.agentName.trim(),
        category: this.form.category,
        sortNo,
        description: this.form.description,
        accessMode: this.form.accessMode || 'EMBED_CHAT',
        agentUrl: url || undefined,
        // 编辑超市应用时提交空字符串可解除免密绑定，普通智能体不提交该字段。
        marketClientId: marketTool ? marketClientId : undefined,
        marketSettings: marketTool ? this.form.marketSettings : undefined,
        // 新建超市应用先进入草稿，由维护人员核对后在列表中发布。
        status: marketTool && !this.editingId ? 'DRAFT' : undefined,
        difyAppKey: appKey || undefined,
        difyBaseUrl: (this.form.difyBaseUrl || '').trim() || undefined,
        // 附件开关仅在平台内对话模式有意义；显式传布尔值，后端据此落 Y/N
        allowAttachment: this.form.accessMode === 'EMBED_CHAT' && !!this.form.allowAttachment,
        systemPrompt: this.form.systemPrompt || undefined,
        capabilities: this.form.capabilities && this.form.capabilities.length
          ? JSON.stringify(this.form.capabilities)
          : undefined
      }
      this.submitting = true
      try {
        if (this.editingId) {
          await agentService.update(this.editingId, data)
          this.$message.success('保存成功')
        } else {
          await agentService.register(data)
          this.$message.success('注册成功')
        }
        this.formVisible = false
        notifyCatalogChange()
        this.fetchList()
      } catch (e) {
        // 拦截器已提示错误
      } finally {
        this.submitting = false
      }
    },
    async handlePublish(agent) {
      try {
        await agentService.publish(agent.id)
        this.$message.success('已发布')
        notifyCatalogChange()
        this.fetchList()
      } catch (e) {}
    },
    async handleOffline(agent) {
      try {
        await agentService.offline(agent.id)
        this.$message.success('已下架')
        notifyCatalogChange()
        this.fetchList()
      } catch (e) {}
    },
    handleDelete(agent) {
      var self = this
      this.$confirm({
        title: '确认删除该智能体？',
        content: `删除「${agent.agentName}」后将无法恢复，且会解除其访问地址绑定。`,
        okText: '删除',
        okType: 'danger',
        cancelText: '取消',
        onOk() {
          return agentService.remove(agent.id).then(() => {
            self.$message.success('已删除')
            notifyCatalogChange()
            self.fetchList()
          })
        }
      })
    }
  }
}
</script>

<style scoped>
.my-agents-container {
  padding: 24px;
  background: #f1f5f9;
  min-height: 100%;
}
/* 表格行间距加高（vite+vue2 使用 :deep 语法） */
.my-agents-container :deep(.ant-table-tbody > tr > td) {
  padding-top: 30px;
  padding-bottom: 30px;
}
.my-agents-container :deep(.ant-table-thead > tr > th) {
  padding-top: 14px;
  padding-bottom: 14px;
}
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.page-header h2 {
  margin: 0 0 4px;
  font-size: 22px;
  color: #16324f;
}
.subtitle {
  margin: 0;
  color: #8c8c8c;
  font-size: 13px;
}
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.filter-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.agent-cell {
  display: flex;
  align-items: center;
}
.agent-avatar {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: linear-gradient(135deg, #8b5cf6, #06b6d4);
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-right: 10px;
}
.agent-name {
  font-weight: 600;
  color: #16324f;
}
.agent-code {
  font-size: 12px;
  color: #8c8c8c;
}
.action-cell a {
  margin-right: 8px;
}
a.danger {
  color: #f5222d;
}
.register-tip {
  background: #f5f3ff;
  border: 1px solid #ddd6fe;
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 12px;
  color: #595959;
  margin-bottom: 16px;
  line-height: 1.6;
}
.register-tip code {
  background: #fff;
  padding: 1px 5px;
  border-radius: 3px;
  color: #d4380d;
}
.form-section-title {
  font-size: 13px;
  font-weight: 600;
  color: #16324f;
  line-height: 1.2;
  margin: 16px 0 12px;
  padding-left: 8px;
  border-left: 3px solid #8b5cf6;
}
.form-section-title:first-child {
  margin-top: 0;
}
.form-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #8c8c8c;
}
.form-switch-text {
  margin-left: 10px;
  font-size: 13px;
  color: #595959;
}
.form-body {
  max-height: calc(100vh - 180px);
  overflow-y: auto;
}
.is-market-form :deep(.ant-form-item) {
  margin-bottom: 14px;
}
.is-market-form :deep(.ant-form-item-label) {
  padding-bottom: 4px;
}
.drawer-footer {
  text-align: right;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}
.drawer-footer .ant-btn + .ant-btn {
  margin-left: 8px;
}
.header-actions {
  display: flex;
  gap: 12px;
}
/* 表格内单元格 */
.url-cell {
  color: #8b5cf6;
  word-break: break-all;
}
.url-cell:hover {
  text-decoration: underline;
}
.rating-cell {
  color: #fa8c16;
}
.muted {
  color: #bfbfbf;
}
/* 标签维护弹窗 */
.tag-manage-toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}
.tag-add-group {
  flex: 1;
}
.tag-manage-countbar {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 12px;
}
.tag-manage-hint {
  color: #bfbfbf;
}
.tag-manage-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  max-height: 340px;
  overflow-y: auto;
}
.tag-manage-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid #eceef3;
  border-radius: 8px;
  background: #fafbfc;
  transition: all 0.2s;
}
.tag-manage-card:hover {
  border-color: #8b5cf6;
  background: #fff;
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.08);
}
.tag-manage-name {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.tag-manage-name span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: #16324f;
}
.tag-manage-ic {
  color: #8b5cf6;
  flex-shrink: 0;
}
.tag-manage-del {
  color: #bfbfbf;
  flex-shrink: 0;
}
.tag-manage-del:hover {
  color: #f5222d;
}
.tag-manage-act {
  color: #bfbfbf;
  flex-shrink: 0;
  transition: color 0.2s;
}
.tag-manage-act:hover {
  color: #8b5cf6;
}
.tag-manage-edit {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.tag-manage-edit .ant-input {
  flex: 1;
}
.tag-manage-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.tag-manage-used {
  display: inline-block;
  min-width: 20px;
  padding: 0 6px;
  font-size: 12px;
  color: #bfbfbf;
  background: #f5f5f5;
  border-radius: 10px;
  text-align: center;
}
.tag-manage-used.used {
  color: #8b5cf6;
  background: #f3edff;
}
/* 页面内主色统一为品牌紫 */
.my-agents-container :deep(.ant-btn-primary) {
  background-color: #8b5cf6;
  border-color: #8b5cf6;
}
.my-agents-container :deep(.ant-btn-primary:hover),
.my-agents-container :deep(.ant-btn-primary:focus) {
  background-color: #7c4dff;
  border-color: #7c4dff;
}
</style>

<!-- 非 scoped：强制标签维护弹窗固定宽度居中，防止被门户全局样式拉成满屏 -->
<style>
.tag-manage-modal .ant-modal {
  width: 560px !important;
  max-width: 92vw;
  top: 24px;
}
.tag-manage-modal .ant-modal-body {
  padding: 20px 24px;
}
/* 智能体中心管理表格行高（宽松 30px / 紧凑 12px） */
.agents-table.density-loose .ant-table-tbody > tr > td {
  padding-top: 30px !important;
  padding-bottom: 30px !important;
}
.agents-table.density-compact .ant-table-tbody > tr > td {
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.agents-table .ant-table-thead > tr > th {
  padding-top: 14px !important;
  padding-bottom: 14px !important;
}
/* 模块内主色统一为品牌紫（抽屉/弹窗渲染到 body，需全局样式） */
.agent-form-drawer .ant-btn-primary,
.tag-manage-modal .ant-btn-primary {
  background-color: #8b5cf6;
  border-color: #8b5cf6;
}
.agent-form-drawer .ant-btn-primary:hover,
.agent-form-drawer .ant-btn-primary:focus,
.tag-manage-modal .ant-btn-primary:hover,
.tag-manage-modal .ant-btn-primary:focus {
  background-color: #7c4dff;
  border-color: #7c4dff;
}
/* 列设置面板（popover 渲染到 body，需全局样式） */
.col-setting {
  max-height: 320px;
  overflow-y: auto;
  min-width: 140px;
}
.col-setting-item {
  padding: 3px 0;
}
.col-setting-foot {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
}
</style>
