<!--
  治理日历视图组件
  功能：数据治理事件时间线，支持日历面板查看、事件管理、即将执行待办
  V3.8.0 新增
-->
<template>
  <div class="governance-calendar-view">
    <a-page-header sub-title="数据治理事件时间线">
      <template #title>
        <span style="display: inline-flex; align-items: center; gap: 8px;">
          治理日历
        </span>
      </template>
      <template #extra>
        <a-button type="primary" @click="showCreateModal = true">
          <a-icon type="plus" />新建事件
        </a-button>
      </template>
    </a-page-header>

    <a-row :gutter="16" style="margin-top: 16px;">
      <!-- 左侧日历面板 -->
      <a-col :span="14">
        <a-card :bordered="false" class="calendar-card">
          <div slot="title" class="calendar-header">
            <span class="calendar-title">治理日历</span>
            <div class="calendar-nav">
              <a-button size="small" icon="left" @click="prevMonth" />
              <span class="calendar-month">{{ currentYear }}年{{ currentMonth }}月</span>
              <a-button size="small" icon="right" @click="nextMonth" />
              <a-button size="small" @click="goToday" style="margin-left: 8px;">今天</a-button>
            </div>
          </div>

          <!-- 自定义日历网格 -->
          <div class="cal-grid">
            <div class="cal-week-header" v-for="w in weekHeaders" :key="w">{{ w }}</div>
            <div
              v-for="cell in calendarCells"
              :key="cell.key"
              :class="['cal-cell', { 'cal-cell-other': !cell.inMonth, 'cal-cell-today': cell.isToday, 'cal-cell-selected': cell.isSelected }]"
              @click="selectDate(cell.date)"
            >
              <div class="cal-day">{{ cell.day }}</div>
              <ul class="cal-events" v-if="cell.events.length > 0">
                <li
                  v-for="evt in cell.events.slice(0, 3)"
                  :key="evt.id"
                  :class="['cal-event', `cal-event-${evt.eventType}`]"
                  :title="evt.title"
                >
                  {{ evt.title }}
                </li>
                <li v-if="cell.events.length > 3" class="cal-event cal-event-more">
                  +{{ cell.events.length - 3 }} 更多
                </li>
              </ul>
            </div>
          </div>
        </a-card>
      </a-col>

      <!-- 右侧事件列表 -->
      <a-col :span="10">
        <!-- 当日事件列表 -->
        <a-card :bordered="false" class="event-card" :title="selectedDateTitle">
          <div v-if="selectedDayEvents.length > 0" class="event-list">
            <div v-for="evt in selectedDayEvents" :key="evt.id" class="event-item-card">
              <div class="event-item-header">
                <span class="event-title">{{ evt.title }}</span>
                <a-tag :color="getEventTypeColor(evt.eventType)">
                  {{ getEventTypeText(evt.eventType) }}
                </a-tag>
              </div>
              <div class="event-item-time">
                <a-icon type="clock-circle" />
                {{ evt.eventTime || evt.time }}
              </div>
              <div class="event-item-desc" v-if="evt.description">
                {{ evt.description }}
              </div>
              <div class="event-item-table" v-if="evt.relatedTable || evt.tableName">
                <a-icon type="table" />
                关联表: {{ evt.relatedTable || evt.tableName }}
              </div>
              <div class="event-item-actions">
                <a-popconfirm
                  title="确定删除此事件？"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="handleDeleteEvent(evt)"
                >
                  <a-button type="link" size="small" danger>
                    <a-icon type="delete" />删除
                  </a-button>
                </a-popconfirm>
              </div>
            </div>
          </div>
          <a-empty v-else description="当日暂无事件" style="margin: 40px 0;" />
        </a-card>

        <!-- 即将执行区域 -->
        <a-card
          :bordered="false"
          class="upcoming-card"
          title="即将执行（未来7天）"
          style="margin-top: 16px;"
        >
          <div v-if="upcomingEvents.length > 0" class="upcoming-list">
            <div
              v-for="evt in upcomingEvents"
              :key="evt.id"
              class="upcoming-item"
            >
              <div class="upcoming-left">
                <div class="upcoming-date">{{ evt.eventDate || evt.date }}</div>
              </div>
              <div class="upcoming-right">
                <div class="upcoming-title">{{ evt.title }}</div>
                <div class="upcoming-meta">
                  <a-tag :color="getEventTypeColor(evt.eventType)">
                    {{ getEventTypeText(evt.eventType) }}
                  </a-tag>
                  <span class="upcoming-time">{{ evt.eventTime || evt.time }}</span>
                </div>
              </div>
            </div>
          </div>
          <a-empty v-else description="暂无待办事件" style="margin: 20px 0;" />
        </a-card>
      </a-col>
    </a-row>

    <!-- 新建事件弹窗 -->
    <a-modal
      :visible="showCreateModal"
      title="新建治理事件"
      width="560px"
      @cancel="handleCreateCancel"
      @ok="handleCreateConfirm"
      :confirmLoading="creating"
      okText="创建"
      cancelText="取消"
    >
      <a-form :model="createForm" layout="vertical">
        <a-form-item label="事件标题" required>
          <a-input v-model="createForm.title" placeholder="请输入事件标题" />
        </a-form-item>
        <a-form-item label="事件类型" required>
          <a-select v-model="createForm.eventType" placeholder="请选择事件类型">
            <a-select-option value="QUALITY_CHECK">质量检查</a-select-option>
            <a-select-option value="DATA_AUDIT">数据审计</a-select-option>
            <a-select-option value="BACKUP">数据备份</a-select-option>
            <a-select-option value="CLEANUP">数据清理</a-select-option>
            <a-select-option value="GOVERNANCE_REVIEW">治理评审</a-select-option>
            <a-select-option value="OTHER">其他</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="日期时间" required>
          <input
            type="datetime-local"
            v-model="createForm.eventDateRaw"
            class="datetime-native-input"
            placeholder="选择日期时间"
          />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea
            v-model="createForm.description"
            placeholder="请输入事件描述"
            :rows="3"
          />
        </a-form-item>
        <a-form-item label="关联表">
          <a-input v-model="createForm.relatedTable" placeholder="请输入关联的表名" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getEvents, getUpcoming, createEvent, deleteEvent } from '../data/governanceCalendarService'
import { formatDate as formatDateUtil } from '../utils/format'

export default {
  name: 'GovernanceCalendarView',
  // 注册的子组件
  components: {},

  data() {
    return {
      currentDate: new Date(),
      selectedDate: new Date(),
      monthEvents: [],
      upcomingEvents: [],
      showCreateModal: false,
      creating: false,
      createForm: {
        title: '',
        eventType: undefined,
        eventDateRaw: '',
        description: '',
        relatedTable: ''
      },
      weekHeaders: ['日', '一', '二', '三', '四', '五', '六']
    }
  },

  computed: {
    currentYear() {
      return this.currentDate.getFullYear()
    },
    currentMonth() {
      return this.currentDate.getMonth() + 1
    },
    selectedDateTitle() {
      return `事件列表 (${this.formatDate(this.selectedDate, 'YYYY年MM月DD日')})`
    },
    selectedDayEvents() {
      const dateStr = this.formatDate(this.selectedDate, 'YYYY-MM-DD')
      return this.monthEvents.filter(evt => {
        const evtDate = this.extractDate(evt)
        return evtDate === dateStr
      })
    },
    calendarCells() {
      const year = this.currentDate.getFullYear()
      const month = this.currentDate.getMonth()
      const firstDay = new Date(year, month, 1)
      const startDay = firstDay.getDay()
      const daysInMonth = this.daysInMonth(year, month)
      const todayStr = this.formatDate(new Date(), 'YYYY-MM-DD')
      const selectedStr = this.formatDate(this.selectedDate, 'YYYY-MM-DD')

      const cells = []
      // 上月填充
      const prevMonthDate = this.addMonths(firstDay, -1)
      const prevDays = this.daysInMonth(prevMonthDate.getFullYear(), prevMonthDate.getMonth())
      for (let i = startDay - 1; i >= 0; i--) {
        const day = prevDays - i
        const date = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), day)
        cells.push(this.buildCell(date, day, false, todayStr, selectedStr))
      }
      // 当月
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day)
        cells.push(this.buildCell(date, day, true, todayStr, selectedStr))
      }
      // 下月填充至42格
      const nextMonthDate = this.addMonths(firstDay, 1)
      let nextDay = 1
      while (cells.length < 42) {
        const date = new Date(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), nextDay)
        cells.push(this.buildCell(date, nextDay, false, todayStr, selectedStr))
        nextDay++
      }
      return cells
    }
  },

  created() {
    this.loadEvents()
    this.loadUpcoming()
  },

  methods: {
    /**
     * 通用日期格式化
     */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern)
    },
    /**
     * 获取指定年月的天数
     */
    daysInMonth(year, month) {
      return new Date(year, month + 1, 0).getDate()
    },
    /**
     * 日期加减月份
     */
    addMonths(date, months) {
      const d = new Date(date)
      const targetMonth = d.getMonth() + months
      d.setDate(1)
      d.setMonth(targetMonth)
      return d
    },
    /**
     * 克隆日期
     */
    cloneDate(date) {
      return new Date(date.getTime())
    },
    buildCell(date, day, inMonth, todayStr, selectedStr) {
      const dateStr = this.formatDate(date, 'YYYY-MM-DD')
      return {
        key: dateStr,
        day: day,
        date: date,
        inMonth: inMonth,
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedStr,
        events: this.getDayEvents(date)
      }
    },

    extractDate(evt) {
      const dt = evt.eventDate || evt.eventTime || evt.date || evt.time
      if (!dt) return ''
      return String(dt).substring(0, 10)
    },

    async loadEvents() {
      try {
        const params = {
          year: this.currentDate.getFullYear(),
          month: this.currentDate.getMonth() + 1
        }
        const res = await getEvents(params)
        const data = res.data || res
        const result = data.records || data.data || data || []
        if (result && result.length > 0) {
          this.monthEvents = result
        }
      } catch (e) {
        // 接口失败时保留 mock 数据
      }
    },

    async loadUpcoming() {
      try {
        const res = await getUpcoming(7)
        const data = res.data || res
        const result = data.records || data.data || data || []
        if (result && result.length > 0) {
          this.upcomingEvents = result
        }
      } catch (e) {
        // 即将执行事件加载失败不影响主流程
      }
    },

    getDayEvents(value) {
      if (!value || !this.monthEvents) return []
      const dateStr = this.formatDate(value, 'YYYY-MM-DD')
      return this.monthEvents.filter(evt => this.extractDate(evt) === dateStr)
    },

    selectDate(date) {
      this.selectedDate = date instanceof Date ? this.cloneDate(date) : new Date(date)
    },

    prevMonth() {
      this.currentDate = this.addMonths(this.currentDate, -1)
      this.loadEvents()
    },

    nextMonth() {
      this.currentDate = this.addMonths(this.currentDate, 1)
      this.loadEvents()
    },

    goToday() {
      this.currentDate = new Date()
      this.selectedDate = new Date()
      this.loadEvents()
    },

    getEventTypeColor(type) {
      const map = {
        QUALITY_CHECK: 'blue',
        DATA_AUDIT: 'red',
        BACKUP: 'geekblue',
        CLEANUP: 'orange',
        GOVERNANCE_REVIEW: 'purple',
        INSPECTION: 'blue',
        SCORING: 'green',
        SCAN: 'orange',
        MEETING: 'purple',
        OTHER: 'default'
      }
      return map[type] || 'default'
    },

    getEventTypeText(type) {
      const map = {
        QUALITY_CHECK: '质量检查',
        DATA_AUDIT: '数据审计',
        BACKUP: '数据备份',
        CLEANUP: '数据清理',
        GOVERNANCE_REVIEW: '治理评审',
        INSPECTION: '巡检',
        SCORING: '评分',
        SCAN: '扫描',
        MEETING: '会议',
        OTHER: '其他'
      }
      return map[type] || type || '未知'
    },

    async handleDeleteEvent(evt) {
      try {
        await deleteEvent(evt.id)
        this.$message.success('事件已删除')
        this.loadEvents()
        this.loadUpcoming()
      } catch (e) {
        this.$message.error('删除事件失败')
      }
    },

    handleCreateCancel() {
      this.showCreateModal = false
      this.resetCreateForm()
    },

    async handleCreateConfirm() {
      if (!this.createForm.title) {
        this.$message.warning('请输入事件标题')
        return
      }
      if (!this.createForm.eventType) {
        this.$message.warning('请选择事件类型')
        return
      }
      if (!this.createForm.eventDateRaw) {
        this.$message.warning('请选择日期时间')
        return
      }

      this.creating = true
      try {
        // datetime-local 值格式: "2026-07-28T14:30" → 转为 "2026-07-28 14:30:00"
        const raw = this.createForm.eventDateRaw
        const eventDate = raw.length === 16 ? raw.replace('T', ' ') + ':00' : raw.replace('T', ' ')
        const payload = {
          title: this.createForm.title,
          eventType: this.createForm.eventType,
          eventDate: eventDate,
          description: this.createForm.description,
          relatedTable: this.createForm.relatedTable
        }
        await createEvent(payload)
        this.$message.success('事件创建成功')
        this.showCreateModal = false
        this.resetCreateForm()
        this.loadEvents()
        this.loadUpcoming()
      } catch (e) {
        this.$message.error('创建事件失败')
      } finally {
        this.creating = false
      }
    },

    resetCreateForm() {
      this.createForm = {
        title: '',
        eventType: undefined,
        eventDateRaw: '',
        description: '',
        relatedTable: ''
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.governance-calendar-view {
  padding: 0;
}

.datetime-native-input {
  width: 100%;
  height: 32px;
  padding: 4px 11px;
  border: 1px solid @border-color;
  border-radius: 4px;
  font-size: 14px;
  color: @text-color;
  outline: none;
  transition: border-color 0.2s;
  &:focus {
    border-color: @brand-primary;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.1);
  }
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}
.calendar-title {
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  padding-left: @space-sm;
  border-left: 3px solid @brand-primary;
}
.calendar-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}
.calendar-month {
  font-size: 14px;
  font-weight: 500;
  color: @text-color;
  min-width: 100px;
  text-align: center;
}

/* 日历网格 */
.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 1px;
  background: @border-color-split;
  border: 1px solid @border-color-split;
  border-radius: 4px;
  overflow: hidden;
}
.cal-week-header {
  background: @bg-color-light;
  text-align: center;
  padding: 6px 0;
  font-size: 12px;
  font-weight: 600;
  color: @text-color-secondary;
}
.cal-cell {
  background: @bg-color;
  min-height: 70px;
  padding: 4px;
  cursor: pointer;
  transition: background 0.2s;
  &:hover {
    background: @bg-color-light;
  }
}
.cal-cell-other {
  background: #fafafa;
  .cal-day {
    color: @text-color-muted;
  }
}
.cal-cell-today {
  .cal-day {
    background: @brand-primary;
    color: #fff;
    border-radius: 50%;
    width: 22px;
    height: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
.cal-cell-selected {
  background: #e6f7ff;
  border: 1px solid @brand-primary;
}
.cal-day {
  font-size: 13px;
  color: @text-color;
  margin-bottom: 2px;
}
.cal-events {
  list-style: none;
  margin: 0;
  padding: 0;
}
.cal-event {
  font-size: 11px;
  padding: 1px 4px;
  margin-bottom: 1px;
  border-radius: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: default;
}
.cal-event-QUALITY_CHECK, .cal-event-INSPECTION {
  background: #e6f7ff;
  color: @brand-primary;
}
.cal-event-DATA_AUDIT {
  background: #fff1f0;
  color: @error-color;
}
.cal-event-BACKUP {
  background: #f0f5ff;
  color: @geekblue-6;
}
.cal-event-CLEANUP, .cal-event-SCAN {
  background: #fff7e6;
  color: @warning-color;
}
.cal-event-GOVERNANCE_REVIEW, .cal-event-MEETING, .cal-event-SCORING {
  background: #f9f0ff;
  color: @accent-purple;
}
.cal-event-OTHER {
  background: @bg-color-light;
  color: @text-color-secondary;
}
.cal-event-more {
  color: @text-color-muted;
  background: transparent;
  font-style: italic;
}

.event-card {
  max-height: 420px;
  overflow-y: auto;
}
.event-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.event-item-card {
  background: @bg-color-light;
  border-radius: @card-radius;
  border: 1px solid @border-color-split;
  padding: 10px 12px;
}
.event-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.event-title {
  font-weight: 600;
  font-size: 14px;
  color: @text-color;
}
.event-item-time {
  font-size: 12px;
  color: @text-color-muted;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.event-item-desc {
  font-size: 12px;
  color: @text-color-secondary;
  margin-bottom: 4px;
  line-height: 1.5;
}
.event-item-table {
  font-size: 12px;
  color: @text-color-muted;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
}
.event-item-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
  border-top: 1px solid @border-color-split;
}

.upcoming-card {
  max-height: 260px;
  overflow-y: auto;
}
.upcoming-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.upcoming-item {
  display: flex;
  gap: 12px;
  padding: 8px;
  background: @bg-color-light;
  border-radius: @card-radius;
}
.upcoming-left {
  flex-shrink: 0;
  width: 90px;
  text-align: center;
}
.upcoming-date {
  font-size: 12px;
  color: @brand-primary;
  font-weight: 500;
  background: #e6f7ff;
  padding: 2px 6px;
  border-radius: 3px;
  white-space: nowrap;
}
.upcoming-right {
  flex: 1;
  min-width: 0;
}
.upcoming-title {
  font-size: 13px;
  font-weight: 500;
  color: @text-color;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.upcoming-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}
.upcoming-time {
  font-size: 12px;
  color: @text-color-muted;
}
</style>
