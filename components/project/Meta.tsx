import type { Project } from "@/content/types";
import { linkHref, linkLabel } from "@/lib/linkLabel";

/** Label/value rows; only the fields a project fills in are shown. */
export function Meta({ project }: { project: Project }) {
  const rows: [string, React.ReactNode][] = [];
  if (project.with) rows.push(["With", project.with]);
  if (project.client) rows.push(["Client", project.client]);
  rows.push(["Year", project.year]);
  if (project.role) rows.push(["Role", project.role]);
  if (project.stack) rows.push(["Stack", project.stack]);
  rows.push(["Category", project.tags.join(", ")]);
  if (project.link) {
    rows.push([
      "Link",
      <a key="l" href={linkHref(project.link)} target="_blank" rel="noreferrer" className="u-link italic" data-cursor="link">
        {linkLabel(project.link)} ↗
      </a>,
    ]);
  }
  return (
    <dl className="meta">
      {rows.map(([k, v]) => (
        <div key={k} className="meta-row">
          <dt className="t-label text-fg-2">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
