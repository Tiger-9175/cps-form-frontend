<template>
  <div class="agent-market-container">
    <!-- ==================== 列表视图 ==================== -->
    <template>
      <div class="market-header">
        <div class="header-left">
          <h2>智能体市场</h2>
          <p class="subtitle">发现、试用与订阅团队智能体，点击卡片即可打开使用</p>
        </div>
      </div>

      <!-- 精简筛选栏（参照 Dify 风格：文本下拉 + 圆角搜索框） -->
      <div class="filter-bar">
        <a-dropdown :trigger="['click']">
          <span class="filter-trigger">
            分类
            <span class="filter-value" v-if="category">{{ category }}</span>
            <a-icon type="down" class="filter-caret" />
          </span>
          <a-menu slot="overlay" :selected-keys="[category]" @click="onCategorySelect">
            <a-menu-item key="">全部分类</a-menu-item>
            <a-menu-item v-for="c in categories" :key="c">{{ c }}</a-menu-item>
          </a-menu>
        </a-dropdown>
        <a-dropdown :trigger="['click']">
          <span class="filter-trigger">
            排序方式
            <span class="filter-value">{{ sortLabel }}</span>
            <a-icon type="down" class="filter-caret" />
          </span>
          <a-menu slot="overlay" :selected-keys="[sortBy]" @click="onSortSelect">
            <a-menu-item key="updateTime">最近修改</a-menu-item>
            <a-menu-item key="useCount">使用最多</a-menu-item>
            <a-menu-item key="rating">评分最高</a-menu-item>
          </a-menu>
        </a-dropdown>
        <a-input v-model="keyword" class="filter-search" placeholder="搜索" allow-clear>
          <a-icon slot="prefix" type="search" />
        </a-input>
      </div>

      <div class="list-skeleton" v-if="loading">
        <div class="skeleton-grid">
          <a-skeleton active v-for="i in 6" :key="i" :title="{ width: '55%' }" :paragraph="{ rows: 2 }" />
        </div>
      </div>
      <template v-else>
        <div class="section-block" v-for="sec in sections" :key="sec.key">
          <div class="section-title">{{ sec.title }}</div>

          <!-- 收藏区：紧凑横向卡片 -->
          <div class="agent-card-grid" v-if="sec.list.length && sec.key === 'fav'">
            <div class="agent-card compact-card" v-for="agent in sec.list" :key="agent.id" @click="onCardClick(agent)">
              <div class="agent-avatar small" :style="{ background: avatarGradient(agent.agentName) }">{{ (agent.agentName || 'A').charAt(0) }}</div>
              <div class="compact-main">
                <div class="card-title">{{ agent.agentName }}</div>
                <div class="card-meta">⭐ {{ formatRating(agent.rating) }} · 使用 {{ agent.useCount || 0 }} · 评论 {{ agent.reviewCount || 0 }}</div>
              </div>
              <div class="card-top-actions">
                <a-tooltip title="查看评论">
                  <a-icon class="card-action-icon" type="message" @click.stop="openQuickReviews(agent)" />
                </a-tooltip>
                <a-icon
                  class="fav-icon favorited"
                  type="heart"
                  theme="filled"
                  @click.stop="toggleFavorite(agent)"
                />
              </div>
              </div>
          </div>

          <!-- 全部区：完整卡片 -->
          <div class="agent-card-grid" v-else-if="sec.list.length">
            <div class="agent-card" v-for="agent in sec.list" :key="agent.id" @click="onCardClick(agent)">
              <!-- 性能提示：只挂在超市的卡上（同事的卡没有算力口径） -->
              <span
                v-if="agent.__supermarket && capacityOf(agent)"
                class="card-status"
                :class="capacityClass(capacityOf(agent))"
                :title="capacityOf(agent).reason || ''"
              >{{ capacityLabel(capacityOf(agent)) }}</span>
              <div class="card-top">
                <div class="agent-avatar" :style="{ background: avatarGradient(agent.agentName) }">{{ (agent.agentName || 'A').charAt(0) }}</div>
                <div class="card-title-wrap">
                  <div class="card-title">{{ agent.agentName }}</div>
                  <a-tag v-if="agent.category" class="card-type-tag" color="purple">{{ agent.category }}</a-tag>
                  <template v-if="agent.__supermarket">
                    <a-tag class="card-type-tag" :color="agent.smMode === 'sso' ? 'green' : 'default'">{{ smModeText(agent) }}</a-tag>
                  </template>
                  <a-tag v-else-if="isExternalAgent(agent)" class="card-type-tag" color="blue">外部打开</a-tag>
                </div>
                <div class="card-top-actions" v-if="!agent.__supermarket">
                  <a-tooltip v-if="isExternalAgent(agent)" title="查看详情与评论">
                    <a-icon class="card-action-icon" type="info-circle" @click.stop="openDetail(agent)" />
                  </a-tooltip>
                  <a-tooltip title="查看评论">
                    <a-icon class="card-action-icon" type="message" @click.stop="openQuickReviews(agent)" />
                  </a-tooltip>
                  <a-icon
                    class="fav-icon"
                    :class="{ favorited: isFavorited(agent.id) }"
                    type="heart"
                    :theme="isFavorited(agent.id) ? 'filled' : 'outlined'"
                    @click.stop="toggleFavorite(agent)"
                  />
                </div>
              </div>
              <div class="card-desc">{{ agent.description || '暂无描述' }}</div>
              <!-- 超市卡片没有评分/评论/使用次数口径，整行不显示，避免摆一排 0 让人误解 -->
              <div class="card-stats" v-if="!agent.__supermarket">
                <span class="stat" v-if="agent.rating > 0"><a-icon type="star" theme="filled" /> {{ formatRating(agent.rating) }}</span>
                <span class="stat" v-else><a-icon type="star" /> 暂无评分</span>
                <span class="stat"><a-icon type="fire" /> {{ agent.useCount || 0 }} 次使用</span>
                <span class="stat"><a-icon type="message" /> {{ agent.reviewCount || 0 }} 评论</span>
              </div>
              <div class="card-stats" v-else-if="capacityOf(agent)">
                <span class="stat" v-if="capacityOf(agent).capacity > 0">
                  <a-icon type="dashboard" /> {{ capacityOf(agent).used }}/{{ capacityOf(agent).capacity }} 槽位
                </span>
                <span class="stat" v-if="capacityOf(agent).waiting > 0">
                  <a-icon type="hourglass" /> {{ capacityOf(agent).waiting }} 个排队
                </span>
                <span class="stat" v-if="capacityOf(agent).etaSeconds > 0">
                  预计 {{ Math.ceil(capacityOf(agent).etaSeconds / 60) }} 分钟
                </span>
              </div>
              <div class="card-footer">
                <span class="card-meta" v-if="agent.__supermarket">智能体超市 · 平台预置</span>
                <span class="card-meta" v-else>{{ agent.publisherName || '数据治理团队' }} · 编辑于 {{ formatDate(agent.updateTime) }}</span>
                <span class="card-arrow">&rarr;</span>
              </div>
            </div>
          </div>
          <div class="section-empty" v-else-if="!loading">
            <a-empty>
              <span slot="description">
                <template v-if="keyword">没有匹配「{{ keyword }}」的智能体，换个关键词试试</template>
                <template v-else>还没有智能体，管理员可在「智能体中心管理」中注册后展示在这里</template>
              </span>
            </a-empty>
          </div>
        </div>
      </template>
    </template>

    <!-- ==================== 使用弹窗：平台内人机交互界面 ==================== -->
    <!-- v-if 必须加：a-modal 在首次关闭前（destroyPopup=false）即使 visible=false 也会渲染插槽内容，
         此时 currentAgent 还是 null，标题栏里的 isFavorited(currentAgent.id) 会直接抛
         "Cannot read properties of null (reading 'id')" 导致整个市场页渲染失败 -->
    <a-modal
      v-if="currentAgent"
      :visible="detailVisible"
      :footer="null"
      :width="1180"
      :mask-closable="false"
      :destroy-on-close="true"
      wrap-class-name="agent-detail-modal hci-ui"
      :body-style="{ padding: '0', height: 'calc(100vh - 190px)', minHeight: '520px', display: 'flex', flexDirection: 'column' }"
      @cancel="closeDetail"
    >
      <div slot="title" class="detail-dialog-header">
        <div class="detail-title">
          <div
            class="agent-avatar"
            :style="{ background: avatarGradient(currentAgent && currentAgent.agentName) }"
          >{{ ((currentAgent && currentAgent.agentName) || 'A').charAt(0) }}</div>
          <div class="detail-title-text">
            <div class="detail-name">{{ currentAgent ? currentAgent.agentName : '' }}</div>
            <div class="detail-meta">
              {{ (currentAgent && currentAgent.publisherName) || '数据治理团队' }} · {{ (currentAgent && currentAgent.version) || 'v1.0' }}
              <a-tag v-if="currentAgent && currentAgent.category" color="purple" class="meta-tag">{{ currentAgent.category }}</a-tag>
              <a-tag v-if="currentAgent && currentAgent.status" :color="statusColor(currentAgent.status)" class="meta-tag">{{ statusText(currentAgent.status) }}</a-tag>
            </div>
          </div>
        </div>
        <div class="detail-actions">
          <a-button size="small" @click="toggleFavorite(currentAgent)">
            <a-icon type="heart" :theme="isFavorited(currentAgent.id) ? 'filled' : 'outlined'" />
            {{ isFavorited(currentAgent.id) ? '已收藏' : '收藏' }}
          </a-button>
          <a-button size="small" icon="message" @click="openReviewDrawer">
            评价与讨论<span class="review-count-badge" v-if="reviewTotal"> {{ reviewTotal }}</span>
          </a-button>
          <a-button v-if="currentAgent && currentAgent.agentUrl" size="small" type="primary" icon="export" @click="openAgentUrl">{{ openButtonText }}</a-button>
        </div>
      </div>

      <!-- 使用区：按应用模式分流（平台内对话 / 系统浏览器 / 当前浏览器新页签） -->
      <div class="usage-panel">
        <AgentChatView v-if="currentAgent && chatEnabled" :key="currentAgent.id" :agent="currentAgent" />
        <div class="usage-empty" v-else-if="isExternalMode">
          <a-empty>
            <span slot="description">
              {{ accessMode === 'EXTERNAL_BROWSER'
                ? '该智能体需在系统浏览器（IE / Chrome 等）中打开使用。'
                : '该智能体将在当前浏览器的新页签中打开。' }}<br />
              <span v-if="!currentAgent || !currentAgent.agentUrl" class="ud-hint">（管理员尚未配置访问地址）</span>
            </span>
          </a-empty>
          <a-button type="primary" icon="export" @click="openAgentUrl">{{ openButtonText }}</a-button>
        </div>
        <div class="usage-empty" v-else>
          <a-empty>
            <span slot="description">
              该智能体尚未绑定对话应用（Dify AppKey），暂不支持在平台内对话。<br />
              请联系管理员在「智能体中心管理」中补充后使用。
            </span>
          </a-empty>
          <a-button
            v-if="currentAgent && currentAgent.agentUrl"
            type="primary"
            icon="export"
            @click="openAgentUrl"
          >打开智能体地址</a-button>
        </div>
      </div>

      <!-- 评价与讨论：侧边抽屉（承载更多评论与回复） -->
      <a-drawer
        :visible="reviewDrawerVisible"
        title="评价与讨论"
        placement="right"
        width="460"
        wrapClassName="review-drawer-wrap hci-ui"
        @close="reviewDrawerVisible = false"
      >
        <div class="review-drawer-body">
          <div class="review-scroll">
            <div class="review-list-head">
            <span>全部评价（{{ reviewTotal }}）</span>
            <span class="review-hint">按讨论热度排序</span>
          </div>

          <a-spin :spinning="reviewLoading">
            <div class="review-list" v-if="reviews.length">
              <div class="review-item" v-for="r in reviews" :key="r.id">
                <div class="review-avatar" :style="{ background: avatarGradient(r.userName || r.userId) }">{{ (r.userName || r.userId || 'U').charAt(0) }}</div>
                <div class="review-main">
                  <div class="review-head">
                    <span class="review-user">{{ r.userName || r.userId || '匿名用户' }}</span>
                    <a-rate :value="r.rating" disabled class="review-rate" v-if="r.rating > 0" />
                  </div>
                  <div class="review-content" v-if="r.content">{{ r.content }}</div>
                  <div class="review-time">{{ formatTime(r.createTime) }}</div>
                  <div class="review-actions">
                    <span class="review-interact" v-if="r.replyCount > 0">
                      <a-icon type="message" /> {{ r.replyCount }}
                    </span>
                    <a class="review-reply-toggle" v-if="r.replyCount > 0" @click="toggleReplies(r)">
                      {{ r._repliesOpen ? '收起回复' : '展开回复' }}
                    </a>
                    <a class="review-reply-toggle" @click="toggleReplyInput(r)">回复</a>
                  </div>

                  <!-- 回复输入框 -->
                  <div class="reply-input-wrap" v-if="r._replyInputOpen">
                    <a-textarea v-model="r._replyText" :rows="2" :placeholder="'回复 @' + (r.userName || r.userId || '匿名用户')" />
                    <div class="reply-input-actions">
                      <a-button size="small" @click="r._replyInputOpen = false">取消</a-button>
                      <a-button type="primary" size="small" :loading="r._replySubmitting" @click="submitReply(r)">回复</a-button>
                    </div>
                  </div>

                  <!-- 回复列表（含对回复的回复，线性讨论流） -->
                  <div class="reply-list" v-if="r._repliesOpen && r._replies">
                    <div class="reply-item" v-for="rp in r._replies" :key="rp.id">
                      <div class="reply-line">
                        <span class="reply-user">{{ rp.userName || rp.userId || '匿名用户' }}</span>
                        <template v-if="rp.replyToUserName">
                          <span class="reply-arrow"> 回复 </span>
                          <span class="reply-to">@{{ rp.replyToUserName }}</span>
                        </template>
                        <span class="reply-content">：{{ rp.content }}</span>
                      </div>
                      <div class="reply-meta">
                        <span class="reply-time">{{ formatTime(rp.createTime) }}</span>
                        <a class="review-reply-toggle" @click="toggleReplyInput(rp)">回复</a>
                      </div>
                      <div class="reply-input-wrap" v-if="rp._replyInputOpen">
                        <a-textarea v-model="rp._replyText" :rows="2" :placeholder="'回复 @' + (rp.userName || rp.userId || '匿名用户')" />
                        <div class="reply-input-actions">
                          <a-button size="small" @click="rp._replyInputOpen = false">取消</a-button>
                          <a-button type="primary" size="small" :loading="rp._replySubmitting" @click="submitReply(rp)">回复</a-button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <a-empty v-else-if="!reviewLoading" description="暂无评价，快来抢沙发" :image-style="{ height: '40px' }" />
          </a-spin>

            <div class="review-more" v-if="reviews.length < reviewTotal">
              <a-button :loading="reviewLoadingMore" block @click="loadMoreReviews">加载更多</a-button>
            </div>
          </div>

          <!-- 评价输入固定在底部 -->
          <div class="review-form review-form-fixed">
            <div class="review-rate-row">
              <span class="review-label">我的评分</span>
              <a-rate :value="reviewForm.rating" @change="onRateChange" />
              <span class="review-rate-text" v-if="reviewForm.rating">{{ reviewForm.rating }} 分</span>
            </div>
            <a-textarea v-model="reviewForm.content" :rows="2" placeholder="分享你的使用体验（可选）" />
            <div class="review-submit-row">
              <a-button type="primary" size="small" :loading="reviewSubmitting" @click="submitReview">发表评价</a-button>
            </div>
          </div>
        </div>
      </a-drawer>
    </a-modal>

    <!-- 市场卡片：不打开智能体也能直接查看/参与评论 -->
    <a-drawer
      :visible="reviewQuickVisible"
      :title="currentAgent ? '评价与讨论 · ' + currentAgent.agentName : '评价与讨论'"
      placement="right"
      width="460"
      wrapClassName="review-drawer-wrap"
      @close="reviewQuickVisible = false"
    >
      <div class="review-drawer-body">
        <div class="quick-review-top">
          <a-button type="primary" icon="export" block @click="openAgentFromQuick">打开智能体使用</a-button>
        </div>

        <div class="review-scroll">
          <div class="review-list-head">
          <span>全部评价（{{ reviewTotal }}）</span>
          <span class="review-hint">按讨论热度排序</span>
        </div>

        <a-spin :spinning="reviewLoading">
          <div class="review-list" v-if="reviews.length">
            <div class="review-item" v-for="r in reviews" :key="r.id">
              <div class="review-avatar" :style="{ background: avatarGradient(r.userName || r.userId) }">{{ (r.userName || r.userId || 'U').charAt(0) }}</div>
              <div class="review-main">
                <div class="review-head">
                  <span class="review-user">{{ r.userName || r.userId || '匿名用户' }}</span>
                  <a-rate :value="r.rating" disabled class="review-rate" v-if="r.rating > 0" />
                </div>
                <div class="review-content" v-if="r.content">{{ r.content }}</div>
                <div class="review-time">{{ formatTime(r.createTime) }}</div>
                <div class="review-actions">
                  <span class="review-interact" v-if="r.replyCount > 0">
                    <a-icon type="message" /> {{ r.replyCount }}
                  </span>
                  <a class="review-reply-toggle" v-if="r.replyCount > 0" @click="toggleReplies(r)">
                    {{ r._repliesOpen ? '收起回复' : '展开回复' }}
                  </a>
                  <a class="review-reply-toggle" @click="toggleReplyInput(r)">回复</a>
                </div>

                <!-- 回复输入框 -->
                <div class="reply-input-wrap" v-if="r._replyInputOpen">
                  <a-textarea v-model="r._replyText" :rows="2" :placeholder="'回复 @' + (r.userName || r.userId || '匿名用户')" />
                  <div class="reply-input-actions">
                    <a-button size="small" @click="r._replyInputOpen = false">取消</a-button>
                    <a-button type="primary" size="small" :loading="r._replySubmitting" @click="submitReply(r)">回复</a-button>
                  </div>
                </div>

                <!-- 回复列表（含对回复的回复，线性讨论流） -->
                <div class="reply-list" v-if="r._repliesOpen && r._replies">
                  <div class="reply-item" v-for="rp in r._replies" :key="rp.id">
                    <div class="reply-line">
                      <span class="reply-user">{{ rp.userName || rp.userId || '匿名用户' }}</span>
                      <template v-if="rp.replyToUserName">
                        <span class="reply-arrow"> 回复 </span>
                        <span class="reply-to">@{{ rp.replyToUserName }}</span>
                      </template>
                      <span class="reply-content">：{{ rp.content }}</span>
                    </div>
                    <div class="reply-meta">
                      <span class="reply-time">{{ formatTime(rp.createTime) }}</span>
                      <a class="review-reply-toggle" @click="toggleReplyInput(rp)">回复</a>
                    </div>
                    <div class="reply-input-wrap" v-if="rp._replyInputOpen">
                      <a-textarea v-model="rp._replyText" :rows="2" :placeholder="'回复 @' + (rp.userName || rp.userId || '匿名用户')" />
                      <div class="reply-input-actions">
                        <a-button size="small" @click="rp._replyInputOpen = false">取消</a-button>
                        <a-button type="primary" size="small" :loading="rp._replySubmitting" @click="submitReply(rp)">回复</a-button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <a-empty v-else-if="!reviewLoading" description="暂无评价，快来抢沙发" :image-style="{ height: '40px' }" />
        </a-spin>

          <div class="review-more" v-if="reviews.length < reviewTotal">
            <a-button :loading="reviewLoadingMore" block @click="loadMoreReviews">加载更多</a-button>
          </div>
        </div>

        <!-- 评价输入固定在底部 -->
        <div class="review-form review-form-fixed">
          <div class="review-rate-row">
            <span class="review-label">我的评分</span>
            <a-rate :value="reviewForm.rating" @change="onRateChange" />
            <span class="review-rate-text" v-if="reviewForm.rating">{{ reviewForm.rating }} 分</span>
          </div>
          <a-textarea v-model="reviewForm.content" :rows="2" placeholder="分享你的使用体验（可选）" />
          <div class="review-submit-row">
            <a-button type="primary" size="small" :loading="reviewSubmitting" @click="submitReview">发表评价</a-button>
          </div>
        </div>
      </div>
    </a-drawer>
  </div>
</template>

<script>
import agentService from '../data/agentService'
import AgentChatView from './AgentChatView.vue'
// 弹窗内按钮统一主题（圆角 + 立体）；全局类 .hci-ui 挂到弹窗 wrapClassName 上
import '../styles/hci-buttons.css'
import { currentUserId, currentUserName, syncCurrentUserFromServer } from '../utils/userContext'
// 超市的 10 张卡：独立后端（/api/form/agent-market/*），与同事的 /api/form 各走各的
import { listSupermarket, listCapacity } from '../data/supermarketService'
import { openSupermarket, isSupermarket, modeText } from '../utils/agentSso'
import { capacityClass, capacityLabel, toCapacityMap } from '../utils/capacity'

export default {
  name: 'AgentMarketView',
  components: { AgentChatView },
  data() {
    return {
      keyword: '',
      category: '',
      sortBy: 'updateTime',
      loading: false,
      agents: [],
      categories: [],
      detailVisible: false,
      currentAgent: null,
      favorited: {},
      // 收藏状态归属用户：切换账号后据此判定是否需要重新拉取
      favOwnerId: '',
      // 账号变化检测定时器（门户在 SPA 内切账号时不会重载子应用）
      userWatchTimer: null,
      reviews: [],
      reviewLoading: false,
      reviewSubmitting: false,
      reviewLoadingMore: false,
      reviewDrawerVisible: false,
      // 市场卡片快速查看评论抽屉
      reviewQuickVisible: false,
      reviewTotal: 0,
      reviewPage: 1,
      reviewForm: { rating: 0, content: '' },
      // 超市（我的那 10 张卡）的目录与运行状态，和同事的 agents 完全分开
      supermarketItems: [],
      capacityMap: {},
      capacityTimer: null,
      capacityWarning: ''
    }
  },
  computed: {
    sortLabel() {
      return { updateTime: '最近修改', useCount: '使用最多', rating: '评分最高' }[this.sortBy] || '最近修改'
    },
    filteredByKeyword() {
      const kw = this.keyword.trim().toLowerCase()
      if (!kw) return this.agents
      return this.agents.filter(a =>
        (a.agentName || '').toLowerCase().includes(kw) ||
        (a.description || '').toLowerCase().includes(kw) ||
        (a.category || '').toLowerCase().includes(kw)
      )
    },
    filteredAgents() {
      const cat = this.category
      const list = cat ? this.filteredByKeyword.filter(a => a.category === cat) : this.filteredByKeyword
      const arr = list.slice()
      if (this.sortBy === 'useCount') {
        arr.sort((a, b) => (b.useCount || 0) - (a.useCount || 0))
      } else if (this.sortBy === 'rating') {
        arr.sort((a, b) => (b.rating || 0) - (a.rating || 0))
      } else {
        arr.sort((a, b) => this.timeValue(b.updateTime) - this.timeValue(a.updateTime))
      }
      return arr
    },
    favoritedAgents() {
      return this.filteredAgents.filter(a => this.isFavorited(a.id))
    },
    unfavoritedAgents() {
      return this.filteredAgents.filter(a => !this.isFavorited(a.id))
    },
    /**
     * 超市卡片归一成同事的卡片结构。
     *
     * <p>这样做的好处：模板、样式、栅格全部沿用同事那一套，不需要第二套卡片组件，
     * 视觉上就是同一片目录；两者的差别只在「点击后走哪条链路」和「有没有性能提示」。</p>
     */
    supermarketCards() {
      return (this.supermarketItems || []).map(item => ({
        __supermarket: true,
        // id 用 code 前缀：同事的卡是数据库主键，两者混在一张网格里不能撞
        id: 'sm-' + item.code,
        agentCode: item.code,
        agentName: item.name,
        category: item.category,
        description: item.description,
        smMode: item.mode,
        sortNo: item.sortNo || 0
      }))
    },
    /** 超市卡片的搜索/分类过滤（与同事的 filteredAgents 同口径） */
    filteredSupermarket() {
      const kw = this.keyword.trim().toLowerCase()
      const cat = this.category
      return this.supermarketCards.filter(a => {
        if (cat && a.category !== cat) return false
        if (!kw) return true
        return (a.agentName || '').toLowerCase().includes(kw) ||
          (a.description || '').toLowerCase().includes(kw) ||
          (a.category || '').toLowerCase().includes(kw)
      })
    },
    /**
     * 应用模式：优先用后端返回的 accessMode；
     * 老数据为 null 时按历史约定兜底（有密钥 → 平台内对话，否则按地址打开）。
     */
    accessMode() {
      const a = this.currentAgent
      if (!a) return ''
      if (a.accessMode) return a.accessMode
      if (a.chatEnabled !== false) return 'EMBED_CHAT'
      return a.agentUrl ? 'NEW_TAB' : ''
    },
    /** 外部打开模式（系统浏览器 / 新页签） */
    isExternalMode() {
      return this.accessMode === 'EXTERNAL_BROWSER' || this.accessMode === 'NEW_TAB'
    },
    /** 打开按钮文案随模式变化 */
    openButtonText() {
      if (this.accessMode === 'EXTERNAL_BROWSER') return '用系统浏览器打开'
      if (this.accessMode === 'NEW_TAB') return '新页签打开'
      return '打开智能体地址'
    },
    /** 当前智能体是否支持平台内对话（模式为 EMBED_CHAT 且已绑定密钥） */
    chatEnabled() {
      return this.accessMode === 'EMBED_CHAT'
        && !!(this.currentAgent && this.currentAgent.chatEnabled !== false)
    },
    // 上下分区：收藏在前，未收藏在后；超市的卡不进收藏（收藏表按主键归档，两者不混）
    sections() {
      const secs = []
      if (this.favoritedAgents.length) {
        secs.push({ key: 'fav', title: '我的收藏', list: this.favoritedAgents })
      }
      secs.push({ key: 'all', title: '所有智能体', list: this.filteredSupermarket.concat(this.unfavoritedAgents) })
      return secs
    }
  },
  async mounted() {
    // 进入市场页先用服务端登录信息校准当前用户，再拉取「我的收藏」。
    // SDK / 微前端 props 都是挂载时的快照，切换账号后可能仍是上一个账号，
    // 不校准就会出现两个账号共用同一份收藏清单。
    // 每次进入市场页都向平台校准当前登录用户（带 X-Access-Token，服务端说了算）。
    // 本地 sessionStorage / 微前端 props 可能停留在上一个账号——强刷也无济于事，
    // 因为门户 SDK 写入的仍是旧快照。只有服务端按登录凭证返回的用户才可信。
    await syncCurrentUserFromServer()
    this.fetchList()
    this.loadFavorites()
    this.loadTags()
    // 超市的目录与状态：独立后端，失败不影响同事的目录
    this.loadSupermarket()
    this.loadCapacity()
    this.startCapacityTimer()
    this.startUserWatch()
  },
  // 门户在 SPA 内切换账号时不会重新 mount，页面重新激活时校验用户是否已变
  activated() {
    this.reloadFavoritesIfUserChanged()
  },
  beforeDestroy() {
    this.stopUserWatch()
    this.stopCapacityTimer()
  },
  methods: {
    async fetchList() {
      this.loading = true
      try {
        const res = await agentService.list({ pageNum: 1, pageSize: 500, status: 'PUBLISHED' })
        this.agents = (res && res.data) || []
      } catch (e) {
        this.agents = []
      } finally {
        this.loading = false
      }
    },
    async loadTags() {
      try {
        const res = await agentService.listTags()
        this.categories = ((res && res.data) || []).map(t => t.tagName)
      } catch (e) {
        /* 忽略，保留空分类 */
      }
    },
    /**
     * 拉超市目录。
     *
     * <p>后端没升级、网络不通、跨域被拦——任何一种都只让「我的 10 张卡」不显示，
     * 同事的目录照常工作。所以这里静默失败，只在控制台留一行，不弹错误提示。</p>
     */
    async loadSupermarket() {
      try {
        const items = await listSupermarket()
        this.supermarketItems = items
        // 超市的分类可能不在同事的标签表里，补进筛选下拉，否则按分类筛不到这 10 张
        const extra = []
        items.forEach(i => {
          if (i.category && this.categories.indexOf(i.category) < 0) extra.push(i.category)
        })
        if (extra.length) this.categories = this.categories.concat(extra)
      } catch (e) {
        this.supermarketItems = []
      }
    },
    /** 拉运行状态（只对超市卡片有意义；同事的卡没有算力口径） */
    async loadCapacity() {
      try {
        const list = await listCapacity()
        if (!list.length) {
          this.capacityWarning = '运行状态未启用，卡片不显示忙闲'
          this.capacityMap = {}
          return
        }
        this.capacityMap = toCapacityMap(list)
        this.capacityWarning = ''
      } catch (e) {
        // 拿不到最新状态时解除拦截：旧值不能再用来拦人
        const cleared = {}
        Object.keys(this.capacityMap).forEach(code => {
          cleared[code] = Object.assign({}, this.capacityMap[code], { blocked: false })
        })
        this.capacityMap = cleared
        this.capacityWarning = ''
      }
    },
    startCapacityTimer() {
      this.stopCapacityTimer()
      this.capacityTimer = setInterval(() => {
        this.loadCapacity()
      }, 60000)
    },
    stopCapacityTimer() {
      if (this.capacityTimer) {
        clearInterval(this.capacityTimer)
        this.capacityTimer = null
      }
    },
    /** 某张超市卡的运行状态 */
    capacityOf(agent) {
      return agent && agent.agentCode ? this.capacityMap[agent.agentCode] : null
    },
    capacityClass,
    capacityLabel,
    /** 超市卡片的模式角标文案 */
    smModeText(agent) {
      return modeText(agent && agent.smMode)
    },
    onCategorySelect({ key }) {
      this.category = key || ''
    },
    onSortSelect({ key }) {
      if (key) this.sortBy = key
    },
    /** 时间统一转毫秒（兼容时间戳数字与字符串），用于排序 */
    timeValue(t) {
      if (!t) return 0
      const s = String(t)
      if (/^\d+$/.test(s) && s.length >= 10) return Number(s)
      const d = new Date(s.replace(/-/g, '/'))
      return isNaN(d.getTime()) ? 0 : d.getTime()
    },
    /** 展示格式：2026/10/14 19:30 */
    formatDate(t) {
      if (!t) return ''
      const s = String(t)
      if (/^\d+$/.test(s) && s.length >= 10) {
        const d = new Date(Number(s))
        const p = n => (n < 10 ? '0' : '') + n
        return d.getFullYear() + '/' + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
      }
      const v = s.replace(/-/g, '/')
      return v.length >= 16 ? v.slice(0, 16) : v
    },
    /** 评分格式化：保留一位小数（4.5），无评分显示 — */
    formatRating(r) {
      if (r == null || isNaN(Number(r))) return '—'
      return Number(r).toFixed(1)
    },
    /** 头像渐变：按名称 hash 生成固定色，提升列表辨识度 */
    avatarGradient(name) {
      const s = String(name || 'A')
      let h = 0
      for (let i = 0; i < s.length; i++) {
        h = (h * 31 + s.charCodeAt(i)) % 360
      }
      return 'linear-gradient(135deg, hsl(' + h + ', 68%, 58%), hsl(' + ((h + 45) % 360) + ', 72%, 48%))'
    },
    /** 解析智能体的应用模式（老数据按「有密钥→平台内对话，否则按地址打开」兜底） */
    modeOf(agent) {
      if (!agent) return ''
      if (agent.accessMode) return agent.accessMode
      if (agent.chatEnabled !== false) return 'EMBED_CHAT'
      return agent.agentUrl ? 'NEW_TAB' : ''
    },
    /** 是否为「外部打开」模式（系统浏览器 / 新页签） */
    isExternalAgent(agent) {
      const mode = this.modeOf(agent)
      return mode === 'EXTERNAL_BROWSER' || mode === 'NEW_TAB'
    },
    /**
     * 卡片点击：外部模式的智能体直接打开浏览器，不再弹平台内对话窗。
     * <p>平台内对话模式维持原行为（弹窗 + 会话）。</p>
     */
    onCardClick(agent) {
      if (!agent) return
      // 超市的卡走自己的链路（签票→IdP→免密进入），不参与同事的三模式判定
      if (isSupermarket(agent)) {
        openSupermarket(agent, { message: this.$message, capacity: this.capacityOf(agent) })
        return
      }
      const mode = this.modeOf(agent)
      if (mode === 'EXTERNAL_BROWSER' || mode === 'NEW_TAB') {
        if (!agent.agentUrl) {
          this.$message.warning('该智能体未配置访问地址，请联系管理员补充')
          return
        }
        this.openExternal(agent, mode)
        return
      }
      this.openDetail(agent)
    },
    /**
     * 直接打开外部地址：新窗口（系统浏览器）或新页签。
     * <p>注意：window.open 必须在点击事件同步调用，先打开再异步上报次数，
     * 否则会被浏览器当成弹窗拦截。</p>
     */
    openExternal(agent, mode) {
      const features = mode === 'EXTERNAL_BROWSER' ? 'width=1280,height=860' : ''
      const win = window.open(agent.agentUrl, '_blank', features)
      if (!win) {
        this.$message.warning('浏览器拦截了新窗口，请允许本站弹窗后重试')
        return
      }
      try { win.opener = null } catch (e) { /* 跨域时忽略 */ }
      // 记录打开次数与调用日志（失败不影响打开）
      try { agentService.use(agent.id).catch(function () { /* 忽略 */ }) } catch (e) { /* 忽略 */ }
      this.$message.success(mode === 'EXTERNAL_BROWSER' ? '已在新窗口打开智能体' : '已在新页签打开智能体')
    },
    openDetail(agent) {
      this.currentAgent = agent
      this.reviews = []
      this.reviewForm = { rating: 0, content: '' }
      this.reviewPage = 1
      this.reviewTotal = 0
      this.reviewDrawerVisible = false
      this.detailVisible = true
      this.loadReviews()
      // 使用次数改由对话接口在服务端计数（一次提问 = 一次使用），此处不再重复上报
    },
    /** 关闭使用弹窗（弹窗内组件随之销毁，进行中的流式回答会被中断） */
    closeDetail() {
      this.detailVisible = false
      this.reviewDrawerVisible = false
    },
    statusText(s) {
      return { PUBLISHED: '已发布', OFFLINE: '已下架', DRAFT: '草稿' }[s] || s || '-'
    },
    statusColor(s) {
      return { PUBLISHED: 'green', OFFLINE: 'default', DRAFT: 'orange' }[s] || 'default'
    },
    openReviewDrawer() {
      this.reviewDrawerVisible = true
    },
    /** 市场卡片直接查看评论：无需点开智能体 */
    openQuickReviews(agent) {
      this.currentAgent = agent
      this.reviews = []
      this.reviewForm = { rating: 0, content: '' }
      this.reviewPage = 1
      this.reviewTotal = 0
      this.reviewDrawerVisible = false
      this.reviewQuickVisible = true
      this.loadReviews()
    },
    /** 从评论抽屉进入智能体使用页 */
    openAgentFromQuick() {
      this.reviewQuickVisible = false
      this.openDetail(this.currentAgent)
    },
    /**
     * 打开智能体地址。
     *
     * <p>浏览器无法指定用 IE 还是 Chrome，只能按「新窗口 / 新页签」区分：
     * EXTERNAL_BROWSER 打开独立窗口（系统默认浏览器），NEW_TAB 打开新页签。</p>
     */
    openAgentUrl() {
      const url = this.currentAgent && this.currentAgent.agentUrl
      if (!url) {
        this.$message.warning('该智能体未配置访问地址，请联系管理员补充')
        return
      }
      if (this.accessMode === 'EXTERNAL_BROWSER') {
        window.open(url, '_blank', 'noopener,noreferrer,width=1280,height=860')
      } else {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    },
    async loadFavorites() {
      const uid = currentUserId()
      try {
        const res = await agentService.myFavorites()
        const map = {}
        ;((res && res.data) || []).forEach(a => { map[a.id] = true })
        this.favorited = map
        this.favOwnerId = uid
      } catch (e) {
        /* 忽略 */
      }
    },
    /**
     * 切换账号后刷新收藏状态。
     * 收藏按用户隔离，若沿用上一个用户的 map，
     * 会出现「A 的收藏显示在 B 的列表里」的串号现象。
     */
    reloadFavoritesIfUserChanged() {
      const uid = currentUserId()
      if (uid && this.favOwnerId && uid !== this.favOwnerId) {
        this.favorited = {}
        this.loadFavorites()
        this.fetchList()
      }
    },
    /**
     * 启动账号变化检测（3 秒一次，仅读 sessionStorage，开销可忽略）。
     * 门户若在单页内直接切换账号，子应用不会重新挂载、也不会触发 activated，
     * 只能靠轮询发现身份变化，否则会一直沿用上一个账号的收藏状态。
     */
    startUserWatch() {
      this.stopUserWatch()
      this.userWatchTimer = setInterval(() => {
        // 先向服务端校准（本地快照可能停留在上一个账号），再检测是否变化
        syncCurrentUserFromServer().then(() => {
          this.reloadFavoritesIfUserChanged()
        })
      }, 10000)
    },
    stopUserWatch() {
      if (this.userWatchTimer) {
        clearInterval(this.userWatchTimer)
        this.userWatchTimer = null
      }
    },
    isFavorited(id) {
      return !!this.favorited[id]
    },
    async toggleFavorite(agent) {
      const id = agent.id
      if (this.isFavorited(id)) {
        this.$set(this.favorited, id, false)
        this.$set(agent, 'favoriteCount', Math.max((agent.favoriteCount || 0) - 1, 0))
        try {
          await agentService.unfavorite(id)
        } catch (e) {
          this.$set(this.favorited, id, true)
          this.$set(agent, 'favoriteCount', (agent.favoriteCount || 0) + 1)
        }
      } else {
        this.$set(this.favorited, id, true)
        this.$set(agent, 'favoriteCount', (agent.favoriteCount || 0) + 1)
        try {
          await agentService.favorite(id)
        } catch (e) {
          this.$set(this.favorited, id, false)
          this.$set(agent, 'favoriteCount', Math.max((agent.favoriteCount || 0) - 1, 0))
        }
      }
    },
    onRateChange(value) {
      this.reviewForm.rating = value
    },
    /** 给顶级评论挂上交互态字段（回复顶级评论：parentId=自身id, replyTo=null） */
    decorateReview(r) {
      return Object.assign({}, r, {
        _repliesOpen: false,
        _replyInputOpen: false,
        _replyText: '',
        _replySubmitting: false,
        _replies: null,
        _replyRootId: r.id,
        _replyTo: null,
        _replyToUserName: ''
      })
    },
    /** 给回复挂上交互态字段（回复该回复：parentId=顶级评论id, replyTo=该回复id） */
    decorateReply(rp) {
      const name = rp.userName || rp.userId || '匿名用户'
      return Object.assign({}, rp, {
        _replyInputOpen: false,
        _replyText: '',
        _replySubmitting: false,
        _replyRootId: rp.parentId,
        _replyTo: rp.id,
        _replyToUserName: name
      })
    },
    async loadReviews() {
      if (!this.currentAgent) return
      this.reviewLoading = true
      try {
        const res = await agentService.reviews(this.currentAgent.id, { pageNum: 1, pageSize: 10 })
        this.reviews = ((res && res.data) || []).map(r => this.decorateReview(r))
        this.reviewTotal = (res && res.total) || 0
        this.reviewPage = 1
      } catch (e) {
        this.reviews = []
        this.reviewTotal = 0
      } finally {
        this.reviewLoading = false
      }
    },
    async loadMoreReviews() {
      if (!this.currentAgent || this.reviewLoadingMore) return
      this.reviewLoadingMore = true
      try {
        const next = this.reviewPage + 1
        const res = await agentService.reviews(this.currentAgent.id, { pageNum: next, pageSize: 10 })
        const arr = ((res && res.data) || []).map(r => this.decorateReview(r))
        this.reviews = this.reviews.concat(arr)
        this.reviewPage = next
        this.reviewTotal = (res && res.total) || this.reviewTotal
      } catch (e) {
        /* 拦截器已提示 */
      } finally {
        this.reviewLoadingMore = false
      }
    },
    async submitReview() {
      if (!this.reviewForm.rating) {
        this.$message.warning('请先选择评分（1~5 星）')
        return
      }
      this.reviewSubmitting = true
      try {
        await agentService.review(this.currentAgent.id, {
          rating: this.reviewForm.rating,
          content: this.reviewForm.content || undefined,
          userName: this.getCurrentUserName()
        })
        this.$message.success('评价成功')
        this.reviewForm = { rating: 0, content: '' }
        await this.loadReviews()
        this.refreshDetailRating()
      } catch (e) {
        /* 拦截器已提示错误 */
      } finally {
        this.reviewSubmitting = false
      }
    },
    toggleReplyInput(r) {
      r._replyInputOpen = !r._replyInputOpen
      if (r._replyInputOpen) r._replyText = ''
    },
    async toggleReplies(r) {
      if (!r._repliesOpen && !r._replies) {
        try {
          const res = await agentService.reviewReplies(this.currentAgent.id, r.id)
          this.$set(r, '_replies', ((res && res.data) || []).map(rp => this.decorateReply(rp)))
        } catch (e) {
          this.$set(r, '_replies', [])
        }
      }
      r._repliesOpen = !r._repliesOpen
    },
    /** 刷新某顶级评论的回复列表（回复提交后调用，乐观 +1 计数） */
    async refreshReplies(rootId) {
      const r = this.reviews.find(x => x.id === rootId)
      if (!r) return
      try {
        const res = await agentService.reviewReplies(this.currentAgent.id, rootId)
        this.$set(r, '_replies', ((res && res.data) || []).map(rp => this.decorateReply(rp)))
      } catch (e) { /* 忽略 */ }
      this.$set(r, 'replyCount', (r.replyCount || 0) + 1)
    },
    async submitReply(owner) {
      const text = (owner._replyText || '').trim()
      if (!text) {
        this.$message.warning('请输入回复内容')
        return
      }
      owner._replySubmitting = true
      try {
        await agentService.review(this.currentAgent.id, {
          content: text,
          parentId: owner._replyRootId,
          replyTo: owner._replyTo,
          replyToUserName: owner._replyToUserName,
          userName: this.getCurrentUserName()
        })
        this.$message.success('回复成功')
        owner._replyText = ''
        owner._replyInputOpen = false
        // 刷新顶级评论的回复列表与计数，并展开
        await this.refreshReplies(owner._replyRootId)
        const root = this.reviews.find(x => x.id === owner._replyRootId)
        if (root) root._repliesOpen = true
      } catch (e) {
        /* 拦截器已提示 */
      } finally {
        owner._replySubmitting = false
      }
    },
    async refreshDetailRating() {
      try {
        const res = await agentService.detail(this.currentAgent.id)
        if (res && res.data) {
          this.$set(this.currentAgent, 'rating', res.data.rating)
          this.$set(this.currentAgent, 'ratingCount', res.data.ratingCount)
          const idx = this.agents.findIndex(a => a.id === this.currentAgent.id)
          if (idx >= 0) {
            this.$set(this.agents[idx], 'rating', res.data.rating)
            this.$set(this.agents[idx], 'ratingCount', res.data.ratingCount)
          }
        }
      } catch (e) {
        /* 忽略 */
      }
    },
    getCurrentUserName() {
      // 统一走 userContext；该姓名同时作为 X-User-Name 请求头下发，
      // 后端以请求头为准落库 USER_NAME，不再信任请求体传入的姓名（防冒名）。
      return currentUserName()
    },
    formatTime(t) {
      if (!t) return ''
      const s = String(t)
      if (/^\d+$/.test(s) && s.length >= 10) {
        const d = new Date(Number(s))
        const mm = (d.getMonth() + 1 < 10 ? '0' : '') + (d.getMonth() + 1)
        const dd = (d.getDate() < 10 ? '0' : '') + d.getDate()
        return d.getFullYear() + '-' + mm + '-' + dd
      }
      return s.length >= 16 ? s.slice(0, 16) : s
    }
  }
}
</script>

<style scoped>
.agent-market-container {
  padding: 24px;
  background: #f1f5f9;
  min-height: 100%;
}
.market-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.market-header h2 {
  margin: 0 0 4px;
  font-size: 22px;
  color: #16324f;
}
.subtitle {
  margin: 0;
  color: #8c8c8c;
  font-size: 13px;
}
/* 精简筛选栏（文本下拉 + 圆角搜索框） */
.filter-bar {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 18px;
}
.filter-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #16324f;
  cursor: pointer;
  user-select: none;
}
.filter-trigger:hover .filter-value {
  color: #8b5cf6;
}
.filter-value {
  font-weight: 500;
}
.filter-caret {
  font-size: 10px;
  color: #8c8c8c;
}
.filter-search {
  width: 220px;
  margin-left: auto;
  border: none;
  background: #eef1f5;
  border-radius: 18px;
  box-shadow: none;
}
.filter-search:focus {
  box-shadow: none;
}
/* 分区（小号灰字标题，对齐参考图「星标 / 所有应用」） */
.section-block {
  margin-bottom: 28px;
}
.section-title {
  font-size: 13px;
  color: #6b7280;
  margin-bottom: 12px;
}
/* 卡片 */
.agent-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}
.agent-card {
  position: relative;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 18px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 3px rgba(22, 50, 79, 0.04);
}
/* 性能提示角标：右上角小圆点 + 文字，绿=可用 黄=较忙 红=已满 灰=离线/未知 */
.card-status {
  position: absolute;
  top: 12px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  line-height: 1;
  color: #8c8c8c;
}
.card-status::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  margin-right: 3px;
  background: currentColor;
}
.card-status.is-ok {
  color: #389e0d;
}
.card-status.is-busy {
  color: #d48806;
}
.card-status.is-full {
  color: #cf1322;
}
.agent-card:hover {
  border-color: #8b5cf6;
  box-shadow: 0 6px 18px rgba(139, 92, 246, 0.12);  transform: translateY(-2px);
}
/* 完整卡片等高，footer 贴底，避免描述长短导致高低参差 */
.agent-card:not(.compact-card) {
  min-height: 214px;
  display: flex;
  flex-direction: column;
}
.agent-card:not(.compact-card) .card-footer {
  margin-top: auto;
}
.card-top {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}
.agent-avatar {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: linear-gradient(135deg, #8b5cf6, #06b6d4);
  color: #fff;
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.agent-avatar.large {
  width: 48px;
  height: 48px;
  font-size: 20px;
}
.agent-avatar.small {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  font-size: 15px;
  margin-right: 12px;
}
/* 收藏区紧凑卡片 */
.compact-card {
  display: flex;
  align-items: center;
  padding: 14px 16px;
}
.compact-main {
  flex: 1;
  min-width: 0;
}
.compact-main .card-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.compact-main .card-meta {
  margin-top: 2px;
}
.card-title-wrap {
  margin-left: 12px;
  flex: 1;
  min-width: 0;
}
.card-title {
  font-weight: 600;
  color: #16324f;
  font-size: 15px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-meta {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 2px;
}
.fav-icon {
  font-size: 16px;
  color: #bfbfbf;
  margin-left: 6px;
  cursor: pointer;
  transition: color 0.2s;
  flex-shrink: 0;
}
.fav-icon:hover {
  color: #8b5cf6;
}
.fav-icon.favorited {
  color: #f5222d;
}
.card-type-tag {
  margin-top: 4px;
  line-height: 18px;
}
.card-desc {
  font-size: 13px;
  color: #595959;
  line-height: 1.6;
  min-height: 42px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-stats {
  display: flex;
  gap: 14px;
  margin: 10px 0 12px;
  font-size: 12px;
  color: #8c8c8c;
}
.card-stats .stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.stat-click {
  cursor: pointer;
  transition: color 0.2s;
}
.stat-click:hover {
  color: #8b5cf6;
  text-decoration: underline;
}
.quick-review-top {
  margin-bottom: 14px;
}
.section-empty {
  padding: 40px 0;
}
.list-skeleton {
  padding: 4px 0;
}
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.skeleton-grid .ant-skeleton {
  padding: 18px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
}
/* 卡片右上角操作区：评论 + 收藏 */
.card-top-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.card-action-icon {
  font-size: 15px;
  color: #bfbfbf;
  cursor: pointer;
  transition: color 0.2s;
}
.card-action-icon:hover {
  color: #8b5cf6;
}
.card-footer {
  display: flex;
  align-items: center;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f2f5;
  font-size: 12px;
  color: #8c8c8c;
}
.card-arrow {
  margin-left: auto;
  color: #8b5cf6;
  font-size: 16px;
}
/* 使用弹窗（人机交互界面） */
.detail-dialog-header {
  display: flex;
  align-items: center;
  gap: 16px;
  /* 给右上角关闭按钮留位（antd 关闭按钮 56×56），避免操作按钮被遮住 */
  padding-right: 48px;
}
.detail-title {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}
.detail-title-text {
  margin-left: 12px;
  min-width: 0;
}
.detail-name {
  font-size: 18px;
  font-weight: 600;
  color: #16324f;
}
.detail-meta {
  font-size: 12px;
  color: #8c8c8c;
  margin-top: 2px;
}
.meta-tag {
  margin-left: 6px;
}
.detail-actions {
  flex-shrink: 0;
  display: flex;
  gap: 8px;
}
.usage-panel {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fafbfc;
  overflow: hidden;
}
.usage-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 80px 0;
  text-align: center;
}
.review-count-badge {
  display: inline-block;
  min-width: 16px;
  margin-left: 4px;
  padding: 0 5px;
  border-radius: 9px;
  background: #8b5cf6;
  color: #fff;
  font-size: 11px;
  line-height: 16px;
}
/* 评价与讨论抽屉 */
.review-drawer-body {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.review-scroll {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}
.review-form.review-form-fixed {
  margin: 12px 0 0;
  padding: 12px 0 0;
  background: #fff;
  border: 0;
  border-top: 1px solid #f0f2f5;
  border-radius: 0;
  flex-shrink: 0;
}
.review-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 12px;
  font-size: 13px;
  color: #16324f;
  font-weight: 600;
}
.review-hint {
  font-size: 12px;
  color: #8c8c8c;
  font-weight: 400;
}
.review-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 6px;
  font-size: 12px;
  color: #8c8c8c;
}
.review-interact a {
  margin-right: 4px;
}
.review-reply-toggle {
  color: #8b5cf6;
  cursor: pointer;
}
.review-reply-toggle:hover {
  color: #7c3aed;
}
.reply-input-wrap {
  margin-top: 8px;
}
.reply-input-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}
.reply-list {
  margin-top: 10px;
  padding-left: 12px;
  border-left: 2px solid #f0f2f5;
}
.reply-item {
  font-size: 13px;
  line-height: 1.7;
  color: #595959;
  margin-bottom: 8px;
}
.reply-line {
  word-break: break-word;
}
.reply-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 2px;
}
.reply-arrow {
  color: #8c8c8c;
}
.reply-to {
  color: #8b5cf6;
}
.reply-user {
  color: #16324f;
  font-weight: 500;
}
.reply-content {
  word-break: break-word;
}
.reply-time {
  display: block;
  font-size: 11px;
  color: #bfbfbf;
}
.review-more {
  margin-top: 16px;
}
.review-form {
  background: #fafbfc;
  border: 1px solid #f0f2f5;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
}
.review-rate-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
.review-label {
  font-size: 13px;
  color: #595959;
  margin-right: 12px;
}
.review-rate-text {
  margin-left: 8px;
  font-size: 13px;
  color: #8b5cf6;
}
.review-submit-row {
  text-align: right;
  margin-top: 8px;
}
.review-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.review-item {
  display: flex;
}
.review-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #8b5cf6, #06b6d4);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-right: 10px;
}
.review-main {
  flex: 1;
  min-width: 0;
}
.review-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.review-user {
  font-size: 13px;
  font-weight: 600;
  color: #16324f;
}
.review-rate {
  font-size: 12px;
}
.review-content {
  font-size: 13px;
  color: #595959;
  line-height: 1.6;
  margin-top: 4px;
  word-break: break-word;
}
.review-time {
  font-size: 12px;
  color: #bfbfbf;
  margin-top: 4px;
}
/* 页面内主色统一为品牌紫 */
:deep(.ant-btn-primary) {
  background-color: #8b5cf6;
  border-color: #8b5cf6;
}
:deep(.ant-btn-primary:hover),
:deep(.ant-btn-primary:focus) {
  background-color: #7c4dff;
  border-color: #7c4dff;
}
</style>

<!-- 非 scoped：抽屉渲染到 body，需全局样式；并做窄屏自适应 -->
<style>
.review-drawer-wrap .ant-btn-primary {
  background-color: #8b5cf6;
  border-color: #8b5cf6;
}
.review-drawer-wrap .ant-btn-primary:hover,
.review-drawer-wrap .ant-btn-primary:focus {
  background-color: #7c4dff;
  border-color: #7c4dff;
}
/* 使用弹窗自适应：屏幕不足 1180px 时跟随视口收窄 */
@media (max-width: 1200px) {
  .agent-detail-modal .ant-modal {
    width: calc(100vw - 48px) !important;
    max-width: 1180px;
  }
}
@media (max-width: 768px) {
  .review-drawer-wrap .ant-drawer-content-wrapper {
    width: 100% !important;
  }
  .agent-detail-modal .ant-modal {
    width: calc(100vw - 16px) !important;
    margin: 8px auto;
  }
  .detail-dialog-header {
    flex-wrap: wrap;
  }
}
</style>
