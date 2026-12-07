<template>
  <div class="customModuleIndex" id="customModuleDashboard">
    <Dashboard :loadComponent="loadComponent"/>
  </div>
</template>

<script>
import { defineAsyncComponent } from 'vue'
import ErrorPage from '@platform/404';
import {Dashboard} from 'avic-foundation/es/dashboard';
import { mapState } from 'pinia';
import { useModulesStore } from '@/core/stores/modules'
export default {
  name: 'dashboard',
  components: {
    Dashboard
  },
  computed: {
    ...mapState(useModulesStore, ['modulesList']),
  },
  methods: {
    loadComponent (path) {
      const component = defineAsyncComponent({
        // 加载函数
        loader: this.modulesList[`./${path}.vue`]?this.modulesList[`./${path}.vue`]:()=> import('@platform/404'),

        // 加载异步组件时使用的组件
        // loadingComponent: LoadingComponent,
        // 展示加载组件前的延迟时间，默认为 200ms
        delay: 100,

        // 加载失败后展示的组件
        errorComponent: ErrorPage,
        // 如果提供了一个 timeout 时间限制，并超时了
        // 也会显示这里配置的报错组件，默认值是：Infinity
        timeout: 10000
      })
      return component
    }
  }
};
</script>
