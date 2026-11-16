<!--
  平台架构图视图
  功能：以分层卡片+流向箭头方式展示整个数据治理平台的端到端架构，
        包含数据源层、数据采集层、数据存储层（数仓分层）、数据治理层、数据服务层、应用层，
        支持点击架构节点跳转到对应功能模块。
-->
<template>
  <div class="platform-architecture-page">
    <!-- 页面标题 --><!-- 架构概览说明 V5.3 P0：增加状态指示 -->
    <div class="arch-overview">
      <div class="overview-card">
        <div class="overview-icon blue"><a-icon type="database" /></div>
        <div class="overview-body">
          <div class="overview-num">{{ summary.layers }}</div>
          <div class="overview-label">架构层级</div>
          <span class="status-dot green">● 运行中</span>
        </div>
      </div>
      <div class="overview-card">
        <div class="overview-icon green"><a-icon type="appstore" /></div>
        <div class="overview-body">
          <div class="overview-num">{{ summary.modules }}</div>
          <div class="overview-label">功能模块</div>
          <span class="status-dot blue">● 190+ 组件</span>
        </div>
      </div>
      <div class="overview-card">
        <div class="overview-icon gold"><a-icon type="deployment-unit" /></div>
        <div class="overview-body">
          <div class="overview-num">{{ summary.flows }}</div>
          <div class="overview-label">数据流向</div>
          <span class="status-dot green">● 运行中</span>
        </div>
      </div>
      <div class="overview-card">
        <div class="overview-icon purple"><a-icon type="safety-certificate" /></div>
        <div class="overview-body">
          <div class="overview-num">{{ summary.governance }}</div>
          <div class="overview-label">治理引擎</div>
          <span class="status-dot green">● 15 大引擎</span>
        </div>
      </div>
    </div>

    <!-- 分层视图：自上而下展示架构层级 -->
    <div v-if="viewMode === 'layered'" class="arch-layered-view">
      <div
        v-for="(layer, idx) in architectureLayers"
        :key="layer.key"
        class="arch-layer"
        :class="{ collapsed: !expandAll && idx > 2 }"
      >
        <div class="layer-header" :style="{ borderLeftColor: layer.color }">
          <div class="layer-title-wrap">
            <span class="layer-index" :style="{ background: layer.color }">{{ idx + 1 }}</span>
            <span class="layer-name">{{ layer.name }}</span>
            <span class="layer-en">{{ layer.enName }}</span>
          </div>
          <span class="layer-desc">{{ layer.desc }}</span>
        </div>
        <div class="layer-modules">
          <div
            v-for="mod in layer.modules"
            :key="mod.key"
            class="arch-module-card"
            :class="{ clickable: mod.targetMenu }"
            :style="{ borderColor: mod.color || layer.color }"
            @click="mod.targetMenu && navigateToModule(mod)"
          >
            <div class="module-card-header" :style="{ background: mod.color || layer.color }">
              <a-icon :type="mod.icon" />
              <span class="module-name">{{ mod.name }}</span>
            </div>
            <div class="module-card-body">
              <p class="module-desc">{{ mod.desc }}</p>
              <div v-if="mod.items && mod.items.length" class="module-items">
                <span v-for="it in mod.items" :key="it" class="module-tag">{{ it }}</span>
              </div>
              <div v-if="mod.targetMenu" class="module-jump">
                <a-icon type="arrow-right" /> 跳转至「{{ getModuleLabel(mod.targetMenu) }}」
              </div>
            </div>
          </div>
        </div>
        <!-- 层间流向箭头 -->
        <div v-if="idx < architectureLayers.length - 1" class="layer-flow-arrow">
          <a-icon type="arrow-down" :style="{ color: layer.color }" />
          <span class="flow-label">{{ layer.outFlow }}</span>
          <a-icon type="arrow-down" :style="{ color: layer.color }" />
        </div>
      </div>
    </div>

    <!-- 模块视图：按功能域分组 -->
    <div v-else class="arch-module-view">
      <a-row :gutter="16">
        <a-col v-for="group in moduleGroups" :key="group.key" :span="8">
          <div class="module-group-card" :style="{ borderTopColor: group.color }">
            <div class="group-header" :style="{ background: group.color }">
              <a-icon :type="group.icon" />
              <span>{{ group.name }}</span>
            </div>
            <div class="group-body">
              <div
                v-for="mod in group.modules"
                :key="mod.key"
                class="module-row"
                :class="{ clickable: mod.targetMenu }"
                @click="mod.targetMenu && navigateToModule(mod)"
              >
                <span class="row-name">{{ mod.name }}</span>
                <span class="row-desc">{{ mod.desc }}</span>
                <a-icon v-if="mod.targetMenu" type="right" class="row-arrow" />
              </div>
            </div>
          </div>
        </a-col>
      </a-row>
    </div>

    <!-- 数据流向说明 -->
    <div class="arch-flow-section">
      <h4 class="section-title">
        <span class="title-bar"></span>
        <a-icon type="share-alt" /> 端到端数据流向
      </h4>
      <div class="flow-chain">
        <template v-for="(node, idx) in flowChain">
          <div :key="node.key" class="flow-node" :style="{ borderColor: node.color }">
            <a-icon :type="node.icon" :style="{ color: node.color }" />
            <span>{{ node.name }}</span>
          </div>
          <a-icon v-if="idx < flowChain.length - 1" :key="'arrow-' + idx" type="right" class="flow-arrow" />
        </template>
      </div>
    </div>

    <!-- V5.3 P0：技术栈标注 -->
    <div class="arch-flow-section" style="margin-top: 24px;">
      <h4 class="section-title">
        <span class="title-bar"></span>
        <a-icon type="tool" /> 技术栈
      </h4>
      <div class="tech-stack-row">
        <div class="tech-card">
          <div class="tech-title"><a-icon type="code" /> 前端</div>
          <div class="tech-items">
            <a-tag color="blue">Vue 2.7</a-tag>
            <a-tag color="cyan">Ant Design Vue 1.x</a-tag>
            <a-tag color="purple">ECharts 5.x</a-tag>
            <a-tag color="orange">Vite 4.x</a-tag>
            <a-tag color="green">Pinia 2.x</a-tag>
            <a-tag color="geekblue">vxe-table 3.x</a-tag>
          </div>
        </div>
        <div class="tech-card">
          <div class="tech-title"><a-icon type="cloud-server" /> 后端</div>
          <div class="tech-items">
            <a-tag color="green">Java Spring Boot</a-tag>
            <a-tag color="orange">MyBatis Plus</a-tag>
            <a-tag color="red">Oracle JDBC</a-tag>
            <a-tag color="blue">H2 (本地开发)</a-tag>
          </div>
        </div>
        <div class="tech-card">
          <div class="tech-title"><a-icon type="thunderbolt" /> 核心引擎</div>
          <div class="tech-items">
            <a-tag color="red">质量门禁</a-tag>
            <a-tag color="purple">BFS 血缘</a-tag>
            <a-tag color="cyan">NL2SQL</a-tag>
            <a-tag color="orange">分类分级</a-tag>
            <a-tag color="magenta">MDM 四大引擎</a-tag>
            <a-tag color="blue">术语映射</a-tag>
            <a-tag color="geekblue">数据元合规检查</a-tag>
            <a-tag color="gold">指标血缘</a-tag>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>

// 架构层级数据：自上而下展示
const architectureLayers = [
  {
    key: 'source',
    name: '数据源层',
    enName: 'Data Source Layer',
    desc: '对接各类业务系统数据库，作为数据治理的源头',
    color: '#94A3B8',
    outFlow: '数据采集',
    modules: [
      { key: 'oracle', name: 'Oracle 业务库', icon: 'database', desc: '生产系统核心业务数据库，支持航班、发动机、运营等业务', items: ['OLTP', '实时同步'], color: '#94A3B8' },
      { key: 'external', name: '外部数据源', icon: 'global', desc: '对接外部系统数据，包括合作伙伴和第三方数据', items: ['文件', 'API'], color: '#94A3B8' }
    ]
  },
  {
    key: 'collect',
    name: '数据采集层',
    enName: 'Data Ingestion Layer',
    desc: '负责从数据源抽取数据并加载到数仓',
    color: '#3B82F6',
    outFlow: '入仓',
    modules: [
      { key: 'datasource', name: '数据源管理', icon: 'database', desc: '注册并维护各类业务数据源连接信息', items: ['连接管理'], color: '#3B82F6', targetMenu: 'datasource-config' },
      { key: 'etl', name: 'ETL 任务', icon: 'sync', desc: '定时抽取业务数据，清洗转换后加载到 ODS 层', items: ['增量', '全量'], color: '#3B82F6', targetMenu: 'etl-pipeline' },
      // 2026-08-31 对照菜单修补：结构同步原跳 changes（变更管理组已隐藏），改跳元数据工作台
      { key: 'schema-sync', name: '结构同步', icon: 'reload', desc: '自动同步源库表结构变更，结构快照可在元数据工作台查看', items: ['结构监控'], color: '#3B82F6', targetMenu: 'meta-workspace' }
    ]
  },
  {
    key: 'storage',
    name: '数据存储层（数仓分层）',
    enName: 'Data Warehouse Storage',
    desc: '按 ODS/DWD/DWS/DIM/ADS 五层组织数据，分层流转受质量门禁约束',
    color: '#10B981',
    outFlow: '建模设计',
    modules: [
      { key: 'ods', name: 'ODS 贴源层', icon: 'database', desc: '原始数据贴源存储，保持与源库一致', items: ['贴源'], color: '#10B981', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { key: 'dwd', name: 'DWD 明细层', icon: 'database', desc: '明细数据层，统一清洗加工后的明细数据', items: ['明细'], color: '#10B981', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { key: 'dws', name: 'DWS 汇总层', icon: 'database', desc: '轻度汇总层，按主题域汇总', items: ['汇总'], color: '#10B981', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { key: 'dim', name: 'DIM 维度层', icon: 'database', desc: '维度数据层，统一维表管理', items: ['维度'], color: '#10B981', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { key: 'ads', name: 'ADS 应用层', icon: 'database', desc: '应用数据层，面向业务场景的指标结果', items: ['应用'], color: '#10B981', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } }
    ]
  },
  {
    key: 'modeling',
    name: '数据建模层',
    enName: 'Data Modeling Layer',
    desc: '从概念、逻辑到物理模型的建模设计（2026-08-31 对照菜单：DDL 草稿本/Schema 逆向已随菜单隐藏移除）',
    color: '#0EA5E9',
    outFlow: '模型落地',
    modules: [
      { key: 'concept-model', name: '概念建模', icon: 'bulb', desc: '业务概念模型设计与主题域划分', items: ['概念模型'], color: '#0EA5E9', targetMenu: 'concept-model' },
      { key: 'logical-model', name: '逻辑建模', icon: 'apartment', desc: '逻辑模型设计，实体/属性/关系定义', items: ['逻辑模型'], color: '#0EA5E9', targetMenu: 'logical-model' },
      { key: 'model-design', name: '物理建模', icon: 'table', desc: '物理模型设计，字段/主外键/索引', items: ['物理模型'], color: '#0EA5E9', targetMenu: 'model-design' }
    ]
  },
  {
    key: 'governance',
    name: '数据治理层',
    enName: 'Data Governance Layer',
    desc: '贯穿数据全生命周期的治理能力，含质量门禁/治理日历 + V5.4 业务术语/数据元/参考数据/指标，保障数据资产可用、可信、安全',
    color: '#A855F7',
    outFlow: '治理沉淀',
    modules: [
      { key: 'metadata', name: '元数据管理', icon: 'apartment', desc: '维护表结构、业务元数据、业务域、资产分类、安全分级、数仓分层（5类标签统一打标入口）', items: ['表结构', '元数据维护', '业务域', '资产分类', '安全分级', '数仓分层'], color: '#A855F7', targetMenu: 'meta-workspace' },
      { key: 'quality', name: '数据质量', icon: 'warning', desc: '检查规则、质量问题、质量门禁、预警', items: ['检查规则', '质量问题', '质量门禁', '预警'], color: '#A855F7', targetMenu: 'quality-monitor' },
      { key: 'standard', name: '数据标准', icon: 'book', desc: '数据标准目录、条目、绑定、概览', items: ['标准目录', '标准条目', '标准绑定'], color: '#A855F7', targetMenu: 'standard-manage' },
      { key: 'standard-apply', name: '标准应用', icon: 'link', desc: '标准落地应用与字段锚定绑定', items: ['标准绑定', '字段锚定'], color: '#A855F7', targetMenu: 'standard-apply' },
      { key: 'security', name: '数据安全', icon: 'safety-certificate', desc: '密级定义（保密法5级）、GB/T 43697分类分级字典、脱敏策略、审计日志、风险总览', items: ['密级定义', '分类分级字典', '脱敏', '审计', '风险'], color: '#A855F7', targetMenu: 'security-governance' },
      { key: 'lineage', name: '血缘与关系', icon: 'branch', desc: '关系发现/配置、数据流向地图、血缘影响分析、字段级血缘', items: ['关系发现', '流向地图', '影响分析'], color: '#A855F7', targetMenu: 'lineage-analysis' },
      { key: 'mdm', name: '主数据管理', icon: 'switcher', desc: '主数据域定义、属性管理、编码规则、重复识别、黄金记录合并、分发配置', items: ['主数据域', '黄金记录', '查重合并', '分发'], color: '#A855F7', targetMenu: 'mdm-dashboard' },
      // 2026-08-31 对照菜单删减：变更管理（菜单已隐藏）、指标数据管理（菜单已隐藏）两张卡移除
      // 2026-09-11 清理：质量门禁卡片移除（对应功能已下线）
      // V5.3 P0 新增：治理日历
      { key: 'governance-calendar', name: '治理日历', icon: 'calendar', desc: '治理事件排期、定期巡检提醒、执行跟踪', items: ['事件排期', '巡检提醒'], color: '#A855F7', targetMenu: 'governance-calendar' },
      // V5.4 新增：数据标准深化模块
      { key: 'terminology', name: '业务术语管理', icon: 'tags', desc: '术语字典、属性配置、术语-字段映射、冲突检测、版本管理、覆盖度统计', items: ['术语字典', '字段映射', '冲突检测'], color: '#06B6D4', targetMenu: 'terminology-management' },
      { key: 'data-element', name: '数据元管理', icon: 'field-number', desc: '数据元目录（GB/T 18391）、属性配置、术语/码表关联、字段合规检查、引用关系图谱', items: ['数据元目录', '合规检查', '引用图谱'], color: '#6366F1', targetMenu: 'data-element' },
      { key: 'reference-data', name: '参考数据管理', icon: 'table', desc: '码表目录、码值管理、跨系统码值映射、变更通知、导入导出', items: ['码表目录', '码值映射', '变更通知'], color: '#F97316', targetMenu: 'reference-data' }
      // 2026-08-31 对照菜单删减：指标数据管理（菜单 hidden）卡片移除
    ]
  },
  {
    key: 'security-advanced',
    name: '安全加固层',
    enName: 'Security Hardening Layer',
    desc: '面向数据安全合规的深度防御能力：水印溯源、异常检测、权限管控',
    color: '#EF4444',
    outFlow: '合规保障',
    modules: [
      { key: 'watermark', name: '数据水印', icon: 'file-protect', desc: '水印配置、溯源记录追踪、泄漏定位', items: ['水印配置', '溯源记录'], color: '#EF4444', targetMenu: 'security-policy' },
      { key: 'anomaly', name: '异常检测', icon: 'alert', desc: '行为基线、异常事件监控、自动告警', items: ['行为基线', '异常事件', '告警规则'], color: '#EF4444', targetMenu: 'security-overview' },
      { key: 'compliance', name: '合规映射', icon: 'audit', desc: '合规要求管理、合规项映射、合规差距分析', items: ['合规要求', '合规项映射'], color: '#EF4444', targetMenu: 'security-governance' },
      { key: 'sensitive', name: '敏感数据发现', icon: 'eye', desc: '扫描任务管理、敏感数据识别、分级结果', items: ['扫描任务', '识别结果'], color: '#EF4444', targetMenu: 'security-governance' },
      { key: 'access-control', name: '行列级访问控制', icon: 'lock', desc: '行级策略、列级策略、数据脱敏规则', items: ['行级策略', '列级策略', '脱敏规则'], color: '#EF4444', targetMenu: 'security-policy' }
    ]
  },
  {
    key: 'insight',
    name: '数据洞察层',
    enName: 'Data Insight Layer',
    desc: '数据画像、价值评估与能力成熟度诊断',
    color: '#8B5CF6',
    outFlow: '洞察驱动',
    modules: [
      { key: 'profiling', name: '数据画像', icon: 'pie-chart', desc: '数据画像任务、列级指标统计、质量剖析', items: ['画像任务', '列级指标'], color: '#8B5CF6', targetMenu: 'data-profiling' },
      { key: 'value', name: '价值评估', icon: 'dollar', desc: '数据价值多维评估、价值分布、资产评级', items: ['价值评估', '资产评级'], color: '#8B5CF6', targetMenu: 'asset-operations', targetParams: { activeTab: 'assessment' } },
      // 2026-08-31 对照菜单删减：智能诊断（菜单 hidden）卡片移除
      // V5.4 新增：资产运营
      { key: 'asset-ops', name: '资产运营中心', icon: 'dashboard', desc: '资产全景驾驶舱、生命周期管理、退役影响分析、冷热数据识别、使用审计', items: ['全景驾驶舱', '生命周期', '冷热识别'], color: '#14B8A6', targetMenu: 'asset-operations' }
    ]
  },
  {
    key: 'service',
    name: '数据服务层',
    enName: 'Data Service Layer',
    desc: '自然语言智能问答（2026-08-31 对照菜单：API 构建器/管理中心/服务监控已随数据服务组隐藏移除）',
    color: '#F59E0B',
    outFlow: '服务调用',
    modules: [
      { key: 'smart-query', name: '智能问答', icon: 'robot', desc: '自然语言转 SQL，业务自助查数', items: ['NL2SQL'], color: '#F59E0B', targetMenu: 'smart-query' }
    ]
  },
  {
    key: 'application',
    name: '应用层',
    enName: 'Application Layer',
    desc: '面向不同用户的平台入口',
    color: '#EC4899',
    outFlow: '',
    modules: [
      { key: 'admin', name: '治理工作台', icon: 'dashboard', desc: '面向数据管理者 / DBA，覆盖数据总览、质量、安全、建模、标准、资产等 15 大功能域', items: ['治理'], color: '#EC4899', targetMenu: 'dashboard' },
      // 2026-11-07：服务门户（业务端）整体暂缓建设，架构图中不再展示该入口
      { key: 'asset', name: '资产目录', icon: 'folder', desc: '资产总览、资产治理、资产运营', items: ['资产'], color: '#EC4899', targetMenu: 'asset-overview' }
    ]
  }
]

// 模块视图分组
const moduleGroups = [
  {
    key: 'overview-domain',
    name: '数据总览域',
    icon: 'dashboard',
    color: '#3B82F6',
    modules: [
      { key: 'dashboard', name: '仪表盘总览', desc: '平台整体运行态势概览', targetMenu: 'dashboard' },
      // 2026-08-31 对照菜单删减：治理评分/数据量趋势/合规报告（菜单 hidden）移除
      { key: 'sop-center', name: 'SOP 操作流程', desc: '标准作业流程梳理与沉淀', targetMenu: 'sop-center' },
      { key: 'platform-architecture', name: '平台架构图', desc: '平台分层架构与模块总览', targetMenu: 'platform-architecture' }
    ]
  },
  {
    key: 'data-management',
    name: '数据管理域',
    icon: 'database',
    color: '#3B82F6',
    modules: [
      { key: 'schema', name: '表结构浏览', desc: '表空间/表/字段元数据', targetMenu: 'meta-workspace' },
      { key: 'table-meta', name: '元数据工作台', desc: '5类标签统一打标入口', targetMenu: 'meta-workspace' },
      { key: 'business-domain', name: '业务域管理', desc: '业务域目录树维护', targetMenu: 'meta-config', targetParams: { activeTab: 'business-domain' } },
      { key: 'warehouse-layer', name: '数仓分层架构', desc: 'ODS/DWD/DWS/DIM/ADS + 质量门禁', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { key: 'asset-category', name: '资产分类目录', desc: 'GB/T 47949 资产分类树', targetMenu: 'meta-config', targetParams: { activeTab: 'asset-category' } },
      { key: 'mdm-dashboard', name: '主数据管理', desc: '主数据域/属性/编码/查重/分发', targetMenu: 'mdm-dashboard' }
    ]
  },
  {
    key: 'modeling-domain',
    name: '数据建模域',
    icon: 'gold',
    color: '#0EA5E9',
    modules: [
      { key: 'concept-model', name: '概念建模', desc: '业务概念模型设计', targetMenu: 'concept-model' },
      { key: 'logical-model', name: '逻辑建模', desc: '逻辑模型设计', targetMenu: 'logical-model' },
      { key: 'model-design', name: '物理建模', desc: '物理模型设计', targetMenu: 'model-design' }
      // 2026-08-31 对照菜单删减：DDL 草稿本/Schema 逆向（菜单 hidden）移除
    ]
  },
  {
    key: 'governance-domain',
    name: '治理管控域',
    icon: 'safety-certificate',
    color: '#A855F7',
    modules: [
      { key: 'quality', name: '质量驾驶舱', desc: '质量问题监控与处理', targetMenu: 'quality-monitor' },
      { key: 'standard', name: '数据标准', desc: '标准目录/条目/绑定/概览', targetMenu: 'standard-manage' },
      { key: 'standard-apply', name: '标准应用', desc: '标准落地与字段锚定绑定', targetMenu: 'standard-apply' },
      { key: 'classification', name: '密级与分类分级', desc: '密级定义 + GB/T 43697 字典', targetMenu: 'security-governance' },
      { key: 'mask-policy', name: '脱敏策略', desc: '敏感字段脱敏配置', targetMenu: 'security-policy' },
      { key: 'audit-log', name: '审计日志', desc: '操作行为审计追溯', targetMenu: 'security-overview' }
      // 2026-08-31 对照菜单删减：治理评分（菜单 hidden）移除
    ]
  },
  {
    key: 'security-domain',
    name: '安全加固域',
    icon: 'lock',
    color: '#EF4444',
    modules: [
      { key: 'data-watermark', name: '数据水印', desc: '水印配置与溯源', targetMenu: 'security-policy' },
      { key: 'anomaly-detection', name: '异常检测', desc: '行为基线与异常告警', targetMenu: 'security-overview' },
      { key: 'compliance-mapping', name: '合规映射', desc: '合规要求与差距分析', targetMenu: 'security-governance' },
      { key: 'sensitive-discovery', name: '敏感数据发现', desc: '敏感数据扫描与识别', targetMenu: 'security-governance' },
      { key: 'access-control', name: '行列级访问控制', desc: '行列级权限策略', targetMenu: 'security-policy' }
    ]
  },
  {
    key: 'insight-domain',
    name: '数据洞察域',
    icon: 'pie-chart',
    color: '#8B5CF6',
    modules: [
      { key: 'data-profiling', name: '数据画像', desc: '列级指标与质量剖析', targetMenu: 'data-profiling' },
      { key: 'data-value', name: '价值评估', desc: '数据价值多维评估', targetMenu: 'asset-operations', targetParams: { activeTab: 'assessment' } }
      // 2026-08-31 对照菜单删减：智能诊断（菜单 hidden）移除
    ]
  },
  {
    key: 'service-domain',
    name: '数据服务域',
    icon: 'api',
    color: '#F59E0B',
    modules: [
      // 2026-08-31 对照菜单删减：API 构建器/管理/服务监控（数据服务组 hidden）移除，仅保留服务门户可见的智能问答
      { key: 'smart-query', name: '智能问答', desc: 'NL2SQL 自助查数', targetMenu: 'smart-query' }
    ]
  },
  // V5.3 P0 新增：血缘分析域
  {
    key: 'lineage-domain',
    name: '血缘分析域',
    icon: 'branch',
    color: '#06B6D4',
    modules: [
      { key: 'relation-discovery', name: '关系发现', desc: '自动发现表间关系', targetMenu: 'relation-manage' },
      { key: 'relation-config', name: '关系配置', desc: '手动配置表关系与约束', targetMenu: 'relation-manage' },
      { key: 'relation-review', name: '人工审查', desc: '关系审批与置信度标记', targetMenu: 'relation-manage' },
      { key: 'lineage-analysis', name: '血缘影响分析', desc: 'BFS 多层血缘遍历', targetMenu: 'lineage-analysis' },
      { key: 'field-lineage', name: '字段级血缘', desc: '字段级映射构建与变更预测', targetMenu: 'lineage-analysis' },
      { key: 'flow-map', name: '数据流向地图', desc: '端到端流向可视化', targetMenu: 'lineage-analysis' }
    ]
  },
  // V5.3 P0 新增：主数据管理域
  {
    key: 'mdm-domain',
    name: '主数据管理域',
    icon: 'switcher',
    color: '#E11D48',
    modules: [
      { key: 'mdm-dashboard', name: 'MDM 仪表板', desc: '域/记录/黄金记录统计', targetMenu: 'mdm-dashboard' },
      { key: 'mdm-domain-mgr', name: '域管理', desc: '主数据域定义与属性配置', targetMenu: 'mdm-dashboard' },
      { key: 'mdm-records', name: '记录管理', desc: '编码规则生成与记录录入', targetMenu: 'mdm-dashboard' },
      { key: 'mdm-dedup', name: '重复识别', desc: '精确/模糊/自定义三层匹配', targetMenu: 'mdm-dashboard' },
      { key: 'mdm-merge', name: '黄金记录合并', desc: '字段级合并与权威数据确立', targetMenu: 'mdm-dashboard' },
      { key: 'mdm-dispatch', name: '分发配置', desc: '通道配置与下游同步', targetMenu: 'mdm-dashboard' }
    ]
  },
  // V5.3 P0 新增：治理运营域
  {
    key: 'gov-ops-domain',
    name: '治理运营域',
    icon: 'dashboard',
    color: '#F59E0B',
    modules: [
      // 2026-08-31 对照菜单删减：治理评分/智能诊断（菜单 hidden）移除，保留治理日历
      { key: 'gov-calendar', name: '治理日历', desc: '定期巡检与事件管理', targetMenu: 'governance-calendar' }
    ]
  },
  // V5.4 新增：数据标准深化域
  {
    key: 'standard-deep-domain',
    name: '数据标准深化域',
    icon: 'tags',
    color: '#06B6D4',
    modules: [
      { key: 'terminology', name: '业务术语管理', desc: '术语字典与字段映射', targetMenu: 'terminology-management' },
      { key: 'data-element', name: '数据元管理', desc: 'GB/T 18391 数据元合规', targetMenu: 'data-element' },
      { key: 'reference-data', name: '参考数据管理', desc: '码表与跨系统映射', targetMenu: 'reference-data' }
      // 2026-08-31 对照菜单删减：指标数据管理（菜单 hidden）移除
    ]
  },
  // V5.4 新增：资产运营域
  {
    key: 'asset-ops-domain',
    name: '资产运营域',
    icon: 'dashboard',
    color: '#14B8A6',
    modules: [
      { key: 'asset-panorama', name: '资产全景驾驶舱', desc: '多维度资产可视化大屏', targetMenu: 'asset-operations' },
      { key: 'asset-lifecycle', name: '生命周期管理', desc: '从新建到退役全流程', targetMenu: 'asset-operations' },
      { key: 'asset-retire', name: '退役影响分析', desc: '退役前下游影响评估', targetMenu: 'asset-operations' },
      { key: 'cold-heat', name: '冷热数据识别', desc: '冷/温/热分层看板', targetMenu: 'asset-operations' },
      { key: 'asset-audit', name: '使用审计', desc: '访问日志与异常检测', targetMenu: 'asset-operations' }
    ]
  },
  // 2026-08-31 对照菜单删减：变更管理域整组移除（变更管理组菜单已隐藏）
  {
    key: 'document-domain',
    name: '文档管理域',
    icon: 'file-text',
    color: '#64748B',
    modules: [
      { key: 'document-manage', name: '文档管理', desc: '非结构化数据文档治理', targetMenu: 'document-manage' }
    ]
  },
  {
    key: 'integration-domain',
    name: '数据集成域',
    icon: 'sync',
    color: '#3B82F6',
    modules: [
      { key: 'datasource-config', name: '数据源管理', desc: '数据源连接注册与配置', targetMenu: 'datasource-config' },
      { key: 'etl-pipeline', name: 'ETL 管道管理', desc: '管道配置与执行监控', targetMenu: 'etl-pipeline' }
    ]
  }
]

// 端到端数据流向链
const flowChain = [
  { key: 'source', name: '业务系统', icon: 'database', color: '#94A3B8' },
  { key: 'etl', name: 'ETL 采集', icon: 'sync', color: '#3B82F6' },
  { key: 'ods', name: 'ODS 贴源', icon: 'database', color: '#10B981' },
  { key: 'dwd', name: 'DWD 明细', icon: 'database', color: '#10B981' },
  { key: 'dws', name: 'DWS 汇总', icon: 'database', color: '#10B981' },
  { key: 'ads', name: 'ADS 应用', icon: 'database', color: '#10B981' },
  { key: 'standard', name: '标准治理', icon: 'tags', color: '#06B6D4' },
  { key: 'mdm', name: '主数据治理', icon: 'database', color: '#A855F7' },
  { key: 'quality', name: '质量门禁', icon: 'safety', color: '#A855F7' },
  { key: 'api', name: 'API 服务', icon: 'api', color: '#F59E0B' },
  { key: 'app', name: '业务应用', icon: 'dashboard', color: '#EC4899' }
]

export default {
  name: 'PlatformArchitectureView',
  components: {},
  data() {
    return {
      viewMode: 'layered',
      expandAll: true,
      architectureLayers,
      moduleGroups,
      flowChain
    }
  },
  computed: {
    // V5.3 P0：summary 反映新模块结构
    summary() {
      var govLayer = architectureLayers.find(function(l) { return l.key === 'governance' })
      return {
        layers: architectureLayers.length,
        modules: architectureLayers.reduce(function(sum, l) { return sum + l.modules.length }, 0),
        flows: flowChain.length - 1,
        governance: govLayer ? govLayer.modules.length : 0
      }
    }
  },
  mounted() {
  },
  methods: {
    // 跳转到目标模块
    navigateToModule(mod) {
      this.$emit('navigate', { path: mod.targetMenu, params: mod.targetParams })
    },
    // 获取模块显示名称
    getModuleLabel(path) {
      const allMenus = []
      // 从 menuConfig 中查找的逻辑简化为本地映射
      const labelMap = {
        'dashboard': '仪表盘总览',
        'table-detail': '数据资产目录',
        'meta-workspace': '元数据工作台',
        'meta-config': '配置与字典',
        'quality-monitor': '质量监控',
        'standard-manage': '标准管理',
        'warehouse-layer': '数仓分层架构',
        'quality-dashboard': '质量驾驶舱',
        'issues': '质量问题',
        'check-rules': '检查规则',
        'quality-alert': '质量预警',
        'inspection-report': '巡检报告',
        'standard-catalog': '标准目录',
        'standard-items': '标准条目',
        'standard-binding': '标准绑定',
        'standard-dashboard': '标准概览',
        'standard-import': '文档导入',
        'classification-main': '分类分级管理',
        'classification-gbt43697': 'GB/T 43697 字典',
        'mask-policy': '脱敏策略管理',
        'risk-overview': '风险总览',
        'audit-log': '审计日志',
        'audit-report': '合规报告',
        'data-watermark': '数据水印管理',
        'anomaly-detection': '异常检测',
        'compliance-mapping': '合规映射',
        'sensitive-discovery': '敏感数据发现',
        'access-control': '行列级访问控制',
        'lineage-analysis': '血缘影响分析',
        'field-lineage': '字段级血缘',
        'dataflow-map': '数据流向地图',
        'relation-config': '关系配置',
        'relation-discovery': '关系发现',
        'impact-analysis': '影响分析',
        // 'changes': '变更日志' 已于 2026-09-01 移除：变更管理组菜单整组 hidden，架构图变更域卡片亦已删除
        'etl-pipeline': 'ETL 管道管理',
        'data-profiling': '数据画像',
        'data-value': '价值评估',
        'diagnose': '智能诊断',
        'governance-score': '治理评分',
        'governance-calendar': '治理日历',
        'api-builder': 'API 构建器',
        'api-management': 'API 管理中心',
        'smart-query': '智能问答',
        'service-monitor': '服务监控',
        'asset-overview': '资产总览',
        'asset-governance': '资产治理',
        'asset-operations': '资产运营',
        'schema': '表结构浏览',
        'business-domain': '业务域管理',
        'table-growth': '数据量趋势',
        'index-recommendation': '索引推荐',
        'ai-table': 'AI 建表',
        'mdm-dashboard': '主数据管理',
        'sop-center': 'SOP 操作流程',
        // V5.4 新增模块
        'terminology-management': '业务术语管理',
        'data-element': '数据元管理',
        'reference-data': '参考数据管理',
        'indicator-management': '指标数据管理',
        'asset-operations': '资产运营',
        // 平台架构图补全模块
        'datasource-config': '数据源管理',
        'concept-model': '概念建模',
        'logical-model': '逻辑建模',
        'model-design': '物理建模',
        'ddl-generator': 'DDL 草稿本',
        'schema-reverse': 'Schema 逆向',
        'standard-apply': '标准应用',
        'platform-architecture': '平台架构图',
        'document-manage': '文档管理'
      }
      return labelMap[path] || path
    }
  }
}
</script>

<style lang="less" scoped>
.platform-architecture-page {
  padding: 16px 24px;
  background: #F8FAFC;
  min-height: 100%;
}

/* 概览卡片 */
.arch-overview {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 20px;

  .overview-card {
    background: #fff;
    border-radius: 8px;
    padding: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);

    .overview-icon {
      width: 44px;
      height: 44px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      color: #fff;

      &.blue { background: #3B82F6; }
      &.green { background: #10B981; }
      &.gold { background: #F59E0B; }
      &.purple { background: #A855F7; }
    }
    .overview-body {
      .overview-num {
        font-size: 24px;
        font-weight: 700;
        color: #1E293B;
        line-height: 1.2;
      }
      .overview-label {
        font-size: 13px;
        color: #64748B;
      }
    }
  }
}

/* 分层视图 */
.arch-layered-view {
  .arch-layer {
    margin-bottom: 8px;
    transition: all 0.3s;

    &.collapsed {
      .layer-modules { display: none; }
    }
  }

  .layer-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #fff;
    border-left: 4px solid;
    padding: 10px 16px;
    border-radius: 6px;
    margin-bottom: 8px;

    .layer-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;

      .layer-index {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        color: #fff;
        font-size: 12px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .layer-name {
        font-size: 15px;
        font-weight: 600;
        color: #1E293B;
      }
      .layer-en {
        font-size: 12px;
        color: #94A3B8;
      }
    }
    .layer-desc {
      font-size: 12px;
      color: #64748B;
    }
  }

  .layer-modules {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
    padding: 0 4px;
  }

  .arch-module-card {
    background: #fff;
    border: 1px solid #E2E8F0;
    border-radius: 6px;
    overflow: hidden;
    transition: all 0.2s;

    &.clickable {
      cursor: pointer;
      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.12);
      }
    }

    .module-card-header {
      padding: 8px 12px;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;

      .anticon { font-size: 14px; }
    }
    .module-card-body {
      padding: 10px 12px;

      .module-desc {
        font-size: 12px;
        color: #475569;
        margin: 0 0 8px 0;
        line-height: 1.5;
      }
      .module-items {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-bottom: 6px;

        .module-tag {
          font-size: 11px;
          padding: 1px 6px;
          background: #F1F5F9;
          color: #64748B;
          border-radius: 3px;
        }
      }
      .module-jump {
        font-size: 11px;
        color: #2563EB;
        display: flex;
        align-items: center;
        gap: 4px;
      }
    }
  }

  .layer-flow-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 4px 0;
    color: #94A3B8;

    .flow-label {
      font-size: 12px;
      color: #64748B;
    }
    .anticon {
      font-size: 14px;
    }
  }
}

/* 模块视图 */
.arch-module-view {
  .module-group-card {
    background: #fff;
    border-radius: 8px;
    border-top: 3px solid;
    overflow: hidden;
    margin-bottom: 16px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);

    .group-header {
      padding: 10px 14px;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 14px;
      font-weight: 600;
    }
    .group-body {
      padding: 6px 0;
    }
    .module-row {
      display: flex;
      align-items: center;
      padding: 8px 14px;
      gap: 8px;
      border-bottom: 1px solid #F1F5F9;
      transition: background 0.2s;

      &:last-child { border-bottom: none; }
      &.clickable {
        cursor: pointer;
        &:hover { background: #F8FAFC; }
      }

      .row-name {
        font-size: 13px;
        font-weight: 500;
        color: #1E293B;
        min-width: 90px;
      }
      .row-desc {
        flex: 1;
        font-size: 12px;
        color: #64748B;
      }
      .row-arrow {
        color: #CBD5E1;
        font-size: 12px;
      }
    }
  }
}

/* 数据流向 */
.arch-flow-section {
  margin-top: 24px;
  background: #fff;
  border-radius: 8px;
  padding: 16px;

  .section-title {
    display: flex;
    align-items: center;
    font-size: 14px;
    font-weight: 600;
    color: #1E293B;
    margin: 0 0 14px 0;
  }
}

/* V5.3 P0：状态指示点 */
.status-dot { font-size: 11px; margin-top: 4px; display: block; }
.status-dot.green { color: #059669; }
.status-dot.blue { color: #2563EB; }
.status-dot.orange { color: #F59E0B; }
.status-dot.gray { color: #94A3B8; }

/* V5.3 P0：技术栈卡片 */
.tech-stack-row { display: flex; gap: 16px; flex-wrap: wrap; }
.tech-card { flex: 1; min-width: 280px; background: #F8FAFC; border-radius: 8px; padding: 16px; border: 1px solid #E2E8F0; }
.tech-title { font-size: 14px; font-weight: 600; color: #1E293B; margin-bottom: 10px; display: flex; align-items: center; gap: 6px; }
.tech-items { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
