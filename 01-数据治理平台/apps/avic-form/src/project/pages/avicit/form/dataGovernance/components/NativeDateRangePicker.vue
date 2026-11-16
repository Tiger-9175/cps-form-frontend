<!--
  原生日期范围选择器组件（NativeDateRangePicker）

  设计背景：
    Ant Design Vue 1.x 的 a-range-picker / a-date-picker 组件
    在 Vue 2.7 环境下因 nextTick 兼容性问题频繁报错：
    TypeError: (void 0) is not a function nextTick
    本组件使用原生 <input type="date"> 作为替代方案，
    完全不依赖 antd 的 DatePicker 系列组件，从根本上规避此问题。

  使用方法：
    替换：
      <a-range-picker v-model="dateRange" @change="onChange" />
    为：
      <NativeDateRangePicker v-model="dateRange" @change="onChange" />

    替换：
      <a-date-picker v-model="date" @change="onChange" />
    为：
      <NativeDateRangePicker v-model="date" :range="false" @change="onChange" />
-->
<template>
  <div class="native-date-range-picker">
    <!-- 范围选择模式（默认） -->
    <template v-if="range">
      <input
        type="date"
        class="native-date-input start"
        :value="startValue"
        :placeholder="startPlaceholder"
        :disabled="disabled"
        @input="onStartInput"
        @change="onStartChange"
      />
      <span class="native-date-separator">至</span>
      <input
        type="date"
        class="native-date-input end"
        :value="endValue"
        :placeholder="endPlaceholder"
        :disabled="disabled"
        @input="onEndInput"
        @change="onEndChange"
      />
    </template>
    <!-- 单日期选择模式 -->
    <template v-else>
      <input
        type="date"
        class="native-date-input single"
        :value="singleValue"
        :placeholder="startPlaceholder"
        :disabled="disabled"
        @input="onSingleInput"
        @change="onSingleChange"
      />
    </template>
  </div>
</template>

<script>
/**
 * 日期格式化为 YYYY-MM-DD（原生 input type=date 的标准格式）
 */
function toDateString(val) {
  if (!val) return ''
  if (typeof val === 'string') {
    // 已有的日期字符串，截取前 10 位
    return val.slice(0, 10)
  }
  if (val instanceof Date) {
    const y = val.getFullYear()
    const m = String(val.getMonth() + 1).padStart(2, '0')
    const d = String(val.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  // 兼容 dayjs / moment 对象
  if (typeof val.format === 'function') {
    try { return val.format('YYYY-MM-DD') } catch (e) {}
  }
  return ''
}

export default {
  name: 'NativeDateRangePicker',
  props: {
    // v-model 绑定值
    value: {
      type: [Array, String, Date, Object],
      default: () => []
    },
    // 是否为范围选择（true=两个日期，false=单个日期）
    range: {
      type: Boolean,
      default: true
    },
    // 占位符
    placeholder: {
      type: [String, Array],
      default: () => ['开始日期', '结束日期']
    },
    // 是否禁用
    disabled: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    startPlaceholder() {
      return Array.isArray(this.placeholder) ? this.placeholder[0] : this.placeholder
    },
    endPlaceholder() {
      return Array.isArray(this.placeholder) ? this.placeholder[1] : '结束日期'
    },
    startValue() {
      if (this.range && Array.isArray(this.value) && this.value.length >= 2) {
        return toDateString(this.value[0])
      }
      return ''
    },
    endValue() {
      if (this.range && Array.isArray(this.value) && this.value.length >= 2) {
        return toDateString(this.value[1])
      }
      return ''
    },
    singleValue() {
      if (!this.range) {
        return toDateString(this.value)
      }
      return ''
    }
  },
  methods: {
    emitChange(newVal) {
      this.$emit('input', newVal)
      this.$emit('change', newVal)
    },
    onStartInput(e) {
      const startStr = e.target.value
      const endStr = this.endValue
      const result = [startStr || null, endStr || null]
      this.emitChange(result)
    },
    onStartChange(e) {
      this.onStartInput(e)
    },
    onEndInput(e) {
      const startStr = this.startValue
      const endStr = e.target.value
      const result = [startStr || null, endStr || null]
      this.emitChange(result)
    },
    onEndChange(e) {
      this.onEndInput(e)
    },
    onSingleInput(e) {
      const val = e.target.value || null
      this.emitChange(val)
    },
    onSingleChange(e) {
      this.onSingleInput(e)
    }
  }
}
</script>

<style lang="less" scoped>
.native-date-range-picker {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  background: #fff;
  transition: all 0.3s;
  min-width: 300px;

  &:hover {
    border-color: #4096ff;
  }

  &:focus-within {
    border-color: #1677ff;
    box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.1);
  }

  .native-date-input {
    height: 30px;
    padding: 0 10px;
    border: none;
    outline: none;
    background: transparent;
    font-size: 14px;
    color: rgba(0, 0, 0, 0.88);
    box-sizing: border-box;

    &:disabled {
      color: rgba(0, 0, 0, 0.25);
      cursor: not-allowed;
      background: #f5f5f5;
    }

    &.single {
      flex: 1;
    }

    /* 隐藏浏览器默认的日期选择器图标（各浏览器兼容） */
    &::-webkit-calendar-picker-indicator {
      opacity: 0.6;
      cursor: pointer;
    }
    &::-webkit-clear-button {
      display: none;
    }
    &::-webkit-inner-spin-button {
      display: none;
    }
  }

  .native-date-separator {
    flex-shrink: 0;
    padding: 0 4px;
    color: rgba(0, 0, 0, 0.45);
    font-size: 14px;
    user-select: none;
    line-height: 30px;
  }
}
</style>
