// Flattens the parent_id tree into a depth-ordered list (parents immediately
// followed by their children, sorted by sort_order at each level) so admin
// tables/dropdowns can render it with "- " / "-- " indentation.
export function flattenCategoryTree(categories) {
  const byParent = new Map();
  for (const c of categories) {
    const key = c.parent_id ?? "root";
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(c);
  }
  for (const list of byParent.values()) list.sort((a, b) => a.sort_order - b.sort_order);

  const result = [];
  const seen = new Set(); // guards against parent_id cycles
  function walk(parentKey, depth) {
    for (const child of byParent.get(parentKey) || []) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      result.push({ ...child, depth });
      walk(child.id, depth + 1);
    }
  }
  walk("root", 0);
  // orphans (parent missing) still get listed
  for (const c of categories) if (!seen.has(c.id)) result.push({ ...c, depth: 0 });
  return result;
}
