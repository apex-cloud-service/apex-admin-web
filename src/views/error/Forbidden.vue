<!--
  403 页面
  ------------------------------------------------------------------
  已登录但缺少路由所需权限码时展示，提供返回首页入口。
-->
<template>
  <div class="forbidden" data-testid="forbidden-page">
    <el-result icon="warning" title="403" sub-title="暂无访问该页面的权限">
      <template #extra>
        <el-button type="primary" @click="router.push('/')">返回首页</el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup lang="ts">
/**
 * Forbidden 脚本：返回首页入口。
 */
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<style scoped>
/* 403 页面垂直水平居中 */
.forbidden {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
