/**
 * Example Boardpond plugin.
 *
 * It shows the three things most plugins need:
 *  1. a page for the plugin (rendered with plain DOM: bring any framework you like),
 *  2. an action in the story right-click menu,
 *  3. reading/changing board data and storing the plugin's own settings.
 *
 * Build with `npm run build`, then in Boardpond: Plugins → Install from folder… and pick this folder.
 * After changing the code, run the build again and press the ↻ (Reload from folder) button.
 */
import type { AppData, PluginContext, Story } from '../types/boardpond';

export function activate(ctx: PluginContext) {
  const store = ctx.app.store;

  // 1. A page for the plugin (opened by clicking it under Plugins).
  ctx.ui.registerView({
    id: 'dashboard',
    title: 'My Plugin',
    icon: '🧩',
    mount(el, { activeProjectId }) {
      const render = () => {
        const data = store.getState().data;
        el.replaceChildren(dashboard(ctx, data, activeProjectId));
      };
      render();
      // Re-render whenever board data changes. Return the clean-up function.
      return store.subscribe((s, prev) => {
        if (s.data !== prev.data) render();
      });
    },
  });

  // 2. An action in the story context menu. Works on one story or on the whole selection.
  ctx.ui.registerStoryMenuItem({
    id: 'copy-markdown',
    label: 'Copy as Markdown list',
    async run(storyIds) {
      const { data } = store.getState();
      const lines = storyIds
        .map((id) => data.stories.find((s) => s.id === id))
        .filter((s): s is Story => !!s)
        .map((s) => `- **${storyKey(data, s)}** ${s.title}`);
      await navigator.clipboard.writeText(lines.join('\n'));
      ctx.ui.toast(`Copied ${lines.length} ${lines.length === 1 ? 'story' : 'stories'}`);
    },
  });

  // 3. Plugin settings live in ctx.storage (saved per plugin, survives restarts).
  const runs = (ctx.storage.get<number>('activations') ?? 0) + 1;
  void ctx.storage.set('activations', runs);
  ctx.log(`activated ${runs} time(s)`);
}

export function deactivate() {
  // Views and menu items are removed automatically. Stop timers / close connections here,
  // or register clean-up with ctx.onDispose(() => …) inside activate().
}

/* --------------------------------- helpers -------------------------------- */

function storyKey(data: AppData, s: Story) {
  const p = data.projects.find((x) => x.id === s.projectId);
  return `${p?.key ?? '?'}-${s.number}`;
}

function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: (Node | string)[]) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}

function dashboard(ctx: PluginContext, data: AppData, projectId: string | null) {
  const project = data.projects.find((p) => p.id === projectId);
  const root = h('div', { style: 'padding:28px 32px;max-width:760px;font-family:inherit' });
  root.append(h('h1', { style: 'margin:0 0 4px;font-size:22px' }, '🧩 My Plugin'));
  if (!project) {
    root.append(h('p', {}, 'Open a project to see its numbers.'));
    return root;
  }
  const stories = data.stories.filter((s) => s.projectId === project.id && !s.archivedAt);
  root.append(h('p', { style: 'color:var(--muted);margin:0 0 20px' }, `${project.name} · ${stories.length} stories`));

  // One card per column, using the app's CSS variables so it follows light/dark theme.
  const grid = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px' });
  for (const col of project.columns) {
    const n = stories.filter((s) => s.columnId === col.id).length;
    grid.append(
      h(
        'div',
        { style: 'border:1px solid var(--border);border-radius:12px;padding:14px;background:var(--surface)' },
        h('div', { style: 'font-size:26px;font-weight:700' }, String(n)),
        h('div', { style: 'color:var(--muted);font-size:13px' }, col.name),
      ),
    );
  }
  root.append(grid);

  // Changing data: every store action is available (createStory, moveStory, archiveStories, …).
  const btn = h('button', { class: 'btn primary', style: 'margin-top:20px' }, '+ Add a sample story');
  btn.onclick = () => {
    const story = ctx.app.store.getState().createStory(project.id, { title: 'Created by My Plugin', type: 'task' });
    ctx.ui.toast(`Created ${storyKey(ctx.app.store.getState().data, story)}`);
  };
  root.append(btn);
  return root;
}
