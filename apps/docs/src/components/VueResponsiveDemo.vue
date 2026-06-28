<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { createResponsiveObserver } from 'web-responsive'
import { responsive, responsiveCss } from '../lib/responsive'

const observer = createResponsiveObserver(responsive)
const serverSnapshot = observer.getServerSnapshot()
const snapshot = ref(serverSnapshot)
let unsubscribe: (() => void) | undefined

onMounted(() => {
  snapshot.value = observer.getSnapshot()
  unsubscribe = observer.subscribe(() => {
    snapshot.value = observer.getSnapshot()
  })
})

onUnmounted(() => {
  unsubscribe?.()
})
</script>

<template>
  <section class="demo-panel" aria-labelledby="vue-demo-title">
    <component :is="'style'">{{ responsiveCss }}</component>
    <div class="demo-heading">
      <p>Vue 3</p>
      <h2 id="vue-demo-title">Composition API observer</h2>
    </div>
    <div class="demo-card">
      <div>
        <span class="metric-label">Current</span>
        <strong class="metric-value">{{ snapshot.current ?? 'server' }}</strong>
      </div>
      <div class="pill-row">
        <span
          v-for="[key, value] in Object.entries(snapshot.only)"
          :key="key"
          :class="value ? 'pill active' : 'pill'"
        >
          {{ key }}
        </span>
      </div>
    </div>
    <div class="state-grid">
      <div class="state-block">
        <span>matches</span>
        <div class="pill-row compact">
          <span
            v-for="[key, value] in Object.entries(snapshot.matches)"
            :key="key"
            :class="value ? 'pill active' : 'pill'"
          >
            {{ key }}
          </span>
        </div>
      </div>
      <div class="state-block">
        <span>only</span>
        <div class="pill-row compact">
          <span
            v-for="[key, value] in Object.entries(snapshot.only)"
            :key="key"
            :class="value ? 'pill active' : 'pill'"
          >
            {{ key }}
          </span>
        </div>
      </div>
      <div class="state-block">
        <span>aliases</span>
        <div class="pill-row compact">
          <span
            v-for="[key, value] in Object.entries(snapshot.aliases)"
            :key="key"
            :class="value ? 'pill active' : 'pill'"
          >
            {{ key }}
          </span>
        </div>
      </div>
    </div>
    <pre>{{ JSON.stringify({ current: snapshot.current, ssrCurrent: serverSnapshot.current }, null, 2) }}</pre>
  </section>
</template>
