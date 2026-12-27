import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { default: worker } = await import("../worker/index.js");
const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
assert.equal(typeof worker.fetch, "function");
assert.equal(config.outputDirectory, "dist/static");
assert.ok(config.functions["api/index.mjs"]);
const emptyBucket = { list: async () => ({ objects: [], truncated: false }) };
const page = await worker.fetch(new Request("https://portfolio.example.test/"), { BUCKET: emptyBucket });
assert.equal(page.status, 200);
const html = await page.text();
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(ids.has(target), 'Missing internal destination: ' + target);
}
const showcase = await worker.fetch(new Request('https://portfolio.example.test/eaglish-showcase.html'), {});
assert.equal(showcase.status, 200);
const scene = await showcase.text();
assert.ok(scene.includes('Eaglish') && scene.includes('/eaglish-showcase.css?v='));
for (const [, asset] of (html + scene).matchAll(/(?:href|src)="(\/[^"?]+)(?:\?[^"]*)?"/g)) {
  const file = await worker.fetch(new Request('https://portfolio.example.test' + asset), {});
  assert.equal(file.status, 200, 'Missing public asset: ' + asset);
}
assert.ok(html.includes('https://det.eaglish.ru/'));
assert.ok(html.includes("Anton Sheludko") && html.includes("https://eaglish.ru/"));
const cover = html.match(/<section class="slide cover"[^>]*>([\s\S]*?)<\/section>/)?.[1];
const about = html.match(/<section class="slide about"[^>]*>([\s\S]*?)<\/section>/)?.[1];
assert.ok(cover && !cover.includes("Saint Petersburg") && !cover.includes("Portfolio"));
assert.match(cover, /href="#about">Anton <span class="surname">Sheludko/);
assert.match(about, /Hello, I am<strong>Anton Sheludko/);
assert.equal(about.match(/href="(?:https:|mailto:)/g)?.length, 4);
assert.match(about, /anton-portrait\.webp/);
assert.doesNotMatch(about, /sunset|sunglasses/i);
assert.match(about, /mathematics, programming and entrepreneurship/);
assert.doesNotMatch(html, /\bprogrammer\b/i);
assert.equal(html.match(/src="\/images\/anton-portrait\.webp"/g)?.length, 1);
const portraitAsset = await worker.fetch(new Request("https://portfolio.example.test/images/anton-portrait.webp"), {});
assert.equal(portraitAsset.headers.get("content-type"), "image/webp");
assert.deepEqual(Buffer.from(await portraitAsset.arrayBuffer()), await readFile(new URL("../public/images/anton-portrait.webp", import.meta.url)));
const styles = await (await worker.fetch(new Request("https://portfolio.example.test/styles.css"), {})).text();
assert.match(styles, /scroll-snap-type:\s*y mandatory/);
assert.match(styles, /scroll-snap-stop:\s*always/);
assert.ok(!html.includes("Temporary local QA check") && !html.includes("[Your Full Name]"));
assert.ok(html.includes("Achievements and certificates will be added here."));
assert.ok(!html.includes('href="/admin"'), "The public page must not link to the admin panel");
assert.ok(html.includes('class="certificate-grid"'), "Empty collection should show labelled document placeholders");
assert.ok(!html.includes("unsplash.com"), "Stock photos should be replaced by placeholders");
for (const file of ["atmosphere-placeholder.svg", "project-placeholder.svg", "portrait-placeholder.svg", "ice-placeholder.svg"]) {
  const image = await worker.fetch(new Request("https://portfolio.example.test/images/" + file), {});
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/svg+xml");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), await readFile(new URL("../public/images/" + file, import.meta.url)));
}
for (const file of ["inter-variable.woff2"]) {
  const font = await worker.fetch(new Request("https://portfolio.example.test/fonts/" + file), {});
  assert.equal(font.status, 200);
  assert.equal(font.headers.get("content-type"), "font/woff2");
  assert.deepEqual(Buffer.from(await font.arrayBuffer()), await readFile(new URL("../public/fonts/" + file, import.meta.url)));
}
const autograph = await worker.fetch(new Request("https://portfolio.example.test/images/anton-autograph.png"), {});
assert.equal(autograph.status, 200);
assert.equal(autograph.headers.get("content-type"), "image/png");
assert.deepEqual(Buffer.from(await autograph.arrayBuffer()), await readFile(new URL("../public/images/anton-autograph.png", import.meta.url)));
console.log("Vercel portfolio validated; local fonts, personal content, and separate admin are correct.");
