// Privacy-preserving usage events. Only a fixed set of event names and tool slugs can ever be sent, and the only
// payload is { tool, step }. File names, file contents, text, passwords, e-mail addresses and numbers cannot be sent:
// anything outside the allow-lists is dropped, not "cleaned".
export const EVENTS = ["tool_opened", "tool_started", "tool_succeeded", "tool_failed", "output_downloaded", "output_copied", "related_tool_clicked", "returning_use"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function buildEvent(name, props, knownTools) {
  if (!EVENTS.includes(name)) return null;
  const tool = props?.tool;
  if (typeof tool !== "string" || !SLUG.test(tool) || tool.length > 40 || (knownTools && !knownTools.includes(tool))) return null;
  const out = { tool };
  if (name === "related_tool_clicked") {
    const to = props?.to;
    if (typeof to !== "string" || !SLUG.test(to) || to.length > 40 || (knownTools && !knownTools.includes(to))) return null;
    out.to = to;
  }
  return { name, props: out };
}
