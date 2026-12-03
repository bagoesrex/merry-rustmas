export type ProjectFile = {
  path: string;
  lang: "rust" | "toml";
  code: string;
};

export type OrnamentCell = {
  col: number;
  kind: "gold" | "rust" | "accent" | "error";
};

export type TreeRow = {
  chars: string;
  ornaments: OrnamentCell[];
};

export const PROJECT_FILES: ProjectFile[] = [
  {
    path: "Cargo.toml",
    lang: "toml",
    code: `[package]
name = "merry_rustmas"
version = "0.1.0"
edition = "2021"

[dependencies]
crossterm = "0.28"
rand = "0.8"
`,
  },
  {
    path: "src/scene/mod.rs",
    lang: "rust",
    code: `pub mod snow;
pub mod tree;

pub use snow::SnowField;
pub use tree::{build_tree, TreeRow};
`,
  },
  {
    path: "src/scene/tree.rs",
    lang: "rust",
    code: `use rand::rngs::StdRng;
use rand::{Rng, SeedableRng};

#[derive(Clone, Debug)]
pub struct TreeRow {
    pub chars: String,
    pub ornaments: Vec<(usize, char)>,
}

pub fn build_tree(height: usize) -> Vec<TreeRow> {
    let mut rng = StdRng::seed_from_u64(2025_12_25);
    let mut rows = Vec::with_capacity(height + 3);
    let pad = height.saturating_sub(1);

    rows.push(TreeRow {
        chars: format!("{}★", " ".repeat(pad)),
        ornaments: vec![(pad, '★')],
    });

    for level in 0..height {
        let spaces = " ".repeat(height - 1 - level);
        let width = level * 2 + 1;
        let mut line = String::from(spaces);
        let mut ornaments = Vec::new();

        for i in 0..width {
            let col = height - 1 - level + i;
            let ch = if level > 0 && (i + level) % 3 == 1 && rng.gen_bool(0.45) {
                let glyph = ['o', '*', '+'][(i + level) % 3];
                ornaments.push((col, glyph));
                glyph
            } else if i % 2 == 0 {
                '/'
            } else {
                '\\'
            };
            line.push(ch);
        }

        rows.push(TreeRow { chars: line, ornaments });
    }

    let trunk_pad = " ".repeat(height.saturating_sub(2));
    for _ in 0..2 {
        rows.push(TreeRow {
            chars: format!("{}|||", trunk_pad),
            ornaments: Vec::new(),
        });
    }
    rows
}
`,
  },
  {
    path: "src/scene/snow.rs",
    lang: "rust",
    code: `use rand::Rng;

#[derive(Clone, Debug)]
pub struct Flake {
    pub x: f32,
    pub y: f32,
    pub speed: f32,
    pub glyph: char,
}

pub struct SnowField {
    pub width: u16,
    pub height: u16,
    pub flakes: Vec<Flake>,
}

impl SnowField {
    pub fn new(width: u16, height: u16, count: usize) -> Self {
        let mut rng = rand::thread_rng();
        let glyphs = ['.', '*', '·', '❄'];
        let flakes = (0..count)
            .map(|i| Flake {
                x: rng.gen_range(0.0..width as f32),
                y: rng.gen_range(0.0..height as f32),
                speed: rng.gen_range(0.4..1.4),
                glyph: glyphs[i % glyphs.len()],
            })
            .collect();
        Self { width, height, flakes }
    }

    pub fn step(&mut self) {
        for f in &mut self.flakes {
            f.y = (f.y + f.speed) % self.height as f32;
        }
    }
}
`,
  },
  {
    path: "src/lyrics/mod.rs",
    lang: "rust",
    code: `pub mod timeline;

pub use timeline::{Cue, LyricsTrack};
`,
  },
  {
    path: "src/lyrics/timeline.rs",
    lang: "rust",
    code: `#[derive(Clone, Debug)]
pub struct Cue {
    pub start_ms: u64,
    pub end_ms: u64,
    pub text: &'static str,
}

pub struct LyricsTrack {
    pub cues: Vec<Cue>,
}

impl LyricsTrack {
    pub fn new(cues: Vec<Cue>) -> Self {
        Self { cues }
    }

    pub fn active_at(&self, ms: u64) -> Option<&Cue> {
        self.cues.iter().find(|c| ms >= c.start_ms && ms <= c.end_ms)
    }
}
`,
  },
  {
    path: "src/fx/glow.rs",
    lang: "rust",
    code: `pub fn pulse_intensity(bass: f32, phase: f32) -> f32 {
    let base = 0.45 + 0.25 * phase.sin();
    (base + bass * 0.55).clamp(0.0, 1.0)
}
`,
  },
  {
    path: "src/main.rs",
    lang: "rust",
    code: `mod fx;
mod lyrics;
mod scene;

use std::io::{stdout, Write};
use crossterm::{cursor, style::Print, terminal, QueueableCommand};
use fx::glow::pulse_intensity;
use scene::{build_tree, SnowField};

fn main() -> std::io::Result<()> {
    let mut out = stdout();
    out.queue(terminal::Clear(terminal::ClearType::All))?;
    let tree = build_tree(9);
    let mut snow = SnowField::new(48, 16, 24);

    for (idx, row) in tree.iter().enumerate() {
        let glow = pulse_intensity(0.65, idx as f32 * 0.4);
        let _ = glow;
        out.queue(cursor::MoveTo(4, idx as u16 + 1))?
            .queue(Print(&row.chars))?;
    }

    snow.step();
    out.flush()?;
    Ok(())
}
`,
  },
];

export const CARGO_BUILD_LINES: string[] = [
  "   Compiling libc v0.2.169",
  "   Compiling cfg-if v1.0.0",
  "   Compiling bitflags v2.8.0",
  "   Compiling getrandom v0.2.15",
  "   Compiling rand_core v0.6.4",
  "   Compiling rand_chacha v0.3.1",
  "   Compiling rand v0.8.5",
  "   Compiling parking_lot v0.12.3",
  "   Compiling crossterm v0.28.1",
  "   Compiling merry_rustmas v0.1.0 (/workspace/merry_rustmas)",
  "    Finished `release` profile [optimized] target(s) in 4.21s",
];

// Deterministic JS mirror of `src/scene/tree.rs::build_tree(height)`
// shortcut: uses deterministic modular hash matching the Rust ornament spacing rather than duplicating rand's ChaCha20 RNG; upgrade only if exact PRNG byte parity is ever asserted.
export const generateAsciiTree = (height: number): TreeRow[] => {
  const rows: TreeRow[] = [];
  const pad = Math.max(0, height - 1);

  rows.push({
    chars: `${" ".repeat(pad)}★`,
    ornaments: [{ col: pad, kind: "gold" }],
  });

  const kinds: OrnamentCell["kind"][] = ["gold", "rust", "accent", "error"];
  const glyphs = ["o", "*", "+"];

  for (let level = 0; level < height; level++) {
    const lead = height - 1 - level;
    const width = level * 2 + 1;
    let line = " ".repeat(lead);
    const ornaments: OrnamentCell[] = [];

    for (let i = 0; i < width; i++) {
      const col = lead + i;
      const hash = ((level * 31 + i * 17) % 11) / 11;
      if (level > 0 && (i + level) % 3 === 1 && hash < 0.55) {
        const glyph = glyphs[(i + level) % 3];
        ornaments.push({ col, kind: kinds[(level + i) % kinds.length] });
        line += glyph;
      } else {
        line += i % 2 === 0 ? "/" : "\\";
      }
    }
    rows.push({ chars: line, ornaments });
  }

  const trunkPad = " ".repeat(Math.max(0, height - 2));
  for (let t = 0; t < 2; t++) {
    rows.push({ chars: `${trunkPad}|||`, ornaments: [] });
  }

  return rows;
};
