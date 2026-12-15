<template>
  <div class="dp-page dp-guide">
    <div class="dp-page-head">
      <div>
        <h2>使用手册</h2>
        <p>平台使用手册、角色指引与常用 SOP 流程，帮助新成员快速上手标注协作 V2。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="profile" @click="go('my-tasks')">去我的任务</a-button>
        <a-button type="primary" icon="edit" @click="go('workbench')">进入标注工作台</a-button>
      </div>
    </div>

    <div class="dp-guide-nav">
      <a
        v-for="nav in navs"
        :key="nav.id"
        class="dp-guide-nav-item"
        @click="scrollTo(nav.id)"
      >{{ nav.label }}</a>
    </div>

    <!-- 新成员上手引导 -->
    <div class="dp-card dp-guide-hero">
      <div class="dp-hero-main">
        <div class="dp-hero-badge">新成员上手引导</div>
        <h3>按标注业务流程，走通数据生产与交付全链路</h3>
        <p>
          规范先行 → 数据准备 → 任务发布 → 标注作业 → 质检验收 → 数据产品 → 运营治理。
          首次使用建议按下方 SOP 顺序体验，也可以直接点击流程中的入口按钮进入对应页面。
        </p>
        <div class="dp-hero-tags">
          <span><a-icon type="appstore" /> 4 大业务域</span>
          <span><a-icon type="profile" /> 15 个功能页面</span>
          <span><a-icon type="read" /> 7 条常用 SOP</span>
          <span><a-icon type="safety-certificate" /> 角色清晰分区</span>
        </div>
      </div>
      <div class="dp-hero-actions">
        <div class="dp-hero-action">
          <a-icon type="user" />
          <div>
            <b>我是标注员</b>
            <span>我的任务 → 标注工作台 → 提交 / 返修 → 我的积分</span>
          </div>
          <a-button size="small" @click="go('my-tasks')">开始标注</a-button>
        </div>
        <div class="dp-hero-action">
          <a-icon type="team" />
          <div>
            <b>我是任务 / 质检管理员</b>
            <span>模板与规范 → 数据集 → 任务管理 → 质检中心</span>
          </div>
          <a-button size="small" @click="go('templates')">任务发布</a-button>
        </div>
        <div class="dp-hero-action">
          <a-icon type="deployment-unit" />
          <div>
            <b>我是数据运营</b>
            <span>发布物 → 评测集 / 知识包 / 训练包 → 运营看板</span>
          </div>
          <a-button size="small" @click="go('dashboard')">查看看板</a-button>
        </div>
      </div>
    </div>

    <!-- 快速入门 -->
    <div id="guide-quick" class="dp-section">
      <div class="dp-section-head">
        <div>
          <h3>快速入门</h3>
          <p>从规范准备到下游交付的完整业务链路，点击卡片右上角可直接进入对应功能。</p>
        </div>
      </div>
      <div class="dp-flow">
        <div v-for="(step, index) in quickSteps" :key="step.title" class="dp-card dp-flow-step">
          <div class="dp-flow-top">
            <span class="dp-flow-no">{{ index + 1 }}</span>
            <span class="dp-flow-icon"><a-icon :type="step.icon" /></span>
            <a class="dp-flow-link" @click="go(step.path)">进入 <a-icon type="arrow-right" /></a>
          </div>
          <div class="dp-flow-title">{{ step.title }}</div>
          <div class="dp-flow-desc">{{ step.desc }}</div>
          <div class="dp-flow-role">{{ step.role }}</div>
        </div>
      </div>
    </div>

    <!-- 角色与菜单速查 -->
    <div id="guide-roles" class="dp-section">
      <div class="dp-section-head">
        <div>
          <h3>角色与菜单速查</h3>
          <p>标注协作 V2 分为「工作台」「数据生产」「数据产品」「运营治理」四个分组，按角色进入对应菜单。</p>
        </div>
      </div>
      <div class="dp-role-grid">
        <div v-for="group in roleGroups" :key="group.key" class="dp-card dp-role-card">
          <div class="dp-role-head">
            <span class="dp-role-icon" :class="'tone-' + group.tone">
              <a-icon :type="group.icon" />
            </span>
            <div>
              <b>{{ group.title }}</b>
              <span>{{ group.desc }}</span>
            </div>
          </div>
          <div class="dp-menu-list">
            <div v-for="m in group.menus" :key="m.path" class="dp-menu-row">
              <div class="dp-menu-info">
                <a class="dp-menu-name" @click="go(m.path)">{{ m.title }}</a>
                <span class="dp-menu-desc">{{ m.desc }}</span>
              </div>
              <a class="dp-menu-go" @click="go(m.path)">进入</a>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 常用 SOP 流程 -->
    <div id="guide-sop" class="dp-section">
      <div class="dp-section-head dp-section-head-row">
        <div>
          <h3>常用 SOP 流程</h3>
          <p>按角色筛选并逐步执行；每一步都标注了负责角色、操作说明和直达入口。</p>
        </div>
        <div class="dp-role-tabs">
          <button
            v-for="r in roleOptions"
            :key="r.key"
            type="button"
            class="dp-role-tab"
            :class="{ active: activeRole === r.key }"
            @click="activeRole = r.key"
          >{{ r.label }}</button>
        </div>
      </div>
      <div class="dp-sop-grid">
        <div v-for="sop in filteredSops" :key="sop.code" class="dp-card dp-sop-card">
          <div class="dp-sop-head">
            <span class="dp-sop-code">{{ sop.code }}</span>
            <span class="dp-status" :class="sop.tone">{{ sop.badge }}</span>
          </div>
          <div class="dp-sop-title">{{ sop.title }}</div>
          <div class="dp-sop-goal">{{ sop.goal }}</div>
          <div class="dp-sop-steps">
            <div v-for="(st, idx) in sop.steps" :key="idx" class="dp-sop-step">
              <span class="dp-sop-step-no">{{ idx + 1 }}</span>
              <div class="dp-sop-step-body">
                <div class="dp-sop-step-title">
                  {{ st.title }}
                  <span class="dp-sop-role">{{ st.role }}</span>
                </div>
                <div class="dp-sop-step-desc">{{ st.desc }}</div>
                <a v-if="st.path" class="dp-sop-link" @click="go(st.path)">
                  {{ st.action || '去操作' }} <a-icon type="arrow-right" />
                </a>
              </div>
            </div>
          </div>
          <div class="dp-sop-tip"><a-icon type="bulb" /> {{ sop.tip }}</div>
        </div>
      </div>
    </div>

    <!-- 状态说明 -->
    <div id="guide-status" class="dp-section">
      <div class="dp-section-head">
        <div>
          <h3>常见状态说明</h3>
          <p>列表中的状态徽标含义速查，便于快速判断当前数据所处环节。</p>
        </div>
      </div>
      <div class="dp-status-grid">
        <div v-for="group in statusGroups" :key="group.title" class="dp-card dp-status-card">
          <div class="dp-status-group-title">{{ group.title }}</div>
          <div class="dp-status-list">
            <div v-for="s in group.items" :key="group.title + s.text" class="dp-status-row">
              <span class="dp-status" :class="s.tone">{{ s.text }}</span>
              <div class="dp-status-info">
                <span class="dp-mono">{{ s.code }}</span>
                <small>{{ s.mean }}</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- FAQ -->
    <div id="guide-faq" class="dp-section">
      <div class="dp-section-head">
        <div>
          <h3>常见问题 FAQ</h3>
          <p>新成员最常遇到的 7 个问题与处理方式。</p>
        </div>
      </div>
      <div class="dp-card dp-faq-card">
        <a-collapse :bordered="false" :default-active-key="[0]">
          <a-collapse-panel v-for="(f, idx) in faqs" :key="idx" :header="f.q">
            <div class="dp-faq-answer">{{ f.a }}</div>
            <a v-if="f.path" class="dp-sop-link" @click="go(f.path)">
              {{ f.action || '去查看' }} <a-icon type="arrow-right" />
            </a>
          </a-collapse-panel>
        </a-collapse>
      </div>
      <div class="dp-guide-foot">
        <a-icon type="info-circle" />
        遇到问题请先对照本手册与对应页面提示；仍未解决时联系平台管理员或任务发布人，并附上页面地址、任务编码 / 样本键与截图。
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'DpGuideView',
  data() {
    return {
      activeRole: 'all',
      navs: [
        { id: 'guide-quick', label: '快速入门' },
        { id: 'guide-roles', label: '角色与菜单' },
        { id: 'guide-sop', label: '常用 SOP' },
        { id: 'guide-status', label: '状态说明' },
        { id: 'guide-faq', label: '常见问题' }
      ],
      roleOptions: [
        { key: 'all', label: '全部 SOP' },
        { key: 'business', label: '标注员 / 业务端' },
        { key: 'admin', label: '管理端' }
      ],
      quickSteps: [
        {
          title: '维护模板与规范',
          icon: 'file-text',
          role: '管理端 · 任务发布人',
          desc: '在「模板与规范」维护标签集、标注模板与标注规范，发布后才能被任务引用。',
          path: 'templates'
        },
        {
          title: '准备数据集并冻结版本',
          icon: 'database',
          role: '管理端 · 数据管理员',
          desc: '上传图片、文本、音频、视频或文档样本；确认后冻结数据集版本，版本冻结后内容不可变。',
          path: 'datasets'
        },
        {
          title: '创建并发布任务',
          icon: 'project',
          role: '管理端 · 任务发布人',
          desc: '绑定数据集冻结版本、已发布模板与规范，配置单价 / 积分、配额与复核模式，发布后生成工作项。',
          path: 'tasks'
        },
        {
          title: '领取并完成标注',
          icon: 'edit',
          role: '业务端 · 标注员',
          desc: '在「我的任务」领取工作项，进入「标注工作台」按题型标注，可保存草稿，完成后提交质检。',
          path: 'my-tasks'
        },
        {
          title: '质检、返修与验收',
          icon: 'audit',
          role: '管理端 · 质检员',
          desc: '在「质检中心」通过或驳回提交，双检任务可对照仲裁；质检通过后验收，自动计入积分。',
          path: 'qc'
        },
        {
          title: '构建发布物与数据产品',
          icon: 'cloud-upload',
          role: '管理端 · 数据运营',
          desc: '从已完成任务构建 TRAINING / KNOWLEDGE / EVAL 发布物，进一步生成评测集、知识包或训练包。',
          path: 'releases'
        },
        {
          title: '结算、反馈与运营看板',
          icon: 'dashboard',
          role: '管理端 · 运营 / 标注员',
          desc: '在「我的积分」查看积分与结算；在「反馈中心」收集 badcase；在「运营看板」跟踪质量与成本。',
          path: 'dashboard'
        }
      ],
      roleGroups: [
        {
          key: 'business',
          title: '标注员 · 工作台',
          icon: 'user',
          tone: 'teal',
          desc: '业务端菜单，日常领取任务、标注提交与查看积分。',
          menus: [
            { title: '我的任务', path: 'my-tasks', desc: '待领取工作项、我的工作项、返修列表与提交历史' },
            { title: '标注工作台', path: 'workbench', desc: '按题型渲染标注器，保存草稿、提交与查看规范' },
            { title: '我的积分', path: 'wallet', desc: '积分余额、累计获得 / 发放与积分流水' },
            { title: '使用手册', path: 'guide', desc: '平台使用手册、角色指引与常用 SOP 流程' }
          ]
        },
        {
          key: 'produce',
          title: '数据生产 · 管理端',
          icon: 'database',
          tone: 'blue',
          desc: '从规范、数据到任务与质检的生产链路。',
          menus: [
            { title: '数据集', path: 'datasets', desc: '上传 / 录入样本、创建与冻结版本、查看样本详情' },
            { title: '模板与规范', path: 'templates', desc: '标签集、标注模板与规范版本维护、发布 / 下线' },
            { title: '任务管理', path: 'tasks', desc: '创建任务、发布生成工作项、查看进度与关闭' },
            { title: '质检中心', path: 'qc', desc: '待质检 / 待验收队列、通过驳回、双检仲裁与验收' }
          ]
        },
        {
          key: 'product',
          title: '数据产品 · 管理端',
          icon: 'cloud-upload',
          tone: 'purple',
          desc: '把标注结果封装为下游可消费的数据产品。',
          menus: [
            { title: '发布物', path: 'releases', desc: '构建 TRAINING / KNOWLEDGE / EVAL 发布物并发布导出' },
            { title: '评测集', path: 'eval', desc: '评测用例、评测目标、运行评测与基线对比' },
            { title: '知识包', path: 'kb', desc: '生成知识包、登记同步与查看同步记录' },
            { title: '训练包', path: 'training', desc: '生成 SFT / DPO / QA 数据包与 Token 估算' }
          ]
        },
        {
          key: 'ops',
          title: '运营治理 · 管理端',
          icon: 'dashboard',
          tone: 'orange',
          desc: '监控平台运营指标、处理反馈并追溯数据血缘。',
          menus: [
            { title: '运营看板', path: 'dashboard', desc: '任务、样本、质检、成本与消费方指标概览' },
            { title: '反馈中心', path: 'feedback', desc: 'badcase 登记、分诊、聚类、修复与关闭' },
            { title: '数据血缘', path: 'lineage', desc: '任务 → 发布物 → 评测 / 知识 / 训练链路与审计日志' }
          ]
        }
      ],
      sops: [
        {
          code: 'SOP-01',
          badge: '任务上线',
          tone: 'is-info',
          title: '新任务上线标准流程',
          goal: '把一份规范、一个数据集版本和一套模板，变成标注员可领取的正式任务。',
          roles: ['admin'],
          steps: [
            { title: '确认模板与规范', role: '管理员', desc: '在「模板与规范」检查标签集和标注模板为 PUBLISHED，并为模板补充当前版本的标注规范（判定口径、正例、反例与边界）。', path: 'templates', action: '去模板与规范' },
            { title: '准备数据并冻结版本', role: '管理员', desc: '在「数据集」上传图片 / 文本 / 文档等样本，核对样本列表后创建并冻结版本；未冻结的版本不能用于任务。', path: 'datasets', action: '去数据集' },
            { title: '创建任务并发布', role: '管理员', desc: '在「任务管理」新建任务，选择数据集冻结版本、模板与规范，配置单价 / 积分、每人配额、领取与复核模式；发布后系统按样本生成工作项。', path: 'tasks', action: '去任务管理' },
            { title: '通知领取并跟踪进度', role: '管理员', desc: '任务变为 PUBLISHED / IN_PROGRESS 后通知标注员；在任务列表查看领取 / 提交 / 验收数与截止时间。', path: 'tasks', action: '查看任务进度' }
          ],
          tip: '发布前自检：模板与规范已发布、数据集版本已冻结、任务单价与积分已设置，避免返工。'
        },
        {
          code: 'SOP-02',
          badge: '标注作业',
          tone: 'is-success',
          title: '领取与标注作业流程',
          goal: '从待领取池拿到工作项，按规范完成标注并提交质检。',
          roles: ['business'],
          steps: [
            { title: '领取工作项', role: '标注员', desc: '进入「我的任务」，在待领取列表点击领取；也可在「标注工作台」查看已分配给我的工作项。', path: 'my-tasks', action: '去我的任务' },
            { title: '阅读规范并标注', role: '标注员', desc: '打开标注工作台，查看标注规范、标签与样本内容；图片框选 / 多边形分割 / 分类 / 文本实体 / 文档表单按对应题型标注。', path: 'workbench', action: '去标注工作台' },
            { title: '保存草稿', role: '标注员', desc: '样本较大或暂时无法完成时先保存草稿，工作项进入 IN_PROGRESS（标注中），可稍后继续。' },
            { title: '提交质检', role: '标注员', desc: '确认标注完整后提交，系统生成提交版本并进入「质检中心」待质检队列；注意查看质检意见与驳回原因。' }
          ],
          tip: '被驳回不要新建：在「我的任务」找到 QC_REJECTED 的工作项，修改原草稿后再次提交即可。'
        },
        {
          code: 'SOP-03',
          badge: '质检与仲裁',
          tone: 'is-warning',
          title: '质检、驳回与双检仲裁流程',
          goal: '保证入库结果符合规范，并处理双检 / 多槽提交的一致性。',
          roles: ['admin'],
          steps: [
            { title: '处理待质检队列', role: '质检员', desc: '在「质检中心」筛选待质检（SUBMITTED）与待验收（QC_PASSED）工作项，按任务筛选重点关注项。', path: 'qc', action: '去质检中心' },
            { title: '给出通过 / 驳回结论', role: '质检员', desc: '对照样本与规范审核结果：通过时填写质量分与备注；驳回时必须填写明确原因与问题类型，便于标注员返修。' },
            { title: '双检对照与仲裁', role: '质检员', desc: '双检任务在同一样本存在多个槽位提交，可在仲裁弹窗查看各槽提交与一致性；采纳一条后其余槽自动驳回。', path: 'qc', action: '查看待质检' },
            { title: '验收与返修跟踪', role: '质检员', desc: '对质检通过（QC_PASSED）的工作项点击验收，状态变为 ACCEPTED 并自动记积分；被驳回项返回标注员返修。', path: 'qc', action: '去验收' }
          ],
          tip: '任务设置了双检 / 抽检 / 金标时，请按复核模式完成对应质检动作后再验收。'
        },
        {
          code: 'SOP-04',
          badge: '验收与结算',
          tone: 'is-success',
          title: '验收积分与结算发放流程',
          goal: '把已验收工作项转换为标注员积分与可发放结算单。',
          roles: ['admin', 'business'],
          steps: [
            { title: '确认验收', role: '管理员', desc: '工作项质检通过（QC_PASSED）后由管理员在「质检中心」验收；验收通过后按任务配置的积分自动入账。', path: 'qc', action: '去质检中心' },
            { title: '查看积分与流水', role: '标注员', desc: '业务端「我的积分」查看当前余额、累计获得、累计发放与每笔 EARN 积分流水。', path: 'wallet', action: '去我的积分' },
            { title: '生成结算单并发放', role: '管理员', desc: '在「我的积分」结算单页按周期生成结算批次，核对条目 / 金额 / 积分明细后点击标记发放，结算单变为 PAID。', path: 'wallet', action: '去结算单' }
          ],
          tip: '积分为验收即入账；结算单按人汇总已验收且未结算的工作项，同一工作项不会重复结算。'
        },
        {
          code: 'SOP-05',
          badge: '发布物与评测',
          tone: 'is-info',
          title: '发布物构建、导出与评测流程',
          goal: '将质检通过 / 已验收的提交固化为可消费发布物，并用于模型或知识效果评测。',
          roles: ['admin'],
          steps: [
            { title: '构建发布物', role: '管理员', desc: '在「发布物」选择来源任务与类型 TRAINING / KNOWLEDGE / EVAL 构建，系统纳入质检通过或已验收提交并生成 Hash 与清单。', path: 'releases', action: '去发布物' },
            { title: '发布与导出', role: '管理员', desc: '确认发布物条目数后点击发布；发布物详情可查看条目与标注结果，并可执行 JSONL 导出与下载。', path: 'releases', action: '查看发布物' },
            { title: '生成评测集并运行', role: '管理员', desc: '对 EVAL 类发布物在「评测集」生成评测集与用例，选择评测目标（HTTP 或留空 Dry-run）执行评测，查看通过率、均分与结果。', path: 'eval', action: '去评测集' },
            { title: '基线对比与回流', role: '管理员', desc: '将较好结果保存为基线并与新运行对比；失败用例可登记到「反馈中心」，转为补标任务或补充评测集。', path: 'feedback', action: '去反馈中心' }
          ],
          tip: '只有已发布（PUBLISHED）的发布物可以导出；评测目标未配置端点时自动按 Dry-run 使用 Ground Truth 回填。'
        },
        {
          code: 'SOP-06',
          badge: '知识包与训练包',
          tone: 'is-purple',
          title: '知识包与训练包交付流程',
          goal: '把 KNOWLEDGE / TRAINING 发布物加工为可直接接入下游的数据包。',
          roles: ['admin'],
          steps: [
            { title: '生成知识包', role: '管理员', desc: '在「知识包」选择已发布的 KNOWLEDGE 发布物生成知识包，查看 Chunk 数与清单信息。', path: 'kb', action: '去知识包' },
            { title: '同步并查看记录', role: '管理员', desc: '点击「同步」选择 VECTOR / RAGFlow / Dify 并填写目标引用，登记同步后状态变为 SYNCED；点击「记录」查看同步日志。', path: 'kb', action: '查看知识包' },
            { title: '生成训练包', role: '管理员', desc: '在「训练包」选择已发布 TRAINING 发布物生成 SFT / DPO / QA 数据包，核对样本数与 Token 估算。', path: 'training', action: '去训练包' },
            { title: '运营看板核对供给', role: '管理员', desc: '在「运营看板」查看发布物 / 评测集 / 知识包 / 训练包与导出任务等消费方交付物统计。', path: 'dashboard', action: '去运营看板' }
          ],
          tip: '知识包仅允许选择 KNOWLEDGE 发布物；训练包仅允许选择 TRAINING 发布物，且都必须先发布。'
        },
        {
          code: 'SOP-07',
          badge: '反馈与血缘',
          tone: 'is-danger',
          title: '反馈闭环与数据血缘追溯流程',
          goal: '收集 badcase、推动修复，并追溯每个样本从任务到下游交付的血缘链路。',
          roles: ['admin'],
          steps: [
            { title: '登记反馈', role: '管理员', desc: '在「反馈中心」登记来自 Agent / ChatBI / RAG / 用户的问题，填写标题、现象、严重程度与来源引用。', path: 'feedback', action: '去反馈中心' },
            { title: '分诊与聚类', role: '管理员', desc: '选择根因（标注错误 / 数据缺失 / 模型能力 / Prompt 等），归入聚类并可按需关联补标任务与备注。', path: 'feedback', action: '去分诊' },
            { title: '修复与关闭', role: '管理员', desc: '已分诊问题标记修复，确认处理后关闭；HIGH 级别问题优先响应。', path: 'feedback', action: '查看反馈列表' },
            { title: '血缘追溯与审计', role: '管理员', desc: '在「数据血缘」按源类型 / 目标类型筛选链路（TASK → RELEASE → EVAL_SET / KB_PACKAGE / TRAINING_PACKAGE），并查看操作审计日志。', path: 'lineage', action: '去数据血缘' }
          ],
          tip: '反馈内容尽量附上任务编码、样本键、提交版本或评测运行编码，便于快速定位问题。'
        }
      ],
      statusGroups: [
        {
          title: '任务状态',
          items: [
            { text: '草稿', tone: 'is-warning', code: 'DRAFT', mean: '配置中，尚未生成工作项' },
            { text: '已发布', tone: 'is-info', code: 'PUBLISHED', mean: '工作项已生成，可开始领取' },
            { text: '进行中', tone: 'is-success', code: 'IN_PROGRESS', mean: '已有工作项被领取或提交' },
            { text: '已完成', tone: 'is-success', code: 'COMPLETED', mean: '该任务工作项已完成验收' },
            { text: '已关闭', tone: 'is-neutral', code: 'CLOSED', mean: '不再允许领取或提交' }
          ]
        },
        {
          title: '工作项状态',
          items: [
            { text: '待领取', tone: 'is-neutral', code: 'PENDING', mean: '尚未被领取' },
            { text: '已领取', tone: 'is-info', code: 'CLAIMED', mean: '已分配给标注员，尚未保存草稿' },
            { text: '标注中', tone: 'is-info', code: 'IN_PROGRESS', mean: '已保存草稿，可继续标注' },
            { text: '待质检', tone: 'is-warning', code: 'SUBMITTED', mean: '已提交，等待质检' },
            { text: '质检通过 / 待验收', tone: 'is-success', code: 'QC_PASSED', mean: '质检通过，等待管理员验收' },
            { text: '已驳回', tone: 'is-danger', code: 'QC_REJECTED', mean: '质检驳回，可返修后重新提交' },
            { text: '已验收', tone: 'is-success', code: 'ACCEPTED', mean: '验收完成，自动记积分' }
          ]
        },
        {
          title: '发布物 / 数据包状态',
          items: [
            { text: '草稿', tone: 'is-warning', code: 'DRAFT', mean: '发布物 / 数据包刚创建' },
            { text: '已构建', tone: 'is-info', code: 'BUILT', mean: '发布物条目已生成，可发布' },
            { text: '已发布', tone: 'is-success', code: 'PUBLISHED', mean: '可被下游消费或导出' },
            { text: '已废弃', tone: 'is-neutral', code: 'DEPRECATED', mean: '下游不再消费该发布物' },
            { text: '就绪', tone: 'is-success', code: 'READY', mean: '知识包 / 训练包可交付' },
            { text: '已同步', tone: 'is-success', code: 'SYNCED', mean: '知识包同步任务已登记成功' },
            { text: '失败', tone: 'is-danger', code: 'FAILED', mean: '生成或同步失败，需查看信息' }
          ]
        },
        {
          title: '反馈状态',
          items: [
            { text: '待分诊', tone: 'is-warning', code: 'OPEN', mean: '新登记反馈，等待分诊' },
            { text: '已分诊', tone: 'is-info', code: 'TRIAGED', mean: '已确定根因与聚类' },
            { text: '已修复', tone: 'is-success', code: 'FIXED', mean: '已处理完成，等待关闭' },
            { text: '已关闭', tone: 'is-neutral', code: 'CLOSED', mean: '问题闭环结束' }
          ]
        }
      ],
      faqs: [
        {
          q: '为什么「我的任务」里没有可领取的数据？',
          a: '请确认任务已发布且状态为 PUBLISHED / IN_PROGRESS，工作项处于 PENDING；同时检查任务是否设置了每人领取上限。可在「我的任务 → 待领取」点击刷新重新查询。',
          path: 'my-tasks',
          action: '去我的任务'
        },
        {
          q: '提交被驳回了怎么办？',
          a: '在「我的任务」筛选或找到状态为「已驳回」的工作项，打开标注工作台查看质检意见，基于原草稿修正后重新提交；原提交历史会保留在工作台中。',
          path: 'my-tasks',
          action: '查看我的任务'
        },
        {
          q: '为什么数据集版本不能被任务选择？',
          a: '任务只能绑定已冻结（FROZEN）的数据集版本，并且模板必须为已发布（PUBLISHED）状态且数据类型与数据集一致。请先在「数据集」详情中创建并冻结版本。',
          path: 'datasets',
          action: '去数据集'
        },
        {
          q: '发布物为什么不能发布或导出？',
          a: '发布物需先成功构建且有可发布条目；仅状态为 PUBLISHED 的发布物可执行 JSONL 导出，构建类发布物需先点击发布。若条目为空，请检查来源任务是否存在质检通过或已验收的提交。',
          path: 'releases',
          action: '去发布物'
        },
        {
          q: '标注员可以看到管理端菜单吗？',
          a: '门户菜单按角色授权；业务端主要使用「工作台」分组（我的任务、标注工作台、我的积分、使用手册），管理端包含数据生产、数据产品与运营治理。若看不到菜单请联系管理员检查角色权限。',
          path: 'dashboard',
          action: '查看运营看板'
        },
        {
          q: '积分什么时候到账，如何结算发放？',
          a: '工作项「验收通过」时按任务积分配置自动入账，可在「我的积分」查看流水；管理员按周期生成结算单并点击「标记发放」，结算单状态变为「已发放」。',
          path: 'wallet',
          action: '去我的积分'
        },
        {
          q: '首次使用推荐按什么顺序体验？',
          a: '建议按 SOP-01 → SOP-07 顺序：先准备模板 / 数据集 / 任务，再体验领取与标注、质检驳回与验收、发布物与评测、知识包 / 训练包、反馈与血缘，最后在运营看板查看指标。',
          path: 'tasks',
          action: '从任务管理开始'
        }
      ]
    }
  },
  computed: {
    filteredSops() {
      if (this.activeRole === 'all') return this.sops
      return this.sops.filter(s => s.roles.indexOf(this.activeRole) >= 0)
    }
  },
  methods: {
    go(path) {
      if (!path) return
      this.$emit('navigate', path)
      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0)
      }
    },
    scrollTo(id) {
      const el = this.$el && this.$el.querySelector ? this.$el.querySelector('#' + id) : null
      if (el && el.scrollIntoView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }
}
</script>

<style scoped>
.dp-page {
  padding: 2px;
}
.dp-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.dp-page-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #17212b;
}
.dp-page-head p {
  margin: 6px 0 0;
  color: #5c6875;
  font-size: 13px;
}
.dp-page-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.dp-card {
  background: #ffffff;
  border: 1px solid #e1e9ec;
  border-radius: 16px;
  box-shadow: 0 4px 14px rgba(16, 48, 52, 0.03);
}

/* 顶部章节导航 */
.dp-guide-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}
.dp-guide-nav-item {
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 12.5px;
  color: #45525d;
  background: #ffffff;
  border: 1px solid #e1e9ec;
  cursor: pointer;
  transition: all 0.16s ease;
}
.dp-guide-nav-item:hover {
  color: #075247;
  border-color: #0b6b5d;
  background: #f1f8f6;
}

/* Hero */
.dp-guide-hero {
  display: flex;
  gap: 22px;
  padding: 22px 24px;
  margin-bottom: 18px;
  flex-wrap: wrap;
  background:
    radial-gradient(circle at 92% 8%, rgba(11, 107, 93, 0.12), transparent 42%),
    linear-gradient(135deg, #ffffff 0%, #f4faf8 100%);
}
.dp-hero-main {
  flex: 1 1 460px;
  min-width: 0;
}
.dp-hero-badge {
  display: inline-block;
  padding: 3px 12px;
  border-radius: 999px;
  background: #0b6b5d;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.03em;
}
.dp-hero-main h3 {
  margin: 12px 0 8px;
  font-size: 20px;
  font-weight: 700;
  color: #17212b;
  line-height: 1.35;
}
.dp-hero-main p {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: #5c6875;
}
.dp-hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}
.dp-hero-tags span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 8px;
  background: rgba(11, 107, 93, 0.08);
  color: #075247;
  font-size: 11.5px;
  font-weight: 500;
}
.dp-hero-actions {
  flex: 1 1 430px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dp-hero-action {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  background: #ffffff;
  border: 1px solid #e1e9ec;
  border-radius: 12px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.dp-hero-action:hover {
  border-color: #bcd9d2;
  box-shadow: 0 4px 12px rgba(11, 107, 93, 0.07);
}
.dp-hero-action > .anticon {
  font-size: 18px;
  color: #0b6b5d;
  flex-shrink: 0;
}
.dp-hero-action > div {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dp-hero-action b {
  font-size: 13px;
  color: #1f2d3a;
}
.dp-hero-action span {
  font-size: 11.5px;
  color: #7b8794;
  line-height: 1.45;
}

/* Section */
.dp-section {
  margin-bottom: 20px;
  scroll-margin-top: 12px;
}
.dp-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.dp-section-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #17212b;
}
.dp-section-head p {
  margin: 4px 0 0;
  font-size: 12px;
  color: #7b8794;
}

/* 快速入门 */
.dp-flow {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.dp-flow-step {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dp-flow-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dp-flow-no {
  width: 22px;
  height: 22px;
  border-radius: 7px;
  background: #0b6b5d;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.dp-flow-icon {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: #f1f8f6;
  color: #0b6b5d;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
.dp-flow-link {
  margin-left: auto;
  font-size: 12px;
  color: #0b6b5d;
}
.dp-flow-link:hover {
  color: #075247;
}
.dp-flow-title {
  font-size: 13.5px;
  font-weight: 600;
  color: #1f2d3a;
}
.dp-flow-desc {
  font-size: 12px;
  line-height: 1.65;
  color: #5c6875;
  flex: 1;
}
.dp-flow-role {
  font-size: 11px;
  color: #0b6b5d;
  background: #f1f8f6;
  border-radius: 6px;
  padding: 1px 7px;
  align-self: flex-start;
}

/* 角色与菜单 */
.dp-role-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 12px;
}
.dp-role-card {
  padding: 16px 18px;
  min-width: 0;
}
.dp-role-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.dp-role-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #ffffff;
  background: #0b6b5d;
  flex-shrink: 0;
}
.dp-role-icon.tone-blue { background: #2563eb; }
.dp-role-icon.tone-purple { background: #7c3aed; }
.dp-role-icon.tone-orange { background: #d97706; }
.dp-role-icon.tone-teal { background: #0b6b5d; }
.dp-role-head b {
  display: block;
  font-size: 13.5px;
  color: #17212b;
}
.dp-role-head span {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  color: #7b8794;
  line-height: 1.5;
}
.dp-menu-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dp-menu-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 8px;
  border-radius: 9px;
  transition: background 0.15s ease;
}
.dp-menu-row:hover {
  background: #f4faf8;
}
.dp-menu-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dp-menu-name {
  font-size: 12.5px;
  font-weight: 600;
  color: #1f2d3a;
}
.dp-menu-name:hover {
  color: #0b6b5d;
}
.dp-menu-desc {
  font-size: 11.5px;
  color: #7b8794;
  line-height: 1.45;
}
.dp-menu-go {
  flex-shrink: 0;
  font-size: 12px;
  color: #0b6b5d;
  cursor: pointer;
}
.dp-menu-go:hover {
  text-decoration: underline;
}

/* SOP */
.dp-role-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.dp-role-tab {
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid #dce7e9;
  background: #ffffff;
  color: #5c6875;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.16s ease;
}
.dp-role-tab:hover {
  color: #075247;
  border-color: #0b6b5d;
}
.dp-role-tab.active {
  background: #0b6b5d;
  border-color: #0b6b5d;
  color: #ffffff;
  font-weight: 600;
}
.dp-sop-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
  gap: 12px;
}
.dp-sop-card {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dp-sop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.dp-sop-code {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  color: #0b6b5d;
  letter-spacing: 0.04em;
}
.dp-sop-title {
  font-size: 15px;
  font-weight: 600;
  color: #17212b;
}
.dp-sop-goal {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: #7b8794;
}
.dp-sop-steps {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}
.dp-sop-step {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}
.dp-sop-step-no {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #e7f2ef;
  color: #075247;
  font-size: 11.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}
.dp-sop-step-body {
  min-width: 0;
}
.dp-sop-step-title {
  font-size: 12.5px;
  font-weight: 600;
  color: #1f2d3a;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dp-sop-role {
  font-size: 10.5px;
  font-weight: 500;
  color: #5c6875;
  background: #f1f5f7;
  border-radius: 999px;
  padding: 1px 7px;
}
.dp-sop-step-desc {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.65;
  color: #5c6875;
}
.dp-sop-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 12px;
  color: #0b6b5d;
  cursor: pointer;
}
.dp-sop-link:hover {
  color: #075247;
  text-decoration: underline;
}
.dp-sop-tip {
  margin-top: 12px;
  padding: 8px 10px;
  border-radius: 9px;
  background: #f6faf9;
  border: 1px dashed #cfe2dd;
  font-size: 11.5px;
  line-height: 1.55;
  color: #45605b;
}
.dp-sop-tip .anticon {
  color: #d97706;
  margin-right: 4px;
}

/* 状态说明 */
.dp-status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 12px;
}
.dp-status-card {
  padding: 14px 16px;
  min-width: 0;
}
.dp-status-group-title {
  font-size: 13px;
  font-weight: 600;
  color: #17212b;
  margin-bottom: 10px;
}
.dp-status-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dp-status-row {
  display: flex;
  align-items: center;
  gap: 9px;
}
.dp-status-row .dp-status {
  flex-shrink: 0;
  min-width: 76px;
  justify-content: center;
}
.dp-status-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.35;
}
.dp-status-info .dp-mono {
  font-size: 11px;
  color: #33424f;
}
.dp-status-info small {
  font-size: 11px;
  color: #7b8794;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
}

/* FAQ */
.dp-faq-card {
  padding: 6px 8px;
}
.dp-faq-answer {
  font-size: 12.5px;
  line-height: 1.75;
  color: #45525d;
}
.dp-guide-foot {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f4faf8;
  border: 1px solid #dfeeea;
  color: #45605b;
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 720px) {
  .dp-sop-grid {
    grid-template-columns: 1fr;
  }
  .dp-role-grid {
    grid-template-columns: 1fr;
  }
  .dp-guide-hero {
    padding: 18px;
  }
}
</style>
