import test from "node:test";
import assert from "node:assert/strict";
import {
  assetUrl,
  imageSrcSet,
  filterPortfolio,
  viewerItems,
} from "../src/portfolio.js";
import fs from "node:fs";
test("project-page assets resolve correctly under a repository path", () => {
  assert.equal(
    assetUrl("media/123.webp", "/coopfilmsstuff/"),
    "/coopfilmsstuff/media/123.webp",
  );
  assert.equal(
    assetUrl("/media/123.webp", "/coopfilmsstuff"),
    "/coopfilmsstuff/media/123.webp",
  );
  assert.equal(
    assetUrl("https://cdn.example.com/photo.webp", "/repo/"),
    "https://cdn.example.com/photo.webp",
  );
  assert.equal(
    imageSrcSet("media/small.webp 640w, media/large.webp 1280w", "/repo/"),
    "/repo/media/small.webp 640w, /repo/media/large.webp 1280w",
  );
});
test("media cannot supply executable, protocol-relative, or parent-directory URLs", () => {
  for (const path of [
    "javascript:alert(1)",
    "data:image/svg+xml,test",
    "//other.example/a",
    "../secret",
  ])
    assert.equal(assetUrl(path), "");
  assert.equal(
    imageSrcSet("javascript:bad 640w, media/image.webp invalid"),
    undefined,
  );
});
test("featured photographs and individual disciplines filter independently", () => {
  const items = [
    { id: "1", type: "image", category: "sports", featured: true },
    { id: "2", type: "image", category: "portraits", featured: false },
    { id: "3", type: "video", category: "videography", featured: false },
  ];
  assert.deepEqual(
    filterPortfolio(items, "featured").map((i) => i.id),
    ["1"],
  );
  assert.deepEqual(
    filterPortfolio(items, "portraits").map((i) => i.id),
    ["2"],
  );
  assert.deepEqual(filterPortfolio(items, "all"), items);
  assert.deepEqual(filterPortfolio(items, "events"), []);
  assert.deepEqual(viewerItems([items[0]], items, items[2]), items);
});
test("published portfolio only references existing bundled images and unique IDs", () => {
  const portfolio = JSON.parse(
    fs.readFileSync(new URL("../public/data/portfolio.json", import.meta.url)),
  );
  const ids = new Set();
  for (const item of portfolio.items) {
    assert.ok(!ids.has(item.id));
    ids.add(item.id);
    assert.ok(
      [
        "sports",
        "portraits",
        "events",
        "videography",
        "graphic-design",
      ].includes(item.category),
    );
    if (item.type === "image") {
      assert.ok(item.alt);
      assert.ok(
        fs.existsSync(new URL("../public/" + item.src, import.meta.url)),
      );
      assert.ok(item.width > 0 && item.height > 0);
    }
  }
});
