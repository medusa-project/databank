const { test, expect } = require("@playwright/test");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

test.beforeEach(async ({ page }) => {
  const jqueryRoot = execFileSync("bundle", ["show", "jquery-rails"], {
    encoding: "utf8",
  }).trim();
  await page.setContent(`
    <button data-action="fetch-datacite-metadata">Fetch Metadata</button>
    <div id="metadata-message" role="status" aria-live="polite"></div>
  `);
  await page.addScriptTag({
    path: path.join(jqueryRoot, "vendor/assets/javascripts/jquery.js"),
  });
  await page.evaluate(() => {
    window.dataset_key = "test-dataset";
    window.Modernizr = { inputtypes: { date: true } };
    window.jQuery.fn.tooltip = function () {
      return this;
    };
    window.jQuery.ajax = (options) => {
      window.requestUrl = options.url;
      queueMicrotask(() => {
        if (window.metadataError) {
          options.error(
            { responseJSON: { error: window.metadataError } },
            "error",
            "error",
          );
        } else {
          options.success(window.metadataResponse);
        }
      });
    };
  });
  await page.addScriptTag({
    path: path.resolve("app/assets/javascripts/datasets.js"),
  });
  await page.waitForFunction(
    () =>
      window.jQuery._data(
        document.querySelector("[data-action='fetch-datacite-metadata']"),
        "events",
      )?.click,
  );
});

test("displays returned XML literally, preserving tags and line breaks", async ({
  page,
}) => {
  const xml =
    '<?xml version="1.0"?>\n<resource>\n  <title>Example &amp; test</title>\n  <script>window.injected = true</script>\n</resource>';
  await page.evaluate((value) => {
    window.metadataResponse = { datacite_metadata: value };
  }, xml);
  await page.getByRole("button", { name: "Fetch Metadata" }).click();
  await expect(page.locator("#metadata-message pre")).toHaveText(xml);
  await expect(
    page.locator("#metadata-message script, #metadata-message resource"),
  ).toHaveCount(0);
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
  expect(await page.evaluate(() => window.requestUrl)).toBe(
    "/datasets/test-dataset/datacite_metadata.json",
  );
});

test("reports missing metadata and displays error details as text", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.metadataResponse = {};
  });
  await page.getByRole("button", { name: "Fetch Metadata" }).click();
  await expect(page.locator("#metadata-message")).toContainText(
    "No metadata returned",
  );

  await page.evaluate(() => {
    window.metadataError = '<img src=x onerror="window.injected = true">';
  });
  await page.getByRole("button", { name: "Fetch Metadata" }).click();
  await expect(page.locator("#metadata-message")).toContainText(
    'Details: <img src=x onerror="window.injected = true">',
  );
  await expect(page.locator("#metadata-message img")).toHaveCount(0);
});
