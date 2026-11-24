<!--
  平台入口页面组件
  功能：作为数据管理平台的总入口，提供平台入口页、数据管理平台和业务数据平台三种视图模式，通过动态组件切换不同功能页面
-->
<template>
  <!--
    统一弹层容器（2026-11-17）
    ------------------------------------------------------------
    问题：App.vue 的全局 ConfigProvider 用 formatPop 决定弹层挂载点，
    在微前端模式（window.__POWERED_BY_WUJIE__）下返回 node.parentNode。
    于是 popconfirm / tooltip / dropdown 被挂进 a-table 的滚动容器内部，
    被祖先的 overflow: hidden|auto 裁剪 —— 表现为「确认框卡在报表区域里」，
    z-index 调多高都无效（裁剪发生在祖先的绘制上下文里）。
    本地开发不走微前端，直接挂 document.body，所以一直正常。

    解决：模块内再包一层 a-config-provider，弹层统一挂 document.body。
    组件级 ConfigProvider 优先级高于全局，只影响数据治理模块，
    不改 App.vue（平台级文件），也不影响其它模块。
    实测覆盖：本模块 53 处表格内弹层（22 处表格带 :scroll 的必然被裁剪）。
  -->
  <a-config-provider :getPopupContainer="popupToBody">
  <div class="db-monitor-index dg-scope">
    <!-- 平台入口页 -->
    <div v-if="currentPlatform === 'entry'" class="platform-entry">
      <!-- 动态粒子背景 -->
      <canvas ref="particleCanvas" class="particle-canvas"></canvas>
      <!-- 扫描线光效 -->
      <div class="scan-line"></div>
      <!-- 点阵网格叠加层 -->
      <div class="grid-overlay"></div>
      <div class="entry-container">
        <div class="entry-header entry-anim-1">
          <!-- 品牌Logo：十翼图形 + 航枢文字 -->
          <div class="brand-logo">
            <svg class="brand-logo-svg" viewBox="0 0 64 64" width="64" height="64">
              <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="2"/>
              <!-- 十字旋翼 - 水平 -->
              <rect x="28" y="6" width="8" height="20" rx="3" fill="rgba(255,255,255,0.9)"/>
              <!-- 十字旋翼 - 垂直 -->
              <rect x="6" y="28" width="20" height="8" rx="3" fill="rgba(255,255,255,0.9)"/>
              <!-- 中心轴承 -->
              <circle cx="32" cy="32" r="6" fill="#2563EB" stroke="#fff" stroke-width="1.5"/>
              <!-- 旋翼尖端装饰 -->
              <circle cx="32" cy="8" r="2.5" fill="#60a5fa"/>
              <circle cx="32" cy="56" r="2.5" fill="#60a5fa"/>
              <circle cx="8" cy="32" r="2.5" fill="#60a5fa"/>
              <circle cx="56" cy="32" r="2.5" fill="#60a5fa"/>
            </svg>
            <div class="brand-text">
              <span class="brand-name">航枢</span>
              <span class="brand-sub">HangShu</span>
            </div>
          </div>
          <h1 class="main-title">数据库结构监控与数据资产平台</h1>
          <p class="sub-title">Database Structure Monitoring &amp; Data Asset Platform</p>
          <p class="version-tag">V5.4.0</p>
        </div>
        <!-- 平台选择卡片区域 -->
        <div class="platform-cards entry-anim-2">
          <!-- 治理工作台卡片 -->
          <div class="platform-card card-blue" @click="enterPlatform('admin')">
            <div class="card-icon">
              <svg-icon icon-class="database" class-name="icon-database" />
            </div>
            <h2 class="card-title">治理工作台</h2>
            <p class="card-subtitle">面向数据管理者 / DBA · 全链路数据治理与管理</p>
            <!-- 功能特性列表 -->
            <div class="card-features">
              <div class="feature-item">
                <svg-icon icon-class="dashboard" class-name="feature-icon" />
                <span>数据总览</span>
              </div>
              <div class="feature-item">
                <svg-icon icon-class="database" class-name="feature-icon" />
                <span>元数据管理</span>
              </div>
              <div class="feature-item">
                <svg-icon icon-class="warning" class-name="feature-icon" />
                <span>数据质量</span>
              </div>
              <div class="feature-item">
                <svg-icon icon-class="safety-certificate" class-name="feature-icon" />
                <span>数据安全</span>
              </div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入治理工作台
              <a-icon type="arrow-right" />
            </a-button>
          </div>
          <!--
            服务门户卡片已下线（2026-11-07）：
            业务端模块（数据工作台 / 业务看板 / 服务门户 6 项）整体暂缓建设，
            当前只保留治理工作台；后期重启业务端时恢复此卡片与 businessMenuGroups。
          -->
        </div>
      </div>
    </div>

    <!-- 治理工作台 -->
    <div v-else-if="currentPlatform === 'admin'" class="admin-platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <!-- 左侧侧边栏 -->
        <div class="platform-sidebar sidebar-admin" :class="{ collapsed: sidebarCollapsed }">
          <!-- 品牌Logo区域 -->
          <div class="platform-logo" @click="backToEntry">
            <!-- 十翼Logo -->
            <svg class="logo-svg" viewBox="0 0 32 32" width="28" height="28">
              <circle cx="16" cy="16" r="14" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
              <rect x="13" y="3" width="6" height="10" rx="2" fill="rgba(255,255,255,0.7)"/>
              <rect x="3" y="13" width="10" height="6" rx="2" fill="rgba(255,255,255,0.7)"/>
              <circle cx="16" cy="16" r="3.5" fill="#2563EB" stroke="#fff" stroke-width="1"/>
            </svg>
            <span class="logo-text" v-show="!sidebarCollapsed">航枢</span>
          </div>
          <!-- 导航菜单区域（visibleAdminMenuGroups 过滤 hidden 项及空分组） -->
          <div class="platform-menu">
            <div class="menu-group" v-for="group in visibleAdminMenuGroups" :key="group.key">
              <div class="menu-group-title" v-show="!sidebarCollapsed">
                <span class="group-icon" v-if="group.groupIcon" v-html="getGroupSvg(group.groupIcon)"></span>
                <span>{{ group.title }}</span>
              </div>
              <div v-if="sidebarCollapsed" class="menu-group-separator">
                <span class="group-sep-icon" v-if="group.groupIcon" v-html="getGroupSvg(group.groupIcon)"></span>
              </div>
              <div
                class="menu-item"
                v-for="item in group.items"
                :key="item.path"
                :class="{ active: adminCurrentPath === item.path }"
                @click="handleAdminMenuClick(item)"
                :title="sidebarCollapsed ? item.title : ''"
              >
                <svg-icon :icon-class="item.icon" class-name="menu-icon" />
                <span class="menu-text" v-show="!sidebarCollapsed">{{ item.title }}</span>
              </div>
            </div>
          </div>
          <!-- 折叠/展开按钮 -->
          <div class="sidebar-toggle" @click="toggleSidebar">
            <span class="toggle-arrow" :class="{ collapsed: sidebarCollapsed }">◀</span>
          </div>
        </div>
        <!-- 右侧主内容区 -->
        <div class="platform-main" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
          <!-- 统一顶栏：面包屑 + 标签页 + 激活标签信息行（三层合并） -->
          <div class="merged-header" v-if="adminTabStore.state.tabs.length > 0">
            <!-- 第一层：面包屑 -->
            <div class="merged-row-crumb">
              <div class="merged-crumb-left">
                <span class="crumb-item crumb-home" @click="backToEntry" title="返回平台入口">
                  <svg-icon icon-class="home" class-name="crumb-home-icon" /> 平台入口
                </span>
                <span class="crumb-sep">/</span>
                <span class="crumb-item">治理工作台</span>
                <span class="crumb-sep">/</span>
                <span class="crumb-item crumb-current">{{ adminPageTitle }}</span>
              </div>
              <div class="merged-crumb-right">
                <span class="crumb-updated">最近更新：{{ lastUpdatedLabel }}</span>
              </div>
            </div>
            <!-- 第二层：标签页条（支持拖拽平移 / 滚轮横滚 / 左右滑动，操作区固定右侧） -->
            <div class="merged-row-tabs">
              <div
                ref="tabsScroll"
                class="merged-tabs-scroll"
                @mousedown="onTabsMousedown"
                @mousemove="onTabsMousemove"
                @mouseup="endTabDrag"
                @mouseleave="endTabDrag"
                @wheel="onTabsWheel"
              >
                <div
                  v-for="tab in adminTabStore.state.tabs"
                  :key="tab.path"
                  class="merged-tab"
                  :class="{ active: tab.path === adminTabStore.state.activePath }"
                  @click="switchAdminTab(tab.path)"
                >
                  <svg-icon v-if="tab.icon" :icon-class="tab.icon" class-name="merged-tab-icon" />
                  <span class="merged-tab-title">{{ tab.title }}</span>
                  <span
                    v-if="tab.closable"
                    class="merged-tab-close"
                    @click.stop="closeAdminTab(tab.path)"
                  >×</span>
                </div>
              </div>
              <div class="merged-tab-actions">
                <span class="merged-tab-action" :class="{ disabled: !tabsOverflow }" @click="scrollTabs(-260)" title="向左滑动">‹</span>
                <span class="merged-tab-action" :class="{ disabled: !tabsOverflow }" @click="scrollTabs(260)" title="向右滑动">›</span>
                <span class="merged-tab-action" @click="clearOtherAdminTabs" title="关闭其他">⇔</span>
                <span class="merged-tab-action" @click="clearAllAdminTabs" title="关闭全部">✕</span>
              </div>
            </div>
            <!-- 第三层：激活标签信息行（大标题 + 使用说明 + 操作按钮） -->
            <div class="merged-row-info" v-if="adminTabStore.state.activeTab">
              <div class="merged-info-left">
                <span class="merged-info-bar"></span>
                <svg-icon v-if="adminTabStore.state.activeTab.icon" :icon-class="adminTabStore.state.activeTab.icon" class-name="merged-info-icon" />
                <span class="merged-info-title">{{ adminTabStore.state.activeTab.title }}</span>
                <PageGuideDrawer :page-key="adminCurrentPath" />
              </div>
              <div class="merged-info-right">
                <a-button size="small" class="merged-info-btn" @click="refreshCurrentPage">
                  <a-icon type="reload" /> 刷新
                </a-button>
                <!-- DDL 草稿本页面：多个专用操作按钮 -->
                <template v-if="adminCurrentPath === 'ddl-generator'">
                  <a-button size="small" class="merged-info-btn" @click="triggerChildAction('ddl-generator', 'clearDraft')">
                    <a-icon type="delete" /> 清空
                  </a-button>
                  <a-button size="small" class="merged-info-btn" @click="triggerChildAction('ddl-generator', 'copyDdl')">
                    <a-icon type="copy" /> 复制
                  </a-button>
                  <a-button size="small" class="merged-info-btn" @click="triggerChildAction('ddl-generator', 'downloadDdl')">
                    <a-icon type="download" /> 下载
                  </a-button>
                  <a-button size="small" type="primary" class="merged-info-btn-primary" @click="triggerChildAction('ddl-generator', 'generateDdl')">
                    <a-icon type="play-circle" /> 生成 DDL
                  </a-button>
                </template>
                <!-- 单主要操作按钮（非 DDL 页面） -->
                <a-button v-else size="small" type="primary" class="merged-info-btn-primary" v-if="hasPrimaryAction" @click="handlePrimaryAction">
                  <a-icon type="plus" /> {{ primaryActionText }}
                </a-button>
              </div>
            </div>
          </div>
          <!-- 无标签时的初始状态 -->
          <div class="merged-header-empty" v-else>
            <span class="empty-hint">请从左侧菜单选择功能模块开始工作</span>
          </div>
          <!-- 内容区域：多标签页渲染 -->
          <!-- 注意：不使用 keep-alive（Vue2 只保留首个子组件），v-show 让所有已打开页签保持挂载，状态自然保留 -->
          <div class="platform-content" :class="{ 'content-no-header': adminTabStore.state.tabs.length === 0 }">
            <component
              v-for="tab in adminTabStore.state.tabs"
              v-show="tab.path === adminTabStore.state.activePath"
              :key="tab.path"
              :ref="tab.path"
              :is="getAdminComponent(tab.component)"
              :page-params="tab.params || {}"
              @navigate="handleAdminNavigate"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 服务门户 -->
    <div v-else-if="currentPlatform === 'business'" class="business-platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <!-- 左侧侧边栏 -->
        <div class="platform-sidebar sidebar-business" :class="{ collapsed: sidebarCollapsed }">
          <!-- 品牌Logo区域 -->
          <div class="platform-logo" @click="backToEntry">
            <!-- 十翼Logo -->
            <svg class="logo-svg" viewBox="0 0 32 32" width="28" height="28">
              <circle cx="16" cy="16" r="14" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/>
              <rect x="13" y="3" width="6" height="10" rx="2" fill="rgba(255,255,255,0.7)"/>
              <rect x="3" y="13" width="10" height="6" rx="2" fill="rgba(255,255,255,0.7)"/>
              <circle cx="16" cy="16" r="3.5" fill="#38BDF8" stroke="#fff" stroke-width="1"/>
            </svg>
            <span class="logo-text" v-show="!sidebarCollapsed">航枢</span>
          </div>
          <!-- 导航菜单区域 -->
          <div class="platform-menu">
            <div class="menu-group" v-for="group in businessMenuGroups" :key="group.key">
              <div class="menu-group-title" v-show="!sidebarCollapsed">
                <span class="group-icon" v-if="group.groupIcon" v-html="getGroupSvg(group.groupIcon)"></span>
                <span>{{ group.title }}</span>
              </div>
              <div v-if="sidebarCollapsed" class="menu-group-separator">
                <span class="group-sep-icon" v-if="group.groupIcon" v-html="getGroupSvg(group.groupIcon)"></span>
              </div>
              <template v-for="item in group.items">
                <div
                  v-if="!item.hidden"
                  :key="item.path"
                  class="menu-item"
                  :class="{ active: businessCurrentPath === item.path }"
                  @click="handleBusinessMenuClick(item)"
                  :title="sidebarCollapsed ? item.title : ''"
                >
                  <svg-icon :icon-class="item.icon" class-name="menu-icon" />
                  <span class="menu-text" v-show="!sidebarCollapsed">{{ item.title }}</span>
                  <a-badge v-if="item.badge && item.badge > 0 && !sidebarCollapsed" :count="item.badge" class="menu-badge" />
                </div>
              </template>
            </div>
          </div>
          <!-- 折叠/展开按钮 -->
          <div class="sidebar-toggle" @click="toggleSidebar">
            <span class="toggle-arrow" :class="{ collapsed: sidebarCollapsed }">◀</span>
          </div>
        </div>
        <!-- 右侧主内容区 -->
        <div class="platform-main" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
          <!-- 顶部头部栏 -->
          <div class="platform-header">
            <div class="header-left">
              <span class="page-title">{{ businessPageTitle }}</span>
              <PageGuideDrawer v-if="businessCurrentPath" :page-key="businessCurrentPath" />
            </div>
            <div class="header-right">
              <!-- 消息通知图标 -->
              <a-badge :count="unreadCount" :overflow-count="99" class="msg-badge">
                <a-icon type="bell" style="font-size:18px;cursor:pointer" @click="goToMessages" />
              </a-badge>
              <!-- 面包屑导航 -->
              <a-breadcrumb>
                <a-breadcrumb-item @click="backToEntry" style="cursor:pointer">平台入口</a-breadcrumb-item>
                <a-breadcrumb-item>服务门户</a-breadcrumb-item>
                <a-breadcrumb-item>{{ businessPageTitle }}</a-breadcrumb-item>
              </a-breadcrumb>
            </div>
          </div>
          <!-- 内容区域：动态组件渲染（V4.1：keep-alive 缓存视图切换） -->
          <div class="platform-content">
            <keep-alive :max="20" :exclude="['MdmDashboard', 'MdmCockpit', 'LineageAnalysisView', 'DataFlowMapView']">
              <component :is="businessCurrentComponent" v-if="businessCurrentComponent" :page-params="businessPageParams" @navigate="handleBusinessNavigate" />
            </keep-alive>
          </div>
        </div>
      </div>
    </div>
  </div>
  </a-config-provider>
</template>

<script>
// ⚠️ 兼容性补丁必须最先执行（Vue 2.7 + ant-design-vue 1.x 的 nextTick 兼容；幂等，改造点13）
// 本 import 位于壳模块 import 序列首位，保证在其余依赖求值前生效
import '../utils/vue2-compat'

// 本地注册 SvgIcon / PageGuideDrawer / NativeDateRangePicker（替代原 main.js 的全局注册，改造点8）
import { ConfigProvider } from 'ant-design-vue'
import SvgIcon from '../components/SvgIcon.vue'
import PageGuideDrawer from '../components/PageGuideDrawer.vue'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

// V1.0：核心视图组件改为动态懒加载
const AsyncDashboardView = () => import('../views/DashboardView.vue')
const AsyncChangeLogView = () => import('../views/ChangeLogView.vue')
// 2026-09-11 质量模块重构：栏目定案为 6 个（质量总览/监控配置/检查任务/质量问题/整改中心/数据画像）
const AsyncQualityMonitorContainer = () => import('../views/QualityMonitorContainer.vue')
const AsyncQualityRuleContainer = () => import('../views/QualityRuleContainer.vue')
const AsyncQualityTaskContainer = () => import('../views/QualityTaskContainer.vue')
const AsyncQualityGovernContainer = () => import('../views/QualityGovernContainer.vue')
const AsyncQualityFixContainer = () => import('../views/QualityFixContainer.vue')
// 2026-11-07 质量明细页上线（原为孤儿页面，无菜单入口）
const AsyncAlertRuleConfigView = () => import('../views/AlertRuleConfigView.vue')
// 2026-11-09 M2：DerivedQualityRulesView / WarehouseQualityRuleView 不再是独立菜单，
//                改为 QualityRuleContainer 的内部页签，故移除这里的懒加载注册
const AsyncSamplingLogView = () => import('../views/SamplingLogView.vue')
// 2026-11-07 资产检索上线
const AsyncAssetSearchView = () => import('../views/AssetSearchView.vue')
// V5.3：元数据管理模块精简 — SchemaView + AITableView → MetaWorkspaceContainer（含 SchemaBrowser + AITableCreator）
const AsyncMetaWorkspaceContainer = () => import('../views/MetaWorkspaceContainer.vue')
const AsyncMetaConfigCenter = () => import('../views/MetaConfigCenter.vue')
// V5.3：血缘与关系模块精简 — 7 个子视图合并为 2 个 Container
const AsyncLineageAnalysisContainer = () => import('../views/LineageAnalysisContainer.vue')
const AsyncRelationManageContainer = () => import('../views/RelationManageContainer.vue')
const AsyncTableMetaManageView = () => import('../views/TableMetaManageView.vue')
const AsyncDataProfilingContainer = () => import('../views/DataProfilingContainer.vue')
const AsyncAuditReportView = () => import('../views/AuditReportView.vue')
const AsyncTableGrowthView = () => import('../views/TableGrowthView.vue')
const AsyncApiBuilderView = () => import('../views/ApiBuilderView.vue')
const AsyncApiManagementView = () => import('../views/ApiManagementView.vue')
const AsyncApiMarketView = () => import('../views/ApiMarketView.vue')
const AsyncApiKeyManageView = () => import('../views/ApiKeyManageView.vue')

// V5.3：数据标准模块精简 — 5 个子视图合并为 2 个 Container
const AsyncStandardManageContainer = () => import('../views/StandardManageContainer.vue')
const AsyncStandardApplyContainer = () => import('../views/StandardApplyContainer.vue')
// V5.3：数据安全模块精简 — 9 个子视图合并为 3 个 Container
const AsyncSecurityOverviewContainer = () => import('../views/SecurityOverviewContainer.vue')
const AsyncSecurityGovernanceContainer = () => import('../views/SecurityGovernanceContainer.vue')
const AsyncSecurityPolicyContainer = () => import('../views/SecurityPolicyContainer.vue')

// V3.4：字段/行级权限管理模块
const AsyncDataPermApply = () => import('../views/DataPermApply.vue')
const AsyncMyPermRequests = () => import('../views/MyPermRequests.vue')

// V3.5：治理评分看板
const AsyncGovernanceScoreDashboard = () => import('../views/GovernanceScoreDashboard.vue')

// V3.7：治理运营模块（P1 — 智能诊断）
const AsyncDiagnoseView = () => import('../views/DiagnoseView.vue')

// V3.7：数据安全扩展（P2 — 审计日志/风险总览）

// V3.7：变更管理扩展（P2 — 影响分析；StructureMonitorView 已废弃 V5.3）
const AsyncImpactAnalysisView = () => import('../views/ImpactAnalysisView.vue')

// V3.7：数据服务扩展（P2 — 服务监控）
const AsyncServiceMonitorView = () => import('../views/ServiceMonitorView.vue')

// V3.7：业务端扩展（P1 — 全局搜索/数据预览/快捷入口/我的权限/用量统计）
const AsyncGlobalSearchView = () => import('../views/GlobalSearchView.vue')
const AsyncDataPreviewView = () => import('../views/DataPreviewView.vue')
const AsyncMyPermissionsView = () => import('../views/MyPermissionsView.vue')
const AsyncUsageStatsView = () => import('../views/UsageStatsView.vue')

// V3.8.0：业务端扩展（变更通知/质量预警/查询历史）+ 管理端（治理日历）
const AsyncChangeFeedView = () => import('../views/ChangeFeedView.vue')
const AsyncQualityAlertView = () => import('../views/QualityAlertView.vue')
const AsyncQueryHistoryView = () => import('../views/QueryHistoryView.vue')
const AsyncGovernanceCalendarView = () => import('../views/GovernanceCalendarView.vue')
// V3.9.0：资产目录管理端 + 系统设置 + 巡检报告 + 预警规则
// V5.0：资产目录模块重构 — 新增资产盘点/分级打标/权属登记
// V5.3：资产目录模块精简 — 9 个子视图合并为 3 个 Container
const AsyncAssetOverviewContainer = () => import('../views/AssetOverviewContainer.vue')
const AsyncAssetGovernanceContainer = () => import('../views/AssetGovernanceContainer.vue')
const AsyncAssetOperationsContainer = () => import('../views/AssetOperationsContainer.vue')
const AsyncSystemSettingsView = () => import('../views/SystemSettingsView.vue')
// V5.1：SOP 操作流程中心
const AsyncSopCenterView = () => import('../views/SopCenterView.vue')
// V5.2：平台架构图
const AsyncPlatformArchitectureView = () => import('../views/PlatformArchitectureView.vue')
// Phase 2：数据建模平台
const AsyncModelDesignerView = () => import('../views/ModelDesignerView.vue')
const AsyncDdlGeneratorPanel = () => import('../views/DdlGeneratorPanel.vue')
const AsyncSchemaReverseView = () => import('../views/SchemaReverseView.vue')
// V6.0 三层建模：概念模型设计器
const AsyncConceptModelDesigner = () => import('../views/ConceptModelDesigner.vue')
// V6.0 三层建模：逻辑模型设计器
const AsyncLogicalModelDesigner = () => import('../views/LogicalModelDesigner.vue')
// V5.1：MDM 主数据管理
const AsyncMdmDashboardView = () => import('../views/MdmDashboard.vue')
const AsyncMdmCockpitView = () => import('../views/MdmCockpit.vue')
const AsyncMdmRecordManageView = () => import('../views/MdmRecordManage.vue')
const AsyncMdmSourceViewManageView = () => import('../views/MdmSourceViewManage.vue')
const AsyncMdmDistributionManageView = () => import('../views/MdmDistributionManage.vue')
// V5.3：文档管理（非结构化数据治理）
const AsyncDocumentManageView = () => import('../views/DocumentManageView.vue')
// V5.2：质量门禁

// V2.0：业务端视图组件改为动态懒加载
const AsyncDataCatalogView = () => import('../views/DataCatalogView.vue')
const AsyncTableDetailView = () => import('../views/TableDetailView.vue')
const AsyncSmartQueryView = () => import('../views/SmartQueryView.vue')
const AsyncMySubscriptionView = () => import('../views/MySubscriptionView.vue')
const AsyncMessageCenterView = () => import('../views/MessageCenterView.vue')
const AsyncFavoriteQueryView = () => import('../views/FavoriteQueryView.vue')
// V5.4 服务门户新增（2026-11-07：业务看板已下线，改由「仪表盘总览」承载）
const AsyncDataRequirementView = () => import('../views/DataRequirementView.vue')

// ===== V5.4 Phase2 新增组件 =====
const AsyncDataSourceConfigView = () => import('../views/DataSourceConfigView.vue')
const AsyncEtlPipelineView = () => import('../views/EtlPipelineView.vue')

// ===== V5.4 Phase1-3 新增模块 Container =====
const AsyncTerminologyManagementContainer = () => import('../views/TerminologyManagementContainer.vue')
const AsyncDataElementContainer = () => import('../views/DataElementContainer.vue')
const AsyncReferenceDataContainer = () => import('../views/ReferenceDataContainer.vue')
const AsyncIndicatorManagementContainer = () => import('../views/IndicatorManagementContainer.vue')

import notificationService from '../data/notificationService'
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
import { adminMenuGroups, businessMenuGroups } from '../config/menuConfig'
import { adminTabStore } from '../store/tabStore'

// 占位组件：用于新菜单项，显示"开发中"提示
const PlaceholderView = {
  name: 'PlaceholderView',
  template: '<div style="display:flex;align-items:center;justify-content:center;height:100%;min-height:400px;background:#fff;border-radius:8px;border:2px dashed #d9d9d9"><div style="text-align:center"><a-icon type="tool" style="font-size:48px;color:#bfbfbf" /><p style="font-size:16px;color:#8c8c8c;margin-top:16px">功能开发中，敬请期待</p></div></div>',
  components: {}
}

// 组件映射表（使用动态导入减少首屏加载体积）
const COMPONENT_MAP = {
  DashboardView: AsyncDashboardView,
  ChangeLogView: AsyncChangeLogView,
  // 2026-09-11 质量模块重构：栏目定案为 6 个
  QualityMonitorContainer: AsyncQualityMonitorContainer,
  QualityRuleContainer: AsyncQualityRuleContainer,
  QualityTaskContainer: AsyncQualityTaskContainer,
  QualityGovernContainer: AsyncQualityGovernContainer,
  QualityFixContainer: AsyncQualityFixContainer,
  // 2026-11-07 质量明细页（预警规则 / 派生规则 / 数仓规则 / 抽样日志）
  AlertRuleConfigView: AsyncAlertRuleConfigView,
  SamplingLogView: AsyncSamplingLogView,
  // 2026-11-07 资产检索
  AssetSearchView: AsyncAssetSearchView,
  // V5.3：元数据管理模块精简 — SchemaView+AITableView→MetaWorkspaceContainer, 6配置视图→MetaConfigCenter
  MetaWorkspaceContainer: AsyncMetaWorkspaceContainer,
  MetaConfigCenter: AsyncMetaConfigCenter,
  // V5.3：血缘与关系模块精简 — 7 个子视图合并为 2 个 Container
  LineageAnalysisContainer: AsyncLineageAnalysisContainer,
  RelationManageContainer: AsyncRelationManageContainer,
  // V5.3：数据安全模块精简 — 9 个子视图合并为 3 个 Container
  SecurityOverviewContainer: AsyncSecurityOverviewContainer,
  SecurityGovernanceContainer: AsyncSecurityGovernanceContainer,
  SecurityPolicyContainer: AsyncSecurityPolicyContainer,
  TableMetaManageView: AsyncTableMetaManageView,
  DataProfilingContainer: AsyncDataProfilingContainer,
  AuditReportView: AsyncAuditReportView,
  TableGrowthView: AsyncTableGrowthView,
  ApiBuilderView: AsyncApiBuilderView,
  ApiManagementView: AsyncApiManagementView,
  ApiMarketView: AsyncApiMarketView,
  ApiKeyManageView: AsyncApiKeyManageView,
  DataCatalogView: AsyncDataCatalogView,
  TableDetailView: AsyncTableDetailView,
  SmartQueryView: AsyncSmartQueryView,
  MySubscriptionView: AsyncMySubscriptionView,
  MessageCenterView: AsyncMessageCenterView,
  FavoriteQueryView: AsyncFavoriteQueryView,
  DataRequirementView: AsyncDataRequirementView,
  // V5.3：数据标准模块精简 — 5 个子视图合并为 2 个 Container
  StandardManageContainer: AsyncStandardManageContainer,
  StandardApplyContainer: AsyncStandardApplyContainer,

  DataPermApply: AsyncDataPermApply,
  MyPermRequests: AsyncMyPermRequests,
  GovernanceScoreDashboard: AsyncGovernanceScoreDashboard,
  // V3.7：治理运营模块
  DiagnoseView: AsyncDiagnoseView,
  // V3.7：数据安全扩展
  // V3.7：变更管理扩展（V5.3 移除 StructureMonitorView，已合并到 ChangeLogView）
  ImpactAnalysisView: AsyncImpactAnalysisView,
  // V3.7：数据服务扩展
  ServiceMonitorView: AsyncServiceMonitorView,
  // V3.7：业务端扩展
  GlobalSearchView: AsyncGlobalSearchView,
  DataPreviewView: AsyncDataPreviewView,
  MyPermissionsView: AsyncMyPermissionsView,
  UsageStatsView: AsyncUsageStatsView,
  // V3.8.0：业务端 + 管理端扩展
  ChangeFeedView: AsyncChangeFeedView,
  QualityAlertView: AsyncQualityAlertView,
  QueryHistoryView: AsyncQueryHistoryView,
  GovernanceCalendarView: AsyncGovernanceCalendarView,
  // V5.3：资产目录模块精简 — 9 个子视图合并为 3 个 Container
  AssetOverviewContainer: AsyncAssetOverviewContainer,
  AssetGovernanceContainer: AsyncAssetGovernanceContainer,
  AssetOperationsContainer: AsyncAssetOperationsContainer,
  SystemSettingsView: AsyncSystemSettingsView,
  SopCenterView: AsyncSopCenterView,
  PlatformArchitectureView: AsyncPlatformArchitectureView,
  DocumentManageView: AsyncDocumentManageView,
  ModelDesignerView: AsyncModelDesignerView,
  DdlGeneratorPanel: AsyncDdlGeneratorPanel,
  SchemaReverseView: AsyncSchemaReverseView,
  // V6.0 三层建模：概念模型设计器
  ConceptModelDesigner: AsyncConceptModelDesigner,
  // V6.0 三层建模：逻辑模型设计器
  LogicalModelDesigner: AsyncLogicalModelDesigner,
  // V5.1：MDM 主数据管理
  MdmDashboard: AsyncMdmDashboardView,
  MdmCockpit: AsyncMdmCockpitView,
  MdmRecordManage: AsyncMdmRecordManageView,
  MdmSourceViewManage: AsyncMdmSourceViewManageView,
  MdmDistributionManage: AsyncMdmDistributionManageView,
  // ===== V5.4 Phase2 新增 =====
  DataSourceConfigView: AsyncDataSourceConfigView,
  EtlPipelineView: AsyncEtlPipelineView,
  // ===== V5.4 Phase1-3 新增模块 =====
  TerminologyManagementContainer: AsyncTerminologyManagementContainer,
  DataElementContainer: AsyncDataElementContainer,
  ReferenceDataContainer: AsyncReferenceDataContainer,
  IndicatorManagementContainer: AsyncIndicatorManagementContainer,
  PlaceholderView: PlaceholderView
}

export default {
  name: 'DbMonitorIndex',
  components: { AConfigProvider: ConfigProvider, SvgIcon, PageGuideDrawer, NativeDateRangePicker, ...COMPONENT_MAP },
  // 宿主（eform/wujie）可通过 props 注入初始参数（platform/menu/业务参数）
  props: {
    entryParams: {
      type: Object,
      default: () => ({})
    }
  },
  // 错误边界：捕获子组件渲染/生命周期错误，防止单个组件崩溃导致整个页面白屏
  errorCaptured(err, vm, info) {
    console.error('[DbMonitorIndex] 子组件错误:', (vm && vm.$options) ? vm.$options.name : '未知组件' || '未知组件', info, err)
    // 返回 false 阻止错误继续向上传播，保持页面其他部分正常
    return false
  },
  // 组件数据
  data() {
    return {
      // 嵌入模式：并入 avic 主工程后恒为 true（由 avic 提供导航，本平台只渲染内容区，改造点6）
      // 注：已彻底移除 iframe 嵌套判定（不再比较顶层窗口）
      embedMode: true,
      // 当前平台模式：entry-入口页，admin-管理平台，business-业务平台
      currentPlatform: 'entry',
      // 管理端当前页面路径
      adminCurrentPath: 'dashboard',
      // 管理端页面参数（用于传递高亮等参数）
      adminPageParams: {},
      // 服务端页面参数（宿主透传/子组件导航时下发给业务功能页）
      businessPageParams: {},
      // 业务端当前页面路径（2026-11-07 业务端整体暂缓建设，菜单为空、入口卡片已移除）
      businessCurrentPath: '',
      // 侧边栏折叠状态
      sidebarCollapsed: false,
      // 未读消息数量
      unreadCount: 0,
      // 管理端菜单分组配置（V4.0.0：航枢品牌升级，模块对标DataArts Studio）
      // 【组件拆分】菜单配置已提取至 src/config/menuConfig.js，降低主组件复杂度
      adminMenuGroups,
      // 业务端菜单分组配置（V4.0.0：服务门户 6 个模块）
      businessMenuGroups,
      // 多标签页状态管理
      adminTabStore,
      // 标签条拖拽状态（鼠标按住拖动平移）
      dragState: { down: false, startX: 0, startScrollLeft: 0, moved: false },
      // 拖拽后抑制紧随的点击（避免拖动完成误切换标签）
      suppressTabClick: false,
      // 标签是否溢出（未溢出时左右滑动箭头置灰）
      tabsOverflow: false
    }
  },
  // 计算属性
  computed: {
    // 过滤掉 hidden 菜单项，并剔除所有子项均被隐藏的空分组（仅侧边栏展示用）
    visibleAdminMenuGroups() {
      return this.adminMenuGroups
        .map(group => ({ ...group, items: (group.items || []).filter(i => !i.hidden) }))
        .filter(group => group.items.length > 0)
    },
    adminCurrentMenuItem() {
      for (const group of this.adminMenuGroups) {
        const item = group.items.find(i => i.path === this.adminCurrentPath)
        if (item) return item
      }
      return null
    },
    adminCurrentComponent() {
      const menuItem = this.adminCurrentMenuItem
      if (menuItem && menuItem.component) {
        return COMPONENT_MAP[menuItem.component] || null
      }
      return null
    },
    adminPageTitle() {
      return this.adminCurrentMenuItem ? this.adminCurrentMenuItem.title : '监控总览'
    },
    // 最近更新时间标签（顶栏第三层使用）
    lastUpdatedLabel() {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      return `${hh}:${mm}`
    },
    // 顶栏「主要操作」按钮显隐
    hasPrimaryAction() {
      const path = this.adminCurrentPath
      // 支持「新建」操作的页面白名单
      const newable = ['meta-workspace', 'data-element', 'reference-data', 'indictor-manage',
        'data-quality-rule', 'data-security-policy', 'security-policy',
        'concept-model', 'logical-model', 'mdm-dashboard', 'document-manage']
      return newable.includes(path)
    },
    primaryActionText() {
      const map = {
        'meta-workspace': '新建数据表',
        'data-element': '新建数据元',
        'reference-data': '新建码表',
        'indictor-manage': '新建指标',
        'data-quality-rule': '新建规则',
        'data-security-policy': '新建策略',
        'security-policy': '新建策略',
        'concept-model': '新建模型',
        'logical-model': '新建模型',
        'mdm-dashboard': '新建主数据域',
        'document-manage': '新增文档'
      }
      return map[this.adminCurrentPath] || '新建'
    },
    businessCurrentMenuItem() {
      for (const group of this.businessMenuGroups) {
        const item = group.items.find(i => i.path === this.businessCurrentPath)
        if (item) return item
      }
      return null
    },
    businessCurrentComponent() {
      const menuItem = this.businessCurrentMenuItem
      if (menuItem && menuItem.component) {
        return COMPONENT_MAP[menuItem.component] || null
      }
      return null
    },
    businessPageTitle() {
      return this.businessCurrentMenuItem ? this.businessCurrentMenuItem.title : '数据资产目录'
    }
  },
  // 监听：激活标签切换时，自动将激活标签滚动到可视区
  watch: {
    // avic 路由驱动：path→menu 反解 + 业务参数透传（immediate：首次渲染即解析，改造点7）
    '$route': {
      handler() {
        this.syncFromRoute()
      },
      immediate: true
    },
    'adminTabStore.state.activePath'() {
      this.scrollActiveTabIntoView()
    },
    // 标签数量变化（打开/关闭）时刷新溢出状态
    'adminTabStore.state.tabs.length'() {
      this.$nextTick(() => this.updateTabsOverflow())
    }
  },
  // 组件创建完成生命周期钩子（改造点8：avic 已全局 Vue.use(Antd)，壳内不再注册 antd 全局组件）
  created() {
    // 路由由 avic 接管：path→menu 反解与业务参数透传统一由下方 $route 监听处理（改造点7，immediate）
  },
  // 组件挂载完成生命周期钩子
  mounted() {
    loadStaticData(this, 'DbMonitorIndex')
    // 获取未读消息数量
    this.fetchUnreadCount()
    // 初始化粒子背景动画
    this.$nextTick(() => {
      this.initParticleCanvas()
      this.updateTabsOverflow()
    })
  },
  // 组件销毁前清理
  beforeDestroy() {
    if (this._particleTimer) {
      cancelAnimationFrame(this._particleTimer)
    }
    // 清理 resize 事件监听，防止内存泄漏
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler)
      this._resizeHandler = null
    }
  },
  // 组件方法
  methods: {
    /**
     * 数据治理模块统一的弹层挂载点（2026-11-17）。
     *
     * <p>绑定在模块根部的 {@code <a-config-provider :getPopupContainer>} 上，
     * 使本模块内所有 antd 弹层（popconfirm / tooltip / dropdown / select 下拉 /
     * 日期选择）统一挂到 {@code document.body}。</p>
     *
     * <p>背景：App.vue 的全局 formatPop 在微前端模式（{@code __POWERED_BY_WUJIE__}）
     * 下返回 {@code node.parentNode}，弹层因此落进 a-table 的滚动容器内，
     * 被祖先的 {@code overflow: hidden|auto} 裁剪 —— z-index 无法突破祖先绘制裁剪。
     * 本地开发不走微前端、直接挂 body，所以「本地正常、内网异常」。</p>
     *
     * <p>组件级 ConfigProvider 优先级高于全局，只影响本模块，不改 App.vue。</p>
     */
    popupToBody() {
      return document.body;
    },

    /**
     * 获取分组图标内联SVG（不依赖外部精灵图，独立渲染）
     * @param {string} name - 图标名称
     * @returns {string} SVG标记字符串
     */
    getGroupSvg(name) {
      const w = 14, h = 14
      const svgs = {
        // 数据总览 — 仪表盘
        dashboard: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><rect x="0" y="7" width="4" height="7" rx="1" fill="currentColor" opacity=".6"/><rect x="5" y="4" width="4" height="10" rx="1" fill="currentColor"/><rect x="10" y="1" width="4" height="13" rx="1" fill="currentColor" opacity=".7"/></svg>`,
        // 数据质量 — 警告三角
        warning: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M7 1L1 13h12L7 1z" stroke="currentColor" stroke-width="1.2" fill="none"/><line x1="7" y1="5.5" x2="7" y2="9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="7" cy="11" r=".7" fill="currentColor"/></svg>`,
        // 数据安全 — 盾牌
        'safety-certificate': `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M7 1L2 3.5v3.8c0 2.8 1.8 5.1 5 5.7 3.2-.6 5-2.9 5-5.7V3.5L7 1z" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M5.5 7L6.5 8.5 9 5.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
        // 数据服务 — API/终端
        api: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><rect x="1" y="2" width="5" height="10" rx="1.5" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="2" width="5" height="10" rx="1.5" stroke="currentColor" stroke-width="1.2"/><line x1="6" y1="7" x2="8" y2="7" stroke="currentColor" stroke-width="1.2"/></svg>`,
        // 元数据管理 — 数据库
        database: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><ellipse cx="7" cy="2.5" rx="5.5" ry="2" stroke="currentColor" stroke-width="1.2"/><path d="M1.5 2.5v9c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2v-9" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M1.5 7c0 1.1 2.5 2 5.5 2" stroke="currentColor" stroke-width=".8" opacity=".4"/></svg>`,
        // 血缘与关系 — 节点拓扑
        apartment: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><circle cx="3" cy="3" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="11" cy="4" r="1.8" stroke="currentColor" stroke-width="1.2"/><circle cx="7" cy="11" r="1.8" stroke="currentColor" stroke-width="1.2"/><line x1="4.5" y1="4.2" x2="9.5" y2="5" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="4.5" x2="6" y2="9.5" stroke="currentColor" stroke-width=".8"/><line x1="10" y1="5.5" x2="8" y2="9.5" stroke="currentColor" stroke-width=".8"/></svg>`,
        // 数据标准 — 手册
        book: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M2 1.5h6l4 4v7c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1v-10c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2"/><path d="M8 1.5v3.5h3.5" stroke="currentColor" stroke-width="1" fill="none"/><line x1="4" y1="7" x2="9" y2="7" stroke="currentColor" stroke-width=".8"/><line x1="4" y1="9" x2="9" y2="9" stroke="currentColor" stroke-width=".8"/></svg>`,
        // 变更管理 — 同步/循环
        sync: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M2.5 7.5A4.5 4.5 0 0110.5 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><polyline points="8.5,3 10.5,5 8.5,7" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 6.5A4.5 4.5 0 013.5 9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><polyline points="5.5,11 3.5,9 5.5,7" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
        // 治理运营 — 奖杯
        trophy: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M3.5 2h7v3a3.5 3.5 0 01-7 0V2z" stroke="currentColor" stroke-width="1.2"/><path d="M3.5 2h-1.2c-.7 0-1.3.6-1.3 1.3v.4c0 .7.6 1.3 1.3 1.3h1.2" stroke="currentColor" stroke-width="1" fill="none"/><path d="M10.5 2h1.2c.7 0 1.3.6 1.3 1.3v.4c0 .7-.6 1.3-1.3 1.3h-1.2" stroke="currentColor" stroke-width="1" fill="none"/><rect x="5" y="9" width="4" height="3" rx=".5" stroke="currentColor" stroke-width="1"/><line x1="7" y1="5" x2="7" y2="9" stroke="currentColor" stroke-width="1"/></svg>`,
        // 资产目录 — 文件夹
        folder: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M1.5 2.5h3.8l1.7 1.5H12.5v7.5c0 .6-.4 1-1 1H2.5c-.6 0-1-.4-1-1V3.5c0-.6.4-1 1-1z" stroke="currentColor" stroke-width="1.2"/></svg>`,
        // 系统设置 — 齿轮
        setting: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><circle cx="7" cy="7" r="3" stroke="currentColor" stroke-width="1.2"/><path d="M7 1v1.5M7 11.5V13M1.8 3.2l1 .8M10.8 10l1 .8M1 7h1.5M11.5 7H13M1.8 10.8l1-.8M10.8 4l1-.8" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
        // 我的工作台 — 首页
        home: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M1.5 6L7 1.5l5.5 4.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 6v5.5c0 .5.4 1 1 1h2v-3.5h3v3.5h2c.6 0 1-.4 1-1V6" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>`,
        // 数据发现 — 搜索
        search: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><circle cx="6" cy="6" r="4" stroke="currentColor" stroke-width="1.2"/><line x1="9" y1="9" x2="12.5" y2="12.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`,
        // 智能查数 — 机器人
        robot: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><rect x="2" y="3" width="10" height="8" rx="2" stroke="currentColor" stroke-width="1.2"/><circle cx="5.5" cy="7" r="1" fill="currentColor"/><circle cx="8.5" cy="7" r="1" fill="currentColor"/><line x1="7" y1="11" x2="7" y2="13" stroke="currentColor" stroke-width="1.2"/><line x1="5" y1="13" x2="9" y2="13" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><rect x="5" y="1" width="4" height="2" rx="1" stroke="currentColor" stroke-width="1"/></svg>`,
        // 数据服务(业务) — 全球
        global: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><ellipse cx="7" cy="7" rx="2.5" ry="5.5" stroke="currentColor" stroke-width=".8"/><line x1="1.5" y1="7" x2="12.5" y2="7" stroke="currentColor" stroke-width=".8"/></svg>`,
        // 我的关注 — 铃铛
        bell: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><path d="M3.5 5.5a3.5 3.5 0 017 0v2.5c0 .8.3 1.5.7 2H2.8c.4-.5.7-1.2.7-2V5.5z" stroke="currentColor" stroke-width="1.2"/><path d="M5.5 12a1.5 1.5 0 003 0" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>`,
        // 权限中心 — 锁
        lock: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><rect x="2.5" y="5.5" width="9" height="7" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M4.5 5.5V4a2.5 2.5 0 015 0v1.5" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="7" cy="9" r="1" fill="currentColor"/></svg>`
      }
      return svgs[name] || ''
    },

    /**
     * 初始化粒子背景画布动画 — 苍穹驾驶舱星空粒子
     * 在入口页绘制缓慢上升的星光粒子，营造航空感深度空间
     * @returns {void} 无返回值
     */
    initParticleCanvas() {
      const canvas = this.$refs.particleCanvas
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      let particles = []
      const PARTICLE_COUNT = 80

      function resize() {
        canvas.width = canvas.offsetWidth
        canvas.height = canvas.offsetHeight
      }
      resize()
      window.addEventListener('resize', resize)
      // 保存引用以便销毁时清理
      this._resizeHandler = resize

      // 创建粒子
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 1.5 + 0.5,
          speed: Math.random() * 0.3 + 0.1,
          opacity: Math.random() * 0.6 + 0.2,
          pulse: Math.random() * Math.PI * 2
        })
      }

      const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        particles.forEach(p => {
          p.y -= p.speed
          p.pulse += 0.02
          const alpha = p.opacity + Math.sin(p.pulse) * 0.15
          // 回到底部
          if (p.y < -10) {
            p.y = canvas.height + 10
            p.x = Math.random() * canvas.width
          }
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, Math.min(1, alpha))})`
          ctx.fill()
        })
        this._particleTimer = requestAnimationFrame(animate)
      }
      animate()
    },

    /**
     * 进入指定平台
     * @param {string} platform - 平台标识（admin/business）
     * @returns {void} 无返回值
     */
    enterPlatform(platform) {
      // 2026-11-07：业务端（服务门户）整体暂缓建设，仅保留治理工作台
      if (platform === 'business') {
        this.$message.warning('服务门户暂未开放，当前仅提供治理工作台')
        return
      }
      this.currentPlatform = platform
      // 进入管理平台时，初始化第一个标签页
      if (platform === 'admin' && this.adminTabStore.state.tabs.length === 0) {
        const firstItem = this.findAdminMenuItem(this.adminCurrentPath)
        if (firstItem) {
          this.adminTabStore.actions.openTab({
            path: firstItem.path,
            title: firstItem.title,
            icon: firstItem.icon,
            component: firstItem.component,
            closable: true,
            params: {}
          })
        }
      }
    },
    /**
     * 返回平台入口页
     * @returns {void} 无返回值
     */
    backToEntry() {
      this.currentPlatform = 'entry'
    },
    /**
     * 切换侧边栏折叠/展开状态
     * @returns {void} 无返回值
     */
    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed
    },
    /**
     * 处理管理端菜单点击事件 — 新增标签页
     * @param {Object} item - 菜单项对象
     * @returns {void} 无返回值
     */
    handleAdminMenuClick(item) {
      this.adminCurrentPath = item.path
      // 通过 tabStore 打开或切换标签页
      this.adminTabStore.actions.openTab({
        path: item.path,
        title: item.title,
        icon: item.icon,
        component: item.component,
        closable: true,
        params: {}
      })
    },
    /**
     * 标签条鼠标按下：记录拖拽起点（点击关闭按钮不启动拖拽）
     * @param {MouseEvent} e - 鼠标事件
     * @returns {void}
     */
    onTabsMousedown(e) {
      if (e.button !== 0) return
      if (e.target && e.target.closest && e.target.closest('.merged-tab-close')) return
      const el = this.$refs.tabsScroll
      if (!el) return
      this.dragState = { down: true, startX: e.clientX, startScrollLeft: el.scrollLeft, moved: false }
    },
    /**
     * 标签条鼠标移动：超过阈值后执行横向拖拽平移
     * @param {MouseEvent} e - 鼠标事件
     * @returns {void}
     */
    onTabsMousemove(e) {
      const st = this.dragState
      const el = this.$refs.tabsScroll
      if (!st.down || !el) return
      const dx = e.clientX - st.startX
      if (Math.abs(dx) > 3) {
        st.moved = true
        if (!el.classList.contains('dragging')) el.classList.add('dragging')
      }
      if (st.moved) {
        el.scrollLeft = st.startScrollLeft - dx
      }
    },
    /**
     * 结束拖拽（mouseup / mouseleave）
     * 拖拽移动过时抑制紧随的 click，避免拖动完成误触发标签切换
     * @returns {void}
     */
    endTabDrag() {
      const st = this.dragState
      if (!st.down) return
      this.dragState = { down: false, startX: 0, startScrollLeft: 0, moved: false }
      const el = this.$refs.tabsScroll
      if (el && el.classList.contains('dragging')) el.classList.remove('dragging')
      if (st.moved) {
        this.suppressTabClick = true
        setTimeout(() => { this.suppressTabClick = false }, 0)
        this.updateTabsOverflow()
      }
    },
    /**
     * 标签条滚轮事件：有溢出时将竖向滚轮转为横向滚动
     * @param {WheelEvent} e - 滚轮事件
     * @returns {void}
     */
    onTabsWheel(e) {
      const el = this.$refs.tabsScroll
      if (!el || el.scrollWidth <= el.clientWidth + 1) return
      e.preventDefault()
      el.scrollLeft += (e.deltaY !== 0 ? e.deltaY : e.deltaX)
    },
    /**
     * 左右滑动按钮：按指定偏移量平移标签条
     * @param {number} delta - 平移距离（负值向左，正值向右）
     * @returns {void}
     */
    scrollTabs(delta) {
      const el = this.$refs.tabsScroll
      if (!el) return
      el.scrollLeft = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, el.scrollLeft + delta))
      this.updateTabsOverflow()
    },
    /**
     * 刷新标签溢出状态（控制左右滑动按钮可用性）
     * @returns {void}
     */
    updateTabsOverflow() {
      const el = this.$refs.tabsScroll
      this.tabsOverflow = !!(el && el.scrollWidth > el.clientWidth + 1)
    },
    /**
     * 将激活标签滚动到可视区（监听激活路径变化后调用）
     * @returns {void}
     */
    scrollActiveTabIntoView() {
      this.$nextTick(() => {
        const el = this.$refs.tabsScroll
        if (!el) return
        this.updateTabsOverflow()
        const active = el.querySelector('.merged-tab.active')
        if (!active) return
        const cRect = el.getBoundingClientRect()
        const aRect = active.getBoundingClientRect()
        if (aRect.left < cRect.left || aRect.right > cRect.right) {
          el.scrollLeft += aRect.left < cRect.left
            ? aRect.left - cRect.left - 8
            : aRect.right - cRect.right + 8
        }
      })
    },
    /**
     * 切换到指定标签页
     * @param {string} path - 标签页路径
     * @returns {void}
     */
    switchAdminTab(path) {
      // 拖拽完成后会紧随触发一次 click，这里拦截避免误切换
      if (this.suppressTabClick) return
      this.adminCurrentPath = path
      this.adminTabStore.actions.switchTab(path)
    },
    /**
     * 关闭指定标签页
     * @param {string} path - 标签页路径
     * @returns {void}
     */
    closeAdminTab(path) {
      this.adminTabStore.actions.closeTab(path)
      // 如果关闭的是当前标签，更新当前路径
      if (this.adminCurrentPath === path) {
        const activeTab = this.adminTabStore.state.activeTab
        this.adminCurrentPath = activeTab ? activeTab.path : ''
      }
    },
    /**
     * 关闭其他标签页
     * @returns {void}
     */
    clearOtherAdminTabs() {
      if (this.adminCurrentPath) {
        this.adminTabStore.actions.clearOthers(this.adminCurrentPath)
      }
    },
    /**
     * 关闭所有标签页
     * @returns {void}
     */
    clearAllAdminTabs() {
      this.adminTabStore.actions.clearAll()
      this.adminCurrentPath = ''
    },
    /**
     * 刷新当前页面（重新触发组件挂载/activated 钩子）
     * 通过短暂切换 adminCurrentPath 来强制重新渲染
     * @returns {void}
     */
    refreshCurrentPage() {
      const path = this.adminCurrentPath
      if (!path) return
      const store = this.adminTabStore
      const tab = store.state.activeTab
      // 移除并重新添加当前标签，触发重新挂载
      store.actions.closeTab(path)
      this.$nextTick(() => {
        if (tab) {
          store.actions.openTab({
            path: tab.path,
            title: tab.title,
            icon: tab.icon,
            component: tab.component,
            closable: tab.closable !== false,
            params: { ...(tab.params || {}), _refreshTs: Date.now() }
          })
        }
      })
    },
    /**
     * 根据组件名获取组件对象
     * @param {string} componentName - 组件名称
     * @returns {Component} 组件对象
     */
    getAdminComponent(componentName) {
      return COMPONENT_MAP[componentName] || PlaceholderView
    },
    /**
     * 处理业务端菜单点击事件
     * @param {Object} item - 菜单项对象
     * @returns {void} 无返回值
     */
    handleBusinessMenuClick(item) {
      this.businessCurrentPath = item.path
      if (item.path === 'messages') {
        this.fetchUnreadCount()
      }
    },
    /**
     * 处理管理端页面导航事件（由子组件触发）
     * @param {Object} data - 导航数据，包含 path 和 params
     * @returns {void} 无返回值
     */
    handleAdminNavigate(data) {
      if (data && data.path) {
        this.adminCurrentPath = data.path
        // 查找菜单项获取完整信息
        const menuItem = this.findAdminMenuItem(data.path)
        if (menuItem) {
          // 如果菜单存在，打开或切换标签页
          this.adminTabStore.actions.openTab({
            path: data.path,
            title: menuItem.title,
            icon: menuItem.icon,
            component: menuItem.component,
            closable: true,
            params: data.params || {}
          })
        } else {
          // 动态页面（如表详情），使用路径作为标题
          this.adminTabStore.actions.openTab({
            path: data.path,
            title: data.title || data.path,
            icon: data.icon || 'file',
            component: data.component || 'PlaceholderView',
            closable: true,
            params: data.params || {}
          })
        }
      }
    },
    /**
     * 处理业务端页面导航事件（由子组件触发）
     * @param {Object} data - 导航数据，包含 path 和 params
     * @returns {void} 无返回值
     */
    handleBusinessNavigate(data) {
      if (data && data.path) {
        this.businessCurrentPath = data.path
        this.businessPageParams = data.params || {}
      }
    },
    /**
     * 顶栏「主要操作」按钮点击处理
     * 通过 $refs 获取当前激活子组件实例并调用其 handlePrimaryAction 方法
     * @returns {void} 无返回值
     */
    handlePrimaryAction() {
      this.triggerChildAction(this.adminCurrentPath, 'handlePrimaryAction')
    },
    /**
     * 通用子组件方法派发：通过 path 找到对应 ref 并调用指定方法
     * 用于 merged-header 顶栏操作按钮与子组件的交互
     * @param {string} path - 标签页路径（用于查找 ref）
     * @param {string} methodName - 要调用的方法名
     * @param {...*} args - 传递给子组件方法的参数
     * @returns {*} 子组件方法的返回值（若存在）
     */
    triggerChildAction(path, methodName, ...args) {
      const ref = this.$refs[path]
      const vm = Array.isArray(ref) ? ref[0] : ref
      if (vm && typeof vm[methodName] === 'function') {
        return vm[methodName].apply(vm, args)
      }
      // 回退：按路径映射常见动作
      const fallbackMap = {
        'concept-model': { handlePrimaryAction: 'openCreateModel' },
        'logical-model': { handlePrimaryAction: 'openCreateModel' },
        'mdm-dashboard': { handlePrimaryAction: 'openDomainModal' }
      }
      const mapping = fallbackMap[path]
      if (mapping && mapping[methodName] && vm && typeof vm[mapping[methodName]] === 'function') {
        return vm[mapping[methodName]].apply(vm, args)
      }
      this.$message && this.$message.info('当前页面尚未配置对应操作')
      return null
    },
    /**
     * 依据 avic 路由（$route.path / $route.query）反解目标平台与菜单（改造点7）
     * 约定：path 形如 /dgqualitytask（规范：MENU_URL 不带连字符）→ 去前缀 qualitytask
     *   → findAdmin/BusinessMenuItem 内 compact 兜底命中内部菜单 quality-task（kebab 原 path）；
     *   旧 /dg-quality-task（带连字符）仍兼容（前缀连字符可选 + 尾段原样精确命中）。
     * query 其余键作为业务参数下发；由 watch['$route']（immediate）驱动，
     * 替代原 created() 中的入口参数解析逻辑
     * @returns {void} 无返回值
     */
    syncFromRoute() {
      const route = this.$route
      if (!route) return
      const query = route.query || {}

      // 1. 目标平台：query.platform/mode 优先；直连场景默认进入治理工作台（admin）
      // 2026-11-07：业务端暂缓建设，URL 携带 mode=business 时统一回落到治理工作台
      const platform = query.platform || query.mode
      if (platform === 'admin') {
        this.currentPlatform = platform
      } else if (this.currentPlatform === 'entry' || platform === 'business') {
        this.currentPlatform = 'admin'
      }

      // 2. path → menu 反解：候选（显式 query.menu > 去平台前缀段 > 原末段）
      const seg = String(route.path || '').split('/').filter(Boolean).pop() || ''
      const candidates = []
      if (query.menu) candidates.push(query.menu)
      if (query.targetPath) candidates.push(query.targetPath)
      if (seg) {
        const stripped = seg.replace(/^dg-?/, '').replace(/^rs-?/, '')
        candidates.push(stripped)
        if (stripped !== seg) candidates.push(seg)
      }

      // 3. 命中菜单则切换当前页并（幂等）打开对应标签页，确保内容区渲染该功能组件
      //    命中项内部 path 恒为 kebab-case（menuConfig 原值）；adminCurrentPath/businessCurrentPath
      //    必须赋 item.path（模板高亮/内容渲染均按 item.path 比对），而非去连字符的候选 key
      for (let ci = 0; ci < candidates.length; ci++) {
        const key = candidates[ci]
        const adminItem = this.findAdminMenuItem(key)
        if (adminItem) {
          this.adminCurrentPath = adminItem.path
          this.adminTabStore.actions.openTab({
            path: adminItem.path,
            title: adminItem.title,
            icon: adminItem.icon,
            component: adminItem.component,
            closable: true,
            params: {}
          })
          break
        }
        const businessItem = this.findBusinessMenuItem(key)
        if (businessItem) {
          this.currentPlatform = 'business'
          this.businessCurrentPath = businessItem.path
          break
        }
      }

      // 4. 透传业务参数给功能页（排除平台/菜单/嵌入控制字段）
      const reserved = ['platform', 'mode', 'menu', 'targetPath', 'embed']
      const bizParams = {}
      Object.keys(query).forEach(k => {
        if (reserved.indexOf(k) === -1) bizParams[k] = query[k]
      })
      if (Object.keys(bizParams).length > 0) {
        this.adminPageParams = bizParams
        this.businessPageParams = bizParams
        if (this.adminCurrentPath) {
          this.adminTabStore.actions.openTab({ path: this.adminCurrentPath, params: bizParams })
        }
      }
    },
    /**
     * 在管理端菜单中查找指定路径的菜单项
     * 精确匹配失败后做 compact 兜底：去连字符小写比对（MENU_URL 规范不带连字符，
     * 如 dgqualitytask → 命中内部菜单 quality-task；命中返回原菜单项，path 保持 kebab 原值）
     * @param {string} path - 菜单路径
     * @returns {Object|null} 找到的菜单项对象，未找到返回null
     */
    findAdminMenuItem(path) {
      for (const group of this.adminMenuGroups) {
        const item = group.items.find(i => i.path === path)
        if (item) return item
      }
      const cp = String(path || '').replace(/-/g, '').toLowerCase()
      if (cp) {
        for (const group of this.adminMenuGroups) {
          const item = group.items.find(i => String(i.path || '').replace(/-/g, '').toLowerCase() === cp)
          if (item) return item
        }
      }
      return null
    },
    /**
     * 在业务端菜单中查找指定路径的菜单项（compact 兜底同 findAdminMenuItem）
     * @param {string} path - 菜单路径
     * @returns {Object|null} 找到的菜单项对象，未找到返回null
     */
    findBusinessMenuItem(path) {
      for (const group of this.businessMenuGroups) {
        const item = group.items.find(i => i.path === path)
        if (item) return item
      }
      const cp = String(path || '').replace(/-/g, '').toLowerCase()
      if (cp) {
        for (const group of this.businessMenuGroups) {
          const item = group.items.find(i => String(i.path || '').replace(/-/g, '').toLowerCase() === cp)
          if (item) return item
        }
      }
      return null
    },
    /**
     * 跳转到消息中心页面
     * @returns {void} 无返回值
     */
    goToMessages() {
      this.businessCurrentPath = 'messages'
      this.fetchUnreadCount()
    },
    /**
     * 获取未读消息数量（通过 notificationService 统一服务层）
     * @returns {void} 无返回值
     */
    async fetchUnreadCount() {
      try {
        const count = await notificationService.getUnreadCount()
        this.unreadCount = count
        const msgItem = this.findMenuItem('messages')
        if (msgItem) msgItem.badge = count
      } catch (e) {
        // 静默失败，避免阻塞页面加载
      }
    },
    /**
     * 根据路径查找菜单项
     * @param {string} path - 菜单路径
     * @returns {Object|null} 找到的菜单项对象，未找到返回null
     */
    findMenuItem(path) {
      return this.findBusinessMenuItem(path)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

/* ============================================================
   航枢（HangShu）品牌样式 - 苍穹驾驶舱主题
   中航工业深蓝+银灰工业风 × 航空座舱HUD设计语言
   ============================================================ */
.db-monitor-index {
  width: 100%;
  height: 100%;
  min-height: 600px;
}

/* ===== 入口页 ===== */
.platform-entry {
  width: 100%;
  height: 100%;
  min-height: 600px;
  background: linear-gradient(160deg, #0B1D3A 0%, #0F2440 25%, #15325A 50%, #1A3F6B 75%, #0B1D3A 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;

  // 粒子画布
  .particle-canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  }

  // 扫描线光效 — 模仿HUD扫描线
  .scan-line {
    position: absolute;
    top: -100%;
    left: 0;
    width: 100%;
    height: 2px;
    background: linear-gradient(90deg,
      transparent 0%,
      rgba(37, 99, 235, 0.15) 20%,
      rgba(37, 99, 235, 0.4) 50%,
      rgba(37, 99, 235, 0.15) 80%,
      transparent 100%
    );
    animation: scanDown 8s linear infinite;
    pointer-events: none;
    z-index: 1;
  }

  // 点阵网格叠加层 — 航空仪表刻度感
  .grid-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image:
      radial-gradient(circle, rgba(37, 99, 235, 0.08) 1px, transparent 1px);
    background-size: 40px 40px;
    pointer-events: none;
    z-index: 0;
    opacity: 0.6;
  }

  .entry-container {
    text-align: center;
    padding: 40px;
    position: relative;
    z-index: 2;
  }

  .entry-header {
    margin-bottom: 50px;

    // 品牌Logo区域
    .brand-logo {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin-bottom: 28px;

      .brand-logo-svg {
        opacity: 0.95;
        filter: drop-shadow(0 0 20px rgba(37, 99, 235, 0.3));
        animation: logoFloat 3s ease-in-out infinite;
      }

      .brand-text {
        display: flex;
        flex-direction: column;
        align-items: flex-start;

        .brand-name {
          font-size: @font-size-h0;
          font-weight: @font-weight-bold;
          color: #fff;
          letter-spacing: @letter-spacing-h0;
          line-height: @line-height-h0;
          text-shadow: 0 0 30px rgba(37, 99, 235, 0.4);
        }

        .brand-sub {
          font-size: @font-size-sm;
          color: rgba(255, 255, 255, 0.55);
          letter-spacing: @letter-spacing-caption;
          text-transform: uppercase;
        }
      }
    }

    .main-title {
      font-size: 28px;
      color: rgba(255, 255, 255, 0.9);
      margin: 0 0 10px 0;
      font-weight: 600;
      letter-spacing: 2px;
    }

    .sub-title {
      font-size: 14px;
      color: rgba(255, 255, 255, 0.5);
      margin: 0 0 16px 0;
    }

    .version-tag {
      display: inline-block;
      padding: 4px 14px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      color: rgba(255, 255, 255, 0.55);
      font-size: 12px;
      margin: 0;
      backdrop-filter: blur(4px);
    }
  }

  .platform-cards {
    display: flex;
    gap: 40px;
    justify-content: center;
    flex-wrap: wrap;
  }

  .platform-card {
    width: 340px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-radius: 20px;
    padding: 40px 30px;
    text-align: center;
    box-shadow:
      0 8px 32px rgba(0, 0, 0, 0.2),
      0 0 0 1px rgba(255, 255, 255, 0.1) inset;
    cursor: pointer;
    transition: all 0.4s @animation-ease-spring;
    position: relative;
    overflow: hidden;

    // 顶部光晕条
    &::after {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      opacity: 0;
      transition: opacity 0.4s @animation-ease;
    }

    &.card-blue::after {
      background: linear-gradient(90deg, transparent, #60a5fa, transparent);
    }

    &.card-green::after {
      background: linear-gradient(90deg, transparent, #34d399, transparent);
    }

    &:hover {
      transform: translateY(-10px);
      box-shadow:
        0 16px 48px rgba(0, 0, 0, 0.35),
        0 0 0 1px rgba(255, 255, 255, 0.15) inset;

      &::after {
        opacity: 1;
      }

      .card-icon {
        transform: scale(1.08);
      }
    }

    .card-icon {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.4s @animation-ease-spring;
      position: relative;

      // 光晕环
      &::before {
        content: '';
        position: absolute;
        inset: -6px;
        border-radius: 50%;
        opacity: 0;
        transition: opacity 0.4s @animation-ease;
        border: 2px solid transparent;
      }

      &:hover::before {
        opacity: 1;
      }

      // Vue 2.7 scoped 深度选择器
      ::v-deep svg {
        width: 40px;
        height: 40px;
        fill: #fff;
      }
    }

    // 卡片图标颜色通过父卡片类控制
    &.card-blue .card-icon {
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
      color: #fff;
      box-shadow: 0 4px 16px rgba(37, 99, 235, 0.3);

      &::before { border-color: rgba(37, 99, 235, 0.2); }
    }

    &.card-green .card-icon {
      background: linear-gradient(135deg, #059669, #047857);
      color: #fff;
      box-shadow: 0 4px 16px rgba(5, 150, 105, 0.3);

      &::before { border-color: rgba(5, 150, 105, 0.2); }
    }

    .card-title {
      font-size: @font-size-h2;
      color: #262626;
      margin: 0 0 8px 0;
      font-weight: @font-weight-semibold;
      letter-spacing: @letter-spacing-h2;
      line-height: @line-height-h2;
    }

    .card-subtitle {
      font-size: @font-size-body;
      color: #8c8c8c;
      margin: 0 0 24px 0;
    }

    .card-features {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 28px;

      .feature-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        background: #F8FAFC;
        border-radius: 8px;
        font-size: 12px;
        color: #475569;
        transition: all @animation-duration @animation-ease;
        border: 1px solid transparent;

        &:hover {
          background: #EFF6FF;
          border-color: rgba(37, 99, 235, 0.12);
          transform: translateX(2px);
        }
      }
    }

    &.card-green .feature-item:hover {
      background: #ECFDF5;
      border-color: rgba(5, 150, 105, 0.12);
    }

    .enter-btn {
      width: 100%;
      height: 44px;
      border-radius: 10px;
      transition: all @animation-duration-slow @animation-ease-spring;

      &:hover {
        transform: translateY(-2px);
      }
    }

    &.card-blue .enter-btn {
      background: #2563EB;
      border-color: #2563EB;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);

      &:hover {
        box-shadow: 0 6px 20px rgba(37, 99, 235, 0.45);
      }
    }

    &.card-green .enter-btn {
      background: #059669;
      border-color: #059669;
      box-shadow: 0 4px 14px rgba(5, 150, 105, 0.35);

      &:hover {
        box-shadow: 0 6px 20px rgba(5, 150, 105, 0.45);
      }
    }
  }
}

.platform-layout {
  display: flex;
  min-height: 100vh;
  position: relative;
}

.platform-sidebar {
  position: fixed;
  left: 0;
  top: 0;
  height: 100vh;
  width: 220px;
  z-index: 100;
  color: #fff;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
  background: #0B1D3A;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  // 斜纹纹理叠加 — 航空仪表盘质感
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image:
      repeating-linear-gradient(
        45deg,
        transparent,
        transparent 2px,
        rgba(255, 255, 255, 0.008) 2px,
        rgba(255, 255, 255, 0.008) 4px
      ),
      radial-gradient(ellipse at 30% 50%, rgba(37, 99, 235, 0.06) 0%, transparent 70%);
    pointer-events: none;
    z-index: 0;
  }

  // 确保内容在纹理之上
  > * {
    position: relative;
    z-index: 1;
  }

  &.collapsed {
    width: 64px;
  }
}

.platform-logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: all @animation-duration-slow @animation-ease;

  &:hover {
    background: rgba(255, 255, 255, 0.03);
  }

  .logo-svg {
    flex-shrink: 0;
    transition: transform @animation-duration-slow @animation-ease;
  }

  &:hover .logo-svg {
    transform: rotate(90deg);
  }

  .logo-text {
    font-size: @font-size-h2;
    font-weight: @font-weight-bold;
    color: #fff;
    letter-spacing: 4px;
  }
}

.platform-menu {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.menu-group {
  margin-bottom: 8px;
}

.menu-group-title {
  padding: 8px 20px 8px 24px;
  font-size: @font-size-sm;
  color: rgba(255, 255, 255, 0.28);
  text-transform: uppercase;
  letter-spacing: @letter-spacing-caption;
  font-weight: @font-weight-semibold;
  transition: color @animation-duration-slow @animation-ease;
  display: flex;
  align-items: center;
  gap: 8px;

  .group-icon {
    font-size: @font-size-body;
    opacity: 0.45;
    flex-shrink: 0;
  }
}

// 折叠态分组分隔符 — 模块快捷定位标尺
.menu-group-separator {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 0 6px 0;
  position: relative;

  // 左右两侧装饰线
  &::before,
  &::after {
    content: '';
    position: absolute;
    left: 16px;
    right: 16px;
    height: 1px;
    background: rgba(255, 255, 255, 0.06);
  }

  &::before { top: 8px; }
  &::after  { bottom: 4px; }

  .group-sep-icon {
    font-size: @font-size-h3;
    color: rgba(255, 255, 255, 0.22);
    transition: all @animation-duration @animation-ease;
  }

  // hover 时图标微亮
  &:hover .group-sep-icon {
    color: rgba(37, 99, 235, 0.5);
    transform: scale(1.15);
  }
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px 10px 24px;
  margin: 2px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  color: rgba(255, 255, 255, 0.60);
  position: relative;
  overflow: hidden;

  // 流光hover效果
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.03), transparent);
    transition: left 0.5s @animation-ease;
  }

  &:hover {
    background: rgba(255, 255, 255, 0.05);
    color: rgba(255, 255, 255, 0.9);

    &::after {
      left: 100%;
    }
  }

  &.active {
    background: rgba(37, 99, 235, 0.22);
    color: #fff;
    box-shadow: 0 0 12px rgba(37, 99, 235, 0.12) inset;

    // 左侧天际蓝指示条
    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 3px;
      height: 20px;
      border-radius: 0 3px 3px 0;
      background: #2563EB;
      box-shadow: 0 0 8px rgba(37, 99, 235, 0.5);
    }
  }

  .menu-icon {
    font-size: @font-size-h2;
    width: 20px;
    text-align: center;
  }

  .menu-text {
    font-size: @font-size-body;
    flex: 1;
    letter-spacing: @letter-spacing-body;
  }

  .menu-badge {
    margin-left: auto;
  }
}

.platform-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin-left: 220px;

  &.sidebar-collapsed {
    margin-left: 64px;
  }
}

/* ===== 统一顶栏：三层合并（面包屑 + 标签页 + 激活信息） ===== */
.merged-header {
  background: #FFFFFF;
  border-bottom: 1px solid #E2E8F0;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;

  /* 第一层：面包屑 */
  .merged-row-crumb {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 20px 6px;
    border-bottom: 1px solid #F1F5F9;
  }

  .merged-crumb-left {
    display: flex;
    align-items: center;
    gap: 0;
    font-size: 12px;
    color: #64748B;
  }

  .crumb-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .crumb-home {
    cursor: pointer;
    color: #64748B;
    transition: color 0.15s;
    &:hover {
      color: #2563EB;
    }
  }

  .crumb-current {
    color: #1E293B;
    font-weight: 500;
  }

  .crumb-sep {
    margin: 0 6px;
    color: #CBD5E1;
  }

  .crumb-updated {
    font-size: 11px;
    color: #94A3B8;
  }

  /* 第二层：标签页 */
  .merged-row-tabs {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    padding: 4px 12px 0;
    background: #FFFFFF;
    position: relative;
    min-width: 0; /* 允许收缩，避免撑出父容器 */

    &::before {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: #E2E8F0;
    }
  }

  /* 标签列表滚动容器：标签过多时横向滚动，不撑开页面 */
  .merged-tabs-scroll {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none; /* Firefox */
    cursor: grab; /* 提示可按住拖动 */
    user-select: none; /* 拖拽时不选中标签文字 */

    &::-webkit-scrollbar {
      display: none;
    }

    &.dragging {
      cursor: grabbing;
    }
  }

  .merged-tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px 7px 8px;
    font-size: 12px;
    color: #64748B;
    background: transparent;
    border: 1px solid transparent;
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.12s ease;
    z-index: 1;
    max-width: 200px;
    flex-shrink: 0; /* 标签不压缩，溢出时走滚动 */

    &:hover {
      color: #1E293B;
      background: #F8FAFC;
    }

    &.active {
      color: #2563EB;
      background: #FFFFFF;
      border-color: #E2E8F0;
      font-weight: 500;
      padding-bottom: 8px;

      &::after {
        content: '';
        position: absolute;
        bottom: -1px;
        left: 0;
        right: 0;
        height: 2px;
        background: #2563EB;
        border-radius: 2px 2px 0 0;
      }
    }
  }

  .merged-tab-icon {
    font-size: 14px;
    flex-shrink: 0;
  }

  .merged-tab-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .merged-tab-close {
    width: 16px;
    height: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    font-size: 13px;
    line-height: 1;
    color: #94A3B8;
    margin-left: 2px;
    transition: all 0.12s;

    &:hover {
      background: #EF4444;
      color: #FFFFFF;
    }
  }

  .merged-tab-actions {
    flex-shrink: 0; /* 固定右侧，不随标签滚动而移动 */
    display: flex;
    gap: 4px;
    padding-left: 12px;
    margin-bottom: 4px;
    position: relative;
    z-index: 1;
  }

  .merged-tab-action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 6px;
    font-size: 12px;
    color: #64748B;
    cursor: pointer;
    transition: all 0.12s;

    &:hover {
      background: #F1F5F9;
      color: #2563EB;
    }

    /* 无溢出时左右滑动箭头置灰不可点 */
    &.disabled {
      opacity: 0.35;
      cursor: not-allowed;

      &:hover {
        background: transparent;
        color: #64748B;
      }
    }
  }

  /* 第三层：激活标签信息行 */
  .merged-row-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px 12px;
    background: #FFFFFF;
  }

  .merged-info-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .merged-info-bar {
    display: inline-block;
    width: 4px;
    height: 18px;
    background: #2563EB;
    border-radius: 2px;
  }

  .merged-info-icon {
    font-size: 16px;
    color: #2563EB;
  }

  .merged-info-title {
    font-size: 18px;
    font-weight: 600;
    color: #1E293B;
    letter-spacing: 0.02em;
    line-height: 1.4;
  }

  .merged-info-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .merged-info-btn {
    border-radius: 6px;
  }

  .merged-info-btn-primary {
    border-radius: 6px;
  }
}

/* 无标签时的空态 */
.merged-header-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 20px;
  background: #FFFFFF;
  border-bottom: 1px solid #E2E8F0;
  flex-shrink: 0;

  .empty-hint {
    font-size: 13px;
    color: #94A3B8;
  }
}

/* 内容区：当无标签时移除顶栏预留空间 */
.content-no-header {
  padding-top: 40px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.platform-content {
  flex: 1;
  padding: 20px;
  background:
    radial-gradient(circle at 20% 50%, rgba(37, 99, 235, 0.015) 0%, transparent 50%),
    radial-gradient(circle at 80% 50%, rgba(5, 150, 105, 0.01) 0%, transparent 50%),
    #F1F5F9;
  overflow: auto;
  min-height: 0;
}

/* 侧边栏折叠/展开按钮 */
.sidebar-toggle {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: background @animation-duration @animation-ease;
  flex-shrink: 0;
  user-select: none;

  &:hover {
    background: rgba(255, 255, 255, 0.04);
  }

  .toggle-arrow {
    font-size: @font-size-sm;
    color: rgba(255, 255, 255, 0.30);
    transition: transform @animation-duration-slow @animation-ease;
    display: inline-block;

    &:hover {
      color: rgba(255, 255, 255, 0.60);
    }

    &.collapsed {
      transform: rotate(180deg);
    }
  }
}

/* 折叠态：logo 区域仅显示图标 */
.platform-sidebar.collapsed .platform-logo {
  justify-content: center;
  padding: 0;
}

/* 折叠态：菜单项居中显示图标 */
.platform-sidebar.collapsed .menu-item {
  justify-content: center;
  padding: 10px 0;
  margin: 2px 12px;

  &.active::before {
    left: -12px;
  }
}

/* 折叠态：菜单分组标题由 v-show 控制，此处兜底 */
.platform-sidebar.collapsed .menu-group-title {
  text-align: center;
  font-size: @font-size-sm;
  padding: 8px 4px;
}

// ============================================================
// 苍穹驾驶舱 — 关键帧动画
// ============================================================

// 扫描线下落
@keyframes scanDown {
  0%   { top: -100%; opacity: 0; }
  5%   { opacity: 1; }
  50%  { opacity: 0.6; }
  95%  { opacity: 1; }
  100% { top: 100%; opacity: 0; }
}

// Logo 浮动
@keyframes logoFloat {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-4px); }
}

// 交错入场动画
.entry-anim-1 {
  animation: fadeInUp 0.7s cubic-bezier(0.25, 0.8, 0.25, 1) both;
}

.entry-anim-2 {
  animation: fadeInUp 0.7s cubic-bezier(0.25, 0.8, 0.25, 1) 0.2s both;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

// ============================================================
// 全局滚动条样式（航空仪表刻度感）
// ============================================================
.platform-content,
.platform-menu {
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(148, 163, 184, 0.3);
    border-radius: 3px;

    &:hover {
      background: rgba(148, 163, 184, 0.5);
    }
  }
}

.platform-menu::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.12);

  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }
}

/* ============================================================
   嵌入模式（门户 iframe 嵌套）：隐藏本平台框架，仅显示功能界面
   ============================================================ */
.admin-platform.embed-mode .platform-sidebar,
.business-platform.embed-mode .platform-sidebar {
  display: none;
}

.admin-platform.embed-mode .platform-main,
.business-platform.embed-mode .platform-main {
  margin-left: 0;
}

.admin-platform.embed-mode .merged-row-crumb,
.admin-platform.embed-mode .merged-row-tabs,
.admin-platform.embed-mode .merged-header-empty {
  display: none;
}

/* 业务端嵌入：隐藏右侧消息/面包屑，保留左侧标题 + 使用说明 */
.business-platform.embed-mode .platform-header .header-right {
  display: none;
}

.admin-platform.embed-mode .platform-layout,
.business-platform.embed-mode .platform-layout {
  height: 100vh;
  min-height: 0;
}

.admin-platform.embed-mode .platform-content {
  padding: 12px;
}
</style>

<style lang="less">
/* 平台全局样式：统一收敛到 .dg-scope 之下（改造点9）；本壳为唯一引入方（方案 §5.2）。
   注意：本块必须为非 scoped，否则 @import 进来的 .dg-scope 全局规则会被附加组件作用域属性 [data-v-*] 而失效。 */
@import '../styles/common.less';
@import '../styles/layout.less';

/* ============================================================
   弹窗内容区统一限高（2026-11-12）
   ------------------------------------------------------------
   问题：多个长表单弹窗（新增关系 21 个字段、数据源配置 23 个字段、
        标准条目 14 个…）未限制内容高度，在 100% 缩放的 1080p 屏上
        会把「保存/取消」挤出视口，用户只能缩小浏览器才能点按钮。

   方案：给 .ant-modal-body 统一加 max-height + 滚动。
        a-modal 的结构是 header / body / footer 三段，footer 在 body 之外，
        因此 body 内部滚动时，底部按钮始终可见。

   注意：本规则**不能**限定在 .dg-scope 之下 —— 弹窗默认挂载到 document.body，
        不在 .dg-scope 容器内，套了 scope 就不生效。
   统计：全局排查共 23 处弹窗存在此问题，统一在此收口，避免逐个组件改。
   ============================================================ */
.ant-modal-body {
  max-height: calc(100vh - 240px);
  overflow-y: auto;
  overflow-x: hidden;
}

/* 弹窗宽度不得超过视口（批量新增关系用了 1200px） */
.ant-modal {
  max-width: calc(100vw - 32px);
}

/* ============================================================
   弹层层级兜底（2026-11-13）
   ------------------------------------------------------------
   内网平台外壳存在 z-index 高于 antd 默认 1030 的容器，
   会让 popconfirm / 下拉 / 日期弹窗被压在下面。
   注意：common.less 里已有的 `.dg-scope .ant-calendar-picker-container`
   对挂到 body 的弹层**不生效**（弹层不在 .dg-scope 内），故在此补全局规则。
   ============================================================ */
.ant-popover,
.ant-dropdown,
.ant-select-dropdown,
.ant-calendar-picker-container {
  z-index: 2050 !important;
}

.ant-tooltip {
  z-index: 2060 !important;
}

/* 表单项在窄屏下收紧纵向间距，进一步压缩高度 */
@media (max-height: 800px) {
  .ant-modal-body {
    max-height: calc(100vh - 200px);
  }
  .ant-form-item {
    margin-bottom: 14px;
  }
}
</style>
