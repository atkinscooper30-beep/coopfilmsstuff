// All bundled media paths remain relative to the GitHub Pages project base.
export function assetUrl(path, base = "./") {
  if (typeof path !== "string" || !path.trim()) return "";
  if (/^https:\/\//i.test(path)) return path;
  if (
    /^[a-z][a-z0-9+.-]*:/i.test(path) ||
    path.startsWith("//") ||
    path.split("/").includes("..")
  )
    return "";
  return `${base.endsWith("/") ? base : base + "/"}${path.replace(/^\/+/, "")}`;
}
export function imageSrcSet(value, base = "./") {
  if (!value) return undefined;
  return (
    value
      .split(",")
      .map((candidate) => {
        const [path, width] = candidate.trim().split(/\s+/);
        const url = assetUrl(path, base);
        return url && /^[1-9]\d*w$/.test(width) ? `${url} ${width}` : "";
      })
      .filter(Boolean)
      .join(", ") || undefined
  );
}
export function filterPortfolio(items, filter) {
  if (filter === "all") return items;
  if (filter === "featured")
    return items.filter((item) => item.featured && item.type !== "video");
  return items.filter((item) => item.category === filter);
}
export function viewerItems(filtered, all, selected) {
  return filtered.some((item) => item.id === selected.id) ? filtered : all;
}
