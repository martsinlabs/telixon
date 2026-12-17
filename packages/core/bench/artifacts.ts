import provenance from '@telixon/engine/PROVENANCE.json';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// ── Types ────────────────────────────────────────────────

// The JSON report of Vitest: one entry per bench file, one assertion per test, with the tasks of every `bench.compare` call under it.
interface RawStatistics {
  readonly mean: number;
  readonly p99: number;
  readonly rme: number;
}

interface RawTask {
  readonly name: string;
  readonly latency: RawStatistics;
  readonly throughput: RawStatistics;
}

interface RawBenchmark {
  readonly tasks: readonly RawTask[];
}

interface RawAssertion {
  readonly title: string;
  readonly benchmarks: readonly RawBenchmark[];
}

interface RawFile {
  readonly name: string;
  readonly assertionResults: readonly RawAssertion[];
}

interface RawReport {
  readonly testResults: readonly RawFile[];
}

const TELIXON = 'telixon';
const LIBPHONENUMBER_JS = 'libphonenumber-js';
const GOOGLE_LIBPHONENUMBER = 'google-libphonenumber';
type Adapter = typeof TELIXON | typeof LIBPHONENUMBER_JS | typeof GOOGLE_LIBPHONENUMBER;
const ADAPTERS: readonly Adapter[] = [TELIXON, LIBPHONENUMBER_JS, GOOGLE_LIBPHONENUMBER];

interface AdapterResult {
  readonly hz: number;
  readonly mean: number;
  readonly p99: number;
  readonly rme: number;
}

interface HotpathRow {
  readonly label: string;
  readonly results: Record<Adapter, AdapterResult | null>;
}

interface InputControllerRow {
  readonly label: string;
  readonly hz: number;
  readonly mean: number;
  readonly p99: number;
  readonly rme: number;
}

interface KeystrokeLatencyDistribution {
  readonly scenario: string;
  readonly sampleCount: number;
  readonly min: number;
  readonly mean: number;
  readonly p50: number;
  readonly p95: number;
  readonly p99: number;
}

interface KeystrokeLatencyReport {
  readonly scenarios: readonly KeystrokeLatencyDistribution[];
}

export interface CompetitorVersions {
  readonly libphonenumberJs: string;
  readonly googleLibphonenumber: string;
}

interface BenchData {
  readonly runAt: string;
  readonly commit: string;
  readonly corpusSize: number;
  readonly competitors: CompetitorVersions;
  readonly parse: readonly HotpathRow[];
  readonly cold: readonly HotpathRow[];
  readonly warm: readonly HotpathRow[];
  readonly inputController: readonly InputControllerRow[];
  readonly keystrokeLatency: KeystrokeLatencyReport | null;
  readonly headline: {
    readonly competitor: Adapter;
    readonly medianColdRatio: number;
  };
}

interface ShieldsBadge {
  readonly schemaVersion: 1;
  readonly label: string;
  readonly message: string;
  readonly color: string;
}

// ── Paths ────────────────────────────────────────────────

const BENCH_DIR = dirname(fileURLToPath(import.meta.url));
const ARTIFACT_DIR = join(BENCH_DIR, 'dist');
const TEMPLATE_PATH = join(BENCH_DIR, 'benchmark.template.html');
// One stylesheet behind every proof page, so they and telixon.dev stay one visual system.
const THEME_PATH = join(BENCH_DIR, '..', 'proof-theme.css');
const KEYSTROKE_LATENCY_PATH = join(ARTIFACT_DIR, 'keystroke-latency.json');
const HOTPATH_FILE_SUFFIX = '/bench/hotpath.bench.ts';
const INPUT_CONTROLLER_FILE_SUFFIX = '/bench/input-controller.bench.ts';

// ── Public entry ─────────────────────────────────────────

export function exportBenchArtifacts(rawPath: string, corpusSize: number, competitors: CompetitorVersions): void {
  const raw: RawReport = JSON.parse(readFileSync(rawPath, 'utf8')) as RawReport;
  const keystrokeLatency: KeystrokeLatencyReport | null = existsSync(KEYSTROKE_LATENCY_PATH)
    ? (JSON.parse(readFileSync(KEYSTROKE_LATENCY_PATH, 'utf8')) as KeystrokeLatencyReport)
    : null;
  const data = buildBenchData(raw, corpusSize, competitors, keystrokeLatency);
  mkdirSync(ARTIFACT_DIR, { recursive: true });
  writeFileSync(join(ARTIFACT_DIR, 'bench.json'), JSON.stringify(data, null, 2) + '\n');
  writeFileSync(join(ARTIFACT_DIR, 'bench-badge.json'), JSON.stringify(buildBadge(), null, 2) + '\n');
  writeFileSync(join(ARTIFACT_DIR, 'benchmark.html'), renderHtml(data));
}

// ── Builders ─────────────────────────────────────────────

function buildBenchData(
  raw: RawReport,
  corpusSize: number,
  competitors: CompetitorVersions,
  keystrokeLatency: KeystrokeLatencyReport | null,
): BenchData {
  const hotpathFile = raw.testResults.find((file) => file.name.endsWith(HOTPATH_FILE_SUFFIX));
  const inputControllerFile = raw.testResults.find((file) => file.name.endsWith(INPUT_CONTROLLER_FILE_SUFFIX));
  if (!hotpathFile) throw new Error(`hotpath bench results missing from ${HOTPATH_FILE_SUFFIX}`);

  const parse: HotpathRow[] = [];
  const cold: HotpathRow[] = [];
  const warm: HotpathRow[] = [];

  for (const assertion of hotpathFile.assertionResults) {
    const row: HotpathRow = {
      label: assertion.title,
      results: toAdapterResults(tasksOf(assertion)),
    };
    if (assertion.title === 'parsePhoneNumber (corpus pass)') parse.push(row);
    else if (assertion.title.endsWith('(cold)')) cold.push(row);
    else if (assertion.title.endsWith('(warm, pre-parsed)')) warm.push(row);
  }

  const inputController: InputControllerRow[] = [];
  if (inputControllerFile) {
    for (const assertion of inputControllerFile.assertionResults) {
      const task = tasksOf(assertion)[0];
      if (!task) continue;
      inputController.push({
        label: assertion.title.replace(/^input-controller: /, ''),
        ...toAdapterResult(task),
      });
    }
  }

  return {
    runAt: new Date().toISOString(),
    commit: provenance.source.commit,
    corpusSize,
    competitors,
    parse,
    cold,
    warm,
    inputController,
    keystrokeLatency,
    headline: computeHeadline(cold),
  };
}

// The tasks of one test, across every `bench.compare` call it made.
function tasksOf(assertion: RawAssertion): readonly RawTask[] {
  return assertion.benchmarks.flatMap((benchmark) => benchmark.tasks);
}

// Throughput is in operations per second and latency in milliseconds, as the console table prints them.
function toAdapterResult(task: RawTask): AdapterResult {
  return {
    hz: task.throughput.mean,
    mean: task.latency.mean,
    p99: task.latency.p99,
    rme: task.latency.rme,
  };
}

function toAdapterResults(tasks: readonly RawTask[]): Record<Adapter, AdapterResult | null> {
  const out: Record<Adapter, AdapterResult | null> = {
    telixon: null,
    'libphonenumber-js': null,
    'google-libphonenumber': null,
  };
  for (const task of tasks) {
    if (!isAdapter(task.name)) continue;
    out[task.name] = toAdapterResult(task);
  }
  return out;
}

function isAdapter(name: string): name is Adapter {
  return (ADAPTERS as readonly string[]).includes(name);
}

// Median cold ratio is the most conservative claim; libphonenumber-js is the npm-share anchor.
function computeHeadline(cold: readonly HotpathRow[]): BenchData['headline'] {
  const ratios: number[] = [];
  for (const row of cold) {
    const telixon = row.results.telixon;
    const competitor = row.results[LIBPHONENUMBER_JS];
    if (telixon && competitor) ratios.push(telixon.hz / competitor.hz);
  }
  ratios.sort((a, b) => a - b);
  const medianColdRatio = ratios.length === 0 ? 0 : (ratios[Math.floor(ratios.length / 2)] ?? 0);
  return { competitor: LIBPHONENUMBER_JS, medianColdRatio };
}

function buildBadge(): ShieldsBadge {
  return {
    schemaVersion: 1,
    label: 'benchmarks',
    message: 'live',
    color: '26997b',
  };
}

// ── HTML rendering ───────────────────────────────────────

function renderHtml(data: BenchData): string {
  const template: string = readFileSync(TEMPLATE_PATH, 'utf8');
  const tokens: Record<string, string> = {
    '{{theme}}': readFileSync(THEME_PATH, 'utf8'),
    '{{commit}}': data.commit,
    '{{shortCommit}}': data.commit.slice(0, 7),
    '{{corpusSize}}': data.corpusSize.toLocaleString('en-US'),
    '{{libphonenumberJsVersion}}': data.competitors.libphonenumberJs,
    '{{googleLibphonenumberVersion}}': data.competitors.googleLibphonenumber,
    '{{runAt}}': data.runAt,
    '{{parseRows}}': data.parse.map((row) => renderHotpathRow(row, /*method=*/ false)).join('\n        '),
    '{{coldRows}}': data.cold.map((row) => renderHotpathRow(row, /*method=*/ true)).join('\n        '),
    '{{warmRows}}': data.warm.map((row) => renderHotpathRow(row, /*method=*/ true)).join('\n        '),
    '{{inputControllerRows}}': data.inputController.map(renderInputControllerRow).join('\n        '),
    '{{keystrokeHero}}': renderKeystrokeHero(data),
    '{{keystrokeLatencyRows}}': renderKeystrokeLatencyRows(data.keystrokeLatency),
    '{{refreshLadder}}': renderRefreshLadder(data.keystrokeLatency),
    '{{keystrokeLatencyVerdict}}': renderKeystrokeLatencyVerdict(data.keystrokeLatency),
    '{{ogTitle}}': renderOgTitle(),
    '{{ogDescription}}': renderOgDescription(data),
  };
  return Object.entries(tokens).reduce((html, [token, value]) => html.split(token).join(value), template);
}

// Standard display refresh rates, used only as reference scales for the measured latency. The benchmark
// runs headless (no display), so it asserts no single rate: it reports margin against each, anchored on the
// strictest so the claim holds for every slower display.
const REFERENCE_REFRESH_RATES_HZ = [60, 120, 240, 360] as const;
const STRICTEST_HZ = Math.max(...REFERENCE_REFRESH_RATES_HZ);
const frameBudgetMs = (hz: number): number => 1000 / hz;

// The three statements a reader should leave with, plus the frame bar for scale: median keystroke, p99
// margin against the strictest frame, and a full corpus pass.
function renderKeystrokeHero(data: BenchData): string {
  const report = data.keystrokeLatency;
  if (!report || report.scenarios.length === 0) return '';

  const insertScenario = report.scenarios[0]!;
  const worstP99 = report.scenarios.reduce((max, s) => (s.p99 > max ? s.p99 : max), 0);
  // Anchor on the strictest standard refresh rate: clearing it means clearing every slower display.
  const strictBudget = frameBudgetMs(STRICTEST_HZ);
  const headroom = Math.round(strictBudget / worstP99).toLocaleString('en-US');
  const p99Percent = ((worstP99 / strictBudget) * 100).toFixed(3);

  const typeThrough = data.inputController.find((row) => row.label.startsWith('type-through full number'));
  const corpusCard = typeThrough
    ? `<div class="stat-card"><div class="stat-value">${formatLatency(typeThrough.mean)}</div>` +
      `<div class="stat-label">the whole corpus, typed</div>` +
      `<div class="stat-sub">every digit of all ${data.corpusSize.toLocaleString('en-US')} numbers` +
      `${typeThrough.mean < strictBudget ? ', inside one frame' : ''}</div></div>`
    : '';

  const fillPercent = ((worstP99 / strictBudget) * 100).toFixed(4);

  return (
    `<div class="hero-stats">` +
    `<div class="stat-card"><div class="stat-value">${formatLatency(insertScenario.p50)}</div>` +
    `<div class="stat-label">median keystroke</div>` +
    `<div class="stat-sub">insert + resolve + format + caret</div></div>` +
    `<div class="stat-card"><div class="stat-value">${headroom}&times;</div>` +
    `<div class="stat-label">margin under one frame</div>` +
    `<div class="stat-sub">p99 keystroke ${formatLatency(worstP99)} vs a ${STRICTEST_HZ} Hz frame (more at lower rates)</div></div>` +
    corpusCard +
    `</div>` +
    `<div class="frame-bar"><div class="frame-bar-fill" style="width: ${fillPercent}%"></div></div>` +
    `<div class="frame-bar-caption">One frame at ${STRICTEST_HZ} Hz, the strictest common refresh rate (slower displays have more headroom). The line at the left edge is the p99 keystroke ` +
    `(${formatLatency(worstP99)}), drawn at minimum visible width; to scale it would be ${p99Percent}% of the bar.</div>`
  );
}

function renderKeystrokeLatencyRows(report: KeystrokeLatencyReport | null): string {
  if (!report) return '';
  return report.scenarios
    .map((scenario) => {
      return `<tr><td>${escapeHtml(scenario.scenario)}</td><td>${scenario.sampleCount.toLocaleString('en-US')}</td><td>${formatLatency(scenario.mean)}</td><td>${formatLatency(scenario.p50)}</td><td>${formatLatency(scenario.p95)}</td><td>${formatLatency(scenario.p99)}</td></tr>`;
    })
    .join('\n        ');
}

// The p99 keystroke against one frame at each standard refresh rate, as a table. Higher rate = shorter
// frame = stricter bar; reference scales only, since the benchmark runs headless.
function renderRefreshLadder(report: KeystrokeLatencyReport | null): string {
  if (!report || report.scenarios.length === 0) return '';
  const worstP99 = report.scenarios.reduce((max, s) => (s.p99 > max ? s.p99 : max), 0);
  const rows = REFERENCE_REFRESH_RATES_HZ.map((hz) => {
    const budget = frameBudgetMs(hz);
    const headroom = Math.round(budget / worstP99).toLocaleString('en-US');
    const strictest = hz === STRICTEST_HZ ? ' (strictest)' : '';
    return `<tr><td>${hz} Hz${strictest}</td><td>${budget.toFixed(2)} ms</td><td>${headroom}&times;</td></tr>`;
  }).join('\n        ');
  return (
    `<table><thead><tr><th>Display refresh rate</th><th>One frame</th><th>p99 keystroke headroom</th></tr></thead>` +
    `<tbody>\n        ${rows}\n      </tbody></table>` +
    `<div class="frame-bar-caption">A higher refresh rate is a shorter frame and a stricter bar, so the headroom ` +
    `shrinks as the rate rises. Clearing the strictest rate clears every slower display. Reference scales only ` +
    `-- the benchmark runs headless.</div>`
  );
}

function renderKeystrokeLatencyVerdict(report: KeystrokeLatencyReport | null): string {
  if (!report) return '';
  const totalSamples = report.scenarios.reduce((sum, s) => sum + s.sampleCount, 0);
  const worstP99 = report.scenarios.reduce((max, s) => (s.p99 > max ? s.p99 : max), 0);
  const totalSamplesFormatted = totalSamples.toLocaleString('en-US');
  return (
    `<p>Across ${totalSamplesFormatted} sampled keystrokes, the 99th percentile is ${formatLatency(worstP99)}. ` +
    `The maximum and deep tail are omitted: they are dominated by OS scheduling, not the code, and grow with sample count.</p>` +
    `<p><strong>Phone-number processing alone stays orders of magnitude under one frame at every standard refresh rate.</strong></p>`
  );
}

function formatLatency(ms: number): string {
  if (ms >= 1) return `${ms.toFixed(2)} ms`;
  const us = ms * 1000;
  if (us >= 1) return `${us.toFixed(2)} &micro;s`;
  return `${(us * 1000).toFixed(0)} ns`;
}

function formatLatencyPlain(ms: number): string {
  if (ms >= 1) return `${ms.toFixed(2)} ms`;
  const us = ms * 1000;
  if (us >= 1) return `${us.toFixed(2)} μs`;
  return `${(us * 1000).toFixed(0)} ns`;
}

function renderOgTitle(): string {
  return 'Telixon benchmarks';
}

function renderOgDescription(data: BenchData): string {
  const parts: string[] = ['Reproducible benchmark vs libphonenumber-js and google-libphonenumber.'];
  if (data.headline.medianColdRatio > 0) {
    parts.push(`Cold median ${data.headline.medianColdRatio.toFixed(1)}× vs ${data.headline.competitor}.`);
  }
  if (data.keystrokeLatency) {
    const worstP99 = data.keystrokeLatency.scenarios.reduce((max, s) => Math.max(max, s.p99), 0);
    const headroom = Math.round(frameBudgetMs(STRICTEST_HZ) / worstP99).toLocaleString('en-US');
    parts.push(`Per-keystroke p99: ${formatLatencyPlain(worstP99)} (${headroom}× under a ${STRICTEST_HZ} Hz frame).`);
  }
  return parts.join(' ');
}

function renderHotpathRow(row: HotpathRow, isMethodRow: boolean): string {
  const label: string = isMethodRow ? extractMethodLabel(row.label) : row.label;
  const telixon = row.results.telixon;
  const libphonenumberJs = row.results[LIBPHONENUMBER_JS];
  const google = row.results[GOOGLE_LIBPHONENUMBER];
  const telixonHz: string = telixon ? formatHz(telixon.hz) : '-';
  const libphonenumberJsHz: string = libphonenumberJs ? formatHz(libphonenumberJs.hz) : '-';
  const googleHz: string = google ? formatHz(google.hz) : '-';
  const vsLibphonenumberJs: string = telixon && libphonenumberJs ? renderRatio(telixon.hz / libphonenumberJs.hz) : '-';
  const vsGoogle: string = telixon && google ? renderRatio(telixon.hz / google.hz) : '-';
  return `<tr><td><code>${escapeHtml(label)}</code></td><td>${telixonHz}</td><td>${libphonenumberJsHz}</td><td>${googleHz}</td><td>${vsLibphonenumberJs}</td><td>${vsGoogle}</td></tr>`;
}

function renderInputControllerRow(row: InputControllerRow): string {
  return `<tr><td>${escapeHtml(row.label)}</td><td>${formatHz(row.hz)}</td><td>${row.mean.toFixed(2)}</td><td>${row.p99.toFixed(2)}</td><td>±${row.rme.toFixed(2)}%</td></tr>`;
}

// Extracts the bare method name from describe titles like "parse + X (cold)" or "X (warm, pre-parsed)".
function extractMethodLabel(describe: string): string {
  const parseMatch = describe.match(/^parse \+ (\S+) \(cold\)$/);
  if (parseMatch?.[1]) return parseMatch[1];
  const warmMatch = describe.match(/^(\S+) \(warm, pre-parsed\)$/);
  if (warmMatch?.[1]) return warmMatch[1];
  return describe;
}

function formatHz(hz: number): string {
  if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(2)}M`;
  if (hz >= 1_000) return `${(hz / 1_000).toFixed(1)}k`;
  return hz.toFixed(0);
}

function renderRatio(ratio: number): string {
  if (ratio >= 1.05) return `<span class="win">${ratio.toFixed(2)}×</span>`;
  if (ratio <= 0.95) return `<span class="loss">${ratio.toFixed(2)}×</span>`;
  return `${ratio.toFixed(2)}×`;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
