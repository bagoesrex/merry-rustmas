import assert from "node:assert/strict";
import {
  CARGO_BUILD_LINES,
  PROJECT_FILES,
  generateAsciiTree,
} from "../src/code/snippets";
import { highlightRustCode } from "../src/code/highlight";
import { PALETTE } from "../src/theme";

async function main() {
  const paths = PROJECT_FILES.map((f) => f.path);
  for (const required of [
    "Cargo.toml",
    "src/main.rs",
    "src/scene/mod.rs",
    "src/scene/tree.rs",
    "src/scene/snow.rs",
    "src/lyrics/mod.rs",
    "src/lyrics/timeline.rs",
    "src/fx/glow.rs",
  ]) {
    assert.ok(paths.includes(required), `Missing ${required}`);
  }

  const cargoToml = PROJECT_FILES.find((f) => f.path === "Cargo.toml")!.code;
  assert.ok(cargoToml.includes('edition = "2021"'));
  assert.ok(cargoToml.includes("rand"));
  assert.ok(cargoToml.includes("crossterm"));

  const treeRs = PROJECT_FILES.find((f) => f.path === "src/scene/tree.rs")!.code;
  assert.ok(treeRs.includes("pub fn build_tree"));

  const rows = generateAsciiTree(9);
  assert.equal(rows[0].chars.trim(), "★");
  // Star (1) + 9 foliage rows + 2 trunk rows = 12 rows
  assert.equal(rows.length, 12);
  assert.ok(rows.some((r) => r.ornaments.length > 0));
  assert.ok(rows[rows.length - 1].chars.includes("|||"));

  assert.ok(CARGO_BUILD_LINES.some((l) => l.includes("Compiling rand")));
  assert.ok(CARGO_BUILD_LINES.some((l) => l.includes("Compiling crossterm")));
  assert.ok(
    CARGO_BUILD_LINES[CARGO_BUILD_LINES.length - 1].includes("Finished"),
  );

  const tokens = await highlightRustCode('fn main() {\n    println!("hi");\n}');
  assert.equal(tokens.length, 3);
  const validHexes = new Set<string>(Object.values(PALETTE));
  for (const line of tokens) {
    for (const tok of line.tokens) {
      assert.ok(validHexes.has(tok.color), `Unexpected token color ${tok.color}`);
    }
  }

  console.log("verify-rust-tree: all assertions passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
