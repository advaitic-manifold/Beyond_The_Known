/** Marks an entry that is still waiting for real content. */
export function Template({ show }: { show?: boolean }) {
  if (!show) return null;
  return <span className="template-tag" title="Placeholder: replace in src/data">Template</span>;
}
