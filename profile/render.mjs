import fs from 'node:fs/promises';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';

const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));

let ghData;
try {
  ghData = JSON.parse(await fs.readFile('profile/data/github.json', 'utf8'));
} catch {
  const weeks = [];
  const now = new Date();
  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(now);
      date.setDate(now.getDate() - (51 - w) * 7 - (6 - d));
      const isStreak = w >= 22 && w <= 26;
      const count = isStreak ? 5 : ((w * 7 + d) * 13) % 6;
      const level =
        count === 0
          ? 'NONE'
          : count === 1
          ? 'FIRST_QUARTILE'
          : count <= 3
          ? 'SECOND_QUARTILE'
          : count === 4
          ? 'THIRD_QUARTILE'
          : 'FOURTH_QUARTILE';
      contributionDays.push({
        date: date.toISOString().slice(0, 10),
        contributionCount: count,
        contributionLevel: level
      });
    }
    weeks.push({ contributionDays });
  }

  ghData = {
    isSample: true,
    stats: { commits: 428, prs: 34, issues: 19, stars: 62, repos: 18 },
    languages: [
      { name: 'Python', color: '#3572A5', percent: 38 },
      { name: 'TypeScript', color: '#3178c6', percent: 29 },
      { name: 'JavaScript', color: '#f1e05a', percent: 21 },
      { name: 'HTML/CSS', color: '#e34c26', percent: 12 }
    ],
    calendar: {
      total: 842,
      weeks,
      longestStreak: { count: 35, start: '2026-06-01', end: '2026-07-05' },
      currentStreak: { count: 12, start: '2026-12-05', end: '2026-12-16' }
    }
  };
}

const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000']
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getIconPath(name) {
  const slug =
    'si' +
    name
      .toLowerCase()
      .replace(/\./g, 'dot')
      .replace(/\+/g, 'plus')
      .replace(/[^a-z0-9]/g, '');
  const key = Object.keys(simpleIcons).find((k) => k.toLowerCase() === slug);
  if (key && simpleIcons[key]) return simpleIcons[key].path;
  return 'M4 4h16v16H4V4zm3 4l4 4-4 4m5 0h5';
}

async function getAvatarGrid() {
  try {
    const { data } = await sharp('profile/avatar.jpg')
      .resize(40, 40, { fit: 'cover', position: 'attention' })
      .grayscale()
      .normalize()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const grid = [];
    for (let y = 0; y < 40; y++) {
      const row = [];
      for (let x = 0; x < 40; x++) {
        const val = data[y * 40 + x];
        if (val > 215) row.push(0);
        else if (val > 170) row.push(1);
        else if (val > 125) row.push(2);
        else if (val > 75) row.push(3);
        else row.push(4);
      }
      grid.push(row);
    }
    return grid;
  } catch {
    const grid = [];
    for (let y = 0; y < 40; y++) {
      const row = [];
      for (let x = 0; x < 40; x++) {
        const dx = (x - 19.5) / 11;
        const dy = (y - 16) / 13;
        const inHead = dx * dx + dy * dy <= 1;
        const inShoulders = y > 28 && Math.abs(x - 19.5) < (y - 22) * 1.15;
        const isEye = (y === 14 || y === 15) && (x === 15 || x === 16 || x === 23 || x === 24);
        const isSmile = y === 21 && x >= 17 && x <= 22;
        if (isEye || isSmile) row.push(4);
        else if (inHead || inShoulders) row.push(((x + y) % 2) + 2);
        else row.push(0);
      }
      grid.push(row);
    }
    return grid;
  }
}

const avatarGrid = await getAvatarGrid();

function baseStyles(t, extraCss = '') {
  return `
  <style>
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .sq {
      opacity: 1;
      transform-box: fill-box;
      transform-origin: center;
      animation: sqLoop 12s infinite ease-in-out;
      animation-delay: var(--d, 0s);
    }
    @keyframes sqLoop {
      0%, 62% { opacity: 1; transform: scale(1); }
      70%, 76% { opacity: 0.08; transform: scale(0.35); }
      84%, 100% { opacity: 1; transform: scale(1); }
    }
    @media (prefers-reduced-motion: reduce) {
      .sq, .anim { animation: none !important; opacity: 1 !important; transform: none !important; }
    }
    ${extraCss}
  </style>`;
}

function sampleBadge(t, x, y) {
  if (!ghData.isSample) return '';
  return `<g transform="translate(${x}, ${y})">
    <rect width="92" height="20" rx="4" fill="${t.squares[1]}" />
    <text x="46" y="14" font-size="10" font-weight="600" fill="${t.text}" text-anchor="middle">Sample data</text>
  </g>`;
}

function wrapSvg(w, h, t, styles, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
  ${styles}
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="16" fill="${t.bg}" stroke="${t.border}" stroke-width="2" />
  ${body}
</svg>`;
}

function renderHeader(mode) {
  const t = config.theme[mode];
  const cells = [];

  const startX = 28;
  const startY = 20;
  const step = 9.5;
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const level = avatarGrid[y][x];
      const color = t.squares[level];
      const delay = ((x + y) * 0.015).toFixed(3);
      cells.push(
        `<rect class="sq" style="--d:${delay}s" x="${(startX + x * step).toFixed(1)}" y="${(
          startY +
          y * step
        ).toFixed(1)}" width="8" height="8" rx="2" fill="${color}" />`
      );
    }
  }

  const name = config.displayName.toUpperCase().slice(0, 8);
  const cols = 49;
  const rows = 9;
  const nameGrid = Array.from({ length: rows }, () => Array(cols).fill(false));

  const totalNameWidth = name.length * 6 - 1;
  const offsetCol = Math.max(1, Math.floor((cols - totalNameWidth) / 2));

  for (let i = 0; i < name.length; i++) {
    const glyph = FONT_5X7[name[i]] || FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          const targetCol = offsetCol + i * 6 + c;
          if (targetCol < cols) nameGrid[r + 1][targetCol] = true;
        }
      }
    }
  }

  const gridX = 445;
  const gridY = 48;
  const gStep = 16;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const active = nameGrid[r][c];
      const bgLevel = ((r * 7 + c * 3) % 2) + 1;
      const delay = (c * 0.025 + r * 0.01).toFixed(3);
      if (active) {
        cells.push(
          `<rect class="sq name-sq" style="--d:${delay}s" x="${gridX + c * gStep}" y="${
            gridY + r * gStep
          }" width="13" height="13" rx="3" fill="${t.squares[4]}" />`
        );
      } else {
        cells.push(
          `<rect class="sq" style="--d:${delay}s" x="${gridX + c * gStep}" y="${
            gridY + r * gStep
          }" width="13" height="13" rx="3" fill="${t.squares[bgLevel]}" opacity="0.45" />`
        );
      }
    }
  }

  const body = `
    ${cells.join('\n    ')}
    <text x="448" y="255" font-size="30" font-weight="700" fill="${t.text}">${esc(config.role)}</text>
    <text x="448" y="298" font-size="20" font-weight="500" fill="${t.subtext}">@${esc(
    config.username
  )}  •  ${esc(config.location)}</text>
    <g transform="translate(448, 336)">
      <rect width="12" height="12" rx="3" fill="${t.squares[1]}" />
      <rect x="18" width="12" height="12" rx="3" fill="${t.squares[2]}" />
      <rect x="36" width="12" height="12" rx="3" fill="${t.squares[3]}" />
      <rect x="54" width="12" height="12" rx="3" fill="${t.squares[4]}" />
      <text x="80" y="11" font-size="14" fill="${t.subtext}">Automated Square Profile System</text>
    </g>
  `;

  return wrapSvg(1280, 420, t, baseStyles(t), body);
}

function renderAbout(mode) {
  const t = config.theme[mode];
  const commits = config.about.slice(0, 4);
  const items = commits.map((c, idx) => {
    const y = 85 + idx * 52;
    const delay = (idx * 0.18).toFixed(2);
    const isHead = idx === 0;
    return `
      <g class="sq" style="--d:${delay}s">
        <circle cx="54" cy="${y - 5}" r="7" fill="${isHead ? t.squares[4] : t.squares[3]}" />
        <text x="80" y="${y}" font-size="16" font-weight="700" fill="${t.squares[4]}">${esc(
      c.hash
    )}</text>
        <text x="168" y="${y}" font-size="16" font-weight="500" fill="${t.text}">${esc(
      c.message
    )}</text>
        <text x="1235" y="${y}" font-size="14" fill="${t.subtext}" text-anchor="end">${esc(
      c.date
    )}</text>
      </g>`;
  });

  const body = `
    <text x="36" y="42" font-size="18" font-weight="700" fill="${t.subtext}">$ git log --graph --oneline</text>
    <line x1="54" y1="80" x2="54" y2="236" stroke="${t.squares[2]}" stroke-width="3" stroke-dasharray="4 4" />
    ${items.join('\n')}
  `;
  return wrapSvg(1280, 280, t, baseStyles(t), body);
}

function renderStack(mode) {
  const t = config.theme[mode];
  const tools = config.stack.slice(0, 16);
  const tiles = tools.map((tool, idx) => {
    const col = idx % 8;
    const row = Math.floor(idx / 8);
    const x = 36 + col * 153;
    const y = 66 + row * 112;
    const delay = (idx * 0.05).toFixed(2);
    const dPath = getIconPath(tool);
    return `
      <g class="sq" style="--d:${delay}s" transform="translate(${x}, ${y})">
        <rect width="138" height="96" rx="12" fill="${t.squares[0]}" stroke="${t.border}" stroke-width="1.5" />
        <g transform="translate(55, 18) scale(1.15)">
          <path d="${dPath}" fill="${t.squares[4]}" />
        </g>
        <text x="69" y="76" font-size="13" font-weight="600" fill="${t.text}" text-anchor="middle">${esc(
      tool
    )}</text>
      </g>`;
  });

  const body = `
    <text x="36" y="42" font-size="18" font-weight="700" fill="${t.subtext}">TECH STACK &amp; TOOLS</text>
    ${tiles.join('\n')}
  `;
  return wrapSvg(1280, 310, t, baseStyles(t), body);
}

function renderStats(mode) {
  const t = config.theme[mode];
  const s = ghData.stats;
  const metrics = [
    { label: 'Commits', val: s.commits },
    { label: 'PRs', val: s.prs },
    { label: 'Issues', val: s.issues },
    { label: 'Stars', val: s.stars },
    { label: 'Repos', val: s.repos }
  ];

  const towers = metrics.map((m, idx) => {
    const colX = 56 + idx * 112;
    const blocks = Math.max(1, Math.min(10, Math.round(Math.log10(m.val + 1) * 3.6)));
    const rects = [];
    for (let b = 0; b < blocks; b++) {
      const by = 265 - b * 19;
      const shade = Math.min(4, Math.floor((b / 10) * 4) + 1);
      const delay = (idx * 0.1 + b * 0.04).toFixed(2);
      rects.push(
        `<rect class="sq" style="--d:${delay}s" x="${colX}" y="${by}" width="64" height="15" rx="4" fill="${t.squares[shade]}" />`
      );
    }
    const topY = 265 - blocks * 19 - 8;
    return `
      ${rects.join('\n')}
      <text x="${colX + 32}" y="${topY}" font-size="16" font-weight="700" fill="${
      t.text
    }" text-anchor="middle">${m.val}</text>
      <text x="${colX + 32}" y="306" font-size="13" font-weight="600" fill="${
      t.subtext
    }" text-anchor="middle">${m.label}</text>
    `;
  });

  const body = `
    <text x="32" y="40" font-size="18" font-weight="700" fill="${t.subtext}">GITHUB METRICS</text>
    ${sampleBadge(t, 510, 24)}
    ${towers.join('\n')}
  `;
  return wrapSvg(630, 340, t, baseStyles(t), body);
}

function renderLanguages(mode) {
  const t = config.theme[mode];
  const langs = ghData.languages;
  const cells = [];

  const palette = [t.squares[4], t.squares[3], t.squares[2], t.squares[1]];
  const squareColors = [];
  langs.forEach((l, i) => {
    const fill = palette[i % palette.length];
    for (let k = 0; k < l.percent && squareColors.length < 100; k++) {
      squareColors.push(fill);
    }
  });
  while (squareColors.length < 100) squareColors.push(t.squares[0]);

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      const delay = (idx * 0.012).toFixed(3);
      cells.push(
        `<rect class="sq" style="--d:${delay}s" x="${36 + c * 24}" y="${72 + r * 24}" width="20" height="20" rx="4" fill="${
          squareColors[idx]
        }" />`
      );
    }
  }

  const legend = langs.map((l, i) => {
    const ly = 96 + i * 48;
    const fill = palette[i % palette.length];
    return `
      <g transform="translate(310, ${ly})">
        <rect width="16" height="16" rx="4" fill="${fill}" />
        <text x="26" y="13" font-size="15" font-weight="700" fill="${t.text}">${esc(l.name)}</text>
        <text x="285" y="13" font-size="15" font-weight="600" fill="${t.subtext}" text-anchor="end">${
      l.percent
    }%</text>
      </g>`;
  });

  const body = `
    <text x="32" y="40" font-size="18" font-weight="700" fill="${t.subtext}">LANGUAGES (1 SQ = 1%)</text>
    ${sampleBadge(t, 510, 24)}
    ${cells.join('\n')}
    ${legend.join('\n')}
  `;
  return wrapSvg(630, 340, t, baseStyles(t), body);
}

function renderStreak(mode) {
  const t = config.theme[mode];
  const cal = ghData.calendar;
  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4
  };

  const squares = [];
  cal.weeks.slice(-52).forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      const inLongest =
        cal.longestStreak.start &&
        d.date >= cal.longestStreak.start &&
        d.date <= cal.longestStreak.end;
      const lvl = inLongest ? 4 : levelMap[d.contributionLevel] ?? 0;
      const delay = inLongest ? (0.8 + wi * 0.025).toFixed(3) : (wi * 0.012).toFixed(3);
      squares.push(
        `<rect class="sq" style="--d:${delay}s" x="${36 + wi * 16.5}" y="${74 + di * 20}" width="13" height="15" rx="3" fill="${
          t.squares[lvl]
        }" />`
      );
    });
  });

  const body = `
    <text x="36" y="42" font-size="18" font-weight="700" fill="${t.subtext}">CONTRIBUTION YEAR &amp; LONGEST STREAK</text>
    ${sampleBadge(t, 800, 26)}
    ${squares.join('\n')}
    <line x1="920" y1="54" x2="920" y2="220" stroke="${t.border}" stroke-width="2" />
    <g transform="translate(950, 74)">
      <text y="16" font-size="13" font-weight="600" fill="${t.subtext}">TOTAL CONTRIBUTIONS</text>
      <text y="46" font-size="28" font-weight="700" fill="${t.text}">${cal.total}</text>

      <text y="82" font-size="13" font-weight="600" fill="${t.subtext}">LONGEST STREAK</text>
      <text y="112" font-size="26" font-weight="700" fill="${t.squares[4]}">${
    cal.longestStreak.count
  } days</text>
      <text y="132" font-size="12" fill="${t.subtext}">${cal.longestStreak.start} → ${
    cal.longestStreak.end
  }</text>
    </g>
  `;
  return wrapSvg(1280, 250, t, baseStyles(t), body);
}

function renderProject(project, idx, mode) {
  const t = config.theme[mode];
  const tags = project.tags
    .map(
      (tag, ti) => `
    <g transform="translate(${32 + ti * 112}, 154)">
      <rect width="102" height="26" rx="6" fill="${t.squares[1]}" />
      <text x="51" y="17" font-size="12" font-weight="600" fill="${t.text}" text-anchor="middle">${esc(
        tag
      )}</text>
    </g>`
    )
    .join('');

  const words = project.description.split(' ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 56) line1 = (line1 + ' ' + w).trim();
    else line2 = (line2 + ' ' + w).trim();
  }

  const body = `
    <rect class="sq" style="--d:${(idx * 0.1).toFixed(
      2
    )}s" x="32" y="32" width="14" height="14" rx="3" fill="${t.squares[4]}" />
    <text x="56" y="45" font-size="20" font-weight="700" fill="${t.text}">${esc(
    project.name
  )}</text>
    <circle cx="515" cy="39" r="6" fill="${project.langColor}" />
    <text x="528" y="44" font-size="13" font-weight="600" fill="${t.subtext}">${esc(
    project.language
  )}</text>
    <text x="32" y="86" font-size="15" fill="${t.subtext}">${esc(line1)}</text>
    <text x="32" y="110" font-size="15" fill="${t.subtext}">${esc(line2)}</text>
    ${tags}
  `;
  return wrapSvg(630, 210, t, baseStyles(t), body);
}

function renderLink(link, idx, mode) {
  const t = config.theme[mode];
  const dPath = getIconPath(link.icon);
  const body = `
    <g class="sq" style="--d:${(idx * 0.08).toFixed(2)}s">
      <rect x="20" y="20" width="44" height="44" rx="10" fill="${t.squares[1]}" />
      <g transform="translate(30, 30)">
        <path d="${dPath}" fill="${t.squares[4]}" />
      </g>
      <text x="80" y="39" font-size="16" font-weight="700" fill="${t.text}">${esc(
    link.label
  )}</text>
      <text x="80" y="59" font-size="13" fill="${t.subtext}">${esc(link.handle)}</text>
    </g>
  `;
  return wrapSvg(300, 84, t, baseStyles(t), body);
}

function renderFooter(mode) {
  const t = config.theme[mode];
  const bars = [];
  for (let i = 0; i < 24; i++) {
    const shade = i < 6 ? 1 : i < 12 ? 2 : i < 18 ? 3 : 4;
    const delay = (i * 0.04).toFixed(2);
    bars.push(
      `<rect class="sq" style="--d:${delay}s" x="${340 + i * 24}" y="44" width="18" height="22" rx="4" fill="${
        t.squares[shade]
      }" />`
    );
  }

  const body = `
    <text x="36" y="61" font-size="18" font-weight="700" fill="${t.text}">$ git push origin main</text>
    ${bars.join('\n')}
    <text x="1244" y="61" font-size="17" font-weight="700" fill="${
      t.squares[4]
    }" text-anchor="end">Everything up-to-date ✓</text>
  `;
  return wrapSvg(1280, 110, t, baseStyles(t), body);
}

await fs.mkdir('profile/cards', { recursive: true });

for (const mode of ['light', 'dark']) {
  await fs.writeFile(`profile/cards/header-${mode}.svg`, renderHeader(mode));
  await fs.writeFile(`profile/cards/about-${mode}.svg`, renderAbout(mode));
  await fs.writeFile(`profile/cards/stack-${mode}.svg`, renderStack(mode));
  await fs.writeFile(`profile/cards/stats-${mode}.svg`, renderStats(mode));
  await fs.writeFile(`profile/cards/languages-${mode}.svg`, renderLanguages(mode));
  await fs.writeFile(`profile/cards/streak-${mode}.svg`, renderStreak(mode));
  await fs.writeFile(`profile/cards/footer-${mode}.svg`, renderFooter(mode));

  for (let i = 0; i < 4; i++) {
    await fs.writeFile(
      `profile/cards/project-${i}-${mode}.svg`,
      renderProject(config.projects[i], i, mode)
    );
    await fs.writeFile(
      `profile/cards/link-${i}-${mode}.svg`,
      renderLink(config.links[i], i, mode)
    );
  }
}

function pic(name, alt, width = '100%') {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="./profile/cards/${name}-dark.svg" width="${width}">
</picture>`;
}

const readme = `<div align="center">

${pic('header', `${config.displayName} animated square header`)}

${pic('about', 'Git log timeline')}

${pic('stack', 'Tech stack tiles')}

<p>
  ${pic('stats', 'GitHub stats towers', '49%')}
  ${pic('languages', 'Language breakdown grid', '49%')}
</p>

${pic('streak', 'Contribution calendar and longest streak')}

<p>
  <a href="${config.projects[0].url}">${pic('project-0', config.projects[0].name, '49%')}</a>
  <a href="${config.projects[1].url}">${pic('project-1', config.projects[1].name, '49%')}</a>
</p>
<p>
  <a href="${config.projects[2].url}">${pic('project-2', config.projects[2].name, '49%')}</a>
  <a href="${config.projects[3].url}">${pic('project-3', config.projects[3].name, '49%')}</a>
</p>

<p>
  <a href="${config.links[0].url}">${pic('link-0', config.links[0].label, '24%')}</a>
  <a href="${config.links[1].url}">${pic('link-1', config.links[1].label, '24%')}</a>
  <a href="${config.links[2].url}">${pic('link-2', config.links[2].label, '24%')}</a>
  <a href="${config.links[3].url}">${pic('link-3', config.links[3].label, '24%')}</a>
</p>

${pic('footer', 'Git push progress bar')}

</div>
`;

await fs.writeFile('README.md', readme);
console.log('Rendered all Light & Dark SVG cards and updated README.md!');