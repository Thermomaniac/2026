import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { MARK } from "../components/logo/mark.ts";

test("the app icon shows the same mark as the bar", () => {
  expect(readFileSync(new URL("../app/icon.svg", import.meta.url), "utf8")).toContain(MARK);
});
