<script setup lang="ts">
import { apiMode } from './api'
</script>

<template>
  <header class="topbar">
    <RouterLink to="/" class="brand">Security Assessment Service</RouterLink>
    <nav>
      <RouterLink to="/">Runs</RouterLink>
      <RouterLink to="/tasks">Tasks</RouterLink>
      <RouterLink to="/runs/new" class="button primary small">New run</RouterLink>
    </nav>
    <span v-if="apiMode === 'mock'" class="badge muted" title="Data comes from the in-browser mock, not the backend">
      mock API
    </span>
  </header>
  <main class="page">
    <RouterView />
  </main>
</template>
