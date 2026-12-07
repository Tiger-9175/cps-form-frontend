<template>
  <div class="agent-market">
    <div class="agent-market__head">
      <span class="agent-market__title">智能体超市</span>
      <a-input-search v-model="keyword" class="agent-market__search" allow-clear placeholder="按名称或分类筛选" />
    </div>

    <a-spin :spinning="loading">
      <div v-if="loadError" class="agent-market__empty is-error">
        {{ loadError }}
        <a class="agent-market__retry" @click="loadData">重新加载</a>
      </div>
      <div v-else-if="!loading && groups.length === 0" class="agent-market__empty">暂无可用的智能体</div>

      <div v-for="group in groups" :key="group.name" class="agent-market__group">
        <div class="agent-market__group-title">{{ group.name }}</div>
        <div class="agent-market__grid">
          <div
            v-for="item in group.items"
            :key="item.code"
            class="agent-market__card"
            :class="{ 'is-unavailable': isBlocked(capOf(item)) }"
            :title="capOf(item) ? capOf(item).reason : ''"
            @click="open(item)"
          >
            <span
              v-if="capOf(item)"
              class="agent-market__status"
              :class="capacityClass(capOf(item))"
            >{{ capacityShortLabel(capOf(item)) }}</span>
            <div class="agent-market__icon">{{ (item.name || '?').substring(0, 1) }}</div>
            <div class="agent-market__name">{{ item.name }}</div>
            <div class="agent-market__desc">{{ item.description }}</div>
            <div class="agent-market__tag" :class="'is-' + item.mode">{{ modeText(item.mode) }}</div>
          </div>
        </div>
      </div>
    </a-spin>

    <div class="agent-market__tip">
      <span v-if="capacityWarning" class="agent-market__warn">{{ capacityWarning }}</span>
      <span v-else>提示：标记「免密登录」的应用无需再次输入账号密码。右上角状态每 {{ refreshSeconds }} 秒自动刷新。</span>
    </div>
  </div>
</template>

<script>
import { listAgentMarket, listAgentCapacity, unwrap } from './api';
import { openAgentTab } from './openAgentTab';
import {
  capacityClass,
  capacityShortLabel,
  isBlocked,
  markCapacityUnknown,
  toCapacityMap
} from './capacity';

export default {
  name: 'AgentMarket',
  data () {
    return {
      keyword: '',
      loading: false,
      items: [],
      capacityMap: {},
      loadError: '',
      capacityWarning: '',
      refreshSeconds: 60,
      timer: null
    };
  },
  computed: {
    filtered () {
      const kw = (this.keyword || '').trim().toLowerCase();
      if (!kw) {
        return this.items;
      }
      return this.items.filter(i =>
        (i.name || '').toLowerCase().includes(kw) ||
        (i.category || '').toLowerCase().includes(kw) ||
        (i.description || '').toLowerCase().includes(kw));
    },
    groups () {
      const map = {};
      this.filtered.forEach(item => {
        const key = item.category || '其他';
        if (!map[key]) {
          map[key] = { name: key, items: [] };
        }
        map[key].items.push(item);
      });
      return Object.keys(map).map(k => map[k]);
    }
  },
  created () {
    this.loadData();
    // 状态会变，但要是一分钟一变就够；目录本身不必反复拉
    this.timer = setInterval(this.refreshCapacity, this.refreshSeconds * 1000);
  },
  beforeDestroy () {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  },
  methods: {
    capacityClass,
    capacityShortLabel,
    isBlocked,
    modeText (mode) {
      if (mode === 'sso') {
        return '免密登录';
      }
      return mode === 'login' ? '普通登录' : '直接打开';
    },
    capOf (item) {
      return this.capacityMap[item.code];
    },
    async refreshCapacity () {
      try {
        const caps = unwrap(await listAgentCapacity());
        this.capacityMap = toCapacityMap(caps);
        this.capacityWarning = Object.keys(this.capacityMap).length
          ? '' : '运行状态未启用，卡片不显示忙闲';
      } catch (e) {
        this.capacityMap = markCapacityUnknown(this.capacityMap);
        this.capacityWarning = '运行状态暂不可用（后端未升级或接口异常）';
      }
    },
    open (item) {
      return openAgentTab(item.code, this.$message, { name: item.name, capacity: this.capOf(item) });
    },
    async loadData () {
      this.loading = true;
      this.loadError = '';
      this.capacityWarning = '';
      try {
        let capacityFailed = false;
        const [listRes, capRes] = await Promise.all([
          listAgentMarket(),
          listAgentCapacity().catch(() => {
            capacityFailed = true;
            return null;
          })
        ]);
        const list = unwrap(listRes);
        this.items = Array.isArray(list) ? list : [];
        const caps = unwrap(capRes);
        this.capacityMap = toCapacityMap(caps);
        if (capacityFailed) {
          this.capacityWarning = '运行状态暂不可用（后端未升级或接口异常）';
        } else if (!Object.keys(this.capacityMap).length) {
          this.capacityWarning = '运行状态未启用，卡片不显示忙闲';
        }
      } catch (e) {
        this.items = [];
        this.loadError = '智能体目录加载失败，请检查网络后重试';
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>

<style scoped>
.agent-market {
  padding: 16px 20px;
  height: 100%;
  overflow: auto;
  box-sizing: border-box;
}
.agent-market__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.agent-market__title {
  font-size: 16px;
  font-weight: 500;
}
.agent-market__search {
  width: 260px;
}
.agent-market__group {
  margin-bottom: 20px;
}
.agent-market__group-title {
  font-size: 13px;
  color: rgba(0, 0, 0, 0.45);
  margin-bottom: 10px;
}
.agent-market__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 12px;
}
.agent-market__card {
  position: relative;
  display: block;
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 14px 16px;
  background: #fff;
  color: inherit;
  transition: all 0.2s;
}
.agent-market__card:hover {
  border-color: #1677ff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
  color: inherit;
}
.agent-market__card.is-unavailable {
  background: #fafafa;
}
.agent-market__status {
  position: absolute;
  top: 10px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  line-height: 1;
}
.agent-market__status::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  margin-right: 3px;
  background: currentColor;
}
.agent-market__status.is-ok {
  color: #389e0d;
}
.agent-market__status.is-busy {
  color: #d48806;
}
.agent-market__status.is-full {
  color: #cf1322;
}
.agent-market__status.is-offline,
.agent-market__status.is-unknown {
  color: #8c8c8c;
}
.agent-market__icon {
  width: 32px;
  height: 32px;
  line-height: 32px;
  text-align: center;
  border-radius: 8px;
  background: #e6f4ff;
  color: #1677ff;
  font-size: 15px;
  margin-bottom: 10px;
}
.agent-market__name {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
}
.agent-market__desc {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  min-height: 34px;
}
.agent-market__tag {
  font-size: 12px;
  color: #8c8c8c;
}
.agent-market__tag.is-sso {
  color: #1677ff;
}
.agent-market__empty {
  padding: 40px;
  text-align: center;
  color: rgba(0, 0, 0, 0.35);
}
.agent-market__empty.is-error {
  color: #cf1322;
}
.agent-market__retry {
  margin-left: 6px;
  color: #1677ff;
}
.agent-market__tip {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.35);
}
.agent-market__warn {
  color: #d48806;
}
</style>
