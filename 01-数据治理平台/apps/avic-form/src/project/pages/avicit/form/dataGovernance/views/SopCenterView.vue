<!--
  SOP 操作流程中心
  功能：集中展示平台标准作业流程（SOP），以链条形式呈现跨模块操作步骤，
        支持一键跳转到对应功能模块，帮助用户快速掌握平台操作方法。
  V6.1：基于 CodeGraph 模块调用分析，重组为 10 条业务主链，覆盖平台在用菜单。
-->
<template>
  <div class="sop-center-view">
    <!-- 页面标题 --><!-- 说明 Alert -->
    <a-alert type="info" show-icon style="margin: 8px 0">
      <template #message>
        <strong>SOP 操作流程中心</strong> · 平台标准作业流程的"导航中枢"
      </template>
      <template #description>
        <div>本模块按 <b>10 条业务主链</b>汇总平台标准作业流程（SOP），每条主链对应一段完整的业务数据流，以链条方式展示跨模块操作步骤。</div>
        <div><b>链条跳转：</b>点击任意步骤节点，可直达对应功能模块进行操作。</div>
        <div><b>与"使用说明"关系：</b>各模块右上角的「使用说明」讲解单个模块怎么用；本模块讲解跨模块流程怎么串。</div>
      </template>
    </a-alert>

    <!-- 流程链视图 -->
    <div v-if="viewMode === 'chain'" class="sop-list">
      <a-card
        v-for="sop in filteredSops"
        :key="sop.id"
        class="sop-card"
        :bordered="false"
        size="small"
      >
        <!-- SOP 头部信息 -->
        <div class="sop-header">
          <div class="sop-header-left">
            <a-tag :color="getDomainColor(sop.domain)" style="margin-right: 8px">
              {{ getDomainLabel(sop.domain) }}
            </a-tag>
            <span class="sop-title">{{ sop.title }}</span>
            <a-tag v-if="sop.frequency" color="blue" style="margin-left: 8px">
              {{ sop.frequency }}
            </a-tag>
          </div>
          <div class="sop-header-right">
            <span class="sop-meta">
              <a-icon type="user" /> {{ sop.owner }}
            </span>
            <span class="sop-meta">
              <a-icon type="clock-circle" /> 预计 {{ sop.estimatedTime }}
            </span>
          </div>
        </div>

        <!-- 适用场景 -->
        <div class="sop-scenario">
          <a-icon type="bulb" style="color: #faad14; margin-right: 4px" />
          <span class="scenario-label">适用场景：</span>{{ sop.scenario }}
        </div>

        <!-- 步骤链条 -->
        <div class="sop-chain">
          <div
            v-for="(step, idx) in sop.steps"
            :key="idx"
            class="chain-step-wrapper"
          >
            <div
              class="chain-step"
              :class="{ clickable: step.targetMenu, completed: step.completed }"
              @click="step.targetMenu && navigateToModule(step.targetMenu, step.targetParams)"
            >
              <div class="step-index">{{ idx + 1 }}</div>
              <div class="step-content">
                <div class="step-title">
                  {{ step.title }}
                  <a-icon v-if="step.targetMenu" type="arrow-right" class="step-jump-icon" />
                </div>
                <div class="step-desc">{{ step.desc }}</div>
                <div v-if="step.targetMenu" class="step-target">
                  <a-icon type="link" /> 跳转至「{{ getModuleLabel(step.targetMenu) }}」
                </div>
              </div>
            </div>
            <div v-if="idx < sop.steps.length - 1" class="chain-arrow">
              <a-icon type="arrow-right" />
            </div>
          </div>
        </div>

        <!-- 预期产出 -->
        <div class="sop-output">
          <a-icon type="check-circle" style="color: #52c41a; margin-right: 4px" />
          <span class="output-label">预期产出：</span>{{ sop.output }}
        </div>
      </a-card>
    </div>

    <!-- 卡片视图 -->
    <div v-else class="sop-grid">
      <a-card
        v-for="sop in filteredSops"
        :key="sop.id"
        class="sop-grid-card"
        :bordered="false"
        size="small"
        @click="navigateToFirstStep(sop)"
      >
        <div class="grid-card-header">
          <a-icon :type="sop.icon || 'apartment'" class="grid-icon" />
          <span class="grid-title">{{ sop.title }}</span>
        </div>
        <div class="grid-card-body">
          <div class="grid-meta">{{ sop.scenario }}</div>
          <div class="grid-stats">
            <a-tag color="blue">{{ sop.steps.length }} 步</a-tag>
            <a-tag color="orange">{{ sop.estimatedTime }}</a-tag>
            <a-tag color="purple">{{ sop.owner }}</a-tag>
          </div>
        </div>
        <div class="grid-card-footer">
          <span class="footer-text">点击查看完整流程</span>
          <a-icon type="arrow-right" />
        </div>
      </a-card>
    </div>
  </div>
</template>

<script>
// ===== V6.1：10 条业务主链（基于 CodeGraph 模块调用分析 + 在用菜单结构） =====
const SOP_FLOWS = [
  // 主链 1 ｜ 数据建模与建表链
  {
    id: 'sop-modeling-pipeline',
    domain: 'modeling',
    title: '数据建模与建表全流程',
    scenario: '从业务需求到建表落地的完整链路：概念→逻辑→物理三层建模推导，生成 DDL 建表，补录元数据并纳入资产目录。嵌入数据标准锚点（术语/数据元/参考数据）与标签体系。',
    owner: '数据架构师',
    frequency: '按需',
    estimatedTime: '90-180 分钟',
    output: '三层模型齐备、DDL 建表成功、元数据登记完成、标准锚点对齐、资产目录可见',
    steps: [
      { title: '概念模型设计', desc: '在概念建模中创建 ER 图，定义业务实体、属性与关系（1:1/1:N/N:M），形成业务概念蓝图', targetMenu: 'concept-model' },
      { title: '概念模型发布', desc: '审核实体与关系无误后发布概念模型版本，产出可向下游推导的模型基线', targetMenu: 'concept-model' },
      { title: '逻辑模型推导', desc: '在逻辑建模中从概念模型导入，系统自动推导逻辑实体，编辑抽象数据类型（ADT）与业务规则', targetMenu: 'logical-model' },
      { title: '范式校验与锚点挂接', desc: '执行 3NF 范式校验；在逻辑字段表格中为字段绑定物理字段锚点（anchorKey），对接术语/数据元标准', targetMenu: 'logical-model' },
      { title: '物理模型导入', desc: '在物理建模中从逻辑模型导入，系统自动完成抽象类型→Oracle 类型映射，调整表名/字段/约束', targetMenu: 'model-design' },
      { title: 'DDL 生成与执行', desc: '在物理建模中生成 Oracle DDL 建表脚本并执行（DDL 草稿本能力已并入物理建模），系统自动记录建表历史', targetMenu: 'model-design' },
      { title: '元数据补录打标', desc: '在元数据工作台补录中文别名、描述、业务负责人，完成资产分类/安全分级/数仓分层/密级等 5 类标签打标', targetMenu: 'meta-workspace' },
      { title: '标准绑定与落标检查', desc: '在标准应用中通过字段锚点绑定标准条目，执行落标检查，确认新表字段符合企业数据标准', targetMenu: 'standard-apply' },
      { title: '分层流向校验', desc: '在配置与字典→数仓分层架构中查看分层统计，校验新表依赖方向符合 ODS→DWD→DWS→ADS 流向', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { title: '资产目录发布', desc: '在资产总览→资产盘点中确认新表可见并可检索，完成资产登记', targetMenu: 'asset-overview', targetParams: { activeTab: 'inventory' } }
    ]
  },
  // 主链 2 ｜ 存量纳管链
  {
    id: 'sop-onboarding-pipeline',
    domain: 'metadata',
    title: '存量库表纳管与治理入轨',
    scenario: '存量业务系统上线平台治理时的标准化纳管流程：表结构逆向导入、元数据补齐、打标挂域、标准锚点对齐、分层校验。',
    owner: '数据管理员',
    frequency: '按需',
    estimatedTime: '60-120 分钟',
    output: '存量表进入元数据工作台、数据架构与标签齐全、标准锚点对齐、可在资产目录检索',
    steps: [
      { title: '存量表结构导入', desc: '在物理建模中通过导入（原 Schema 逆向能力已并入物理建模）将存量表结构引入建模平台，自动识别主外键/约束/默认值', targetMenu: 'model-design' },
      { title: '物理模型校正', desc: '检查并修正导入的字段类型、主键/外键约束、表间关系，确保与线上表结构一致', targetMenu: 'model-design' },
      { title: '元数据登记', desc: '在元数据工作台为存量表补录中文别名、描述、更新频率、业务负责人等业务元数据', targetMenu: 'meta-workspace' },
      { title: '数据架构挂载', desc: '在配置与字典→数据架构管理中，将表挂载到数据架构→主题域→数据实体树', targetMenu: 'meta-config', targetParams: { activeTab: 'business-domain' } },
      { title: '统一打标', desc: '在元数据工作台完成资产分类（GB/T 47949）/安全分类分级（GB/T 43697）/数仓分层（ODS-DWD-DWS-ADS）/密级等标签打标', targetMenu: 'meta-workspace' },
      { title: '标准锚点对齐', desc: '在标准应用中为存量表字段绑定标准锚点并执行落标检查，补齐字段级数据标准', targetMenu: 'standard-apply' },
      { title: '分层流向校验', desc: '在配置与字典→数仓分层架构中校验存量表所属分层与流向是否合规', targetMenu: 'meta-config', targetParams: { activeTab: 'warehouse-layer' } },
      { title: '资产目录发布', desc: '在资产总览→资产盘点中确认存量表纳入资产目录，供检索与应用', targetMenu: 'asset-overview', targetParams: { activeTab: 'inventory' } }
    ]
  },
  // 主链 3 ｜ 数据标准链
  {
    id: 'sop-standard-pipeline',
    domain: 'standard',
    title: '数据标准制定与落标检查',
    scenario: '以业务术语、数据元、参考数据为三基座，制定标准条目，通过字段锚点绑定物理字段，执行落标检查验证合规性。',
    owner: '数据标准管理员',
    frequency: '按需',
    estimatedTime: '60-120 分钟',
    output: '术语/数据元/参考数据入库、标准绑定完成、落标检查通过、标准覆盖率提升',
    steps: [
      { title: '术语字典创建', desc: '在业务术语管理中建立术语目录，定义中文名/英文名/缩写/业务定义', targetMenu: 'terminology-management', targetParams: { activeTab: 'dict' } },
      { title: '术语字段映射', desc: '在业务术语管理→字段映射中将术语条目映射到元数据表字段', targetMenu: 'terminology-management', targetParams: { activeTab: 'mapping' } },
      { title: '数据元定义', desc: '在数据元管理中按 GB/T 18391 定义数据元（标识符/类型/长度/值域约束）', targetMenu: 'data-element', targetParams: { activeTab: 'list' } },
      { title: '数据元字段映射', desc: '在数据元管理→字段映射中将数据元批量绑定到物理字段，类型/长度不符自动高亮', targetMenu: 'data-element', targetParams: { activeTab: 'mapping' } },
      { title: '参考数据码表', desc: '在参考数据管理中创建码表（国家代码/航班状态等），录入码值并配置跨系统码值映射', targetMenu: 'reference-data', targetParams: { activeTab: 'dict' } },
      { title: '标准条目维护', desc: '在标准管理中维护标准目录与标准条目，作为字段级落标的比对依据', targetMenu: 'standard-manage', targetParams: { activeTab: 'items' } },
      { title: '标准绑定', desc: '在标准应用→标准绑定中通过字段锚点（anchorKey）将标准条目绑定到物理字段', targetMenu: 'standard-apply', targetParams: { activeTab: 'binding' } },
      { title: '执行落标检查', desc: '点击「执行落标检查」，逐条按锚点比对数据元，产出合规/不合规/未检状态与检查结果', targetMenu: 'standard-apply', targetParams: { activeTab: 'binding' } },
      { title: '整改与监控', desc: '对不合规项修正后复检，直到达标；在标准概览查看覆盖率与达标率', targetMenu: 'standard-apply', targetParams: { activeTab: 'dashboard' } }
    ]
  },
  // 主链 4 ｜ 元数据与资产链
  {
    id: 'sop-metadata-asset-pipeline',
    domain: 'asset',
    title: '元数据登记与资产运营生命周期',
    scenario: '贯通元数据检视→主数据定义→资产盘点→分级打标→权属登记→生命周期→运营退役的资产全生命周期管理。',
    owner: '资产管理员',
    frequency: '每季度',
    estimatedTime: '2-4 小时',
    output: '元数据齐全、盘点完成、权属清晰、生命周期状态准确、运营分析就绪',
    steps: [
      { title: '元数据检视', desc: '在元数据工作台浏览表字段结构、标签与关系概览，掌握资产底账', targetMenu: 'meta-workspace' },
      { title: '主数据定义', desc: '在主数据管理中定义主数据域（客户/供应商/组织机构），配置属性与编码规则，录入记录并查重合并生成黄金记录', targetMenu: 'mdm-dashboard' },
      { title: '资产目录浏览', desc: '在资产总览→资产目录中按数据架构浏览资产组织结构与检索', targetMenu: 'asset-overview', targetParams: { activeTab: 'catalog' } },
      { title: '资产盘点', desc: '在资产总览→资产盘点中启动盘点任务，核对资产清单与归属', targetMenu: 'asset-overview', targetParams: { activeTab: 'inventory' } },
      { title: '分级打标复核', desc: '在资产治理→分级打标中复核每项资产的资产分类与安全分级是否准确', targetMenu: 'asset-governance', targetParams: { activeTab: 'classification' } },
      { title: '权属登记', desc: '在资产治理→权属登记中更新数据 Owner、使用方、审批方等权属信息', targetMenu: 'asset-governance', targetParams: { activeTab: 'ownership' } },
      { title: '生命周期流转', desc: '在资产治理→生命周期中评估并流转资产状态（新建/活跃/归档/废弃）', targetMenu: 'asset-governance', targetParams: { activeTab: 'lifecycle' } },
      { title: '运营与退役', desc: '在资产运营中查看运营看板/冷热识别，对低价值资产执行退役影响分析并制定退役计划', targetMenu: 'asset-operations', targetParams: { activeTab: 'retire' } }
    ]
  },
  // 主链 5 ｜ 关系与血缘链
  {
    id: 'sop-lineage-pipeline',
    domain: 'lineage',
    title: '表关系治理与血缘链路构建',
    scenario: '表关系发现→人工审查→关系配置→字段血缘构建→影响分析→流向地图 的完整血缘治理链路，支撑变更影响评估与数据溯源。',
    owner: '数据架构师',
    frequency: '按需/每月',
    estimatedTime: '30-60 分钟',
    output: '表关系审批通过、字段血缘图谱生成、影响分析就绪、流向地图可查',
    steps: [
      { title: '关系发现', desc: '在关系管理→关系发现中扫描外键/同名推断，自动发现候选表关系（留待审查）', targetMenu: 'relation-manage', targetParams: { activeTab: 'discovery' } },
      { title: '人工审查', desc: '在关系管理→人工审查中审批自动发现的关系（确认/驳回），状态流转为已通过，纳入阈值豁免', targetMenu: 'relation-manage', targetParams: { activeTab: 'review' } },
      { title: '关系配置', desc: '在关系管理→关系配置中手工配置业务关系（父子表/字段映射），维护生效状态', targetMenu: 'relation-manage', targetParams: { activeTab: 'config' } },
      { title: '字段级血缘构建', desc: '在血缘分析→字段级血缘中执行构建（FK 约束 0.95 / 命名推断 0.7 / 表关系展开 0.85 三层策略自动执行）', targetMenu: 'lineage-analysis', targetParams: { activeTab: 'field' } },
      { title: '血缘影响分析', desc: '在血缘分析→血缘影响分析中查看下游表/字段受影响范围（BFS 遍历），评估变更影响', targetMenu: 'lineage-analysis', targetParams: { activeTab: 'table' } },
      { title: '数据流向地图', desc: '在血缘分析→数据流向地图中可视化查看全链路血缘流向与分层合规性', targetMenu: 'lineage-analysis', targetParams: { activeTab: 'dataflow' } }
    ]
  },
  // 主链 6 ｜ 质量保障链
  {
    id: 'sop-quality-pipeline',
    domain: 'quality',
    title: '数据质量监控与治理闭环',
    scenario: '监控范围→监控条目→检查任务→问题治理→整改闭环 的质量管理闭环，保障数据资产质量可控、问题可跟踪。',
    owner: '数据质量管理员',
    frequency: '每日/每周',
    estimatedTime: '30-60 分钟/批次',
    output: '范围就绪、条目生效、检查完成、问题成族、整改可追溯',
    steps: [
      { title: '监控范围', desc: '在监控配置→监控范围中确认受控库清单（新库由系统自动发现后，需人工确认才纳入）', targetMenu: 'quality-rule', targetParams: { activeTab: 'monitor-scope' } },
      { title: '监控条目', desc: '在监控配置→监控条目中由「绑定标准的字段」与「孤立表」生成监控条目，作为检查任务的唯一范围来源', targetMenu: 'quality-rule', targetParams: { activeTab: 'monitor-item' } },
      { title: '检查规则', desc: '在监控配置→检查规则中配置完整性/唯一性/准确性/一致性等检查规则与阈值，并用忽略规则抑制已知例外', targetMenu: 'quality-rule', targetParams: { activeTab: 'check-rules' } },
      { title: '检查任务', desc: '在检查任务中按监控条目发起检查（不进行全库盲扫），查看执行进度与发现的问题数', targetMenu: 'quality-task' },
      { title: '质量问题', desc: '在质量问题中按问题族查看聚合结果与明细，定位根因与影响面', targetMenu: 'quality-govern', targetParams: { activeTab: 'families' } },
      { title: '整改闭环', desc: '在整改中心执行 L1 脚本审批执行 / L2 工单派发，并复检确认问题真正消除（平台不提供自动整改）', targetMenu: 'quality-fix' },
      { title: '质量驾驶舱', desc: '在质量总览中查看整体质量评分与趋势，定位薄弱环节', targetMenu: 'quality-monitor' },
      { title: '数据画像剖析', desc: '在数据画像中对核心表执行画像，统计空值率/重复率/值域分布，标记异常列', targetMenu: 'data-profiling' }
      // 2026-08-31 下线：废弃表识别 tab（后端无接口），移除对应 SOP 步骤
      // 2026-09-11 清理：质量门禁 / 执行巡检（巡检报告）步骤移除，对应功能已下线
    ]
  },
  // 主链 7 ｜ 安全防护链
  {
    id: 'sop-security-pipeline',
    domain: 'security',
    title: '数据安全分类分级与纵深防护',
    scenario: '分类分级→敏感发现→安全打标→脱敏/水印/访问控制→审计 的纵深防护链路，满足合规要求。',
    owner: '数据安全管理员',
    frequency: '按需/每月',
    estimatedTime: '60-120 分钟',
    output: '安全标签齐全、敏感字段识别完成、脱敏/水印/访问控制生效、审计可追溯',
    steps: [
      { title: '分类分级管理', desc: '在安全治理→分类分级管理中确认 5 级密级与 GB/T 43697 分类分级定义', targetMenu: 'security-governance', targetParams: { activeTab: 'classification' } },
      { title: '敏感数据发现', desc: '在安全治理→敏感数据发现中扫描敏感字段（身份证/手机号/银行卡等），审核识别结果', targetMenu: 'security-governance', targetParams: { activeTab: 'discovery' } },
      { title: '安全打标', desc: '在元数据工作台为表/字段标记 GB/T 43697 安全分类与安全级别', targetMenu: 'meta-workspace' },
      { title: '脱敏策略', desc: '在安全策略→脱敏策略管理中按密级配置全脱敏/部分脱敏/字符替换策略', targetMenu: 'security-policy', targetParams: { activeTab: 'mask' } },
      { title: '访问控制', desc: '在安全策略→行列级访问控制中配置字段级/行级授权策略', targetMenu: 'security-policy', targetParams: { activeTab: 'access' } },
      { title: '数据水印', desc: '在安全策略→数据水印管理中为敏感表配置文本/图片/二维码水印，支撑溯源', targetMenu: 'security-policy', targetParams: { activeTab: 'watermark' } },
      { title: '风险总览', desc: '在安全总览→风险总览中查看安全风险分布与高风险项', targetMenu: 'security-overview', targetParams: { activeTab: 'risk' } },
      { title: '审计与异常检测', desc: '在安全总览→审计日志/异常行为检测中追踪敏感数据访问记录与异常操作，处置并防患', targetMenu: 'security-overview', targetParams: { activeTab: 'audit' } }
    ]
  },
  // 主链 8 ｜ 变更与通知链
  {
    id: 'sop-change-pipeline',
    domain: 'change',
    title: '模型变更影响分析与治理排期',
    scenario: '表结构变更（加字段/改类型/删字段）时的影响评估与治理编排：基于血缘影响面定位下游，治理日历排期跟踪，文档沉淀变更说明。',
    owner: '数据架构师',
    frequency: '按需',
    estimatedTime: '15-30 分钟',
    output: '变更影响范围明确、治理事件排期完成、执行记录归档、变更说明沉淀',
    steps: [
      { title: '变更影响分析', desc: '在血缘分析→血缘影响分析中定位变更表的下游影响范围（原「变更日志/影响分析」能力已并入本页）', targetMenu: 'lineage-analysis', targetParams: { activeTab: 'table' } },
      { title: '字段级变更追踪', desc: '在血缘分析→字段级血缘中对变更字段追踪列级映射，精确定位受影响列', targetMenu: 'lineage-analysis', targetParams: { activeTab: 'field' } },
      { title: '治理事件排期', desc: '在治理日历中创建变更评估/质量巡检/安全扫描等周期性治理事件，设置提醒规则', targetMenu: 'governance-calendar' },
      { title: '通知下游负责人', desc: '基于血缘影响面召集受影响表负责人确认变更方案，避免口径误解', targetMenu: 'relation-manage', targetParams: { activeTab: 'review' } },
      { title: '执行与归档', desc: '记录事件执行结果与变更说明，变更闭合后在治理日历归档备查', targetMenu: 'governance-calendar' }
    ]
  },
  // 主链 9 ｜ 数据服务与应用链（2026-11-07 下线：服务门户整体暂缓建设，此链路无落点）
  // 业务端重启建设时，按「资产目录找数 → 智能问答 → 申请用数 → 提需求」重建此链
  // 主链 10 ｜ 治理闭环链
  {
    id: 'sop-governance-pipeline',
    domain: 'governance',
    title: '数据治理运营总览与闭环复盘',
    scenario: '通过治理仪表盘总览全局、平台架构图理解体系、治理日历排期、SOP 主链导航、文档沉淀，形成长效运营闭环。',
    owner: '数据治理负责人',
    frequency: '每周/每月',
    estimatedTime: '20-40 分钟',
    output: '治理全局可视、排期可控、流程可串、制度文档可沉淀',
    steps: [
      { title: '仪表盘总览', desc: '在仪表盘总览查看数据资产/质量/安全/血缘一站式治理看板与变化趋势', targetMenu: 'dashboard' },
      { title: '平台架构图', desc: '在平台架构图理解各模块在治理体系中的定位与协同关系', targetMenu: 'platform-architecture' },
      { title: '治理日历排期', desc: '在治理日历中排定周/月度治理事件（巡检/扫描/盘点/报告），设置提醒', targetMenu: 'governance-calendar' },
      { title: 'SOP 主链导航', desc: '按治理目标选择对应 SOP 主链，获得步骤化操作指引并逐环执行', targetMenu: 'sop-center' },
      { title: '制度文档沉淀', desc: '在文档管理中沉淀治理制度、操作规程与阶段复盘报告，形成知识资产', targetMenu: 'document-manage' }
    ]
  }
]

const DOMAINS = [
  { value: 'modeling', label: '数据建模', color: 'lime' },
  { value: 'metadata', label: '存量纳管', color: 'blue' },
  { value: 'standard', label: '数据标准', color: 'green' },
  { value: 'asset', label: '资产运营', color: 'purple' },
  { value: 'lineage', label: '血缘关系', color: 'cyan' },
  { value: 'quality', label: '数据质量', color: 'orange' },
  { value: 'security', label: '数据安全', color: 'red' },
  { value: 'change', label: '变更治理', color: 'volcano' },

  { value: 'governance', label: '治理运营', color: 'geekblue' }
]

// 模块路径 → 中文标签映射（与 menuConfig 菜单 path 保持一致，覆盖管理端 + 业务端在用菜单）
const MODULE_LABELS = {
  // 数据总览
  'dashboard': '仪表盘总览',
  'sop-center': 'SOP操作流程',
  'platform-architecture': '平台架构图',
  // 数据质量
  'quality-monitor': '质量监控',
  'quality-rule': '质量规则',
  'quality-govern': '质量治理',
  'data-profiling': '数据画像',
  // 数据安全
  'security-overview': '安全总览',
  'security-governance': '安全治理',
  'security-policy': '安全策略',
  // 元数据管理
  'meta-workspace': '元数据工作台',
  'meta-config': '配置与字典',
  // 数据建模
  'concept-model': '概念建模',
  'logical-model': '逻辑建模',
  'model-design': '物理建模',
  // 主数据管理
  'mdm-dashboard': '主数据管理',
  // 血缘与关系
  'lineage-analysis': '血缘分析',
  'relation-manage': '关系管理',
  // 数据标准
  'standard-manage': '标准管理',
  'standard-apply': '标准应用',
  'terminology-management': '业务术语管理',
  'data-element': '数据元管理',
  'reference-data': '参考数据管理',
  // 治理运营
  'governance-calendar': '治理日历',
  // 文档管理
  'document-manage': '文档管理',
  // 资产目录
  'asset-overview': '资产总览',
  'asset-governance': '资产治理',
  'asset-operations': '资产运营',
  // 业务端（服务门户）
  'table-detail': '数据资产目录',
  'smart-query': '智能问答',
  'favorites': '我的查询方案',
  'perm-apply': '我要用数据',
  'my-perm-requests': '我的申请',
  'data-requirement': '我要提需求'
}

// 业务端组件映射（SOP 跳转业务端菜单时，需要显式传入组件名以正确打开标签页）
const MODULE_COMPONENTS = {
  'smart-query': 'SmartQueryView',
  'favorites': 'FavoriteQueryView',
  'perm-apply': 'DataPermApply',
  'my-perm-requests': 'MyPermRequests',
  'data-requirement': 'DataRequirementView',
  'table-detail': 'TableDetailView'
}

export default {
  name: 'SopCenterView',
  components: {},
  data() {
    return {
      sops: SOP_FLOWS,
      domains: DOMAINS,
      activeDomain: '',
      viewMode: 'chain',
      searchKeyword: '',
      roleFilter: ''
    }
  },
  computed: {
    filteredSops() {
      var self = this
      var result = self.sops
      if (self.activeDomain) {
        result = result.filter(function(s) { return s.domain === self.activeDomain })
      }
      if (self.roleFilter) {
        result = result.filter(function(s) { return s.owner === self.roleFilter })
      }
      if (self.searchKeyword) {
        var kw = self.searchKeyword.toLowerCase()
        result = result.filter(function(s) {
          var matchTitle = s.title.toLowerCase().indexOf(kw) >= 0
          var matchScenario = s.scenario.toLowerCase().indexOf(kw) >= 0
          var matchSteps = s.steps.some(function(st) { return st.title.toLowerCase().indexOf(kw) >= 0 || st.desc.toLowerCase().indexOf(kw) >= 0 })
          return matchTitle || matchScenario || matchSteps
        })
      }
      return result
    }
  },
  methods: {
    navigateToModule(path, params) {
      this.$emit('navigate', {
        path,
        params: params || {},
        title: MODULE_LABELS[path] || path,
        component: MODULE_COMPONENTS[path] || undefined
      })
    },
    onSearch() {
      // 搜索由 filteredSops 计算属性自动处理
    },
    navigateToFirstStep(sop) {
      if (sop.steps.length > 0 && sop.steps[0].targetMenu) {
        this.navigateToModule(sop.steps[0].targetMenu)
      }
    },
    getDomainLabel(value) {
      const d = this.domains.find(d => d.value === value)
      return d ? d.label : value
    },
    getDomainColor(value) {
      const d = this.domains.find(d => d.value === value)
      return d ? d.color : 'default'
    },
    getModuleLabel(key) {
      return MODULE_LABELS[key] || key
    }
  }
}
</script>

<style scoped>
.sop-center-view {
  padding: 0;
}

.sop-list {
  margin-top: 16px;
}

.sop-card {
  margin-bottom: 16px;
  border: 1px solid #e8e8e8;
}

.sop-card:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.sop-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.sop-header-left {
  display: flex;
  align-items: center;
}

.sop-title {
  font-size: 15px;
  font-weight: 600;
  color: #262626;
}

.sop-header-right {
  display: flex;
  gap: 16px;
}

.sop-meta {
  font-size: 12px;
  color: #8c8c8c;
}

.sop-scenario {
  font-size: 13px;
  color: #595959;
  margin-bottom: 12px;
  padding: 8px 12px;
  background: #fffbe6;
  border-radius: 4px;
  border-left: 3px solid #faad14;
}

.scenario-label {
  font-weight: 600;
}

.sop-chain {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 12px;
  padding: 12px 0;
  overflow-x: auto;
}

.chain-step-wrapper {
  display: flex;
  align-items: center;
}

.chain-step {
  display: flex;
  align-items: flex-start;
  padding: 8px 12px;
  background: #fafafa;
  border-radius: 6px;
  border: 1px solid #e8e8e8;
  min-width: 160px;
  max-width: 200px;
  transition: all 0.2s;
}

.chain-step.clickable {
  cursor: pointer;
  background: #e6f7ff;
  border-color: #91d5ff;
}

.chain-step.clickable:hover {
  background: #bae7ff;
  border-color: #69c0ff;
  box-shadow: 0 2px 8px rgba(24, 144, 255, 0.2);
  transform: translateY(-1px);
}

.chain-step.completed {
  background: #f6ffed;
  border-color: #b7eb8f;
}

.step-index {
  width: 22px;
  height: 22px;
  line-height: 22px;
  text-align: center;
  background: #1890ff;
  color: #fff;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
  margin-right: 8px;
}

.chain-step.completed .step-index {
  background: #52c41a;
}

.step-content {
  flex: 1;
  min-width: 0;
}

.step-title {
  font-size: 13px;
  font-weight: 600;
  color: #262626;
  margin-bottom: 4px;
}

.step-jump-icon {
  font-size: 11px;
  color: #1890ff;
  margin-left: 2px;
}

.step-desc {
  font-size: 11px;
  color: #8c8c8c;
  line-height: 1.4;
}

.step-target {
  font-size: 11px;
  color: #1890ff;
  margin-top: 4px;
}

.chain-arrow {
  margin: 0 8px;
  color: #bfbfbf;
  font-size: 16px;
}

.sop-output {
  font-size: 13px;
  color: #595959;
  padding: 8px 12px;
  background: #f6ffed;
  border-radius: 4px;
  border-left: 3px solid #52c41a;
}

.output-label {
  font-weight: 600;
}

/* 卡片视图 */
.sop-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  margin-top: 16px;
}

.sop-grid-card {
  cursor: pointer;
  border: 1px solid #e8e8e8;
  transition: all 0.2s;
}

.sop-grid-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
  border-color: #1890ff;
}

.grid-card-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.grid-icon {
  font-size: 20px;
  color: #1890ff;
  margin-right: 8px;
}

.grid-title {
  font-size: 14px;
  font-weight: 600;
  color: #262626;
}

.grid-card-body {
  padding: 0 0 8px;
}

.grid-meta {
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 8px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.grid-stats {
  display: flex;
  gap: 6px;
}

.grid-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
  color: #1890ff;
  font-size: 12px;
}

.footer-text {
  font-size: 12px;
}
</style>