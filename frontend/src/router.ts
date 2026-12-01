import { createRouter, createWebHistory } from 'vue-router'
import NewRunView from './views/NewRunView.vue'
import RunsView from './views/RunsView.vue'
import RunView from './views/RunView.vue'
import SnippetView from './views/SnippetView.vue'
import TasksView from './views/TasksView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'runs', component: RunsView },
    { path: '/runs/new', name: 'new-run', component: NewRunView },
    { path: '/runs/:id(\\d+)', name: 'run', component: RunView, props: (r) => ({ id: Number(r.params.id) }) },
    {
      path: '/runs/:id(\\d+)/jobs/:jobId(\\d+)',
      name: 'snippet',
      component: SnippetView,
      props: (r) => ({ id: Number(r.params.id), jobId: Number(r.params.jobId) }),
    },
    { path: '/tasks', name: 'tasks', component: TasksView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
