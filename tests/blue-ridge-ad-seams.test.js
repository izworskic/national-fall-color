const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// Ad seam pilot contract for the Blue Ridge Parkway page. Ads live only in
// reviewed seams between full sections, never inside the tool, cameras or map,
// and the page keeps exactly one AdSense loader so Auto ads coverage is intact.

const pagePath = path.join(__dirname, "..", "public/national-tools/fall-color/blue-ridge-parkway/index.html");
const html = fs.readFileSync(pagePath, "utf8");
const main = html.slice(html.indexOf("<main>"), html.indexOf("</main>"));

test("page keeps exactly one AdSense loader with the network publisher", () => {
  const loaders = html.match(/<script\b[^>]*pagead\/js\/adsbygoogle\.js[^>]*>/g) || [];
  assert.equal(loaders.length, 1);
  assert.match(loaders[0], /client=ca-pub-8222782620788075/);
});

test("three ad seams, each one a configured unit with a label", () => {
  const seams = main.match(/<aside class="ad-seam" data-ad-seam="\d+"[\s\S]*?<\/aside>/g) || [];
  assert.equal(seams.length, 3);
  for (const seam of seams) {
    assert.match(seam, /aria-label="Advertisement"/);
    assert.match(seam, />Advertisement</);
    assert.match(seam, /data-ad-client="ca-pub-8222782620788075"/);
    assert.match(seam, /data-ad-slot="\d+"/);
    assert.equal((seam.match(/<ins\b/g) || []).length, 1);
  }
});

test("seams sit between top-level sections, never inside one", () => {
  // Walk main at section depth; every seam must open at depth zero.
  let depth = 0;
  const tokens = main.match(/<section\b|<\/section>|<aside class="ad-seam"/g);
  let seamsSeen = 0;
  for (const token of tokens) {
    if (token === "<section") depth++;
    else if (token === "</section>") depth--;
    else { assert.equal(depth, 0, "ad seam found inside a section"); seamsSeen++; }
  }
  assert.equal(seamsSeen, 3);
});

test("the decision tool, cameras and map are never interrupted", () => {
  const protectedSections = [
    /<section class="decision">[\s\S]*?<\/div><\/section>/,
    /<section id="live-cameras"[\s\S]*?<\/div><\/section>/,
    /<section id="parkway-map-section"[\s\S]*?<\/div><\/section>/
  ];
  for (const pattern of protectedSections) {
    const block = main.match(pattern);
    assert.ok(block, `missing protected section ${pattern}`);
    assert.doesNotMatch(block[0], /ad-seam|adsbygoogle/);
  }
  // No seam above the decision answer.
  assert.ok(main.indexOf('data-ad-seam="1"') > main.indexOf('<section class="decision">'));
});

test("live ad requests only on the production host; previews show reserved space", () => {
  const script = (html.match(/<script data-ad-seams>[\s\S]*?<\/script>/) || [""])[0];
  assert.ok(script, "missing seam script");
  assert.match(script, /chrisizworski\\\.com/);
  assert.match(script, /ad-seam--preview/);
  assert.match(script, /data-adsbygoogle-status/, "must not push twice for one unit");
  const pushes = script.match(/adsbygoogle\|\|\[\]\)\.push/g) || [];
  assert.equal(pushes.length, 1);
});

test("reserved height keeps the page from jumping when an ad loads", () => {
  assert.match(html, /\.ad-seam-unit\{min-height:250px\}/);
  assert.match(html, /@media\(max-width:760px\)\{\.ad-seam-unit\{min-height:280px\}\}/);
});
