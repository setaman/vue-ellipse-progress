---
name: vue-best-practices
description: MUST be used for Vue.js tasks. Strongly recommends Composition API with `<script setup>` and TypeScript as the standard approach. Covers Vue 3, SSR, Volar, vue-tsc. Load for any Vue, .vue files, Vue Router, Pinia, or Vite with Vue work. ALWAYS use Composition API unless the project explicitly requires Options API.
license: MIT
metadata:
  author: github.com/vuejs-ai
  version: "19.1.0"
---

Vue 3 best practices, common gotchas, and performance optimization.

### Plugins
- Plugins when behavior must be installed app-wide → See [plugins](reference/plugins.md)

### Reactivity
- Props passed into composables lose reactivity → See [prop-composable-reactivity-loss](reference/prop-composable-reactivity-loss.md)

### App Configuration
- Vue only controlling specific page sections → See [multiple-app-instances](reference/multiple-app-instances.md)
