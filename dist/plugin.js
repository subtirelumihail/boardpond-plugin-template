// src/main.ts
function activate(ctx) {
  const store = ctx.app.store;
  ctx.ui.registerView({
    id: "dashboard",
    title: "My Plugin",
    icon: "\u{1F9E9}",
    mount(el, { activeProjectId }) {
      const render = () => {
        const data = store.getState().data;
        el.replaceChildren(dashboard(ctx, data, activeProjectId));
      };
      render();
      return store.subscribe((s, prev) => {
        if (s.data !== prev.data) render();
      });
    }
  });
  ctx.ui.registerStoryMenuItem({
    id: "copy-markdown",
    label: "Copy as Markdown list",
    async run(storyIds) {
      const { data } = store.getState();
      const lines = storyIds.map((id) => data.stories.find((s) => s.id === id)).filter((s) => !!s).map((s) => `- **${storyKey(data, s)}** ${s.title}`);
      await navigator.clipboard.writeText(lines.join("\n"));
      ctx.ui.toast(`Copied ${lines.length} ${lines.length === 1 ? "story" : "stories"}`);
    }
  });
  const runs = (ctx.storage.get("activations") ?? 0) + 1;
  void ctx.storage.set("activations", runs);
  ctx.log(`activated ${runs} time(s)`);
}
function deactivate() {
}
function storyKey(data, s) {
  const p = data.projects.find((x) => x.id === s.projectId);
  return `${p?.key ?? "?"}-${s.number}`;
}
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}
function dashboard(ctx, data, projectId) {
  const project = data.projects.find((p) => p.id === projectId);
  const root = h("div", { style: "padding:28px 32px;max-width:760px;font-family:inherit" });
  root.append(h("h1", { style: "margin:0 0 4px;font-size:22px" }, "\u{1F9E9} My Plugin"));
  if (!project) {
    root.append(h("p", {}, "Open a project to see its numbers."));
    return root;
  }
  const stories = data.stories.filter((s) => s.projectId === project.id && !s.archivedAt);
  root.append(h("p", { style: "color:var(--muted);margin:0 0 20px" }, `${project.name} \xB7 ${stories.length} stories`));
  const grid = h("div", { style: "display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px" });
  for (const col of project.columns) {
    const n = stories.filter((s) => s.columnId === col.id).length;
    grid.append(
      h(
        "div",
        { style: "border:1px solid var(--border);border-radius:12px;padding:14px;background:var(--surface)" },
        h("div", { style: "font-size:26px;font-weight:700" }, String(n)),
        h("div", { style: "color:var(--muted);font-size:13px" }, col.name)
      )
    );
  }
  root.append(grid);
  const btn = h("button", { class: "btn primary", style: "margin-top:20px" }, "+ Add a sample story");
  btn.onclick = () => {
    const story = ctx.app.store.getState().createStory(project.id, { title: "Created by My Plugin", type: "task" });
    ctx.ui.toast(`Created ${storyKey(ctx.app.store.getState().data, story)}`);
  };
  root.append(btn);
  return root;
}
export {
  activate,
  deactivate
};
