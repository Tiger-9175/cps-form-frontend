<template>
  <div class="am-panel">
    <div class="am-panel__head">
      <span class="am-panel__title">智能体超市</span>
      <span class="am-panel__more" @click="goAll">全部应用 &gt;</span>
    </div>

    <a-spin :spinning="loading">
      <div v-if="loadError" class="am-panel__empty is-error">
        {{ loadError }}
        <a class="am-panel__retry" @click="loadData">重新加载</a>
      </div>
      <div v-else-if="items.length === 0" class="am-panel__empty">
        {{ loading ? '加载中…' : '暂无可用的智能体' }}
      </div>
      <div v-else class="am-panel__grid">
        <div
          v-for="item in items"
          :key="item.code"
          class="am-panel__card"
          :class="{ 'is-unavailable': isBlocked(capOf(item)) }"
          :title="capOf(item) ? capOf(item).reason : ''"
          @click="open(item)"
        >
          <span
            v-if="capOf(item)"
            class="am-panel__status"
            :class="capacityClass(capOf(item))"
          >{{ capacityShortLabel(capOf(item)) }}</span>
          <div class="am-panel__icon">{{ (item.name || '?').substring(0, 1) }}</div>
          <div class="am-panel__text">
            <div class="am-panel__name">{{ item.name }}</div>
            <div class="am-panel__desc">{{ item.description }}</div>
          </div>
          <span class="am-panel__tag" :class="'is-' + item.mode">{{ modeText(item.mode) }}</span>
        </div>
      </div>
      <div v-if="capacityWarning" class="am-panel__warn">{{ capacityWarning }}</div>
    </a-spin>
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
  name: 'AgentMarketPanel',
  data () {
    return {
      loading: false,
      items: [],
      capacityMap: {},
      loadError: '',
      capacityWarning: '',
      timer: null
    };
  },
  created () {
    this.loadData();
    // 门户首页常驻，状态会变；每分钟只刷状态，不重复拉目录
    this.timer = setInterval(this.refreshCapacity, 60000);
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
    async refreshCapacity () {
      try {
        const res = unwrap(await listAgentCapacity());
        this.capacityMap = toCapacityMap(res);
        this.capacityWarning = this.capacityMap && Object.keys(this.capacityMap).length
          ? '' : '运行状态未启用，卡片不显示忙闲';
      } catch (e) {
        this.capacityMap = markCapacityUnknown(this.capacityMap);
        this.capacityWarning = '运行状态暂不可用（后端未升级或接口异常）';
      }
    },
    modeText (mode) {
      if (mode === 'sso') {
        return '免密登录';
      }
      return mode === 'login' ? '普通登录' : '直接打开';
    },
    capOf (item) {
      return this.capacityMap[item.code];
    },
    goAll () {
      this.$router.push('/agent-market/home');
    },
    open (item) {
      return openAgentTab(item.code, this.$message, { name: item.name, capacity: this.capOf(item) });
    },
    async loadData () {
      this.loading = true;
      this.loadError = '';
      this.capacityWarning = '';
      try {
        // 目录和状态并行拿：状态慢或失败都不能拖住建列表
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
.am-panel {
  background: #fff;
  border-radius: 8px;
  padding: 14px 16px 16px;
  margin-bottom: 12px;
}
.am-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.am-panel__title {
  font-size: 15px;
  font-weight: 500;
}
.am-panel__more {
  font-size: 12px;
  color: #1677ff;
  cursor: pointer;
}
.am-panel__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
}
.am-panel__card {
  position: relative;
  display: flex;
  align-items: center;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 10px 12px;
  cursor: pointer;
  transition: all 0.2s;
}
.am-panel__card:hover {
  border-color: #1677ff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}
.am-panel__card.is-unavailable {
  background: #fafafa;
}
.am-panel__status {
  position: absolute;
  top: 6px;
  right: 8px;
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  line-height: 1;
}
.am-panel__status::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  margin-right: 3px;
  background: currentColor;
}
.am-panel__status.is-ok {
  color: #389e0d;
}
.am-panel__status.is-busy {
  color: #d48806;
}
.am-panel__status.is-full {
  color: #cf1322;
}
.am-panel__status.is-offline,
.am-panel__status.is-unknown {
  color: #8c8c8c;
}
.am-panel__icon {
  width: 34px;
  height: 34px;
  line-height: 34px;
  text-align: center;
  border-radius: 8px;
  background: #e6f4ff;
  color: #1677ff;
  font-size: 15px;
  margin-right: 10px;
  flex: none;
}
.am-panel__text {
  flex: 1;
  min-width: 0;
}
.am-panel__name {
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 2px;
}
.am-panel__desc {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.am-panel__tag {
  font-size: 12px;
  color: #8c8c8c;
  margin-left: 8px;
  flex: none;
}
.am-panel__tag.is-sso {
  color: #1677ff;
}
.am-panel__empty {
  padding: 18px;
  text-align: center;
  color: rgba(0, 0, 0, 0.35);
  font-size: 13px;
}
.am-panel__empty.is-error {
  color: #cf1322;
}
.am-panel__retry {
  margin-left: 6px;
  color: #1677ff;
}
.am-panel__warn {
  margin-top: 8px;
  font-size: 12px;
  color: #d48806;
}
</style>
