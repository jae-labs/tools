Warning: truncated output (original token count: 109233)
Total output lines: 9751

import { mountSnakeTool } from './tools/snake.ts';
import './styles/main.css';
import L from 'leaflet';
import {
  Activity,
  ArrowDownAZ,
  ArrowLeftRight,
  Binary,
  BookOpen,
  Braces,
  Calculator,
  CalendarClock,
  CalendarDays,
  Check,
  ArrowLeft,
  Clock,
  CodeXml,
  Copy,
  Crop,
  EthernetPort,
  Euro,
  FileSearch,
  FileText,
  Fingerprint,
  Gauge,
  Globe,
  Hash,
  KeyRound,
  Lightbulb,
  Link2,
  Lock,
  MailCheck,
  Network,
  Palette,
  Pipette,
  Play,
  Radar,
  RefreshCw,
  Regex,
  Route,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Sprout,
  Square,
  Terminal,
  Timer,
  Trash2,
  Type,
  Webhook,
  X,
  createElement,
} from 'lucide';
import type { GeoInfo } from '../server/geo.ts';
import type { ClientIpInfo } from '../server/ip.ts';
import type { DnsLookupResult, ReverseLookupResult } from '../server/tools/dns.ts';
import type {
  PingResult,
  PingSample,
  SingleTracerouteHopResult,
  TracerouteHop,
} from '../server/tools/ping.ts';
import type { PortCheckResult, ProxyCheckResult } from '../server/tools/port.ts';
import type { SpfTestResult, SpfVerdict } from '../server/tools/spf.ts';
import type { WebhookChannelConfig, WebhookEvent } from '../server/tools/webhook.ts';
import type { WhoisResult } from '../server/tools/whois.ts';
import {
  buildAsciiArt,
  type AsciiCommentPrefix,
  type AsciiFrame,
  type AsciiStyle,
} from '../shared/ascii.ts';
import { parseCronExpression } from '../shared/cron.ts';
import {
  REGEX_QUICK_REFERENCE,
  evaluateRegex,
  generateRegexCode,
  runRegexUnitTests,
  type RegexCodeLanguage,
  type RegexMatchEntry,
  type RegexUnitTestCase,
} from '../shared/regex.ts';
import {
  decodeBase64Utf8,
  decodeUrlValue,
  encodeBase64Utf8,
  encodeUrlValue,
  inspectUrlQuery,
  type UrlEncodeMode,
} from '../shared/encoders.ts';
import {
  breakdownSeconds,
  convertDateStringToEpoch,
  convertEpochToDate,
  convertHumanPartsToEpoch,
  formatRelativeTime,
  type EpochConversionResult,
  type EpochPrecision,
} from '../shared/epoch.ts';
import { scoreFuzzyCandidate } from '../shared/fuzzy.ts';
import {
  DEFAULT_CONTRACTOR_INPUTS,
  DEFAULT_TAX_INPUTS,
  calculateContractComparison,
  calculateIrishTax2026,
  type ContractorInputs,
  type FilingStatus,
  type TaxInputs,
} from '../shared/irishtax.ts';
import { sortJsonString } from '../shared/jsonsort.ts';
import {
  analyzeJsonTree,
  formatJsonPath,
  searchJsonTree,
  type JsonPathSegment,
} from '../shared/jsontree.ts';
import { convertIpv4ToIpv6 } from '../shared/ipv4to6.ts';
import { renderPropagationResults } from './tools/propagation-results.ts';
import { mountApiExplorerTool } from './tools/api-explorer.ts';
import { convertXmlToJson } from '../shared/xml2json.ts';
import {
  COUNTRY_CONFIGS,
  calculateWorkdaysDiff,
  calculateWorkdaysOffset,
  formatIsoDateUtc,
  getCountryConfig,
  type CountryCode,
} from '../shared/workdays.ts';
import {
  buildHarmonyPalette,
  checkContrast,
  formatColorOutputs,
  hsvToRgb,
  parseColor,
  rgbToHsv,
  rgbaToHex,
  type RgbaColor,
} from '../shared/color.ts';
import {
  BCRYPT_ROUNDS_DEFAULT,
  BCRYPT_ROUNDS_MAX,
  BCRYPT_ROUNDS_MIN,
  computeAllHashes,
  computeBcryptHash,
  isBcryptHash,
  matchExpectedHash,
  parseBcryptRounds,
  verifyBcryptHash,
  type BcryptResult,
  type HashAllResult,
  type HashEncoding,
} from '../shared/hash.ts';
import {
  DEFAULT_MEMORABLE_OPTIONS,
  DEFAULT_PIN_OPTIONS,
  DEFAULT_RANDOM_OPTIONS,
  MEMORABLE_WORDS_MAX,
  MEMORABLE_WORDS_MIN,
  PIN_LENGTH_MAX,
  PIN_LENGTH_MIN,
  RANDOM_LENGTH_MAX,
  RANDOM_LENGTH_MIN,
  generatePassword,
  type MemorablePasswordOptions,
  type MemorableSeparator,
  type PasswordResult,
  type PasswordType,
  type PinPasswordOptions,
  type RandomPasswordOptions,
} from '../shared/password.ts';
import {
  MAX_PORTS_PER_SCAN,
  PORT_PRESET_SETS,
  formatPortExpression,
  parsePortExpression,
} from '../shared/ports.ts';
import { resolveRegionNodes, type PrismaRegion } from '../shared/regions.ts';
import {
  SLA_PRESET_TIERS,
  calculateReverseSla,
  calculateSlaBreakdown,
  compareSlas,
  parseDurationString,
  type SlaPeriodId,
} from '../shared/sla.ts';
import {
  DEFAULT_SOIL_INPUTS,
  SOIL_MATERIALS,
  calculateSoilVolume,
  type SoilInputs,
  type SoilLengthUnit,
  type SoilMaterialId,
  type SoilShape,
} from '../shared/soil.ts';
import { calculateSubnet, type SubnetResult } from '../shared/subnet.ts';
import {
  BANDWIDTH_UNITS,
  DATA_UNITS,
  convertUnits,
  estimateTransferSeconds,
  formatDuration,
} from '../shared/units.ts';
import { renderThroughputChart, type ChartSample } from './lib/chart.ts';
import { resolveDualStack } from './lib/probe.ts';
import {
  formatBytes,
  formatDuration as formatSpeedDuration,
  formatMbpsNumber,
  formatMbpsTriple,
  formatMsTriple,
} from './lib/speed-format.ts';
import { SpeedTopology3D } from './scene/SpeedTopology3D.ts';
import {
  SpeedTestController,
  type NodeMetrics,
  type SpeedTargetNode,
  type SpeedTestReport,
  type SpeedTestSnapshot,
  type TestSequenceMode,
} from './speedtest/engine.ts';
import {
  mountChmodTool,
  mountDataConvertTool,
  mountDiffTool,
  mountHtmlHexTool,
  mountMarkdownTool,
  mountUuidTool,
} from './tools/dev-tools.ts';
import { mountPaintTool } from './tools/calc-tools.ts';
import { mountImageTool } from './tools/image-tools.ts';
import { mountMacTool } from './tools/network-tools.ts';
import {
  mountDmarcDkimTool,
  mountHeadersTool,
  mountJwtTool,
  mountSmtpTool,
  mountTlsTool,
} from './tools/security-tools.ts';
import { apiGet, copyText, escapeHtml, mountTabbedTool, showError } from './tools/ui-helpers.ts';

type ToolId =
  | 'myip'
  | 'ping'
  | 'traceroute'
  | 'dns'
  | 'propagation'
  | 'whois'
  | 'port'
  | 'mac'
  | 'proxy'
  | 'rbl'
  | 'spf'
  | 'tls'
  | 'headers'
  | 'jwt'
  | 'bandwidth'
  | 'subnet'
  | 'sla'
  | 'epoch'
  | 'days'
  | 'jsonsort'
  | 'base64'
  | 'cron'
  | 'regex'
  | 'diff'
  | 'uuid'
  | 'chmod'
  | 'markdown'
  | 'ascii'
  | 'units'
  | 'hook'
  | 'irishtax'
  | 'soil'
  | 'paint'
  | 'password'
  | 'hash'
  | 'color'
  | 'image'
  | 'api'
  | 'snake';

const TOOL_HASH_ALIASES: Record<string, { tool: ToolId; tab?: string }> = {
  geo: { tool: 'myip', tab: 'geo' },
  reverse: { tool: 'dns', tab: 'reverse' },
  smtp: { tool: 'spf', tab: 'smtp' },
  jsonbrowser: { tool: 'jsonsort', tab: 'browser' },
  xml2json: { tool: 'jsonsort', tab: 'convert' },
  url: { tool: 'base64', tab: 'url' },
  ipv4to6: { tool: 'subnet', tab: 'ipv4to6' },
  openapi: { tool: 'api' },
  swagger: { tool: 'api' },
  endpoints: { tool: 'api' },
  docs: { tool: 'api' },
};

type ToolCategoryId = 'network' | 'dns-security' | 'calculators' | 'datetime' | 'dev';

interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  icon: typeof Activity;
}

const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  { id: 'network', label: 'Network & IP', shortLabel: 'Network', icon: Network },
  { id: 'dns-security', label: 'DNS & Security', shortLabel: 'DNS & Sec', icon: ShieldCheck },
  { id: 'calculators', label: 'Calculators', shortLabel: 'Calc', icon: Calculator },
  { id: 'datetime', label: 'Date & Time', shortLabel: 'Time', icon: CalendarClock },
  { id: 'dev', label: 'Dev & Text', shortLabel: 'Dev', icon: CodeXml },
];

interface ToolMeta {
  id: ToolId;
  category: ToolCategoryId;
  name: string;
  shortName: string;
  desc: string;
  icon: typeof Activity;
  keywords?: string[];
  presets: Array<{ label: string; value: string }>;
  cliTemplate: (origin: string, visitorIp: string) => string;
}

const TOOLS: ToolMeta[] = [
  {
    id: 'snake', category: 'dev', name: 'Multiplayer Snake', shortName: 'Snake',
    desc: 'Join a live arena, collect food and compete with other snakes.',
    icon: Play, keywords: ['snake', 'game', 'multiplayer', 'arcade'], presets: [],
    cliTemplate: () => '# Play Multiplayer Snake in your browser',
  },
  {
    id: 'myip',
    category: 'network',
    name: 'IP & Geo Lookup',
    shortName: 'IP & Geo',
    desc: 'Inspect your dual-stack IPv4 & IPv6 addresses and headers, or look up country, city, ISP, ASN, and coordinates for any IP or domain.',
    icon: Fingerprint,
    keywords: ['ip', 'ipv4', 'ipv6', 'isp', 'asn', 'headers', 'whoami', 'geo', 'geolocation', 'geoip', 'country', 'map'],
    presets: [],
    cliTemplate: (origin) => `curl -s "${origin}/api/info"`,
  },
  {
    id: 'ping',
    category: 'network',
    name: 'TCP Ping',
    shortName: 'TCP Ping',
    desc: 'Measure TCP handshake round-trip latency, jitter, and packet loss to any host and port.',
    icon: Activity,
    keywords: ['tcp', 'ping', 'latency', 'rtt', 'jitter', 'packet loss', 'port'],
    presets: [
      { label: 'google.com', value: 'google.com' },
      { label: '1.1.1.1', value: '1.1.1.1' },
      { label: '8.8.8.8', value: '8.8.8.8' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/ping?host=google.com&mode=tcp&port=443&count=10"`,
  },
  {
    id: 'traceroute',
    category: 'network',
    name: 'TCP Traceroute',
    shortName: 'TCP Traceroute',
    desc: 'Trace the TCP network path and hop-by-hop latency to a destination host and port.',
    icon: Route,
    keywords: ['tcp', 'hops', 'route', 'path', 'mtr', 'network', 'traceroute'],
    presets: [
      { label: 'google.com', value: 'google.com' },
      { label: '1.1.1.1', value: '1.1.1.1' },
      { label: '8.8.8.8', value: '8.8.8.8' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/traceroute?host=google.com&port=443"`,
  },
  {
    id: 'dns',
    category: 'dns-security',
    name: 'DNS & Reverse Lookup',
    shortName: 'DNS Lookup',
    desc: 'Query A, AAAA, MX, NS, TXT, CNAME, SOA, CAA, SRV, and PTR records with TTLs, or verify Reverse DNS (FCrDNS).',
    icon: Search,
    keywords: ['dig', 'nslookup', 'mx', 'txt', 'cname', 'aaaa', 'records', 'ptr', 'rdns', 'fcrdns', 'reverse'],
    presets: [
      { label: 'google.com', value: 'google.com' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/dns?host=google.com&type=ALL"`,
  },
  {
    id: 'propagation',
    category: 'dns-security',
    name: 'DNS Propagation',
    shortName: 'DNS Propagation',
    desc: 'Check global DNS propagation across 6 Prisma Compute regions and 9 worldwide resolvers.',
    icon: Radar,
    keywords: ['dns', 'global', 'resolvers', 'regions', 'ttl'],
    presets: [
      { label: 'google.com', value: 'google.com' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/propagation?host=google.com&type=A"`,
  },
  {
    id: 'whois',
    category: 'dns-security',
    name: 'WHOIS Lookup',
    shortName: 'WHOIS',
    desc: 'Retrieve domain registrar, expiration dates, name servers, or IP allocation data.',
    icon: FileSearch,
    keywords: ['domain', 'registrar', 'rdap', 'owner', 'expiry'],
    presets: [
      { label: 'google.com', value: 'google.com' },
      { label: '1.1.1.1', value: '1.1.1.1' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/whois?query=google.com"`,
  },
  {
    id: 'port',
    category: 'network',
    name: 'Port Check',
    shortName: 'Port Check',
    desc: 'Check if specific TCP ports are open, closed, or filtered on a remote host.',
    icon: Radar,
    keywords: ['tcp', 'open', 'firewall', 'socket', 'scan'],
    presets: [
      { label: 'google.com', value: 'google.com' },
      { label: '1.1.1.1', value: '1.1.1.1' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/port?host=google.com&ports=80,443,22"`,
  },
  {
    id: 'mac',
    category: 'network',
    name: 'MAC Vendor / OUI Lookup',
    shortName: 'MAC Lookup',
    desc: 'Look up IEEE OUI vendors (54k+ MA-L/MA-M/MA-S blocks), decode UAA/LAA & multicast bits, search by vendor, or resolve ARP tables.',
    icon: EthernetPort,
    keywords: ['mac', 'oui', 'vendor', 'ieee', 'ethernet', 'arp', 'hardware', 'nic', 'manufacturer', 'laa'],
    presets: [
      { label: 'Cisco (00:00:0C)', value: '00:00:0C:12:34:56' },
      { label: 'Raspberry Pi', value: 'B8:27:EB:11:22:33' },
      { label: 'Docker LAA', value: '02:42:AC:11:00:02' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/mac?mac=00:00:0C:12:34:56"`,
  },
  {
    id: 'proxy',
    category: 'dns-security',
    name: 'Proxy Checker',
    shortName: 'Proxy Check',
    desc: 'Inspect proxy headers, open proxy ports (80/1080/3128/8080/8888), and ASN hints.',
    icon: ShieldAlert,
    keywords: ['vpn', 'tor', 'socks', 'anonymizer', 'headers'],
    presets: [
      { label: '1.1.1.1', value: '1.1.1.1' },
      { label: '8.8.8.8', value: '8.8.8.8' },
    ],
    cliTemplate: (origin, ip) => `curl -s "${origin}/api/proxy?ip=${ip || '1.1.1.1'}"`,
  },
  {
    id: 'rbl',
    category: 'dns-security',
    name: 'RBL Blacklist Check',
    shortName: 'RBL Check',
    desc: 'Check any public IP or domain across 25+ live DNSBL and domain blocklist zones.',
    icon: ShieldCheck,
    keywords: ['dnsbl', 'spam', 'blacklist', 'blocklist', 'reputation', 'email'],
    presets: [
      { label: 'google.com', value: 'google.com' },
      { label: '1.1.1.1', value: '1.1.1.1' },
      { label: '8.8.8.8', value: '8.8.8.8' },
    ],
    cliTemplate: (origin, ip) => `curl -s "${origin}/api/rbl?target=${ip || 'google.com'}"`,
  },
  {
    id: 'spf',
    category: 'dns-security',
    name: 'Email Auth & SMTP (SPF / DMARC / DKIM)',
    shortName: 'Email & SMTP',
    desc: 'Evaluate RFC 7208 SPF policies, inspect DMARC & DKIM DNS records, and probe live SMTP banners / EHLO / STARTTLS.',
    icon: MailCheck,
    keywords: ['email', 'smtp', 'ehlo', 'starttls', 'banner', 'spf', 'dmarc', 'dkim', 'txt', 'rfc7208', 'mail'],
    presets: [
      { label: 'google.com', value: 'google.com' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/spf?domain=google.com&ip=209.85.220.41"`,
  },
  {
    id: 'tls',
    category: 'dns-security',
    name: 'SSL / TLS Certificate Inspector',
    shortName: 'TLS Cert',
    desc: 'Inspect remote TLS certificates, SANs, expiry countdown, certificate chain, protocol version, and cipher suite.',
    icon: Lock,
    keywords: ['ssl', 'tls', 'cert', 'certificate', 'https', 'x509', 'san', 'expiry', 'chain'],
    presets: [
      { label: 'google.com', value: 'google.com' },
      { label: 'cloudflare.com', value: 'cloudflare.com' },
      { label: 'github.com', value: 'github.com' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/tls?host=google.com&port=443"`,
  },
  {
    id: 'headers',
    category: 'dns-security',
    name: 'HTTP Header & Redirect Inspector',
    shortName: 'HTTP Audit',
    desc: 'Trace HTTP redirect chains, response timing, and audit security headers (HSTS, CSP, X-Frame-Options, CORS).',
    icon: ShieldCheck,
    keywords: ['http', 'headers', 'redirect', 'hsts', 'csp', 'cors', 'security', 'audit', 'ttfb'],
    presets: [
      { label: 'https://google.com', value: 'https://google.com' },
      { label: 'https://cloudflare.com', value: 'https://cloudflare.com' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/headers?url=https://google.com"`,
  },
  {
    id: 'jwt',
    category: 'dns-security',
    name: 'JWT Decoder & Verifier',
    shortName: 'JWT Decoder',
    desc: 'Decode JWT headers and payloads, inspect exp/iat/nbf validity, and verify HS256/HS384/HS512 signatures locally.',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'bearer', 'auth', 'oauth', 'hs256', 'decode', 'verify', 'claims'],
    presets: [],
    cliTemplate: () => `# Paste a JWT to decode & verify 100% locally in your browser`,
  },
  {
    id: 'bandwidth',
    category: 'network',
    name: 'Multi-Region Speed Test',
    shortName: 'Speed Test',
    desc: 'Benchmark download, upload, latency, jitter, and packet loss across Prisma Compute regions.',
    icon: Gauge,
    keywords: ['bandwidth', 'throughput', 'download', 'upload', 'mbps'],
    presets: [],
    cliTemplate: (origin) => `curl -o /dev/null -s -w "%{speed_download} B/s\\n" "${origin}/api/download?bytes=8388608"`,
  },
  {
    id: 'subnet',
    category: 'calculators',
    name: 'Network Calculator',
    shortName: 'Network Calc',
    desc: 'Calculate IPv4/IPv6 CIDR ranges, subnet masks, wildcards, splits, and convert IPv4 ↔ IPv6 (6to4, NAT64, ISATAP).',
    icon: Calculator,
    keywords: ['cidr', 'mask', 'netmask', 'ipv4', 'ipv6', 'vlsm', 'nat64', '6to4', 'isatap', 'mapped'],
    presets: [
      { label: '192.168.1.10/24', value: '192.168.1.10/24' },
      { label: '10.0.42.5/16', value: '10.0.42.5/16' },
      { label: '172.16.0.1/22', value: '172.16.0.1/22' },
      { label: '2001:db8::1/64', value: '2001:db8::1/64' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/subnet?cidr=192.168.1.10/24"`,
  },
  {
    id: 'sla',
    category: 'calculators',
    name: 'SLA Calculator',
    shortName: 'SLA Calc',
    desc: 'Convert uptime nines into downtime budgets, compare two SLAs, or reverse-check outage percentages.',
    icon: Clock,
    keywords: ['uptime', 'downtime', 'nines', 'slo', 'availability', 'sre'],
    presets: [
      { label: '99% (Two Nines)', value: '99' },
      { label: '99.9% (Three Nines)', value: '99.9' },
      { label: '99.95%', value: '99.95' },
      { label: '99.99% (Four Nines)', value: '99.99' },
      { label: '99.999% (Five Nines)', value: '99.999' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/sla?pct=99.9"`,
  },
  {
    id: 'epoch',
    category: 'datetime',
    name: 'Epoch Converter',
    shortName: 'Epoch Conv',
    desc: 'Convert Unix timestamps (s/ms/µs/ns) to GMT & local dates, parse human dates, and break down seconds.',
    icon: CalendarClock,
    keywords: ['unix', 'timestamp', 'utc', 'gmt', 'iso8601', 'time'],
    presets: [
      { label: '0 (Unix Epoch)', value: '0' },
      { label: '1700000000', value: '1700000000' },
      { label: '1795118400000 (ms)', value: '1795118400000' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/epoch?ts=1700000000"`,
  },
  {
    id: 'days',
    category: 'datetime',
    name: 'Days & Workdays Calculator',
    shortName: 'Days / Dates',
    desc: 'Find dates N days/hours ahead or ago, count days between dates, skip weekends & country holidays, and estimate effort hours.',
    icon: CalendarDays,
    keywords: ['workdays', 'business days', 'holidays', 'calendar', 'duration'],
    presets: [
      { label: '15 days', value: '15' },
      { label: '30 days', value: '30' },
      { label: '45 days', value: '45' },
      { label: '90 days', value: '90' },
    ],
    cliTemplate: () => `date -u -d "+15 days" +%Y-%m-%d`,
  },
  {
    id: 'jsonsort',
    category: 'dev',
    name: 'JSON & Data Toolkit',
    shortName: 'JSON Toolkit',
    desc: 'Sort & format JSON, explore nested trees with JSONPath copy, and convert between JSON, YAML, TOML, XML, and CSV.',
    icon: Braces,
    keywords: ['json', 'format', 'pretty', 'minify', 'jq', 'sort', 'tree', 'browser', 'jsonpath', 'xml', 'yaml', 'toml', 'csv', 'convert'],
    presets: [],
    cliTemplate: (origin) => `curl -s "${origin}/api/me" | jq -S .`,
  },
  {
    id: 'base64',
    category: 'dev',
    name: 'Encoder / Decoder',
    shortName: 'Encoders',
    desc: 'UTF-8 Base64, URL & query-string inspector, HTML entities, and Hex encoding & decoding.',
    icon: Binary,
    keywords: ['encode', 'decode', 'b64', 'base64', 'utf8', 'binary', 'url', 'uri', 'percent', 'querystring', 'html', 'hex'],
    presets: [],
    cliTemplate: () => `printf 'justanother.engineer' | base64`,
  },
  {
    id: 'cron',
    category: 'datetime',
    name: 'Crontab Converter',
    shortName: 'Crontab',
    desc: 'Translate 5-field crontab schedules & macros into plain English and preview upcoming run times.',
    icon: Timer,
    keywords: ['cron', 'schedule', 'job', 'timer', 'interval'],
    presets: [
      { label: '*/5 * * * *', value: '*/5 * * * *' },
      { label: '0 9 * * 1-5', value: '0 9 * * 1-5' },
      { label: '30 3 * * 0', value: '30 3 * * 0' },
      { label: '@daily', value: '@daily' },
    ],
    cliTemplate: () => `# * * * * *  (minute hour day month weekday)`,
  },
  {
    id: 'regex',
    category: 'dev',
    name: 'Regex Tester & Explainer',
    shortName: 'Regex Tester',
    desc: 'Test JavaScript regular expressions with live highlighting, capture groups, substitution, and token breakdown.',
    icon: Regex,
    keywords: ['regexp', 'pattern', 'match', 'replace', 'grep'],
    presets: [],
    cliTemplate: () => `rg -n --pcre2 '(?<proto>https?)://(?<host>[^/\\s:]+)' sample.txt`,
  },
  {
    id: 'ascii',
    category: 'dev',
    name: 'ASCII Art Builder',
    shortName: 'ASCII Art',
    desc: 'Generate block, shadow, dot-matrix, banner, and Braille ASCII banners with frames and comment wrappers.',
    icon: Type,
    keywords: ['figlet', 'banner', 'text', 'braille', 'font'],
    presets: [
      { label: 'LUI.Z', value: 'LUI.Z' },
      { label: 'JAE-LABS', value: 'JAE-LABS' },
      { label: 'PRISMA', value: 'PRISMA' },
      { label: '404', value: '404' },
    ],
    cliTemplate: () => `figlet "LUI.Z"`,
  },
  {
    id: 'diff',
    category: 'dev',
    name: 'Text & JSON Diff Checker',
    shortName: 'Diff Checker',
    desc: 'Compare two text or JSON documents line-by-line with optional JSON key sorting and whitespace normalization.',
    icon: ArrowLeftRight,
    keywords: ['diff', 'compare', 'patch', 'json', 'text', 'delta', 'changes'],
    presets: [],
    cliTemplate: () => `diff -u fileA.json fileB.json`,
  },
  {
    id: 'uuid',
    category: 'dev',
    name: 'UUID / ULID / NanoID Generator',
    shortName: 'ID Generator',
    desc: 'Bulk-generate CSPRNG UUIDv4, time-ordered UUIDv7, ULID, and NanoID values, plus decode UUIDv7/ULID timestamps.',
    icon: Fingerprint,
    keywords: ['uuid', 'uuidv4', 'uuidv7', 'ulid', 'nanoid', 'guid', 'id', 'identifier', 'timestamp'],
    presets: [],
    cliTemplate: (origin) => `curl -s "${origin}/api/id?type=uuidv7&count=5"`,
  },
  {
    id: 'chmod',
    category: 'calculators',
    name: 'Chmod / Unix Permissions',
    shortName: 'Chmod Calc',
    desc: 'Interactive rwx + setuid/setgid/sticky permissions matrix synced with octal, symbolic, chmod command, and umask.',
    icon: Terminal,
    keywords: ['chmod', 'unix', 'linux', 'permissions', 'octal', 'rwx', 'umask', 'sticky', 'setuid'],
    presets: [
      { label: '755', value: '755' },
      { label: '644', value: '644' },
      { label: '600', value: '600' },
      { label: '777', value: '777' },
      { label: '4755', value: '4755' },
    ],
    cliTemplate: () => `chmod 755 script.sh`,
  },
  {
    id: 'markdown',
    category: 'dev',
    name: 'Markdown Preview & Table Builder',
    shortName: 'Markdown',
    desc: 'Live GitHub-Flavored Markdown preview with safe HTML export plus an interactive GFM table builder.',
    icon: FileText,
    keywords: ['markdown', 'md', 'gfm', 'preview', 'table', 'html', 'docs', 'readme'],
    presets: [],
    cliTemplate: () => `# GitHub-Flavored Markdown preview & table builder`,
  },
  {
    id: 'units',
    category: 'calculators',
    name: 'Unit Converter',
    shortName: 'Unit Conv',
    desc: 'Convert data storage (SI & IEC), network bandwidth rates, and estimate transfer ETA.',
    icon: ArrowLeftRight,
    keywords: ['bytes', 'mbps', 'gbps', 'tb', 'gib', 'transfer', 'eta'],
    presets: [],
    cliTemplate: (origin) => `curl -s "${origin}/api/me"`,
  },
  {
    id: 'hook',
    category: 'dev',
    name: 'Payload Inspector',
    shortName: 'Payload Catch',
    desc: 'Capture and inspect live HTTP requests, JSON payloads, headers, and query strings sent to /hook/<path>.',
    icon: Webhook,
    keywords: ['webhook', 'payload', 'http', 'requestbin', 'catch', 'inspect', 'post', 'live'],
    presets: [],
    cliTemplate: (origin) =>
      `curl -s -X POST "${origin}/hook/demo" -H "Content-Type: application/json" -d '{"hello":"world"}'`,
  },
  {
    id: 'irishtax',
    category: 'calculators',
    name: 'Irish Salary Calculator',
    shortName: 'Irish Tax 2026',
    desc: 'Estimate 2026 Irish PAYE, PRSI, USC, CGT, pension relief, and Permanent vs Umbrella / Limited Company contractor take-home pay.',
    icon: Euro,
    keywords: ['ireland', 'irish', 'salary', 'tax', 'paye', 'usc', 'prsi', 'cgt', 'contractor', 'umbrella', 'net pay', '2026'],
    presets: [
      { label: '€45,000', value: '45000' },
      { label: '€72,000', value: '72000' },
      { label: '€100,000', value: '100000' },
      { label: '€140,000', value: '140000' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/irishtax?salary=72000&filing=single"`,
  },
  {
    id: 'soil',
    category: 'calculators',
    name: 'Soil Calculator',
    shortName: 'Soil Calc',
    desc: 'Calculate topsoil, compost, or mulch volume (m³, litres, tonnes) and 20L/40L/50L/bulk bags for raised beds & gardens.',
    icon: Sprout,
    keywords: ['soil', 'compost', 'mulch', 'topsoil', 'garden', 'raised bed', 'litres', 'tonnes', 'bags', 'quickcrop'],
    presets: [],
    cliTemplate: () => `# Volume (L) = Length(m) × Width(m) × Depth(m) × 1000`,
  },
  {
    id: 'paint',
    category: 'calculators',
    name: 'Paint Calculator',
    shortName: 'Paint Calc',
    desc: 'Calculate litres, coats, optimal 1L/2.5L/5L/10L tin combinations, and cost for rooms, ceilings, and walls with door/window deductions.',
    icon: Palette,
    keywords: ['paint', 'litres', 'coats', 'wall', 'room', 'ceiling', 'dulux', 'emulsion', 'diy', 'tins', 'coverage'],
    presets: [],
    cliTemplate: () => `# Litres = (Paintable Area m² × Coats) / Coverage (m²/L) × (1 + Buffer%)`,
  },
  {
    id: 'password',
    category: 'dns-security',
    name: 'Password Generator',
    shortName: 'Password Gen',
    desc: 'Generate cryptographically secure Random passwords, Memorable passphrases, and numeric PINs with entropy metrics.',
    icon: KeyRound,
    keywords: ['password', 'passphrase', 'pin', 'generator', '1password', 'random', 'memorable', 'secret', 'key', 'entropy'],
    presets: [],
    cliTemplate: (origin) => `curl -s "${origin}/api/password?type=random&length=20&numbers=true&symbols=false"`,
  },
  {
    id: 'hash',
    category: 'dns-security',
    name: 'Hash Generator',
    shortName: 'Hash Gen',
    desc: 'Compute MD5, SHA-1, SHA-256, SHA-384, SHA-512, HMAC, and bcrypt hashes for text and local files, with instant verification.',
    icon: Hash,
    keywords: ['hash', 'md5', 'sha1', 'sha256', 'sha384', 'sha512', 'bcrypt', 'hmac', 'checksum', 'digest', 'verify', 'crypto', 'kdf'],
    presets: [
      { label: 'hello world', value: 'hello world' },
      { label: 'lui.z', value: 'lui.z' },
      { label: 'JSON', value: '{"ok":true,"service":"tools"}' },
    ],
    cliTemplate: (origin) => `curl -s "${origin}/api/hash?text=hello%20world&format=hex"`,
  },
  {
    id: 'color',
    category: 'dev',
    name: 'RGB / HEX Colour Picker',
    shortName: 'RGB / HEX',
    desc: 'Interactive live colour picker with 2D spectrum, Hue/Alpha sliders, HEX, RGB, HSL, CSS snippets, WCAG contrast, and harmonies.',
    icon: Palette,
    keywords: ['color', 'colour', 'picker', 'hex', 'rgb', 'rgba', 'hsl', 'css', 'palette', 'swatch', 'contrast', 'wcag', 'eyedropper'],
    presets: [
      { label: '#00FFFF', value: '#00FFFF' },
      { label: '#F3EB2C', value: '#F3EB2C' },
      { label: '#FF3B5C', value: '#FF3B5C' },
      { label: '#3B82F6', value: '#3B82F6' },
      { label: '#10B981', value: '#10B981' },
    ],
    cliTemplate: () => `/* CSS */ :root { --color-primary: #00ffff; }`,
  },
  {
    id: 'image',
    category: 'dev',
    name: 'Image Crop, Resize & Convert',
    shortName: 'Image Studio',
    desc: 'Crop, rotate, flip, resize, compress, and convert images to WebP, JPEG, or PNG 100% locally in your browser.',
    icon: Crop,
    keywords: ['image', 'crop', 'resize', 'compress', 'convert', 'png', 'jpeg', 'jpg', 'webp', 'photo', 'rotate', 'aspect'],
    presets: [],
    cliTemplate: () => `# Runs 100% locally via HTML5 Canvas — images never leave your browser`,
  },
  {
    id: 'api',
    category: 'dev',
    name: 'API Explorer',
    shortName: 'API Docs',
    desc: 'Browse all HTTP endpoints, inspect OpenAPI 3.1 parameters, copy curl commands, and run live requests.',
    icon: BookOpen,
    keywords: ['api', 'openapi', 'swagger', 'endpoints', 'rest', 'docs', 'curl', 'http', 'schema'],
    presets: [],
    cliTemplate: (origin) => `curl -s "${origin}/api/openapi.json"`,
  },
];

let activeTool: ToolId | null = null;
let pickerQuery = '';
let pickerHighlightIdx = 0;
let visitorIp = '';
let activeAbort: AbortController | null = null;
let activeSpeedCleanup: (() => void) | null = null;
let activeToolCleanup: (() => void) | null = null;

function renderIconSvg(icon: typeof Activity, size = 16, className = ''): string {
  const el = createElement(icon, { width: size, height: size, class: className });
  return el.outerHTML;
}

function statCard(label: string, value: string, accent: 'white' | 'yellow' | 'cyan' | 'green' | 'red' = 'white'): string {
  const colorMap: Record<typeof accent, string> = {
    white: 'text-white',
    yellow: 'text-[#f3eb2c]',
    cyan: 'text-[#00ffff]',
    green: 'text-emerald-400',
    red: 'text-rose-400',
  };
  return `
    <div class="rounded-xl border border-white/10 bg-[#050505] p-3.5">
      <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">${escapeHtml(label)}</p>
      <p class="mt-1 font-fira text-sm sm:text-base font-bold ${colorMap[accent]} truncate" title="${escapeHtml(value)}">${escapeHtml(value)}</p>
    </div>
  `;
}

function rawOutputBlock(title: string, rawText: string, jsonPayload?: unknown): string {
  const rawId = `raw-${Math.random().toString(36).slice(2, 8)}`;
  const jsonBtn =
    jsonPayload !== undefined
      ? `<button type="button" data-copy-json="${rawId}" class="px-2.5 py-1 rounded border border-white/15 bg-black text-[10px] font-fira uppercase tracking-wider text-[#00ffff] hover:border-[#00ffff]/60 cursor-pointer">COPY JSON</button>`
      : '';
  return `
    <div class="rounded-xl border border-white/10 bg-[#050505] overflow-hidden">
      <div class="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-black/60">
        <span class="font-fira text-[10px] uppercase tracking-[0.2em] text-[#858585]">${escapeHtml(title)}</span>
        <div class="flex items-center gap-2">
          ${jsonBtn}
          <button type="button" data-copy-raw="${rawId}" class="px-2.5 py-1 rounded border border-white/15 bg-black text-[10px] font-fira uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 cursor-pointer">COPY RAW</button>
        </div>
      </div>
      <pre id="${rawId}" class="p-4 font-fira text-xs text-[#d6d6d6] overflow-x-auto leading-relaxed whitespace-pre-wrap break-words max-h-[380px] overflow-y-auto">${escapeHtml(rawText)}</pre>
    </div>
  `;
}

function bindCopyButtons(container: HTMLElement, jsonPayload?: unknown): void {
  container.querySelectorAll<HTMLButtonElement>('[data-copy-raw]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.copyRaw;
      const pre = targetId ? document.getElementById(targetId) : null;
      if (!pre) return;
      await copyText(pre.textContent ?? '', btn, 'COPY RAW');
    });
  });

  if (jsonPayload !== undefined) {
    container.querySelectorAll<HTMLButtonElement>('[data-copy-json]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await copyText(JSON.stringify(jsonPayload, null, 2), btn, 'COPY JSON');
      });
    });
  }
}

function showLoading(outputEl: HTMLElement, message: string): void {
  outputEl.innerHTML = `
    <div class="rounded-xl border border-[#00ffff]/30 bg-[#050505] p-6 flex items-center gap-3 font-fira text-xs text-[#00ffff]">
      <span class="inline-block w-2.5 h-2.5 rounded-full bg-[#00ffff] animate-ping"></span>
      <span>${escapeHtml(message)}</span>
    </div>
  `;
}

function ctaButton(label: string, id = 'tool-submit-btn'): string {
  return `
    <button
      id="${id}"
      type="submit"
      class="group hero-cta-sm hero-cta-primary relative inline-flex h-10 items-center justify-center px-6 text-xs font-black uppercase leading-none text-black transition-all duration-200 hover:scale-[1.03] disabled:opacity-40 disabled:pointer-events-none overflow-hidden cursor-pointer shrink-0"
    >
      <span class="relative z-10 flex items-center justify-center gap-2 tracking-[0.16em]">${escapeHtml(label)}</span>
      <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform"></div>
    </button>
  `;
}

function stopButton(id = 'tool-stop-btn'): string {
  return `
    <button
      id="${id}"
      type="button"
      disabled
      class="group hero-cta-sm hero-cta-danger relative inline-flex h-10 items-center justify-center px-5 text-xs font-black uppercase leading-none text-white transition-all duration-200 hover:scale-[1.03] disabled:opacity-35 disabled:pointer-events-none overflow-hidden cursor-pointer shrink-0"
    >
      <span class="relative z-10 flex items-center justify-center gap-1.5 tracking-[0.16em]">${renderIconSvg(Square, 12)} STOP</span>
      <div class="absolute inset-0 bg-white/15 translate-y-full group-hover:translate-y-0 transition-transform"></div>
    </button>
  `;
}

function sleepMs(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function computeClientPingStats(samples: PingSample[]) {
  const valid = samples.map((s) => s.rttMs).filter((v): v is number => v !== null);
  const transmitted = samples.length;
  const received = valid.length;
  const lossPercent = transmitted > 0 ? Math.round(((transmitted - received) / transmitted) * 10000) / 100 : 0;
  if (valid.length === 0) {
    return { transmitted, received, lossPercent, minMs: null, avgMs: null, maxMs: null, jitterMs: null };
  }
  const minMs = Math.round(Math.min(...valid) * 100) / 100;
  const maxMs = Math.round(Math.max(...valid) * 100) / 100;
  const avgMs = Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 100) / 100;
  let jitterMs = 0;
  if (valid.length > 1) {
    let diff = 0;
    for (let i = 1; i < valid.length; i++) diff += Math.abs(valid[i] - valid[i - 1]);
    jitterMs = Math.round((diff / (valid.length - 1)) * 100) / 100;
  }
  return { transmitted, received, lossPercent, minMs, avgMs, maxMs, jitterMs };
}

// --- TOOL RENDERERS ---

interface ApiInfoResponse {
  client: ClientIpInfo;
  geo: GeoInfo | null;
  connection: {
    ip: string;
    family: string;
    userAgent: string;
    port: string;
    language: string;
    method: string;
    encoding: string;
    mime: string;
    via: string;
    forwarded: string;
    host: string;
  };
  headers: Record<string, string>;
}

function mountMyIp(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <p class="font-fira text-xs text-[#858585]">Automatic dual-stack IPv4 &amp; IPv6 telemetry, ISP/ASN lookup, and HTTP request header inspection.</p>
      <button
        id="myip-refresh-btn"
        type="button"
        class="group hero-cta-sm hero-cta-primary relative inline-flex h-10 items-center justify-center px-5 text-xs font-black uppercase leading-none text-black transition-all duration-200 hover:scale-[1.03] overflow-hidden cursor-pointer shrink-0 self-center sm:self-auto"
      >
        <span class="relative z-10 flex items-center justify-center gap-2 tracking-[0.16em]">REFRESH</span>
        <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform"></div>
      </button>
    </div>
  `;

  let mapInstance: L.Map | null = null;
  let mapMarker: L.Marker | null = null;

  const disposeMap = () => {
    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
      mapMarker = null;
    }
  };

  activeSpeedCleanup = disposeMap;

  const runProbe = async () => {
    activeAbort?.abort();
    disposeMap();
    const controller = new AbortController();
    activeAbort = controller;
    showLoading(outputEl, 'Detecting dual-stack IPv4 / IPv6 and network telemetry...');

    try {
      const info = await apiGet<ApiInfoResponse>('/api/info', controller.signal);
      const dual = await resolveDualStack(info.client.ip, info.client.family);
      const geoCache = new Map<string, GeoInfo | null>();
      geoCache.set(info.client.ip, info.geo);

      let activeFamily: 'IPv4' | 'IPv6' =
        dual.ipv4 ? 'IPv4' : dual.ipv6 ? 'IPv6' : info.client.family === 'IPv6' ? 'IPv6' : 'IPv4';

      const connRows: Array<[string, string]> = [
        ['Host', info.connection.host || '--'],
        ['IP Source', info.client.source],
        ['Remote Port', info.connection.port || '--'],
        ['User-Agent', info.connection.userAgent || '--'],
        ['Accept-Language', info.connection.language || '--'],
        ['Accept-Encoding', info.connection.encoding || '--'],
        ['Forwarded', info.connection.forwarded || '--'],
        ['Via', info.connection.via || '--'],
      ];

      const rawHeaderEntries = Object.entries(info.headers).sort(([a], [b]) => a.localeCompare(b));

      outputEl.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article class="rounded-xl border border-[#f3eb2c]/25 bg-black/55 p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#f3eb2c]/60 transition-all duration-300">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded bg-[#f3eb2c]/15 border border-[#f3eb2c]/40 font-fira text-xs font-bold text-[#f3eb2c]">IPv4</span>
              ${dual.ipv4 ? `<button type="button" id="myip-copy-v4" class="px-3 py-1 rounded border border-[#f3eb2c]/40 bg-[#f3eb2c]/10 font-fira text-[10px] font-bold uppercase tracking-wider text-[#f3eb2c] hover:bg-[#f3eb2c]/20 cursor-pointer">COPY</button>` : ''}
            </div>
            <div class="font-fira text-2xl sm:text-3xl font-bold text-white break-all select-all">
              ${escapeHtml(dual.ipv4 ?? 'Not detected')}
            </div>
          </article>

          <article class="rounded-xl border border-[#00ffff]/25 bg-black/55 p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#00ffff]/60 transition-all duration-300">
            <div class="flex items-center justify-between">
              <span class="px-2.5 py-0.5 rounded bg-[#00ffff]/15 border border-[#00ffff]/40 font-fira text-xs font-bold text-[#00ffff]">IPv6</span>
              ${dual.ipv6 ? `<button type="button" id="myip-copy-v6" class="px-3 py-1 rounded border border-[#00ffff]/40 bg-[#00ffff]/10 font-fira text-[10px] font-bold uppercase tracking-wider text-[#00ffff] hover:bg-[#00ffff]/20 cursor-pointer">COPY</button>` : ''}
            </div>
            <div class="font-fira text-lg sm:text-xl font-bold text-white break-all select-all">
              ${escapeHtml(dual.ipv6 ?? 'Not detected')}
            </div>
          </article>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="rounded-xl border border-white/10 bg-[#050505] p-3.5">
            <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">ISP / CARRIER</p>
            <p id="myip-summary-isp" class="mt-1 font-fira text-sm sm:text-base font-bold text-white truncate">--</p>
          </div>
          <div class="rounded-xl border border-white/10 bg-[#050505] p-3.5">
            <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">ASN</p>
            <p id="myip-summary-asn" class="mt-1 font-fira text-sm sm:text-base font-bold text-[#f3eb2c] truncate">--</p>
          </div>
          <div class="rounded-xl border border-white/10 bg-[#050505] p-3.5">
            <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">LOCATION</p>
            <p id="myip-summary-location" class="mt-1 font-fira text-sm sm:text-base font-bold text-white truncate">--</p>
          </div>
          <div class="rounded-xl border border-white/10 bg-[#050505] p-3.5">
            <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">TIMEZONE</p>
            <p id="myip-summary-timezone" class="mt-1 font-fira text-sm sm:text-base font-bold text-[#00ffff] truncate">--</p>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-7 rounded-xl border border-[#00ffff]/30 bg-black/60 overflow-hidden flex flex-col">
            <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#050505]">
              <div class="flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-[#00ffff] shadow-[0_0_8px_#00ffff]"></span>
                <h3 class="font-fira text-xs uppercase tracking-[0.2em] text-white">MAP</h3>
              </div>
              <div class="flex items-center gap-3">
                <div class="inline-flex rounded-lg border border-white/10 bg-black/80 p-0.5 font-fira text-[11px]" role="group" aria-label="Select IP family for map">
                  <button id="myip-map-v4" type="button" class="px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors cursor-pointer">IPv4</button>
                  <button id="myip-map-v6" type="button" class="px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors cursor-pointer">IPv6</button>
                </div>
                <span id="myip-map-coords" class="font-fira text-xs text-[#00ffff]">-- , --</span>
              </div>
            </div>
            <div class="relative flex-1 min-h-[20rem] sm:min-h-[24rem] w-full bg-[#05070a]">
              <div id="myip-geo-map" class="h-full w-full z-0"></div>
              <div
                id="myip-map-empty"
                class="hidden absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-black/85 backdrop-blur-sm"
              >
                <p class="font-fira text-xs uppercase tracking-[0.2em] text-[#f3eb2c] mb-2">COORDINATES UNAVAILABLE</p>
                <p id="myip-map-empty-reason" class="text-sm text-[#aaa] max-w-sm">
                  Private or loopback addresses have no public geolocation coordinates.
                </p>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5 rounded-xl border border-white/10 bg-[#050505] p-5 flex flex-col gap-3">
            <div class="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h3 class="font-fira text-xs uppercase tracking-[0.2em] text-[#f3eb2c]">GEO &amp; ISP</h3>
              <span id="myip-inspected-ip" class="font-fira text-[11px] text-[#858585]">--</span>
            </div>
            <dl id="myip-geo-table" class="flex flex-col gap-2 font-fira text-xs"></dl>
          </div>
        </div>

        <div class="rounded-xl border border-white/10 bg-[#050505] p-5 flex flex-col gap-3">
          <h3 class="font-fira text-xs uppercase tracking-[0.2em] text-[#00ffff] border-b border-white/10 pb-2.5">HEADERS</h3>
          <dl class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 font-fira text-xs">
            ${connRows
              .map(
                ([k, v]) =>
                  `<div class="flex justify-between gap-3 border-b border-white/5 pb-1.5"><dt class="text-[#858585] shrink-0">${escapeHtml(k)}</dt><dd class="text-white text-right break-all">${escapeHtml(v)}</dd></div>`,
              )
              .join('')}
          </dl>

          <details class="mt-1 group rounded-xl border border-white/10 bg-black/60 p-3.5">
            <summary class="cursor-pointer font-fira text-xs uppercase tracking-wider text-[#aaa] group-open:text-[#f3eb2c] select-none">
              RAW REQUEST HEADERS (${rawHeaderEntries.length})
            </summary>
            <dl class="mt-3 flex flex-col gap-1.5 font-fira text-[11px] border-t border-white/10 pt-3">
              ${rawHeaderEntries
                .map(
                  ([k, v]) =>
                    `<div class="flex justify-between gap-3"><dt class="text-[#00ffff] shrink-0">${escapeHtml(k)}</dt><dd class="text-[#ccc] text-right break-all">${escapeHtml(v)}</dd></div>`,
                )
                .join('')}
            </dl>
          </details>
        </div>
      `;

      const v4MapBtn = outputEl.querySelector<HTMLButtonElement>('#myip-map-v4')!;
      const v6MapBtn = outputEl.querySelector<HTMLButtonElement>('#myip-map-v6')!;
      const coordsEl = outputEl.querySelector<HTMLElement>('#myip-map-coords')!;
      const emptyOverlay = outputEl.querySelector<HTMLElement>('#myip-map-empty')!;
      const emptyReason = outputEl.querySelector<HTMLElement>('#myip-map-empty-reason')!;
      const mapEl = outputEl.querySelector<HTMLDivElement>('#myip-geo-map')!;

      const syncFamilyButtons = () => {
        v4MapBtn.disabled = !dual.ipv4;
        v6MapBtn.disabled = !dual.ipv6;
        const isV4 = activeFamily === 'IPv4';
        v4MapBtn.className = isV4
          ? 'px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors bg-[#f3eb2c]/20 text-[#f3eb2c] font-bold cursor-pointer'
          : 'px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors text-[#858585] hover:text-white disabled:opacity-35 disabled:pointer-events-none cursor-pointer';
        v6MapBtn.className = !isV4
          ? 'px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors bg-[#00ffff]/20 text-[#00ffff] font-bold cursor-pointer'
          : 'px-2.5 py-1 rounded-md uppercase tracking-wider transition-colors text-[#858585] hover:text-white disabled:opacity-35 disabled:pointer-events-none cursor-pointer';
      };

      const renderMapAndGeo = (geo: GeoInfo | null) => {
        const locStr = [geo?.city, geo?.region, geo?.country].filter(Boolean).join(', ') || '--';
        outputEl.querySelector<HTMLElement>('#myip-summary-isp')!.textContent = geo?.isp ?? '--';
        outputEl.querySelector<HTMLElement>('#myip-summary-asn')!.textContent = geo?.asn ?? '--';
        outputEl.querySelector<HTMLElement>('#myip-summary-location')!.textContent = locStr;
        outputEl.querySelector<HTMLElement>('#myip-summary-timezone')!.textContent = geo?.timezone ?? '--';
        outputEl.querySelector<HTMLElement>('#myip-inspected-ip')!.textContent = geo?.ip ?? '--';

        const geoRows: Array<[string, string]> = [
          ['IP Address', geo?.ip ?? '--'],
          ['Protocol', geo?.family ?? '--'],
          ['ISP', geo?.isp ?? '--'],
          ['Organization', geo?.org ?? '--'],
          ['ASN', geo?.asn ?? '--'],
          ['City', geo?.city ?? '--'],
          ['Region', geo?.region ?? '--'],
          ['Country', geo?.country ? `${geo.country}${geo.countryCode ? ` (${geo.countryCode})` : ''}` : '--'],
          ['Postal', geo?.postal ?? '--'],
          ['Timezone', geo?.timezone ?? '--'],
          [
            'Coordinates',
            geo?.latitude !== null && geo?.latitude !== undefined && geo?.longitude !== null && geo?.longitude !== undefined
              ? `${geo.latitude.toFixed(4)}, ${geo.longitude.toFixed(4)}`
              : '--',
          ],
          ['Source', geo?.provider ?? '--'],
        ];

        outputEl.querySelector<HTMLElement>('#myip-geo-table')!.innerHTML = geoRows
          .map(
            ([k, v]) =>
              `<div class="flex justify-between gap-3 border-b border-white/5 pb-1.5"><dt class="text-[#858585] shrink-0">${escapeHtml(k)}</dt><dd class="text-white text-right break-all">${escapeHtml(v)}</dd></div>`,
          )
          .join('');

        if (!geo || typeof geo.latitude !== 'number' || typeof geo.longitude !== 'number') {
          coordsEl.textContent = '-- , --';
          emptyReason.textContent = geo?.localNetwork
            ? `Address ${geo.ip} is a local/private interface with no public geolocation coordinates.`
            : 'Geolocation coordinates were not returned for this IP address.';
          emptyOverlay.classList.remove('hidden');
          return;
        }

        emptyOverlay.classList.add('hidden');
        coordsEl.textContent = `${geo.latitude.toFixed(4)}, ${geo.longitude.toFixed(4)}`;

        if (!mapInstance) {
          mapInstance = L.map(mapEl, {
            zoomControl: true,
            scrollWheelZoom: false,
          }).setView([geo.latitude, geo.longitude], 10);

          L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
            {
              attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
              maxZoom: 16,
            },
          ).addTo(mapInstance);
          L.tileLayer(
            'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 16 },
          ).addTo(mapInstance);
        } else {
          mapInstance.setView([geo.latitude, geo.longitude], 10, { animate: true });
          mapInstance.invalidateSize();
        }

        const icon = L.divIcon({
          className: '',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          html: '<div class="cyber-reticle"><div class="cyber-reticle-ring"></div><div class="cyber-reticle-core"></div></div>',
        });

        const popupText = `${geo.ip} — ${locStr}`;
        if (!mapMarker) {
          mapMarker = L.marker([geo.latitude, geo.longitude], { icon }).addTo(mapInstance);
        } else {
          mapMarker.setLatLng([geo.latitude, geo.longitude]);
        }
        mapMarker.bindPopup(popupText);
        setTimeout(() => mapInstance?.invalidateSize(), 100);
      };

      const selectFamily = async (family: 'IPv4' | 'IPv6') => {
        activeFamily = family;
        syncFamilyButtons();
        const ip = family === 'IPv4' ? dual.ipv4 : dual.ipv6;
        if (!ip) {
          renderMapAndGeo(info.geo);
          return;
        }
        if (geoCache.has(ip)) {
          renderMapAndGeo(geoCache.get(ip) ?? null);
          return;
        }
        try {
          const res = await apiGet<{ geo: GeoInfo | null }>(
            `/api/geo?target=${encodeURIComponent(ip)}`,
            controller.signal,
          );
          geoCache.set(ip, res.geo);
          renderMapAndGeo(res.geo);
        } catch {
          renderMapAndGeo(info.geo);
        }
      };

      v4MapBtn.addEventListener('click', () => void selectFamily('IPv4'));
      v6MapBtn.addEventListener('click', () => void selectFamily('IPv6'));

      const v4Btn = outputEl.querySelector<HTMLButtonElement>('#myip-copy-v4');
      if (v4Btn && dual.ipv4) {
        v4Btn.addEventListener('click', () => void copyText(dual.ipv4!, v4Btn, 'COPY'));
      }
      const v6Btn = outputEl.querySelector<HTMLButtonElement>('#myip-copy-v6');
      if (v6Btn && dual.ipv6) {
        v6Btn.addEventListener('click', () => void copyText(dual.ipv6!, v6Btn, 'COPY'));
      }

      await selectFamily(activeFamily);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  };

  controlsEl.querySelector<HTMLButtonElement>('#myip-refresh-btn')!.addEventListener('click', () => {
    void runProbe();
  });

  void runProbe();
}

function mountPing(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="flex flex-col gap-3">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div class="md:col-span-5">
          <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Host or IP Address</label>
          <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. google.com or 1.1.1.1" value="google.com" required />
        </div>
        <div class="md:col-span-2">
          <label for="ping-port" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">TCP Port</label>
          <input id="ping-port" type="number" min="1" max="65535" step="1" value="443" class="cyber-input" required />
        </div>
        <div class="md:col-span-2">
          <label for="ping-count" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Probes</label>
          <select id="ping-count" class="cyber-select w-full">
            <option value="10" selected>10 probes</option>
            <option value="continuous">Continuous</option>
          </select>
        </div>
        <div class="md:col-span-3 flex items-center justify-center md:justify-end gap-2">
          ${ctaButton('TCP PING')}
          ${stopButton()}
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 font-fira text-[11px]">
        <span class="text-[#858585] text-[10px] uppercase tracking-wider mr-1">PORT:</span>
        ${(
          [
            [443, '443 HTTPS'],
            [80, '80 HTTP'],
            [22, '22 SSH'],
            [53, '53 DNS'],
            [3306, '3306 MySQL'],
            [5432, '5432 Postgres'],
          ] as const
        )
          .map(
            ([p, label]) =>
              `<button type="button" data-tcp-port="${p}" class="px-2.5 py-1 rounded-md border border-white/15 bg-[#050505] text-[#bbb] hover:border-[#00ffff]/60 hover:text-[#00ffff] transition-colors cursor-pointer">${label}</button>`,
          )
          .join('')}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  const hostInput = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!;
  const portInput = controlsEl.querySelector<HTMLInputElement>('#ping-port')!;
  const countSelect = controlsEl.querySelector<HTMLSelectElement>('#ping-count')!;
  const submitBtn = controlsEl.querySelector<HTMLButtonElement>('#tool-submit-btn')!;
  const stopBtn = controlsEl.querySelector<HTMLButtonElement>('#tool-stop-btn')!;
  const portButtons = controlsEl.querySelectorAll<HTMLButtonElement>('[data-tcp-port]');

  const syncPortUi = () => {
    const p = Math.min(65535, Math.max(1, Number(portInput.value) || 443));
    portButtons.forEach((btn) => {
      const isSelected = Number(btn.dataset.tcpPort) === p;
      btn.classList.toggle('border-[#00ffff]/65', isSelected);
      btn.classList.toggle('bg-[#00ffff]/12', isSelected);
      btn.classList.toggle('text-[#00ffff]', isSelected);
      btn.classList.toggle('border-white/15', !isSelected);
      btn.classList.toggle('bg-[#050505]', !isSelected);
      btn.classList.toggle('text-[#bbb]', !isSelected);
    });
    const snippetEl = document.getElementById('cli-snippet');
    if (snippetEl) {
      const h = hostInput.value.trim() || 'google.com';
      const cnt = countSelect.value === 'continuous' ? 10 : Number(countSelect.value);
      snippetEl.textContent = `curl -s "${window.location.origin}/api/ping?host=${encodeURIComponent(h)}&mode=tcp&port=${p}&count=${cnt}"`;
    }
  };

  portButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      portInput.value = btn.dataset.tcpPort ?? '443';
      syncPortUi();
    });
  });
  portInput.addEventListener('input', syncPortUi);
  hostInput.addEventListener('input', syncPortUi);
  countSelect.addEventListener('change', syncPortUi);
  syncPortUi();

  stopBtn.addEventListener('click', () => {
    activeAbort?.abort();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const host = hostInput.value.trim();
    const targetPort = Math.min(65535, Math.max(1, Math.trunc(Number(portInput.value) || 443)));
    portInput.value = String(targetPort);
    const isContinuous = countSelect.value === 'continuous';
    const totalCount = isContinuous ? Number.POSITIVE_INFINITY : Number(countSelect.value) || 10;
    if (!host) return;

    activeAbort?.abort();
    const controller = new AbortController();
    activeAbort = controller;

    submitBtn.disabled = true;
    stopBtn.disabled = false;

    const samples: PingSample[] = [];
    const rawLines: string[] = [];
    let resolvedIp = '--';
    let methodLabel = `TCP:${targetPort}`;
    let method: 'icmp' | 'tcp' = 'tcp';
    let port: number | null = targetPort;
    let family = 'unknown';

    const renderLive = (inProgress: boolean, stopped = false) => {
      const stats = computeClientPingStats(samples);
      const visibleSamples = samples.slice(-40);
      const maxBar = Math.max(...visibleSamples.map((s) => s.rttMs ?? 0), 1);

      const summaryLines = [...rawLines.slice(-100)];
      if (!inProgress && samples.length > 0) {
        summaryLines.push(
          `--- ${host}:${port ?? targetPort} tcp-ping statistics ---`,
          `${stats.transmitted} probes transmitted, ${stats.received} received, ${stats.lossPercent}% loss${stopped ? ' (stopped)' : ''}`,
        );
        if (stats.minMs !== null && stats.avgMs !== null && stats.maxMs !== null) {
          summaryLines.push(
            `rtt min/avg/max/jitter = ${stats.minMs}/${stats.avgMs}/${stats.maxMs}/${stats.jitterMs ?? 0} ms`,
          );
        }
      }

      const jsonSummary = !inProgress
        ? {
            target: host,
            resolvedIp,
            family,
            method,
            port,
            ...stats,
            samples,
          }
        : undefined;

      const countHeading = isContinuous
        ? `PROBE TIMELINE (${samples.length} sent · continuous)`
        : `PROBE TIMELINE (${samples.length}/${totalCount})`;

      outputEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          ${statCard('RESOLVED IP', resolvedIp, 'cyan')}
          ${statCard('TARGET PORT', methodLabel, 'yellow')}
          ${statCard('AVG RTT', stats.avgMs !== null ? `${stats.avgMs} ms` : '--', 'white')}
          ${statCard('MIN / MAX', stats.minMs !== null ? `${stats.minMs} / ${stats.maxMs} ms` : '--', 'white')}
          ${statCard('JITTER', stats.jitterMs !== null ? `${stats.jitterMs} ms` : '--', 'cyan')}
          ${statCard('PACKET LOSS', `${stats.lossPercent}%`, stats.lossPercent === 0 ? 'green' : 'red')}
        </div>

        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-2.5">
          <div class="flex items-center justify-between font-fira text-[10px] uppercase tracking-[0.2em] text-[#858585]">
            <span>${countHeading}</span>
            ${
              inProgress
                ? `<span class="flex items-center gap-2 text-[#00ffff]"><span class="inline-block w-2 h-2 rounded-full bg-[#00ffff] animate-ping"></span>PROBING #${samples.length + 1}...</span>`
                : `<span class="${stopped ? 'text-[#f3eb2c]' : 'text-emerald-400'}">${stopped ? 'STOPPED' : 'COMPLETE'}</span>`
            }
          </div>
          ${visibleSamples
            .map((s) => {
              const pct = s.rttMs !== null ? Math.max(4, Math.round((s.rttMs / maxBar) * 100)) : 0;
              return `
                <div class="grid grid-cols-12 items-center gap-3 font-fira text-xs">
                  <span class="col-span-2 sm:col-span-1 text-[#858585]">#${s.seq}</span>
                  <div class="col-span-6 sm:col-span-8 h-2.5 rounded-full bg-white/5 overflow-hidden">
                    <div class="h-full rounded-full ${s.status === 'reply' ? 'bg-gradient-to-r from-[#f3eb2c] to-[#00ffff]' : 'bg-rose-500/70'}" style="width: ${s.status === 'reply' ? pct : 100}%"></div>
                  </div>
                  <span class="col-span-4 sm:col-span-3 text-right ${s.status === 'reply' ? 'text-white' : 'text-rose-400'}">
                    ${s.rttMs !== null ? `${s.rttMs.toFixed(2)} ms` : 'TIMEOUT'}
                  </span>
                </div>
              `;
            })
            .join('')}
        </div>

        ${rawOutputBlock('LIVE TERMINAL OUTPUT', summaryLines.join('\n') || `TCP PING ${host}:${targetPort}...`, jsonSummary)}
      `;

      if (!inProgress) {
        bindCopyButtons(outputEl, jsonSummary);
      }
    };

    renderLive(true);

    let stoppedByUser = false;
    try {
      for (let seq = 1; seq <= totalCount; seq++) {
        const data = await apiGet<PingResult>(
          `/api/ping?host=${encodeURIComponent(host)}&count=1&mode=tcp&port=${targetPort}&seq=${seq}`,
          controller.signal,
        );

        if (seq === 1) {
          resolvedIp = data.resolvedIp;
          method = data.method;
          port = data.port ?? targetPort;
          family = data.family;
          methodLabel = `TCP:${port}`;
          rawLines.push(
            `TCP PING ${data.target} (${data.resolvedIp}) port ${port} — ${isContinuous ? 'continuous' : `${totalCount} probes`}`,
          );
        }

        const sample = data.samples[0];
        if (sample) {
          samples.push(sample);
          rawLines.push(
            sample.status === 'reply' && sample.rttMs !== null
              ? `seq=${sample.seq} from ${resolvedIp}:${port ?? targetPort} time=${sample.rttMs.toFixed(2)} ms`
              : `seq=${sample.seq} ${resolvedIp}:${port ?? targetPort} timeout (${sample.detail})`,
          );
        }

        const hasMore = seq < totalCount;
        renderLive(hasMore);
        if (hasMore) {
          await sleepMs(isContinuous ? 450 : 160, controller.signal);
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        stoppedByUser = true;
      } else {
        showError(outputEl, (err as Error).message);
        submitBtn.disabled = false;
        stopBtn.disabled = true;
        return;
      }
    } finally {
      submitBtn.disabled = false;
      stopBtn.disabled = true;
    }

    if (samples.length > 0) {
      renderLive(false, stoppedByUser);
    }
  });
}

function mountTraceroute(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div class="md:col-span-5">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Destination Host or IP</label>
        <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. 1.1.1.1 or google.com" value="google.com" required />
      </div>
      <div class="md:col-span-2">
        <label for="trace-port" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">TCP Port</label>
        <input id="trace-port" type="number" min="1" max="65535" step="1" value="443" class="cyber-input" required />
      </div>
      <div class="md:col-span-2">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Max Hops</label>
        <select id="trace-hops" class="cyber-select w-full">
          <option value="12">12 hops</option>
          <option value="18" selected>18 hops</option>
          <option value="24">24 hops</option>
        </select>
      </div>
      <div class="md:col-span-3 flex items-center justify-center md:justify-end gap-2">
        ${ctaButton('TCP TRACE')}
        ${stopButton()}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  const hostInput = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!;
  const portInput = controlsEl.querySelector<HTMLInputElement>('#trace-port')!;
  const submitBtn = controlsEl.querySelector<HTMLButtonElement>('#tool-submit-btn')!;
  const stopBtn = controlsEl.querySelector<HTMLButtonElement>('#tool-stop-btn')!;

  const syncTraceCli = () => {
    const snippetEl = document.getElementById('cli-snippet');
    if (snippetEl) {
      const h = hostInput.value.trim() || 'google.com';
      const p = Math.min(65535, Math.max(1, Math.trunc(Number(portInput.value) || 443)));
      snippetEl.textContent = `curl -s "${window.location.origin}/api/traceroute?host=${encodeURIComponent(h)}&port=${p}"`;
    }
  };
  hostInput.addEventListener('input', syncTraceCli);
  portInput.addEventListener('input', syncTraceCli);

  stopBtn.addEventListener('click', () => {
    activeAbort?.abort();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const host = hostInput.value.trim();
    const tcpPort = Math.min(65535, Math.max(1, Math.trunc(Number(portInput.value) || 443)));
    portInput.value = String(tcpPort);
    const maxHops = Number(controlsEl.querySelector<HTMLSelectElement>('#trace-hops')!.value);
    if (!host) return;

    activeAbort?.abort();
    const controller = new AbortController();
    activeAbort = controller;

    submitBtn.disabled = true;
    stopBtn.disabled = false;

    const started = performance.now();
    const hops: TracerouteHop[] = [];
    const rawLines: string[] = [];
    let resolvedIp = '--';
    let family = 'unknown';
    let method: 'tcp-traceroute' | 'fallback' = 'tcp-traceroute';
    let completed = false;
    let note: string | null = null;
    let currentHop = 1;

    const renderLive = (inProgress: boolean, stopped = false) => {
      const elapsedMs = Math.round(performance.now() - started);
      const notice = note
        ? `<div class="rounded-xl border border-[#f3eb2c]/40 bg-[#f3eb2c]/10 p-3.5 font-fira text-xs text-[#f3eb2c]">${escapeHtml(note)}</div>`
        : '';

      const statusText = inProgress
        ? `HOP ${currentHop}...`
        : stopped
          ? 'STOPPED'
          : completed
            ? 'REACHED'
            : 'PARTIAL';
      const statusAccent: 'cyan' | 'yellow' | 'green' = inProgress
        ? 'cyan'
        : completed
          ? 'green'
          : 'yellow';

      const jsonSummary = !inProgress
        ? {
            target: host,
            resolvedIp,
            family,
            method,
            completed,
            note,
            hops,
            durationMs: elapsedMs,
          }
        : undefined;

      outputEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${statCard('DESTINATION IP', resolvedIp, 'cyan')}
          ${statCard('HOPS CAPTURED', String(hops.length), 'yellow')}
          ${statCard('STATUS', statusText, statusAccent)}
          ${statCard('ELAPSED', `${elapsedMs} ms`, 'white')}
        </div>
        ${notice}
        <div class="rounded-xl border border-white/10 bg-[#050505] overflow-x-auto">
          <table class="w-full text-left font-fira text-xs">
            <thead class="border-b border-white/10 text-[10px] uppercase tracking-[0.18em] text-[#858585]">
              <tr>
                <th class="px-4 py-2.5">HOP</th>
                <th class="px-4 py-2.5">ROUTER / IP</th>
                <th class="px-4 py-2.5 text-right">RTT</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/5">
              ${hops
                .map(
                  (h) => `
                  <tr class="hover:bg-white/[0.02]">
                    <td class="px-4 py-2 text-[#f3eb2c] font-bold">${h.hop}</td>
                    <td class="px-4 py-2 ${h.timedOut ? 'text-[#666]' : h.address === resolvedIp ? 'text-emerald-300 font-semibold' : 'text-white'}">${escapeHtml(h.address ?? '* * * (request timed out)')}</td>
                    <td class="px-4 py-2 text-right ${h.rttMs !== null ? 'text-[#00ffff]' : 'text-[#666]'}">${h.rttMs !== null ? `${h.rttMs.toFixed(2)} ms` : '--'}</td>
                  </tr>
                `,
                )
                .join('')}
              ${
                inProgress
                  ? `<tr>
                      <td class="px-4 py-2 text-[#00ffff] font-bold">${currentHop}</td>
                      <td colspan="2" class="px-4 py-2 text-[#00ffff]">
                        <span class="inline-flex items-center gap-2"><span class="inline-block w-2 h-2 rounded-full bg-[#00ffff] animate-ping"></span>Probing hop ${currentHop}...</span>
                      </td>
                    </tr>`
                  : ''
              }
            </tbody>
          </table>
        </div>
        ${rawOutputBlock('LIVE TRACEROUTE OUTPUT', rawLines.join('\n') || `traceroute to ${host}, ${maxHops} hops max...`, jsonSummary)}
      `;

      if (!inProgress) {
        bindCopyButtons(outputEl, jsonSummary);
      }
    };

    renderLive(true);

    let stoppedByUser = false;
    let consecutiveTimeouts = 0;

    try {
      for (let hopNum = 1; hopNum <= maxHops; hopNum++) {
        currentHop = hopNum;
        renderLive(true);

        const data = await apiGet<SingleTracerouteHopResult>(
          `/api/traceroute?host=${encodeURIComponent(host)}&hop=${hopNum}&port=${tcpPort}`,
          controller.signal,
        );

        if (hopNum === 1) {
          resolvedIp = data.resolvedIp;
          family = data.family;
          method = data.method;
          note = data.note;
          rawLines.push(`tcp traceroute to ${data.target} (${data.resolvedIp}) port ${data.port}, ${maxHops} hops max`);
          if (data.note) {
            rawLines.push(`[runtime notice] ${data.note}`);
          }
        }

        hops.push(data.hop);
        rawLines.push(data.hop.rawLine);

        if (data.hop.timedOut) {
          consecutiveTimeouts += 1;
        } else {
          consecutiveTimeouts = 0;
        }

        if (data.reached || data.method === 'fallback') {
          completed = !data.hop.timedOut;
          break;
        }

        // Stop early if destination firewall drops all probes for 4 hops in a row after hop 3
        if (hopNum >= 4 && consecutiveTimeouts >= 4) {
          break;
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        stoppedByUser = true;
      } else {
        showError(outputEl, (err as Error).message);
        submitBtn.disabled = false;
        stopBtn.disabled = true;
        return;
      }
    } finally {
      submitBtn.disabled = false;
      stopBtn.disabled = true;
    }

    renderLive(false, stoppedByUser);
  });
}

function mountDns(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div class="md:col-span-6">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Domain Name</label>
        <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. google.com" value="google.com" required />
      </div>
      <div class="md:col-span-3">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Record Type</label>
        <select id="dns-type" class="cyber-select w-full">
          <option value="ALL" selected>ALL (A, AAAA, MX, NS, TXT...)</option>
          <option value="A">A (IPv4)</option>
          <option value="AAAA">AAAA (IPv6)</option>
          <option value="MX">MX (Mail)</option>
          <option value="NS">NS (Nameserver)</option>
          <option value="TXT">TXT</option>
          <option value="CNAME">CNAME</option>
          <option value="SOA">SOA</option>
          <option value="CAA">CAA</option>
          <option value="SRV">SRV</option>
          <option value="PTR">PTR</option>
        </select>
      </div>
      <div class="md:col-span-3 flex justify-center md:justify-end">
        ${ctaButton('LOOKUP DNS')}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const host = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!.value.trim();
    const type = controlsEl.querySelector<HTMLSelectElement>('#dns-type')!.value;
    if (!host) return;

    activeAbort?.abort();
    activeAbort = new AbortController();
    showLoading(outputEl, `Querying ${type} DNS records for ${host}...`);

    try {
      const data = await apiGet<DnsLookupResult>(
        `/api/dns?host=${encodeURIComponent(host)}&type=${encodeURIComponent(type)}`,
        activeAbort.signal,
      );

      const rows =
        data.records.length > 0
          ? data.records
              .map(
                (r) => `
                <tr class="hover:bg-white/[0.02]">
                  <td class="px-4 py-2.5">
                    <span class="px-2 py-0.5 rounded bg-[#f3eb2c]/15 border border-[#f3eb2c]/35 text-[#f3eb2c] font-bold text-[10px]">${escapeHtml(r.type)}</span>
                  </td>
                  <td class="px-4 py-2.5 text-[#aaa]">${escapeHtml(r.name)}</td>
                  <td class="px-4 py-2.5 text-[#00ffff]">${r.ttl !== null ? `${r.ttl}s` : '--'}</td>
                  <td class="px-4 py-2.5 text-white break-all">${escapeHtml(r.data)}</td>
                </tr>
              `,
              )
              .join('')
          : `<tr><td colspan="4" class="px-4 py-6 text-center text-[#858585]">No ${escapeHtml(data.queryType)} records found for ${escapeHtml(data.host)}.</td></tr>`;

      const rawText = data.records
        .map((r) => `${r.name.padEnd(28)} ${String(r.ttl ?? '-').padEnd(6)} IN ${r.type.padEnd(6)} ${r.data}`)
        .join('\n');

      outputEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${statCard('DOMAIN', data.host, 'white')}
          ${statCard('RECORDS FOUND', String(data.records.length), 'yellow')}
          ${statCard('RESOLVER', data.resolver, 'cyan')}
          ${statCard('QUERY TIME', `${data.durationMs} ms`, 'white')}
        </div>
        <div class="rounded-xl border border-white/10 bg-[#050505] overflow-x-auto">
          <table class="w-full text-left font-fira text-xs">
            <thead class="border-b border-white/10 text-[10px] uppercase tracking-[0.18em] text-[#858585]">
              <tr>
                <th class="px-4 py-2.5">TYPE</th>
                <th class="px-4 py-2.5">NAME</th>
                <th class="px-4 py-2.5">TTL</th>
                <th class="px-4 py-2.5">VALUE</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/5">${rows}</tbody>
          </table>
        </div>
        ${rawOutputBlock('ZONE FORMAT OUTPUT', rawText || '; No records returned', data)}
      `;
      bindCopyButtons(outputEl, data);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  });
}

function mountWhois(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div class="md:col-span-9">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Domain Name or IP Address</label>
        <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. google.com or 1.1.1.1" value="google.com" required />
      </div>
      <div class="md:col-span-3 flex justify-center md:justify-end">
        ${ctaButton('WHOIS QUERY')}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!.value.trim();
    if (!query) return;

    activeAbort?.abort();
    activeAbort = new AbortController();
    showLoading(outputEl, `Querying WHOIS / RDAP registry for ${query}...`);

    try {
      const data = await apiGet<WhoisResult>(
        `/api/whois?query=${encodeURIComponent(query)}`,
        activeAbort.signal,
      );
      const s = data.summary;

      outputEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${statCard('REGISTRY SERVER', data.server, 'cyan')}
          ${statCard('PROTOCOL', data.source.toUpperCase(), 'yellow')}
          ${statCard('REGISTRAR / ORG', s.registrar ?? s.organization ?? s.netName ?? '--', 'white')}
          ${statCard('QUERY TIME', `${data.durationMs} ms`, 'white')}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          ${statCard('CREATED', s.created ?? '--', 'white')}
          ${statCard('UPDATED', s.updated ?? '--', 'white')}
          ${statCard('EXPIRES', s.expires ?? '--', 'yellow')}
          ${statCard(data.kind === 'ip' ? 'CIDR / RANGE' : 'COUNTRY', (data.kind === 'ip' ? s.cidr : s.country) ?? '--', 'cyan')}
        </div>

        ${
          s.nameServers.length > 0
            ? `<div class="rounded-xl border border-white/10 bg-[#050505] p-4">
                <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-2">NAME SERVERS</p>
                <div class="flex flex-wrap gap-2">
                  ${s.nameServers.map((ns) => `<span class="px-2.5 py-1 rounded bg-[#00ffff]/10 border border-[#00ffff]/30 font-fira text-xs text-[#00ffff]">${escapeHtml(ns)}</span>`).join('')}
                </div>
              </div>`
            : ''
        }

        ${rawOutputBlock('RAW WHOIS / RDAP RECORD', data.raw, data)}
      `;
      bindCopyButtons(outputEl, data);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  });
}

function mountPort(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="flex flex-col gap-3">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div class="md:col-span-5">
          <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Host or IP Address</label>
          <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. google.com or 1.1.1.1" value="google.com" required />
        </div>
        <div class="md:col-span-4">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <label for="port-list" class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">TCP Ports / Ranges (max ${MAX_PORTS_PER_SCAN})</label>
            <span id="port-count-badge" class="font-fira text-[10px] text-[#00ffff]">4 / ${MAX_PORTS_PER_SCAN}</span>
          </div>
          <input id="port-list" type="text" class="cyber-input" placeholder="e.g. 1,2,5-20 or 80, 443" value="80, 443, 22, 53" required />
        </div>
        <div class="md:col-span-3 flex justify-center md:justify-end">
          ${ctaButton('CHECK PORTS')}
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 font-fira text-[11px]">
        <span class="text-[#858585] text-[10px] uppercase tracking-wider mr-1">COMMON SETS:</span>
        ${PORT_PRESET_SETS.map(
          (set) => `
            <button
              type="button"
              data-port-set="${set.id}"
              title="${escapeHtml(set.expr)}"
              class="port-set-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/15 bg-[#050505] text-[#bbb] hover:border-[#00ffff]/55 hover:text-white transition-colors cursor-pointer"
            >
              <span>${escapeHtml(set.label)}</span>
              <span class="text-[10px] text-[#777]">${set.ports.length}</span>
            </button>
          `,
        ).join('')}
        <button
          type="button"
          id="port-clear-btn"
          class="px-2.5 py-1 rounded-md border border-rose-500/30 bg-rose-950/15 text-rose-300 hover:border-rose-400/60 transition-colors cursor-pointer"
        >
          CLEAR
        </button>
      </div>
    </form>
  `;

  const hostInput = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!;
  const portInput = controlsEl.querySelector<HTMLInputElement>('#port-list')!;
  const countBadge = controlsEl.querySelector<HTMLElement>('#port-count-badge')!;
  const setButtons = controlsEl.querySelectorAll<HTMLButtonElement>('[data-port-set]');

  const syncPortState = () => {
    const raw = portInput.value.trim();
    const parsed = raw ? parsePortExpression(raw) : { ports: [] };
    const currentSet = new Set(parsed.ports);

    if (!raw) {
      countBadge.textContent = `0 / ${MAX_PORTS_PER_SCAN}`;
      countBadge.className = 'font-fira text-[10px] text-[#777]';
    } else if (parsed.error) {
      countBadge.textContent = 'Invalid / >64';
      countBadge.title = parsed.error;
      countBadge.className = 'font-fira text-[10px] text-rose-400';
    } else {
      countBadge.textContent = `${parsed.ports.length} / ${MAX_PORTS_PER_SCAN}`;
      countBadge.title = '';
      countBadge.className = 'font-fira text-[10px] text-[#00ffff]';
    }

    setButtons.forEach((btn) => {
      const preset = PORT_PRESET_SETS.find((s) => s.id === btn.dataset.portSet);
      if (!preset) return;
      const allIncluded = preset.ports.every((p) => currentSet.has(p));
      btn.classList.toggle('border-[#00ffff]/65', allIncluded);
      btn.classList.toggle('bg-[#00ffff]/12', allIncluded);
      btn.classList.toggle('text-[#00ffff]', allIncluded);
      btn.classList.toggle('border-white/15', !allIncluded);
      btn.classList.toggle('bg-[#050505]', !allIncluded);
      btn.classList.toggle('text-[#bbb]', !allIncluded);
    });

    const snippetEl = document.getElementById('cli-snippet');
    if (snippetEl) {
      const h = hostInput.value.trim() || 'google.com';
      const p = raw || '80,443';
      snippetEl.textContent = `curl -s "${window.location.origin}/api/port?host=${encodeURIComponent(h)}&ports=${encodeURIComponent(p)}"`;
    }
  };

  setButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PORT_PRESET_SETS.find((s) => s.id === btn.dataset.portSet);
      if (!preset) return;
      const parsed = portInput.value.trim() ? parsePortExpression(portInput.value) : { ports: [] };
      const current = parsed.error ? new Set<number>() : new Set(parsed.ports);
      const allIncluded = preset.ports.every((p) => current.has(p));

      if (allIncluded) {
        preset.ports.forEach((p) => current.delete(p));
      } else {
        for (const p of preset.ports) {
          if (current.size >= MAX_PORTS_PER_SCAN) break;
          current.add(p);
        }
      }

      portInput.value = formatPortExpression(Array.from(current));
      syncPortState();
    });
  });

  controlsEl.querySelector<HTMLButtonElement>('#port-clear-btn')?.addEventListener('click', () => {
    portInput.value = '';
    syncPortState();
    portInput.focus();
  });

  portInput.addEventListener('input', syncPortState);
  hostInput.addEventListener('input', syncPortState);
  syncPortState();

  let lastResult: PortCheckResult | null = null;
  let statusFilter: 'all' | 'open' | 'closed' | 'filtered' = 'all';

  const renderPortResults = () => {
    if (!lastResult) return;
    const data = lastResult;
    const openCount = data.results.filter((r) => r.status === 'open').length;
    const closedCount = data.results.filter((r) => r.status === 'closed').length;
    const filteredCount = data.results.filter((r) => r.status === 'filtered').length;
    const visible =
      statusFilter === 'all' ? data.results : data.results.filter((r) => r.status === statusFilter);

    outputEl.innerHTML = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        ${statCard('RESOLVED IP', data.resolvedIp, 'cyan')}
        ${statCard('PORTS TESTED', String(data.results.length), 'white')}
        ${statCard('OPEN PORTS', String(openCount), openCount > 0 ? 'green' : 'yellow')}
        ${statCard('SCAN TIME', `${data.durationMs} ms`, 'white')}
      </div>

      ${
        data.results.length > 4
          ? `
            <div class="flex flex-wrap items-center gap-1.5 font-fira text-[11px]">
              ${(
                [
                  ['all', `ALL (${data.results.length})`],
                  ['open', `OPEN (${openCount})`],
                  ['closed', `CLOSED (${closedCount})`],
                  ['filtered', `FILTERED (${filteredCount})`],
                ] as const
              )
                .map(
                  ([key, label]) => `
                    <button
                      type="button"
                      data-port-filter="${key}"
                      class="px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                        statusFilter === key
                          ? 'border-[#00ffff]/60 bg-[#00ffff]/12 text-[#00ffff]'
                          : 'border-white/10 bg-[#050505] text-[#888] hover:text-white'
                      }"
                    >${label}</button>
                  `,
                )
                .join('')}
            </div>
          `
          : ''
      }

      ${
        visible.length === 0
          ? `<div class="rounded-xl border border-white/10 bg-[#050505] p-5 text-center font-fira text-xs text-[#777]">No ports with status "${statusFilter}".</div>`
          : `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              ${visible
                .map((r) => {
                  const badge =
                    r.status === 'open'
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                      : r.status === 'closed'
                        ? 'bg-[#f3eb2c]/15 border-[#f3eb2c]/40 text-[#f3eb2c]'
                        : 'bg-rose-500/15 border-rose-400/50 text-rose-300';
                  return `
                    <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex items-center justify-between gap-3">
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="font-fira text-base font-bold text-white">:${r.port}</span>
                          <span class="font-fira text-[11px] text-[#858585]">${escapeHtml(r.service)}</span>
                        </div>
                        <p class="font-fira text-[11px] text-[#858585] mt-1">${escapeHtml(r.detail)}</p>
                      </div>
                      <div class="text-right shrink-0">
                        <span class="inline-block px-2 py-0.5 rounded border font-fira text-[10px] font-bold uppercase ${badge}">${r.status}</span>
                        <div class="font-fira text-[11px] text-[#00ffff] mt-1">${r.latencyMs !== null ? `${r.latencyMs} ms` : '--'}</div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
      }
    `;

    outputEl.querySelectorAll<HTMLButtonElement>('[data-port-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = (btn.dataset.portFilter as typeof statusFilter) ?? 'all';
        renderPortResults();
      });
    });
  };

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const host = hostInput.value.trim();
    const ports = portInput.value.trim();
    if (!host || !ports) return;

    const parsed = parsePortExpression(ports);
    if (parsed.error) {
      showError(outputEl, parsed.error);
      return;
    }

    activeAbort?.abort();
    activeAbort = new AbortController();
    showLoading(outputEl, `Probing ${parsed.ports.length} TCP port(s) [${ports}] on ${host}...`);

    try {
      const data = await apiGet<PortCheckResult>(
        `/api/port?host=${encodeURIComponent(host)}&ports=${encodeURIComponent(ports)}`,
        activeAbort.signal,
      );
      lastResult = data;
      statusFilter = 'all';
      renderPortResults();
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  });
}

function mountReverse(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div class="md:col-span-9">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">IPv4 or IPv6 Address</label>
        <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. 1.1.1.1 or 8.8.8.8" value="${escapeHtml(visitorIp || '1.1.1.1')}" required />
      </div>
      <div class="md:col-span-3 flex justify-center md:justify-end">
        ${ctaButton('REVERSE DNS')}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ip = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!.value.trim();
    if (!ip) return;

    activeAbort?.abort();
    activeAbort = new AbortController();
    showLoading(outputEl, `Resolving PTR record for ${ip}...`);

    try {
      const data = await apiGet<ReverseLookupResult>(
        `/api/reverse?ip=${encodeURIComponent(ip)}`,
        activeAbort.signal,
      );

      outputEl.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${statCard('IP ADDRESS', data.ip, 'cyan')}
          ${statCard('PTR RECORDS', String(data.hostnames.length), data.hostnames.length > 0 ? 'yellow' : 'red')}
          ${statCard('QUERY TIME', `${data.durationMs} ms`, 'white')}
        </div>

        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-3">
          <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585]">ARPA QUERY: <span class="text-[#00ffff]">${escapeHtml(data.arpaName)}</span></p>
          ${
            data.forwardConfirmed.length > 0
              ? data.forwardConfirmed
                  .map(
                    (item) => `
                    <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/60 px-4 py-3 font-fira text-xs">
                      <div>
                        <div class="text-white font-bold">${escapeHtml(item.hostname)}</div>
                        <div class="text-[11px] text-[#858585] mt-0.5">Forward: ${escapeHtml(item.resolvedIps.join(', ') || 'none')}</div>
                      </div>
                      <span class="px-2.5 py-0.5 rounded border text-[10px] font-bold uppercase ${item.matches ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300' : 'bg-[#f3eb2c]/15 border-[#f3eb2c]/40 text-[#f3eb2c]'}">
                        ${item.matches ? 'FCrDNS VERIFIED' : 'NO FORWARD MATCH'}
                      </span>
                    </div>
                  `,
                  )
                  .join('')
              : `<p class="font-fira text-xs text-[#858585]">No PTR record configured for ${escapeHtml(data.ip)}.</p>`
          }
        </div>
      `;
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  });
}

function mountProxy(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div class="md:col-span-9">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">IP Address (leave blank to inspect your connection)</label>
        <input id="tool-primary-input" type="text" class="cyber-input" placeholder="Leave blank for your IP, or enter an IPv4/IPv6" value="${escapeHtml(visitorIp)}" />
      </div>
      <div class="md:col-span-3 flex justify-center md:justify-end">
        ${ctaButton('CHECK PROXY')}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ip = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!.value.trim();

    activeAbort?.abort();
    activeAbort = new AbortController();
    showLoading(outputEl, `Running proxy header, open port, and ASN diagnostics...`);

    try {
      const qs = ip ? `?ip=${encodeURIComponent(ip)}` : '';
      const data = await apiGet<ProxyCheckResult>(`/api/proxy${qs}`, activeAbort.signal);

      const riskAccent = data.riskLevel === 'high' ? 'red' : data.riskLevel === 'medium' ? 'yellow' : 'green';

      outputEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${statCard('INSPECTED IP', data.ip, 'cyan')}
          ${statCard('VERDICT', data.verdict.toUpperCase().replaceAll('-', ' '), riskAccent)}
          ${statCard('RISK LEVEL', data.riskLevel.toUpperCase(), riskAccent)}
          ${statCard('OPEN PROXY PORTS', String(data.openProxyPorts.length), data.openProxyPorts.length > 0 ? 'red' : 'green')}
        </div>

        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 font-fira text-xs text-white">
          ${escapeHtml(data.summary)}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="rounded-xl border border-white/10 bg-[#050505] p-4">
            <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#f3eb2c] mb-3">DETECTED FORWARDING HEADERS</p>
            ${
              data.detectedHeaders.length > 0
                ? `<dl class="flex flex-col gap-2 font-fira text-xs">
                    ${data.detectedHeaders
                      .map(
                        (h) =>
                          `<div class="flex justify-between gap-3 border-b border-white/5 pb-1.5"><dt class="text-[#858585]">${escapeHtml(h.header)}</dt><dd class="text-white text-right break-all">${escapeHtml(h.value)}</dd></div>`,
                      )
                      .join('')}
                  </dl>`
                : `<p class="font-fira text-xs text-[#858585]">None detected (or checking a remote IP).</p>`
            }
          </div>

          <div class="rounded-xl border border-white/10 bg-[#050505] p-4">
            <p class="font-fira text-[10px] uppercase tracking-[0.18em] text-[#00ffff] mb-3">NETWORK &amp; ASN SIGNALS</p>
            <dl class="flex flex-col gap-2 font-fira text-xs">
              <div class="flex justify-between gap-3 border-b border-white/5 pb-1.5"><dt class="text-[#858585]">ISP / Org</dt><dd class="text-white text-right">${escapeHtml(data.geo?.isp ?? data.geo?.org ?? '--')}</dd></div>
              <div class="flex justify-between gap-3 border-b border-white/5 pb-1.5"><dt class="text-[#858585]">ASN</dt><dd class="text-[#f3eb2c] text-right">${escapeHtml(data.geo?.asn ?? '--')}</dd></div>
              <div class="flex justify-between gap-3 border-b border-white/5 pb-1.5"><dt class="text-[#858585]">Location</dt><dd class="text-white text-right">${escapeHtml([data.geo?.city, data.geo?.country].filter(Boolean).join(', ') || '--')}</dd></div>
              <div class="flex justify-between gap-3"><dt class="text-[#858585]">Reverse DNS</dt><dd class="text-[#00ffff] text-right break-all">${escapeHtml(data.reverseHostnames.join(', ') || '--')}</dd></div>
            </dl>
          </div>
        </div>
      `;
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  });
}

function mountGeo(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  controlsEl.innerHTML = `
    <form id="tool-form" class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
      <div class="md:col-span-9">
        <label class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">IP Address or Domain</label>
        <input id="tool-primary-input" type="text" class="cyber-input" placeholder="e.g. 1.1.1.1 or google.com (blank = your IP)" value="${escapeHtml(visitorIp || 'google.com')}" />
      </div>
      <div class="md:col-span-3 flex justify-center md:justify-end">
        ${ctaButton('LOCATE IP')}
      </div>
    </form>
  `;

  const form = controlsEl.querySelector<HTMLFormElement>('#tool-form')!;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const target = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input')!.value.trim();

    activeAbort?.abort();
    activeAbort = new AbortController();
    showLoading(outputEl, `Looking up geolocation & ASN for ${target || 'your IP'}...`);

    try {
      const qs = target ? `?target=${encodeURIComponent(target)}` : '';
      const data = await apiGet<{ target: string; resolvedIp: string; geo: GeoInfo | null }>(
        `/api/geo${qs}`,
        activeAbort.signal,
      );
      const g = data.geo;

      outputEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          ${statCard('IP ADDRESS', data.resolvedIp, 'cyan')}
          ${statCard('COUNTRY', g?.country ? `${g.country}${g.countryCode ? ` (${g.countryCode})` : ''}` : '--', 'yellow')}
          ${statCard('CITY / REGION', [g?.city, g?.region].filter(Boolean).join(', ') || '--', 'white')}
          ${statCard('ASN', g?.asn ?? '--', 'cyan')}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          ${statCard('ISP', g?.isp ?? '--', 'white')}
          ${statCard('ORGANIZATION', g?.org ?? '--', 'white')}
          ${statCard('TIMEZONE', g?.timezone ?? '--', 'cyan')}
          ${statCard('COORDINATES', g?.latitude !== null && g?.latitude !== undefined && g?.longitude !== null && g?.longitude !== undefined ? `${g.latitude.toFixed(4)}, ${g.longitude.toFixed(4)}` : '--', 'yellow')}
        </div>

        ${rawOutputBlock('GEO TELEMETRY JSON', JSON.stringify(data, null, 2), data)}
      `;
      bindCopyButtons(outputEl, data);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(outputEl, (err as Error).message);
      }
    }
  });
}

function mountBandwidth(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  const regionNodes = resolveRegionNodes({ currentOrigin: window.location.origin });
  const selectedRegions = new Set<PrismaRegion>(['eu-central-1']);
  let selectedMode: TestSequenceMode = 'auto';
  let selectedDurationSec: number | null = 20;
  let latestTimeline: ChartSample[] = [];
  const latestNodeMetrics = new Map<PrismaRegion, NodeMetrics>();
  const latestLatencyMap = new Map<PrismaRegion, { latencyMs: number | null; reachable: boolean }>();
  const controller = new SpeedTestController();

  controlsEl.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 sm:gap-3">
        <div class="inline-flex rounded-lg border border-white/10 bg-[#050505] p-0.5 font-fira text-[11px]" role="group" aria-label="Test direction">
          <button type="button" data-speed-mode="auto" class="speed-mode-btn px-2.5 py-1 rounded-md uppercase tracking-wider cursor-pointer transition-colors">BOTH</button>
          <button type="button" data-speed-mode="download" class="speed-mode-btn px-2.5 py-1 rounded-md uppercase tracking-wider cursor-pointer transition-colors">DOWNLOAD</button>
          <button type="button" data-speed-mode="upload" class="speed-mode-btn px-2.5 py-1 rounded-md uppercase tracking-wider cursor-pointer transition-colors">UPLOAD</button>
        </div>

        <div class="inline-flex rounded-lg border border-white/10 bg-[#050505] p-0.5 font…59233 tokens truncated…rder border-white/15 bg-black font-fira text-[10px] uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 cursor-pointer">COPY VALUE</button>
          </div>
        </div>

        <div id="jb-tree-container" class="p-4 overflow-x-auto flex flex-col gap-0.5">
          ${renderNode(parsedValue, [], null, 0)}
        </div>
      </div>
    `;

    outputEl.querySelectorAll<HTMLButtonElement>('[data-jb-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.jbToggle;
        if (!p) return;
        if (expandedPaths.has(p)) {
          expandedPaths.delete(p);
        } else {
          expandedPaths.add(p);
        }
        renderTree();
      });
    });

    outputEl.querySelectorAll<HTMLButtonElement>('[data-jb-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.jbSelect;
        if (!p) return;
        selectedPath = p;
        selectedValue = pathValueMap.get(p);
        // Also toggle containers on click for smooth section-by-section browsing
        if (selectedValue !== null && typeof selectedValue === 'object') {
          if (expandedPaths.has(p)) {
            expandedPaths.delete(p);
          } else {
            expandedPaths.add(p);
          }
        }
        renderTree();
      });
    });

    const copyPathBtn = outputEl.querySelector<HTMLButtonElement>('#jb-copy-path');
    copyPathBtn?.addEventListener('click', () => {
      void copyText(selectedPath, copyPathBtn, 'COPY PATH');
    });

    const copyValBtn = outputEl.querySelector<HTMLButtonElement>('#jb-copy-val');
    copyValBtn?.addEventListener('click', () => {
      const text =
        typeof selectedValue === 'string'
          ? selectedValue
          : JSON.stringify(selectedValue, null, 2);
      void copyText(text, copyValBtn, 'COPY VALUE');
    });
  };

  const parseInput = (resetDepth = false) => {
    const raw = textarea.value;
    byteCountEl.textContent = formatBytes(new TextEncoder().encode(raw).length);
    if (!raw.trim()) {
      parseError = 'Enter or paste JSON to explore.';
      renderTree();
      return;
    }
    try {
      parsedValue = JSON.parse(raw);
      parseError = null;
      selectedPath = '$';
      selectedValue = parsedValue;
      if (resetDepth) setExpandedDepth(2);
      else expandedPaths.add('$');
    } catch (err) {
      parseError = err instanceof Error ? err.message : 'Syntax error';
    }
    renderTree();
  };

  toggleInputBtn.addEventListener('click', () => {
    inputCollapsed = !inputCollapsed;
    inputWrap.classList.toggle('hidden', inputCollapsed);
    toggleInputBtn.textContent = inputCollapsed ? 'SHOW INPUT' : 'HIDE INPUT';
  });

  textarea.addEventListener('input', () => parseInput(false));

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderTree();
  });

  controlsEl.querySelector('#jb-expand-all')?.addEventListener('click', () => {
    setExpandedDepth(Number.POSITIVE_INFINITY);
    renderTree();
  });

  controlsEl.querySelector('#jb-collapse-all')?.addEventListener('click', () => {
    // Keep root open so every top-level section is collapsed and ready to expand one by one
    setExpandedDepth(1);
    renderTree();
  });

  controlsEl.querySelectorAll<HTMLButtonElement>('[data-jb-depth]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = Number(btn.dataset.jbDepth ?? '2');
      setExpandedDepth(d);
      renderTree();
    });
  });

  controlsEl.querySelector('#jb-sample-btn')?.addEventListener('click', () => {
    textarea.value = sampleJson;
    parseInput(true);
  });

  controlsEl.querySelector('#jb-format-btn')?.addEventListener('click', () => {
    if (!parseError) {
      textarea.value = JSON.stringify(parsedValue, null, 2);
      byteCountEl.textContent = formatBytes(new TextEncoder().encode(textarea.value).length);
    }
  });

  controlsEl.querySelector('#jb-minify-btn')?.addEventListener('click', () => {
    if (!parseError) {
      textarea.value = JSON.stringify(parsedValue);
      byteCountEl.textContent = formatBytes(new TextEncoder().encode(textarea.value).length);
    }
  });

  controlsEl.querySelector('#jb-clear-btn')?.addEventListener('click', () => {
    textarea.value = '';
    searchInput.value = '';
    searchQuery = '';
    parseInput(false);
    if (inputCollapsed) {
      inputCollapsed = false;
      inputWrap.classList.remove('hidden');
      toggleInputBtn.textContent = 'HIDE INPUT';
    }
    textarea.focus();
  });

  renderTree();
}

function mountSoil(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  const inputs: SoilInputs = { ...DEFAULT_SOIL_INPUTS };
  let customBagLitres = 40;
  let customBagPrice = 0;

  const unitOptions = (selected: SoilLengthUnit) =>
    (
      [
        ['m', 'Meters (m)'],
        ['cm', 'Centimeters (cm)'],
        ['mm', 'Millimeters (mm)'],
        ['ft', 'Feet (ft)'],
        ['in', 'Inches (in)'],
        ['yd', 'Yards (yd)'],
      ] as const
    )
      .map(
        ([u, label]) =>
          `<option value="${u}"${u === selected ? ' selected' : ''}>${label}</option>`,
      )
      .join('');

  controlsEl.innerHTML = `
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-1.5 font-fira text-[11px]">
        <span class="text-[#858585] text-[10px] uppercase tracking-wider mr-1">PRESETS:</span>
        <button type="button" data-soil-preset="1.2,m,1.2,m,30,cm" class="px-2.5 py-1 rounded-md border border-white/15 bg-[#050505] text-[#bbb] hover:border-[#00ffff]/60 hover:text-[#00ffff] cursor-pointer">1.2×1.2m × 30cm</button>
        <button type="button" data-soil-preset="2.4,m,1.2,m,30,cm" class="px-2.5 py-1 rounded-md border border-white/15 bg-[#050505] text-[#bbb] hover:border-[#00ffff]/60 hover:text-[#00ffff] cursor-pointer">2.4×1.2m × 30cm (8×4ft)</button>
        <button type="button" data-soil-preset="3,m,1.2,m,45,cm" class="px-2.5 py-1 rounded-md border border-white/15 bg-[#050505] text-[#bbb] hover:border-[#00ffff]/60 hover:text-[#00ffff] cursor-pointer">3×1.2m × 45cm Deep</button>
        <button type="button" data-soil-preset="10,m,5,m,5,cm" class="px-2.5 py-1 rounded-md border border-white/15 bg-[#050505] text-[#bbb] hover:border-[#f3eb2c]/60 hover:text-[#f3eb2c] cursor-pointer">10×5m × 5cm Lawn</button>
      </div>

      <div class="rounded-xl border border-white/10 bg-[#050505] p-4 sm:p-5 flex flex-col gap-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label for="soil-shape" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Bed Shape</label>
            <select id="soil-shape" class="cyber-select w-full">
              <option value="rectangle" selected>Rectangle / Raised Bed</option>
              <option value="circle">Circle / Round Planter</option>
              <option value="triangle">Triangle / Corner Bed</option>
            </select>
          </div>
          <div class="sm:col-span-1 lg:col-span-2">
            <label for="soil-material" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Soil / Compost / Mulch Mix</label>
            <select id="soil-material" class="cyber-select w-full">
              ${SOIL_MATERIALS.map(
                (m) =>
                  `<option value="${m.id}"${m.id === inputs.material ? ' selected' : ''}>${escapeHtml(m.label)} (${m.densityKgPerM3} kg/m³)</option>`,
              ).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label for="soil-beds" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Beds Qty</label>
              <input id="soil-beds" type="number" min="1" max="1000" step="1" value="${inputs.beds}" class="cyber-input" />
            </div>
            <div>
              <label for="soil-buffer" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#858585] mb-1.5">Settling +%</label>
              <select id="soil-buffer" class="cyber-select w-full">
                <option value="0">0%</option>
                <option value="10" selected>+10%</option>
                <option value="15">+15%</option>
                <option value="20">+20%</option>
              </select>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5 border-t border-white/10 pt-4">
          <div>
            <label id="soil-length-label" for="soil-length" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#00ffff] mb-1.5">Length</label>
            <div class="flex gap-2">
              <input id="soil-length" type="number" min="0" step="any" value="${inputs.length}" class="cyber-input flex-1 min-w-0" />
              <select id="soil-length-unit" aria-label="Length unit" class="cyber-select w-36 shrink-0">
                ${unitOptions(inputs.lengthUnit)}
              </select>
            </div>
          </div>

          <div id="soil-width-wrap">
            <label id="soil-width-label" for="soil-width" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#00ffff] mb-1.5">Width</label>
            <div class="flex gap-2">
              <input id="soil-width" type="number" min="0" step="any" value="${inputs.width}" class="cyber-input flex-1 min-w-0" />
              <select id="soil-width-unit" aria-label="Width unit" class="cyber-select w-36 shrink-0">
                ${unitOptions(inputs.widthUnit)}
              </select>
            </div>
          </div>

          <div>
            <label for="soil-depth" class="block font-fira text-[10px] uppercase tracking-[0.18em] text-[#f3eb2c] mb-1.5">Depth / Thickness</label>
            <div class="flex gap-2">
              <input id="soil-depth" type="number" min="0" step="any" value="${inputs.depth}" class="cyber-input flex-1 min-w-0" />
              <select id="soil-depth-unit" aria-label="Depth unit" class="cyber-select w-36 shrink-0">
                ${unitOptions(inputs.depthUnit)}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const shapeEl = controlsEl.querySelector<HTMLSelectElement>('#soil-shape')!;
  const materialEl = controlsEl.querySelector<HTMLSelectElement>('#soil-material')!;
  const bedsEl = controlsEl.querySelector<HTMLInputElement>('#soil-beds')!;
  const bufferEl = controlsEl.querySelector<HTMLSelectElement>('#soil-buffer')!;
  const lengthEl = controlsEl.querySelector<HTMLInputElement>('#soil-length')!;
  const lengthUnitEl = controlsEl.querySelector<HTMLSelectElement>('#soil-length-unit')!;
  const widthWrapEl = controlsEl.querySelector<HTMLElement>('#soil-width-wrap')!;
  const lengthLabelEl = controlsEl.querySelector<HTMLElement>('#soil-length-label')!;
  const widthLabelEl = controlsEl.querySelector<HTMLElement>('#soil-width-label')!;
  const widthEl = controlsEl.querySelector<HTMLInputElement>('#soil-width')!;
  const widthUnitEl = controlsEl.querySelector<HTMLSelectElement>('#soil-width-unit')!;
  const depthEl = controlsEl.querySelector<HTMLInputElement>('#soil-depth')!;
  const depthUnitEl = controlsEl.querySelector<HTMLSelectElement>('#soil-depth-unit')!;

  const syncShapeLabels = () => {
    if (inputs.shape === 'circle') {
      lengthLabelEl.textContent = 'Diameter';
      widthWrapEl.classList.add('hidden');
    } else if (inputs.shape === 'triangle') {
      lengthLabelEl.textContent = 'Base';
      widthLabelEl.textContent = 'Height';
      widthWrapEl.classList.remove('hidden');
    } else {
      lengthLabelEl.textContent = 'Length';
      widthLabelEl.textContent = 'Width';
      widthWrapEl.classList.remove('hidden');
    }
  };

  outputEl.innerHTML = `
    <div id="soil-stats-output" class="flex flex-col gap-5"></div>
    <div class="rounded-xl border border-white/10 bg-[#050505] p-4 sm:p-5 flex flex-col gap-3">
      <p class="font-fira text-[10px] font-bold uppercase tracking-[0.2em] text-[#00ffff]">CUSTOM BAG &amp; COST ESTIMATOR</p>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label for="soil-custom-bag" class="block font-fira text-[10px] uppercase tracking-wider text-[#858585] mb-1.5">Bag Size (Litres)</label>
          <input id="soil-custom-bag" type="number" min="1" max="5000" step="1" value="${customBagLitres}" class="cyber-input" />
        </div>
        <div>
          <label for="soil-custom-price" class="block font-fira text-[10px] uppercase tracking-wider text-[#858585] mb-1.5">Price per Bag (€ optional)</label>
          <input id="soil-custom-price" type="number" min="0" step="0.5" value="" placeholder="e.g. 8.50" class="cyber-input" />
        </div>
        <div id="soil-custom-summary" class="rounded-lg border border-[#f3eb2c]/30 bg-black/60 px-3.5 py-2.5 font-fira text-xs"></div>
      </div>
    </div>
  `;

  const statsOutEl = outputEl.querySelector<HTMLElement>('#soil-stats-output')!;
  const customBagEl = outputEl.querySelector<HTMLInputElement>('#soil-custom-bag')!;
  const customPriceEl = outputEl.querySelector<HTMLInputElement>('#soil-custom-price')!;
  const customSummaryEl = outputEl.querySelector<HTMLElement>('#soil-custom-summary')!;

  const fmt = (n: number, digits = 2) =>
    new Intl.NumberFormat('en-IE', { maximumFractionDigits: digits }).format(n);

  const renderCustomSummary = (litres: number) => {
    const size = Math.max(1, Number(customBagLitres) || 40);
    const bags = litres > 0 ? Math.ceil(litres / size) : 0;
    const price = Math.max(0, Number(customBagPrice) || 0);
    const totalCost = bags * price;
    customSummaryEl.innerHTML = `
      <span class="text-[#858585] text-[10px] uppercase tracking-wider block">NEEDED (${size}L BAGS)</span>
      <span class="text-base font-bold text-[#f3eb2c]">${bags} bag${bags === 1 ? '' : 's'}</span>
      ${price > 0 ? `<span class="text-emerald-400 ml-2 font-bold">· €${fmt(totalCost, 2)}</span>` : ''}
    `;
  };

  const renderOutput = () => {
    const res = calculateSoilVolume(inputs);
    renderCustomSummary(res.litres);

    statsOutEl.innerHTML = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        ${statCard('TOTAL LITRES', `${fmt(res.litres, 0)} L`, 'green')}
        ${statCard('CUBIC METERS', `${fmt(res.volumeM3, 3)} m³`, 'yellow')}
        ${statCard('EST. WEIGHT', `${fmt(res.weightTonnes, 2)} t (${fmt(res.weightKg, 0)} kg)`, 'cyan')}
        ${statCard('SURFACE AREA', `${fmt(res.areaM2, 2)} m²`, 'white')}
      </div>

      <div class="rounded-xl border border-white/10 bg-[#050505] overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-black/60">
          <span class="font-fira text-[10px] font-bold uppercase tracking-[0.2em] text-[#858585]">BAGS &amp; BULK ORDER GUIDE</span>
          <span class="font-fira text-[11px] text-[#777]">${escapeHtml(res.material.note)}${inputs.bufferPercent > 0 ? ` · includes +${inputs.bufferPercent}% settling` : ''}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/8">
          ${res.bags
            .map(
              (b) => `
                <div class="p-4 flex flex-col justify-between gap-1">
                  <span class="font-fira text-[10px] uppercase tracking-wider text-[#858585]">${escapeHtml(b.label)}</span>
                  <span class="font-fira text-2xl font-black ${b.litresPerBag === 850 ? 'text-[#f3eb2c]' : 'text-white'}">${b.bagsNeeded}</span>
                  <span class="font-fira text-[10px] text-[#666]">Exact: ${fmt(b.bagsExact, 2)}</span>
                </div>
              `,
            )
            .join('')}
        </div>
        <div class="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2.5 border-t border-white/10 bg-black/40 font-fira text-[11px] text-[#858585]">
          <span>Imperial: <strong class="text-white">${fmt(res.cubicFeet, 1)} ft³</strong> / <strong class="text-white">${fmt(res.cubicYards, 2)} yd³</strong></span>
          <span>Base (0% buffer): <strong class="text-[#00ffff]">${fmt(res.baseVolumeM3 * 1000, 0)} L</strong> (${fmt(res.baseVolumeM3, 3)} m³)</span>
        </div>
      </div>
    `;
  };

  const syncInputs = () => {
    inputs.shape = shapeEl.value as SoilShape;
    inputs.material = materialEl.value as SoilMaterialId;
    inputs.beds = Math.max(1, Number(bedsEl.value) || 1);
    inputs.bufferPercent = Number(bufferEl.value) || 0;
    inputs.length = Number(lengthEl.value) || 0;
    inputs.lengthUnit = lengthUnitEl.value as SoilLengthUnit;
    inputs.width = Number(widthEl.value) || 0;
    inputs.widthUnit = widthUnitEl.value as SoilLengthUnit;
    inputs.depth = Number(depthEl.value) || 0;
    inputs.depthUnit = depthUnitEl.value as SoilLengthUnit;
    syncShapeLabels();
    renderOutput();
  };

  [
    shapeEl,
    materialEl,
    bedsEl,
    bufferEl,
    lengthEl,
    lengthUnitEl,
    widthEl,
    widthUnitEl,
    depthEl,
    depthUnitEl,
  ].forEach((el) => {
    el.addEventListener('input', syncInputs);
    el.addEventListener('change', syncInputs);
  });

  controlsEl.querySelectorAll<HTMLButtonElement>('[data-soil-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [l, lu, w, wu, d, du] = (btn.dataset.soilPreset ?? '').split(',');
      shapeEl.value = 'rectangle';
      lengthEl.value = l;
      lengthUnitEl.value = lu;
      widthEl.value = w;
      widthUnitEl.value = wu;
      depthEl.value = d;
      depthUnitEl.value = du;
      syncInputs();
    });
  });

  customBagEl.addEventListener('input', () => {
    customBagLitres = Number(customBagEl.value) || 40;
    renderCustomSummary(calculateSoilVolume(inputs).litres);
  });

  customPriceEl.addEventListener('input', () => {
    customBagPrice = Number(customPriceEl.value) || 0;
    renderCustomSummary(calculateSoilVolume(inputs).litres);
  });

  syncShapeLabels();
  renderOutput();
}

function mountPassword(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  outputEl.innerHTML = '';

  let pwType: PasswordType = 'random';
  const randomOpts: RandomPasswordOptions = { ...DEFAULT_RANDOM_OPTIONS };
  const memorableOpts: MemorablePasswordOptions = { ...DEFAULT_MEMORABLE_OPTIONS };
  const pinOpts: PinPasswordOptions = { ...DEFAULT_PIN_OPTIONS };
  let currentResult: PasswordResult = generatePassword({ type: 'random', random: randomOpts });
  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  const strengthColor = (strength: PasswordResult['strength']): string => {
    switch (strength) {
      case 'Weak':
        return 'text-rose-400 border-rose-500/35 bg-rose-950/30';
      case 'Fair':
        return 'text-amber-300 border-amber-500/35 bg-amber-950/30';
      case 'Good':
        return 'text-[#f3eb2c] border-[#f3eb2c]/35 bg-[#f3eb2c]/10';
      case 'Strong':
        return 'text-[#00ffff] border-[#00ffff]/35 bg-[#00ffff]/10';
      case 'Very Strong':
        return 'text-emerald-400 border-emerald-500/35 bg-emerald-950/30';
    }
  };

  const renderTokensHtml = (result: PasswordResult): string => {
    return result.tokens
      .map((t) => {
        const ch = escapeHtml(t.char);
        if (t.kind === 'number') {
          return `<span class="text-[#38bdf8]">${ch}</span>`;
        }
        if (t.kind === 'symbol') {
          return `<span class="text-[#f3eb2c]">${ch}</span>`;
        }
        return `<span class="text-white">${ch}</span>`;
      })
      .join('');
  };

  const syncCliSnippet = () => {
    const snippetEl = document.getElementById('cli-snippet');
    if (!snippetEl) return;
    const origin = window.location.origin;
    if (pwType === 'random') {
      snippetEl.textContent = `curl -s "${origin}/api/password?type=random&length=${randomOpts.length}&numbers=${randomOpts.numbers}&symbols=${randomOpts.symbols}"`;
    } else if (pwType === 'memorable') {
      snippetEl.textContent = `curl -s "${origin}/api/password?type=memorable&words=${memorableOpts.words}&separator=${memorableOpts.separator}&capitalize=${memorableOpts.capitalize}&includeNumber=${memorableOpts.includeNumber}"`;
    } else {
      snippetEl.textContent = `curl -s "${origin}/api/password?type=pin&length=${pinOpts.length}"`;
    }
  };

  const renderToggle = (id: string, label: string, checked: boolean): string => `
    <label for="${id}" class="inline-flex items-center gap-3 cursor-pointer select-none">
      <span class="font-inter text-sm text-[#a8a8a8]">${escapeHtml(label)}</span>
      <button
        id="${id}"
        type="button"
        role="switch"
        aria-checked="${checked ? 'true' : 'false'}"
        aria-label="${escapeHtml(label)}"
        class="pw-toggle"
      >
        <span class="pw-toggle-knob" aria-hidden="true"></span>
      </button>
    </label>
  `;

  const renderCard = () => {
    const sliderMin =
      pwType === 'random' ? RANDOM_LENGTH_MIN : pwType === 'memorable' ? MEMORABLE_WORDS_MIN : PIN_LENGTH_MIN;
    const sliderMax =
      pwType === 'random' ? RANDOM_LENGTH_MAX : pwType === 'memorable' ? MEMORABLE_WORDS_MAX : PIN_LENGTH_MAX;
    const sliderVal =
      pwType === 'random' ? randomOpts.length : pwType === 'memorable' ? memorableOpts.words : pinOpts.length;
    const sliderLabel = pwType === 'memorable' ? 'Words' : 'Characters';
    const sliderPct = ((sliderVal - sliderMin) / (sliderMax - sliderMin)) * 100;

    const tabs: Array<{ id: PasswordType; label: string; icon: typeof Shuffle }> = [
      { id: 'random', label: 'Random', icon: Shuffle },
      { id: 'memorable', label: 'Memorable', icon: Lightbulb },
      { id: 'pin', label: 'PIN', icon: Hash },
    ];

    const optionsRowHtml =
      pwType === 'random'
        ? `
          <div class="border-t border-white/10 pt-5 pb-1 flex flex-wrap items-center gap-x-8 gap-y-4">
            ${renderToggle('pw-opt-numbers', 'Numbers', randomOpts.numbers)}
            ${renderToggle('pw-opt-symbols', 'Symbols', randomOpts.symbols)}
          </div>
        `
        : pwType === 'memorable'
          ? `
            <div class="border-t border-white/10 pt-5 pb-1 flex flex-wrap items-center justify-between gap-4">
              <div class="flex flex-wrap items-center gap-x-7 gap-y-3">
                ${renderToggle('pw-opt-capitalize', 'Capitalize', memorableOpts.capitalize)}
                ${renderToggle('pw-opt-inc-num', 'Numbers', memorableOpts.includeNumber)}
              </div>
              <label class="inline-flex items-center gap-2.5">
                <span class="font-inter text-sm text-[#a8a8a8]">Separator</span>
                <select id="pw-opt-sep" class="cyber-select !py-1.5 !pl-3 !pr-8 !text-xs">
                  <option value="hyphen" ${memorableOpts.separator === 'hyphen' ? 'selected' : ''}>Hyphen (-)</option>
                  <option value="space" ${memorableOpts.separator === 'space' ? 'selected' : ''}>Space ( )</option>
                  <option value="period" ${memorableOpts.separator === 'period' ? 'selected' : ''}>Period (.)</option>
                  <option value="underscore" ${memorableOpts.separator === 'underscore' ? 'selected' : ''}>Underscore (_)</option>
                  <option value="none" ${memorableOpts.separator === 'none' ? 'selected' : ''}>None</option>
                </select>
              </label>
            </div>
          `
          : '';

    const sizeClass =
      currentResult.length > 44
        ? 'text-sm sm:text-base'
        : currentResult.length > 26
          ? 'text-base sm:text-xl'
          : 'text-xl sm:text-2xl';

    controlsEl.innerHTML = `
      <div class="max-w-xl mx-auto rounded-2xl border border-white/15 bg-[#07090d] p-5 sm:p-7 shadow-[0_0_40px_rgba(0,255,255,0.06)] flex flex-col gap-5">
        <!-- Password Type Selector -->
        <div class="flex flex-col gap-3">
          <p class="font-inter text-sm font-semibold text-white">Choose password type</p>
          <div role="tablist" aria-label="Password type" class="grid grid-cols-3 gap-1.5 rounded-xl bg-white/[0.06] border border-white/10 p-1.5">
            ${tabs
              .map((t) => {
                const active = pwType === t.id;
                return `
                  <button
                    type="button"
                    role="tab"
                    data-pw-type="${t.id}"
                    aria-selected="${active ? 'true' : 'false'}"
                    class="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-inter text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-[#101824] text-white border border-[#00ffff]/55 shadow-[0_0_16px_rgba(0,255,255,0.14)]'
                        : 'text-[#9a9a9a] hover:text-white border border-transparent'
                    }"
                  >
                    <span class="${active ? 'text-[#00ffff]' : 'text-[#888]'} inline-flex shrink-0">${renderIconSvg(t.icon, 15)}</span>
                    <span>${t.label}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Customize Section -->
        <div class="flex flex-col gap-5">
          <p class="font-inter text-sm font-semibold text-white">Customize your new password</p>

          <div class="border-t border-white/10 pt-5 flex items-center gap-4">
            <label for="pw-length-slider" class="font-inter text-sm text-[#a8a8a8] shrink-0 min-w-[78px]">${sliderLabel}</label>
            <input
              id="pw-length-slider"
              type="range"
              min="${sliderMin}"
              max="${sliderMax}"
              value="${sliderVal}"
              style="--slider-pct: ${sliderPct.toFixed(2)}%"
              class="pw-range flex-1"
            />
            <input
              id="pw-length-num"
              type="number"
              min="${sliderMin}"
              max="${sliderMax}"
              value="${sliderVal}"
              aria-label="${sliderLabel} count"
              class="w-16 h-10 rounded-xl border border-white/15 bg-black/85 text-center font-fira text-sm font-semibold text-white outline-none transition-colors focus:border-[#00ffff]/75"
            />
          </div>

          ${optionsRowHtml}
        </div>

        <!-- Generated Password Display -->
        <div class="border-t border-white/10 pt-5 flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <p class="font-inter text-sm font-semibold text-white">Generated password</p>
            <span id="pw-strength-badge" class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-fira text-[10px] font-semibold uppercase tracking-wider ${strengthColor(currentResult.strength)}">
              <span>${currentResult.strength}</span>
              <span class="opacity-60">·</span>
              <span>${Math.round(currentResult.entropyBits)} bits</span>
            </span>
          </div>

          <div
            id="pw-display-box"
            role="status"
            aria-live="polite"
            title="Click to copy password"
            class="min-h-[88px] rounded-xl border border-white/15 bg-black/85 px-5 py-4 flex items-center justify-center text-center cursor-pointer transition-colors hover:border-[#00ffff]/45"
          >
            <code id="pw-display-text" class="font-fira ${sizeClass} font-semibold tracking-wider break-all leading-relaxed select-all">${renderTokensHtml(currentResult)}</code>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            id="pw-copy-btn"
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f3eb2c] px-5 py-3.5 font-inter text-sm font-bold text-black shadow-[0_0_24px_rgba(243,235,44,0.22)] transition-all hover:bg-[#fbf36a] active:scale-[0.99] cursor-pointer"
          >
            <span id="pw-copy-icon" class="inline-flex">${renderIconSvg(Copy, 15)}</span>
            <span id="pw-copy-label">Copy password</span>
          </button>

          <button
            id="pw-refresh-btn"
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-[#00ffff]/60 bg-black/60 px-5 py-3.5 font-inter text-sm font-semibold text-[#00ffff] transition-all hover:bg-[#00ffff]/10 hover:border-[#00ffff] active:scale-[0.99] cursor-pointer"
          >
            <span class="inline-flex">${renderIconSvg(RefreshCw, 15)}</span>
            <span>Refresh password</span>
          </button>
        </div>
      </div>
    `;

    bindCardEvents();
    syncCliSnippet();
  };

  const updateGeneratedDisplay = () => {
    currentResult = generatePassword({
      type: pwType,
      random: randomOpts,
      memorable: memorableOpts,
      pin: pinOpts,
    });

    const textEl = document.getElementById('pw-display-text');
    const badgeEl = document.getElementById('pw-strength-badge');
    if (textEl) {
      const sizeClass =
        currentResult.length > 44
          ? 'text-sm sm:text-base'
          : currentResult.length > 26
            ? 'text-base sm:text-xl'
            : 'text-xl sm:text-2xl';
      textEl.className = `font-fira ${sizeClass} font-semibold tracking-wider break-all leading-relaxed select-all`;
      textEl.innerHTML = renderTokensHtml(currentResult);
    }
    if (badgeEl) {
      badgeEl.className = `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-fira text-[10px] font-semibold uppercase tracking-wider ${strengthColor(currentResult.strength)}`;
      badgeEl.innerHTML = `<span>${currentResult.strength}</span><span class="opacity-60">·</span><span>${Math.round(currentResult.entropyBits)} bits</span>`;
    }
    syncCliSnippet();
  };

  const triggerCopy = async () => {
    const labelEl = document.getElementById('pw-copy-label');
    const iconEl = document.getElementById('pw-copy-icon');
    if (!labelEl || !iconEl) return;
    if (copyTimer) clearTimeout(copyTimer);

    try {
      await navigator.clipboard.writeText(currentResult.password);
      labelEl.textContent = 'Copied!';
      iconEl.innerHTML = renderIconSvg(Check, 15);
    } catch {
      labelEl.textContent = 'Copy failed';
    }

    copyTimer = setTimeout(() => {
      labelEl.textContent = 'Copy password';
      iconEl.innerHTML = renderIconSvg(Copy, 15);
      copyTimer = null;
    }, 1500);
  };

  const bindCardEvents = () => {
    controlsEl.querySelectorAll<HTMLButtonElement>('[data-pw-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.pwType as PasswordType;
        if (next === pwType) return;
        pwType = next;
        currentResult = generatePassword({
          type: pwType,
          random: randomOpts,
          memorable: memorableOpts,
          pin: pinOpts,
        });
        renderCard();
      });
    });

    const sliderEl = document.getElementById('pw-length-slider') as HTMLInputElement | null;
    const numEl = document.getElementById('pw-length-num') as HTMLInputElement | null;

    const applyCount = (raw: number, clampInputField: boolean) => {
      const min =
        pwType === 'random' ? RANDOM_LENGTH_MIN : pwType === 'memorable' ? MEMORABLE_WORDS_MIN : PIN_LENGTH_MIN;
      const max =
        pwType === 'random' ? RANDOM_LENGTH_MAX : pwType === 'memorable' ? MEMORABLE_WORDS_MAX : PIN_LENGTH_MAX;
      const clamped = Math.min(max, Math.max(min, Math.round(raw)));
      if (pwType === 'random') randomOpts.length = clamped;
      else if (pwType === 'memorable') memorableOpts.words = clamped;
      else pinOpts.length = clamped;

      if (sliderEl) {
        sliderEl.value = String(clamped);
        const pct = ((clamped - min) / (max - min)) * 100;
        sliderEl.style.setProperty('--slider-pct', `${pct.toFixed(2)}%`);
      }
      if (numEl && clampInputField) {
        numEl.value = String(clamped);
      }
      updateGeneratedDisplay();
    };

    sliderEl?.addEventListener('input', () => {
      applyCount(Number(sliderEl.value), true);
    });

    numEl?.addEventListener('input', () => {
      const parsed = Number(numEl.value);
      if (Number.isFinite(parsed) && numEl.value.trim() !== '') {
        applyCount(parsed, false);
      }
    });

    numEl?.addEventListener('blur', () => {
      const parsed = Number(numEl.value);
      const fallback =
        pwType === 'random' ? randomOpts.length : pwType === 'memorable' ? memorableOpts.words : pinOpts.length;
      applyCount(Number.isFinite(parsed) && numEl.value.trim() !== '' ? parsed : fallback, true);
    });

    const bindSwitch = (id: string, getVal: () => boolean, setVal: (next: boolean) => void) => {
      const el = document.getElementById(id);
      el?.addEventListener('click', () => {
        const next = !getVal();
        setVal(next);
        el.setAttribute('aria-checked', next ? 'true' : 'false');
        updateGeneratedDisplay();
      });
    };

    bindSwitch('pw-opt-numbers', () => randomOpts.numbers, (v) => { randomOpts.numbers = v; });
    bindSwitch('pw-opt-symbols', () => randomOpts.symbols, (v) => { randomOpts.symbols = v; });
    bindSwitch('pw-opt-capitalize', () => memorableOpts.capitalize, (v) => { memorableOpts.capitalize = v; });
    bindSwitch('pw-opt-inc-num', () => memorableOpts.includeNumber, (v) => { memorableOpts.includeNumber = v; });

    const sepEl = document.getElementById('pw-opt-sep') as HTMLSelectElement | null;
    sepEl?.addEventListener('change', () => {
      memorableOpts.separator = sepEl.value as MemorableSeparator;
      updateGeneratedDisplay();
    });

    document.getElementById('pw-copy-btn')?.addEventListener('click', () => {
      void triggerCopy();
    });
    document.getElementById('pw-display-box')?.addEventListener('click', () => {
      void triggerCopy();
    });
    document.getElementById('pw-refresh-btn')?.addEventListener('click', () => {
      updateGeneratedDisplay();
    });
  };

  activeToolCleanup = () => {
    if (copyTimer) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
  };

  renderCard();
}

function mountHash(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  let mode: 'text' | 'file' = 'text';
  let encoding: HashEncoding = 'hex';
  let inputText = 'hello world';
  let hmacKey = '';
  let expectedHash = '';
  let fileName = '';
  let fileBytes: Uint8Array | null = null;
  let lastResult: HashAllResult | null = null;
  let bcryptRounds = BCRYPT_ROUNDS_DEFAULT;
  let bcryptResult: BcryptResult | null = null;
  let bcryptComputing = false;
  let bcryptMatchState: 'idle' | 'checking' | 'match' | 'mismatch' = 'idle';
  let computeSeq = 0;
  let bcryptSeq = 0;
  let verifySeq = 0;
  let bcryptDebounce: ReturnType<typeof setTimeout> | null = null;

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  };

  const syncCliSnippet = () => {
    const snippetEl = document.getElementById('cli-snippet');
    if (!snippetEl) return;
    const origin = window.location.origin;
    const sample = mode === 'text' ? inputText.slice(0, 120) : 'hello world';
    const params = new URLSearchParams({ text: sample, format: encoding });
    if (hmacKey.length > 0) params.set('key', hmacKey);
    snippetEl.textContent = `curl -s "${origin}/api/hash?${params.toString()}"`;
  };

  const runBcryptVerify = async () => {
    const seq = ++verifySeq;
    const trimmed = expectedHash.trim();
    if (mode !== 'text' || !isBcryptHash(trimmed)) {
      bcryptMatchState = 'idle';
      if (lastResult) renderDigests(lastResult);
      return;
    }
    bcryptMatchState = 'checking';
    if (lastResult) renderDigests(lastResult);
    const matched = await verifyBcryptHash(inputText, trimmed);
    if (seq !== verifySeq) return;
    bcryptMatchState = matched ? 'match' : 'mismatch';
    if (lastResult) renderDigests(lastResult);
  };

  const recomputeBcrypt = async () => {
    if (mode !== 'text') return;
    const seq = ++bcryptSeq;
    bcryptComputing = true;
    if (lastResult) renderDigests(lastResult);
    const res = await computeBcryptHash(inputText, bcryptRounds);
    if (seq !== bcryptSeq) return;
    bcryptResult = res;
    bcryptComputing = false;
    if (lastResult) renderDigests(lastResult);
  };

  const scheduleBcrypt = (delayMs = 260) => {
    if (bcryptDebounce) clearTimeout(bcryptDebounce);
    if (mode !== 'text') return;
    bcryptDebounce = setTimeout(() => {
      bcryptDebounce = null;
      void recomputeBcrypt();
    }, delayMs);
  };

  const renderDigests = (result: HashAllResult) => {
    lastResult = result;
    const trimmedExpected = expectedHash.trim();
    const hasExpected = trimmedExpected.length > 0;
    const expectedIsBcrypt = mode === 'text' && isBcryptHash(trimmedExpected);
    const matchedAlgo = expectedIsBcrypt ? null : matchExpectedHash(expectedHash, result.digests);

    let verifyBanner = '';
    if (hasExpected) {
      if (expectedIsBcrypt) {
        const rounds = parseBcryptRounds(trimmedExpected);
        if (bcryptMatchState === 'checking') {
          verifyBanner = `
            <div class="rounded-xl border border-[#00ffff]/35 bg-[#00ffff]/10 px-4 py-2.5 flex items-center justify-between gap-3 font-fira text-xs text-[#00ffff]">
              <span class="font-bold">VERIFYING BCRYPT...</span>
              <span>Checking against cost ${rounds ?? '?'} hash</span>
            </div>
          `;
        } else if (bcryptMatchState === 'match') {
          verifyBanner = `
            <div class="rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-2.5 flex items-center justify-between gap-3 font-fira text-xs text-emerald-300">
              <span class="inline-flex items-center gap-2 font-bold">
                ${renderIconSvg(Check, 14)}
                <span>MATCH VERIFIED</span>
              </span>
              <span>Matches <strong>bcrypt (cost ${rounds ?? '?'})</strong></span>
            </div>
          `;
        } else {
          verifyBanner = `
            <div class="rounded-xl border border-rose-500/40 bg-rose-950/25 px-4 py-2.5 flex items-center justify-between gap-3 font-fira text-xs text-rose-300">
              <span class="inline-flex items-center gap-2 font-bold">
                ${renderIconSvg(X, 14)}
                <span>NO MATCH</span>
              </span>
              <span>Input does not match the provided bcrypt hash</span>
            </div>
          `;
        }
      } else if (matchedAlgo) {
        verifyBanner = `
          <div class="rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-2.5 flex items-center justify-between gap-3 font-fira text-xs text-emerald-300">
            <span class="inline-flex items-center gap-2 font-bold">
              ${renderIconSvg(Check, 14)}
              <span>MATCH VERIFIED</span>
            </span>
            <span>Matches <strong>${escapeHtml(result.digests.find((d) => d.algorithm === matchedAlgo)?.label ?? matchedAlgo.toUpperCase())}</strong></span>
          </div>
        `;
      } else {
        verifyBanner = `
          <div class="rounded-xl border border-rose-500/40 bg-rose-950/25 px-4 py-2.5 flex items-center justify-between gap-3 font-fira text-xs text-rose-300">
            <span class="inline-flex items-center gap-2 font-bold">
              ${renderIconSvg(X, 14)}
              <span>NO MATCH</span>
            </span>
            <span>Expected digest does not match any computed algorithm</span>
          </div>
        `;
      }
    }

    const cardsHtml = result.digests
      .map((entry) => {
        const isMatch = matchedAlgo === entry.algorithm;
        const borderClass = isMatch
          ? 'border-emerald-400/70 bg-emerald-950/15 shadow-[0_0_20px_rgba(52,211,153,0.12)]'
          : 'border-white/10 bg-[#050505] hover:border-white/20';
        const statusBadge =
          entry.status === 'recommended'
            ? `<span class="rounded border border-[#00ffff]/30 bg-[#00ffff]/10 px-1.5 py-0.5 font-fira text-[9px] uppercase tracking-wider text-[#00ffff]">Recommended</span>`
            : `<span class="rounded border border-amber-500/30 bg-amber-950/30 px-1.5 py-0.5 font-fira text-[9px] uppercase tracking-wider text-amber-300">Legacy</span>`;
        const matchPill = isMatch
          ? `<span class="rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 font-fira text-[9px] font-bold uppercase tracking-wider text-emerald-300">MATCH</span>`
          : '';

        return `
          <div class="rounded-xl border ${borderClass} p-4 flex flex-col gap-2.5 transition-colors">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-fira text-xs font-bold uppercase tracking-wider text-white">${escapeHtml(entry.label)}</span>
                <span class="font-fira text-[10px] text-[#777]">${entry.bits}-bit</span>
                ${statusBadge}
                ${matchPill}
              </div>
              <button
                type="button"
                data-copy-hash="${entry.algorithm}"
                class="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 transition-colors cursor-pointer"
              >COPY</button>
            </div>
            <code class="block rounded-lg border border-white/8 bg-black/80 px-3 py-2.5 font-fira text-xs sm:text-[13px] text-[#e8e8e8] break-all leading-relaxed select-all">${escapeHtml(entry.digest)}</code>
          </div>
        `;
      })
      .join('');

    const bcryptBorderClass =
      expectedIsBcrypt && bcryptMatchState === 'match'
        ? 'border-emerald-400/70 bg-emerald-950/15 shadow-[0_0_20px_rgba(52,211,153,0.12)]'
        : 'border-white/10 bg-[#050505] hover:border-white/20';

    const bcryptRoundsOptions = Array.from(
      { length: BCRYPT_ROUNDS_MAX - BCRYPT_ROUNDS_MIN + 1 },
      (_, idx) => BCRYPT_ROUNDS_MIN + idx,
    )
      .map(
        (r) =>
          `<option value="${r}" ${r === bcryptRounds ? 'selected' : ''}>Cost ${r}${r === 10 ? ' (default)' : ''}</option>`,
      )
      .join('');

    const bcryptCardHtml =
      mode === 'text'
        ? `
          <div class="rounded-xl border ${bcryptBorderClass} p-4 flex flex-col gap-2.5 transition-colors">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-fira text-xs font-bold uppercase tracking-wider text-white">BCRYPT</span>
                <span class="font-fira text-[10px] text-[#777]">Password KDF · Salted</span>
                <span class="rounded border border-[#00ffff]/30 bg-[#00ffff]/10 px-1.5 py-0.5 font-fira text-[9px] uppercase tracking-wider text-[#00ffff]">Recommended</span>
                ${
                  expectedIsBcrypt && bcryptMatchState === 'match'
                    ? `<span class="rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 font-fira text-[9px] font-bold uppercase tracking-wider text-emerald-300">MATCH</span>`
                    : ''
                }
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <select id="hash-bcrypt-rounds" aria-label="bcrypt cost rounds" class="cyber-select !py-1 !pl-2.5 !pr-7 !text-[11px]">
                  ${bcryptRoundsOptions}
                </select>
                <button
                  id="hash-bcrypt-resalt"
                  type="button"
                  class="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#00ffff] hover:border-[#00ffff]/60 transition-colors cursor-pointer"
                >RE-SALT</button>
                <button
                  id="hash-bcrypt-copy"
                  type="button"
                  ${bcryptResult ? '' : 'disabled'}
                  class="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 disabled:opacity-40 transition-colors cursor-pointer"
                >COPY</button>
              </div>
            </div>
            <code class="block rounded-lg border border-white/8 bg-black/80 px-3 py-2.5 font-fira text-xs sm:text-[13px] ${bcryptComputing ? 'text-[#00ffff]/70' : 'text-[#e8e8e8]'} break-all leading-relaxed select-all">${
              bcryptComputing
                ? `Computing bcrypt (cost ${bcryptRounds})...`
                : escapeHtml(bcryptResult?.hash ?? '')
            }</code>
            ${
              bcryptResult?.truncated
                ? `<p class="font-fira text-[10px] text-amber-300">Note: bcrypt truncates inputs longer than 72 UTF-8 bytes (${bcryptResult.byteLength} bytes entered).</p>`
                : ''
            }
          </div>
        `
        : '';

    outputEl.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 font-fira text-[11px] text-[#858585]">
        <span>
          Input: <strong class="text-white">${formatSize(result.byteLength)}</strong>
          ${mode === 'file' && fileName ? ` · <span class="text-[#00ffff]">${escapeHtml(fileName)}</span>` : ''}
          ${result.hmac ? ' · <span class="text-[#f3eb2c]">HMAC Mode</span>' : ''}
        </span>
        <button
          id="hash-copy-all-btn"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#050505] px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#00ffff] hover:border-[#00ffff]/60 transition-colors cursor-pointer"
        >COPY ALL</button>
      </div>
      ${verifyBanner}
      <div class="flex flex-col gap-3">
        ${cardsHtml}
        ${bcryptCardHtml}
      </div>
    `;

    outputEl.querySelectorAll<HTMLButtonElement>('[data-copy-hash]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const algo = btn.dataset.copyHash;
        const entry = result.digests.find((d) => d.algorithm === algo);
        if (entry) {
          void copyText(entry.digest, btn, 'COPY');
        }
      });
    });

    const bcryptRoundsEl = document.getElementById('hash-bcrypt-rounds') as HTMLSelectElement | null;
    bcryptRoundsEl?.addEventListener('change', () => {
      bcryptRounds = Number(bcryptRoundsEl.value) || BCRYPT_ROUNDS_DEFAULT;
      void recomputeBcrypt();
    });

    document.getElementById('hash-bcrypt-resalt')?.addEventListener('click', () => {
      void recomputeBcrypt();
    });

    const bcryptCopyBtn = document.getElementById('hash-bcrypt-copy');
    bcryptCopyBtn?.addEventListener('click', () => {
      if (bcryptResult) {
        void copyText(bcryptResult.hash, bcryptCopyBtn, 'COPY');
      }
    });

    const copyAllBtn = document.getElementById('hash-copy-all-btn');
    copyAllBtn?.addEventListener('click', () => {
      const lines = result.digests.map((d) => `${d.label}: ${d.digest}`);
      if (mode === 'text' && bcryptResult) {
        lines.push(`BCRYPT (cost ${bcryptResult.rounds}): ${bcryptResult.hash}`);
      }
      void copyText(lines.join('\n'), copyAllBtn, 'COPY ALL');
    });
  };

  const recompute = async () => {
    const seq = ++computeSeq;
    syncCliSnippet();
    if (mode === 'file' && !fileBytes) {
      lastResult = null;
      outputEl.innerHTML = `
        <div class="rounded-xl border border-dashed border-white/15 bg-[#050505] p-6 text-center font-fira text-xs text-[#777]">
          Drop a file above or click to browse. Hashing runs 100% locally in your browser — files are never uploaded.
        </div>
      `;
      return;
    }

    const payload = mode === 'file' && fileBytes ? fileBytes : inputText;
    const result = await computeAllHashes(payload, {
      encoding,
      key: hmacKey.length > 0 ? hmacKey : undefined,
    });
    if (seq !== computeSeq) return;
    renderDigests(result);
    if (mode === 'text' && isBcryptHash(expectedHash)) {
      void runBcryptVerify();
    }
  };

  const renderControls = () => {
    const formats: Array<{ id: HashEncoding; label: string }> = [
      { id: 'hex', label: 'hex (lower)' },
      { id: 'HEX', label: 'HEX (UPPER)' },
      { id: 'base64', label: 'Base64' },
    ];

    controlsEl.innerHTML = `
      <div class="flex flex-col gap-4">
        <!-- Mode & Format Row -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Hash input mode" class="inline-flex rounded-lg border border-white/10 bg-black/80 p-1 gap-1">
            <button
              type="button"
              role="tab"
              data-hash-mode="text"
              aria-selected="${mode === 'text' ? 'true' : 'false'}"
              class="rounded-md px-3.5 py-1.5 font-fira text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'text'
                  ? 'bg-[#00ffff]/15 text-[#00ffff] border border-[#00ffff]/45'
                  : 'text-[#888] hover:text-white border border-transparent'
              }"
            >Text</button>
            <button
              type="button"
              role="tab"
              data-hash-mode="file"
              aria-selected="${mode === 'file' ? 'true' : 'false'}"
              class="rounded-md px-3.5 py-1.5 font-fira text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'file'
                  ? 'bg-[#00ffff]/15 text-[#00ffff] border border-[#00ffff]/45'
                  : 'text-[#888] hover:text-white border border-transparent'
              }"
            >Local File</button>
          </div>

          <div role="group" aria-label="Output format" class="inline-flex rounded-lg border border-white/10 bg-black/80 p-1 gap-1">
            ${formats
              .map(
                (f) => `
                  <button
                    type="button"
                    data-hash-format="${f.id}"
                    class="rounded-md px-2.5 py-1.5 font-fira text-[11px] font-semibold transition-colors cursor-pointer ${
                      encoding === f.id
                        ? 'bg-[#f3eb2c]/15 text-[#f3eb2c] border border-[#f3eb2c]/45'
                        : 'text-[#888] hover:text-white border border-transparent'
                    }"
                  >${f.label}</button>
                `,
              )
              .join('')}
          </div>
        </div>

        <!-- Primary Input (Text or File) -->
        ${
          mode === 'text'
            ? `
              <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                  <label for="tool-primary-input" class="font-fira text-[11px] uppercase tracking-[0.16em] text-[#858585]">Input Text</label>
                  <button id="hash-clear-text" type="button" class="font-fira text-[10px] uppercase tracking-wider text-[#777] hover:text-white cursor-pointer">Clear</button>
                </div>
                <textarea
                  id="tool-primary-input"
                  rows="4"
                  placeholder="Enter text to hash..."
                  spellcheck="false"
                  class="cyber-input resize-y min-h-[96px] leading-relaxed"
                >${escapeHtml(inputText)}</textarea>
              </div>
            `
            : `
              <div class="flex flex-col gap-2">
                <label
                  id="hash-dropzone"
                  for="hash-file-input"
                  class="rounded-xl border border-dashed border-[#00ffff]/35 bg-[#05080c] hover:border-[#00ffff]/70 hover:bg-[#071018] transition-colors p-6 flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
                >
                  <span class="text-[#00ffff]">${renderIconSvg(FileSearch, 24)}</span>
                  <span class="font-fira text-xs font-semibold text-white">
                    ${fileName ? escapeHtml(fileName) : 'Drop any file here or click to select'}
                  </span>
                  <span class="font-fira text-[10px] text-[#777]">
                    ${fileBytes ? `${formatSize(fileBytes.byteLength)} loaded in memory` : 'Processed locally in browser memory · Zero upload'}
                  </span>
                  <input id="hash-file-input" type="file" class="sr-only" />
                </label>
              </div>
            `
        }

        <!-- Optional HMAC Key & Verify Hash -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="flex flex-col gap-1.5">
            <label for="hash-hmac-key" class="font-fira text-[10px] uppercase tracking-[0.16em] text-[#858585]">HMAC Secret Key (Optional)</label>
            <input
              id="hash-hmac-key"
              type="text"
              value="${escapeHtml(hmacKey)}"
              placeholder="Leave blank for standard hash..."
              autocomplete="off"
              spellcheck="false"
              class="cyber-input !py-2 !text-xs"
            />
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="hash-verify-input" class="font-fira text-[10px] uppercase tracking-[0.16em] text-[#858585]">Verify / Compare Digest (Optional)</label>
            <input
              id="hash-verify-input"
              type="text"
              value="${escapeHtml(expectedHash)}"
              placeholder="Paste expected hash to verify match..."
              autocomplete="off"
              spellcheck="false"
              class="cyber-input !py-2 !text-xs"
            />
          </div>
        </div>
      </div>
    `;

    controlsEl.querySelectorAll<HTMLButtonElement>('[data-hash-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.hashMode as 'text' | 'file';
        if (next === mode) return;
        mode = next;
        renderControls();
        void recompute();
      });
    });

    controlsEl.querySelectorAll<HTMLButtonElement>('[data-hash-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.hashFormat as HashEncoding;
        if (next === encoding) return;
        encoding = next;
        renderControls();
        void recompute();
      });
    });

    const textEl = document.getElementById('tool-primary-input') as HTMLTextAreaElement | null;
    textEl?.addEventListener('input', () => {
      inputText = textEl.value;
      void recompute();
      scheduleBcrypt();
    });

    document.getElementById('hash-clear-text')?.addEventListener('click', () => {
      inputText = '';
      if (textEl) {
        textEl.value = '';
        textEl.focus();
      }
      void recompute();
      scheduleBcrypt(0);
    });

    const loadFile = async (file: File) => {
      const buf = await file.arrayBuffer();
      fileName = file.name;
      fileBytes = new Uint8Array(buf);
      renderControls();
      void recompute();
    };

    const fileInput = document.getElementById('hash-file-input') as HTMLInputElement | null;
    fileInput?.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) void loadFile(file);
    });

    const dropzone = document.getElementById('hash-dropzone');
    dropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('border-[#f3eb2c]');
    });
    dropzone?.addEventListener('dragleave', () => {
      dropzone.classList.remove('border-[#f3eb2c]');
    });
    dropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('border-[#f3eb2c]');
      const file = e.dataTransfer?.files?.[0];
      if (file) void loadFile(file);
    });

    const hmacEl = document.getElementById('hash-hmac-key') as HTMLInputElement | null;
    hmacEl?.addEventListener('input', () => {
      hmacKey = hmacEl.value;
      void recompute();
    });

    const verifyEl = document.getElementById('hash-verify-input') as HTMLInputElement | null;
    verifyEl?.addEventListener('input', () => {
      expectedHash = verifyEl.value;
      if (mode === 'text' && isBcryptHash(expectedHash)) {
        void runBcryptVerify();
      } else {
        bcryptMatchState = 'idle';
        if (lastResult) {
          renderDigests(lastResult);
        }
      }
    });
  };

  activeToolCleanup = () => {
    if (bcryptDebounce) {
      clearTimeout(bcryptDebounce);
      bcryptDebounce = null;
    }
  };

  renderControls();
  void recompute();
  void recomputeBcrypt();
}

function mountColor(controlsEl: HTMLElement, outputEl: HTMLElement): void {
  outputEl.innerHTML = '';

  // Start with crisp neon cyan (#00ffff)
  let hue = 180;
  let sat = 100;
  let val = 100;
  let alpha = 1;

  const getCurrentRgba = (): RgbaColor => {
    const rgb = hsvToRgb(hue, sat, val);
    return { ...rgb, a: Math.round(alpha * 100) / 100 };
  };

  type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
  const eyeDropperCtor = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;

  controlsEl.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- Left Column: Interactive Picker -->
      <div class="lg:col-span-6 flex flex-col gap-4">
        <!-- 2D Saturation / Value Spectrum -->
        <div
          id="color-sv-pad"
          role="slider"
          tabindex="0"
          aria-label="Saturation and brightness picker"
          class="relative w-full h-60 sm:h-64 rounded-xl border border-white/15 overflow-hidden cursor-crosshair select-none touch-none"
          style="background-color: hsl(180, 100%, 50%);"
        >
          <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(to right, #ffffff, rgba(255,255,255,0));"></div>
          <div class="absolute inset-0 pointer-events-none" style="background: linear-gradient(to top, #000000, rgba(0,0,0,0));"></div>
          <div
            id="color-sv-thumb"
            class="pointer-events-none absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.85),0_2px_8px_rgba(0,0,0,0.65)]"
            style="left: 100%; top: 0%;"
          ></div>
        </div>

        <!-- Hue & Alpha Sliders -->
        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-4">
          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between font-fira text-[11px]">
              <label for="color-hue-slider" class="uppercase tracking-[0.16em] text-[#858585]">Hue</label>
              <span id="color-hue-val" class="text-white font-semibold">180°</span>
            </div>
            <input id="color-hue-slider" type="range" min="0" max="360" step="1" value="180" class="color-hue-range" />
          </div>

          <div class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between font-fira text-[11px]">
              <label for="color-alpha-slider" class="uppercase tracking-[0.16em] text-[#858585]">Alpha</label>
              <span id="color-alpha-val" class="text-white font-semibold">100%</span>
            </div>
            <div class="relative h-[14px] rounded-full overflow-hidden color-checker border border-white/10">
              <div id="color-alpha-grad" class="pointer-events-none absolute inset-0 rounded-full"></div>
              <input id="color-alpha-slider" type="range" min="0" max="100" step="1" value="100" class="color-alpha-range relative z-10" />
            </div>
          </div>
        </div>

        <!-- Preview Swatch + Contrast + Picker Tools -->
        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-3">
          <div class="relative h-20 rounded-xl overflow-hidden border border-white/15 color-checker">
            <div id="color-preview-fill" class="absolute inset-0 flex items-center justify-between px-4 transition-none">
              <span id="color-contrast-white" class="rounded-md px-2.5 py-1 font-fira text-[11px] font-bold text-white bg-black/25 backdrop-blur-xs">Aa #FFF</span>
              <span id="color-contrast-black" class="rounded-md px-2.5 py-1 font-fira text-[11px] font-bold text-black bg-white/25 backdrop-blur-xs">Aa #000</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <label class="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black px-3 py-1.5 font-fira text-[11px] text-[#e0e0e0] hover:border-[#00ffff]/60 transition-colors cursor-pointer">
              <input id="color-native-input" type="color" value="#00ffff" class="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0" />
              <span>OS Picker</span>
            </label>
            ${
              eyeDropperCtor
                ? `
                  <button
                    id="color-eyedropper-btn"
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black px-3 py-1.5 font-fira text-[11px] text-[#00ffff] hover:border-[#00ffff]/60 transition-colors cursor-pointer"
                  >
                    ${renderIconSvg(Pipette, 13)}
                    <span>Eyedropper</span>
                  </button>
                `
                : ''
            }
            <button
              id="color-random-btn"
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black px-3 py-1.5 font-fira text-[11px] text-[#f3eb2c] hover:border-[#f3eb2c]/60 transition-colors cursor-pointer ml-auto"
            >
              ${renderIconSvg(Shuffle, 13)}
              <span>Random</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Right Column: Live Inputs, RGB/HEX/HSL/CSS Outputs, Harmonies -->
      <div class="lg:col-span-6 flex flex-col gap-4">
        <!-- Direct Input (HEX / CSS) + RGBA channels -->
        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-3.5">
          <div class="flex flex-col gap-1.5">
            <label for="tool-primary-input" class="font-fira text-[10px] uppercase tracking-[0.16em] text-[#858585]">HEX or CSS Input (Live)</label>
            <input
              id="tool-primary-input"
              type="text"
              value="#00FFFF"
              placeholder="#00ffff, rgb(0, 255, 255), hsl(180, 100%, 50%)"
              autocomplete="off"
              spellcheck="false"
              class="cyber-input !py-2 !text-sm"
            />
          </div>

          <div class="grid grid-cols-4 gap-2">
            <label class="flex flex-col gap-1">
              <span class="font-fira text-[10px] uppercase tracking-wider text-rose-400">R</span>
              <input id="color-in-r" type="number" min="0" max="255" value="0" class="cyber-input !px-2.5 !py-1.5 !text-xs text-center" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="font-fira text-[10px] uppercase tracking-wider text-emerald-400">G</span>
              <input id="color-in-g" type="number" min="0" max="255" value="255" class="cyber-input !px-2.5 !py-1.5 !text-xs text-center" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="font-fira text-[10px] uppercase tracking-wider text-sky-400">B</span>
              <input id="color-in-b" type="number" min="0" max="255" value="255" class="cyber-input !px-2.5 !py-1.5 !text-xs text-center" />
            </label>
            <label class="flex flex-col gap-1">
              <span class="font-fira text-[10px] uppercase tracking-wider text-[#aaa]">A %</span>
              <input id="color-in-a" type="number" min="0" max="100" value="100" class="cyber-input !px-2.5 !py-1.5 !text-xs text-center" />
            </label>
          </div>
        </div>

        <!-- Copyable Output Formats -->
        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-2.5">
          <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/80 px-3 py-2">
            <div class="min-w-0">
              <span class="block font-fira text-[9px] uppercase tracking-[0.18em] text-[#777]">HEX</span>
              <code id="color-out-hex" class="font-fira text-xs sm:text-sm font-bold text-white select-all">#00FFFF</code>
            </div>
            <button type="button" data-copy-color="hex" class="rounded border border-white/15 bg-[#050505] px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 cursor-pointer shrink-0">COPY</button>
          </div>

          <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/80 px-3 py-2">
            <div class="min-w-0">
              <span class="block font-fira text-[9px] uppercase tracking-[0.18em] text-[#777]">RGB</span>
              <code id="color-out-rgb" class="font-fira text-xs sm:text-sm font-semibold text-[#00ffff] select-all">rgb(0, 255, 255)</code>
            </div>
            <button type="button" data-copy-color="rgb" class="rounded border border-white/15 bg-[#050505] px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 cursor-pointer shrink-0">COPY</button>
          </div>

          <div class="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-black/80 px-3 py-2">
            <div class="min-w-0">
              <span class="block font-fira text-[9px] uppercase tracking-[0.18em] text-[#777]">HSL</span>
              <code id="color-out-hsl" class="font-fira text-xs sm:text-sm font-semibold text-[#d8d8d8] select-all">hsl(180, 100%, 50%)</code>
            </div>
            <button type="button" data-copy-color="hsl" class="rounded border border-white/15 bg-[#050505] px-2.5 py-1 font-fira text-[10px] uppercase tracking-wider text-[#f3eb2c] hover:border-[#f3eb2c]/60 cursor-pointer shrink-0">COPY</button>
          </div>

          <div class="rounded-lg border border-white/8 bg-black/80 overflow-hidden">
            <div class="flex items-center justify-between px-3 py-1.5 border-b border-white/8">
              <span class="font-fira text-[9px] uppercase tracking-[0.18em] text-[#777]">CSS Snippet</span>
              <button type="button" data-copy-color="css" class="rounded border border-white/15 bg-[#050505] px-2.5 py-0.5 font-fira text-[10px] uppercase tracking-wider text-[#00ffff] hover:border-[#00ffff]/60 cursor-pointer">COPY CSS</button>
            </div>
            <pre id="color-out-css" class="px-3 py-2 font-fira text-xs text-[#d6d6d6] leading-relaxed overflow-x-auto select-all"></pre>
          </div>
        </div>

        <!-- Harmony & Shades -->
        <div class="rounded-xl border border-white/10 bg-[#050505] p-4 flex flex-col gap-2.5">
          <span class="font-fira text-[10px] uppercase tracking-[0.16em] text-[#858585]">Harmonies &amp; Shades (Click to Select)</span>
          <div id="color-harmonies" class="grid grid-cols-3 sm:grid-cols-6 gap-2"></div>
        </div>
      </div>
    </div>
  `;

  const svPad = document.getElementById('color-sv-pad')!;
  const svThumb = document.getElementById('color-sv-thumb')!;
  const hueSlider = document.getElementById('color-hue-slider') as HTMLInputElement;
  const hueValEl = document.getElementById('color-hue-val')!;
  const alphaSlider = document.getElementById('color-alpha-slider') as HTMLInputElement;
  const alphaValEl = document.getElementById('color-alpha-val')!;
  const alphaGradEl = document.getElementById('color-alpha-grad')!;
  const previewFillEl = document.getElementById('color-preview-fill')!;
  const contrastWhiteEl = document.getElementById('color-contrast-white')!;
  const contrastBlackEl = document.getElementById('color-contrast-black')!;
  const nativeInput = document.getElementById('color-native-input') as HTMLInputElement;
  const primaryInput = document.getElementById('tool-primary-input') as HTMLInputElement;
  const inR = document.getElementById('color-in-r') as HTMLInputElement;
  const inG = document.getElementById('color-in-g') as HTMLInputElement;
  const inB = document.getElementById('color-in-b') as HTMLInputElement;
  const inA = document.getElementById('color-in-a') as HTMLInputElement;
  const outHex = document.getElementById('color-out-hex')!;
  const outRgb = document.getElementById('color-out-rgb')!;
  const outHsl = document.getElementById('color-out-hsl')!;
  const outCss = document.getElementById('color-out-css')!;
  const harmoniesEl = document.getElementById('color-harmonies')!;

  let currentOutputs = formatColorOutputs(getCurrentRgba());

  const syncUI = (skipTarget?: HTMLElement | null) => {
    const rgba = getCurrentRgba();
    currentOutputs = formatColorOutputs(rgba);

    // 2D Spectrum & thumb
    svPad.style.backgroundColor = `hsl(${Math.round(hue)}, 100%, 50%)`;
    svThumb.style.left = `${sat}%`;
    svThumb.style.top = `${100 - val}%`;
    svThumb.style.backgroundColor = rgbaToHex(rgba, false);

    // Sliders
    hueSlider.value = String(Math.round(hue));
    hueValEl.textContent = `${Math.round(hue)}°`;
    const alphaPct = Math.round(alpha * 100);
    alphaSlider.value = String(alphaPct);
    alphaValEl.textContent = `${alphaPct}%`;
    alphaGradEl.style.background = `linear-gradient(to right, rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, 0), rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, 1))`;

    // Preview & WCAG contrast
    previewFillEl.style.backgroundColor = currentOutputs.rgb;
    const onWhite = checkContrast({ r: 255, g: 255, b: 255 }, rgba);
    const onBlack = checkContrast({ r: 0, g: 0, b: 0 }, rgba);
    contrastWhiteEl.textContent = `Aa #FFF · ${onWhite.ratio}:1 ${onWhite.aaaNormal ? 'AAA' : onWhite.aaNormal ? 'AA' : onWhite.aaLarge ? 'AA+' : 'Fail'}`;
    contrastBlackEl.textContent = `Aa #000 · ${onBlack.ratio}:1 ${onBlack.aaaNormal ? 'AAA' : onBlack.aaNormal ? 'AA' : onBlack.aaLarge ? 'AA+' : 'Fail'}`;

    // Native input & editable fields
    nativeInput.value = rgbaToHex(rgba, false);
    if (skipTarget !== primaryInput) primaryInput.value = currentOutputs.hexUpper;
    if (skipTarget !== inR) inR.value = String(rgba.r);
    if (skipTarget !== inG) inG.value = String(rgba.g);
    if (skipTarget !== inB) inB.value = String(rgba.b);
    if (skipTarget !== inA) inA.value = String(alphaPct);

    // Output cards
    outHex.textContent = currentOutputs.hexUpper;
    outRgb.textContent = currentOutputs.rgb;
    outHsl.textContent = currentOutputs.hsl;
    outCss.textContent = currentOutputs.cssSnippet;

    // CLI snippet bar
    const snippetEl = document.getElementById('cli-snippet');
    if (snippetEl) {
      snippetEl.textContent = `/* CSS */ :root { --color-primary: ${currentOutputs.hex}; /* ${currentOutputs.rgb} */ }`;
    }

    // Harmonies
    const swatches = buildHarmonyPalette(rgba);
    harmoniesEl.innerHTML = swatches
      .map(
        (sw) => `
          <button
            type="button"
            data-swatch-hex="${sw.hex}"
            title="${escapeHtml(sw.label)} (${sw.hex})"
            class="group flex flex-col gap-1 rounded-lg border border-white/10 bg-black/70 p-1.5 hover:border-[#00ffff]/60 transition-colors cursor-pointer text-left"
          >
            <span class="block w-full h-8 rounded-md border border-white/10" style="background-color: ${sw.hex};"></span>
            <span class="font-fira text-[9px] text-[#888] group-hover:text-white truncate">${escapeHtml(sw.label)}</span>
            <span class="font-fira text-[9px] text-[#aaa] truncate">${sw.hex}</span>
          </button>
        `,
      )
      .join('');

    harmoniesEl.querySelectorAll<HTMLButtonElement>('[data-swatch-hex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parsed = parseColor(btn.dataset.swatchHex ?? '');
        if (parsed) applyRgba(parsed);
      });
    });
  };

  const applyRgba = (next: RgbaColor, skipTarget?: HTMLElement | null) => {
    const hsv = rgbToHsv(next.r, next.g, next.b);
    // Preserve hue when color is pure gray/black/white
    if (hsv.s > 0 && hsv.v > 0) {
      hue = hsv.h;
    }
    sat = hsv.s;
    val = hsv.v;
    alpha = next.a;
    syncUI(skipTarget);
  };

  // Pointer drag on 2D Saturation/Value pad
  const updateFromPointer = (clientX: number, clientY: number) => {
    const rect = svPad.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    sat = Math.round(x * 1000) / 10;
    val = Math.round((1 - y) * 1000) / 10;
    syncUI();
  };

  let dragging = false;
  svPad.addEventListener('pointerdown', (e) => {
    dragging = true;
    svPad.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  });
  svPad.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    updateFromPointer(e.clientX, e.clientY);
  });
  svPad.addEventListener('pointerup', (e) => {
    dragging = false;
    if (svPad.hasPointerCapture(e.pointerId)) {
      svPad.releasePointerCapture(e.pointerId);
    }
  });
  svPad.addEventListener('pointercancel', () => {
    dragging = false;
  });

  hueSlider.addEventListener('input', () => {
    hue = Number(hueSlider.value);
    syncUI();
  });

  alphaSlider.addEventListener('input', () => {
    alpha = Number(alphaSlider.value) / 100;
    syncUI();
  });

  nativeInput.addEventListener('input', () => {
    const parsed = parseColor(nativeInput.value);
    if (parsed) applyRgba({ ...parsed, a: alpha });
  });

  primaryInput.addEventListener('input', () => {
    const parsed = parseColor(primaryInput.value);
    if (parsed) {
      applyRgba(parsed, primaryInput);
    }
  });

  const syncFromChannels = (source: HTMLInputElement) => {
    const r = Number(inR.value);
    const g = Number(inG.value);
    const b = Number(inB.value);
    const aPct = Number(inA.value);
    if ([r, g, b, aPct].every(Number.isFinite)) {
      applyRgba({ r, g, b, a: Math.min(100, Math.max(0, aPct)) / 100 }, source);
    }
  };

  [inR, inG, inB, inA].forEach((el) => {
    el.addEventListener('input', () => syncFromChannels(el));
  });

  document.getElementById('color-random-btn')?.addEventListener('click', () => {
    const buf = new Uint8Array(3);
    globalThis.crypto.getRandomValues(buf);
    applyRgba({ r: buf[0]!, g: buf[1]!, b: buf[2]!, a: 1 });
  });

  document.getElementById('color-eyedropper-btn')?.addEventListener('click', async () => {
    if (!eyeDropperCtor) return;
    try {
      const picker = new eyeDropperCtor();
      const picked = await picker.open();
      const parsed = parseColor(picked.sRGBHex);
      if (parsed) applyRgba(parsed);
    } catch {
      // User cancelled eyedropper
    }
  });

  controlsEl.querySelectorAll<HTMLButtonElement>('[data-copy-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.copyColor;
      if (kind === 'hex') void copyText(currentOutputs.hexUpper, btn, 'COPY');
      else if (kind === 'rgb') void copyText(currentOutputs.rgb, btn, 'COPY');
      else if (kind === 'hsl') void copyText(currentOutputs.hsl, btn, 'COPY');
      else if (kind === 'css') void copyText(currentOutputs.cssSnippet, btn, 'COPY CSS');
    });
  });

  syncUI();
}

// --- NAVIGATION & BOOTSTRAP ---

function getFuzzyMatchedTools(query: string): ToolMeta[] {
  const q = query.trim();
  if (!q) return TOOLS;

  const scored = TOOLS.map((t) => ({
    tool: t,
    score: scoreFuzzyCandidate(q, { primary: t.name }),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.tool);
}

/**
 * Two views:
 *  - Home (no tool): tool list + fuzzy search visible, back button hidden.
 *  - Tool view: list hidden, a "back to all tools" button shown above the workspace.
 */
function setPickerOpen(open: boolean): void {
  const picker = document.getElementById('tool-picker');
  const panel = document.getElementById('tool-picker-panel');
  const backBtn = document.getElementById('tool-picker-back');
  const searchInput = document.getElementById('picker-search-input') as HTMLInputElement | null;
  const clearBtn = document.getElementById('picker-search-clear');
  const countEl = document.getElementById('picker-search-count');
  if (!picker || !panel || !backBtn) return;

  picker.dataset.open = open ? 'true' : 'false';
  panel.classList.toggle('hidden', !open);
  panel.classList.toggle('flex', open);
  backBtn.classList.toggle('hidden', open);
  backBtn.classList.toggle('inline-flex', !open);

  if (open) {
    // Auto-focus search on pointer-fine desktop devices; avoid forcing mobile soft keyboard
    if (searchInput && window.matchMedia('(pointer: fine)').matches) {
      requestAnimationFrame(() => searchInput.focus());
    }
  } else if (pickerQuery) {
    pickerQuery = '';
    pickerHighlightIdx = 0;
    if (searchInput) searchInput.value = '';
    clearBtn?.classList.add('hidden');
    if (countEl) countEl.textContent = '';
    renderToolOptions();
  }
}

function setWorkspaceVisible(visible: boolean): void {
  document.getElementById('tool-workspace')?.classList.toggle('hidden', !visible);
  document.getElementById('cli-section')?.classList.toggle('hidden', !visible);
}

function clearActiveTool(): void {
  activeAbort?.abort();
  activeAbort = null;
  activeSpeedCleanup?.();
  activeSpeedCleanup = null;
  activeToolCleanup?.();
  activeToolCleanup = null;
  activeTool = null;

  renderToolOptions();
  document.getElementById('tool-controls')!.innerHTML = '';
  document.getElementById('tool-output')!.innerHTML = '';
  document.getElementById('workspace-presets')!.innerHTML = '';
  setWorkspaceVisible(false);
  setPickerOpen(true);
}

function goHome(): void {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  clearActiveTool();
  window.scrollTo({ top: 0 });
}

function renderDropdownOption(
  t: ToolMeta,
  options: { showCategory?: boolean; highlighted?: boolean } = {},
): string {
  const isActive = t.id === activeTool;
  const cat = TOOL_CATEGORIES.find((c) => c.id === t.category);
  const catBadge =
    options.showCategory && cat
      ? `<span class="ml-auto font-fira text-[9px] uppercase tracking-wider text-[#777] shrink-0">${escapeHtml(cat.shortLabel)}</span>`
      : '';
  return `
    <button
      type="button"
      role="option"
      data-tool-id="${t.id}"
      data-active="${isActive ? 'true' : 'false'}"
      data-highlighted="${options.highlighted ? 'true' : 'false'}"
      aria-selected="${isActive ? 'true' : 'false'}"
      class="cyber-dropdown-item"
    >
      <span class="cyber-dropdown-icon text-[#00ffff]/85 shrink-0">${renderIconSvg(t.icon, 15)}</span>
      <span class="min-w-0 flex-1">
        <span class="cyber-dropdown-title block font-fira text-xs font-semibold text-[#d0d0d0] truncate">${escapeHtml(t.name)}</span>
      </span>
      ${catBadge}
    </button>
  `;
}

function renderToolOptions(): void {
  const container = document.getElementById('tool-options')!;
  const countEl = document.getElementById('picker-search-count');
  const q = pickerQuery.trim();

  if (q.length > 0) {
    const matches = getFuzzyMatchedTools(q);
    if (pickerHighlightIdx >= matches.length) pickerHighlightIdx = 0;
    if (countEl) {
      countEl.textContent = `${matches.length}`;
    }

    if (matches.length === 0) {
      container.innerHTML = `
        <div class="rounded-lg border border-white/10 bg-black/60 px-4 py-5 text-center font-fira text-xs text-[#858585]">
          No tools matching <span class="text-[#f3eb2c]">"${escapeHtml(q)}"</span>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
        ${matches
          .map((t, idx) =>
            renderDropdownOption(t, {
              showCategory: true,
              highlighted: idx === pickerHighlightIdx,
            }),
          )
          .join('')}
      </div>
    `;
  } else {
    if (countEl) countEl.textContent = '';
    container.innerHTML = TOOL_CATEGORIES.map((cat) => {
      const catTools = TOOLS.filter((t) => t.category === cat.id);
      return `
        <div class="flex flex-col gap-2">
          <div class="flex items-center gap-2 px-0.5">
            <span class="text-[#00ffff]/85">${renderIconSvg(cat.icon, 12)}</span>
            <span class="font-fira text-[10px] font-bold uppercase tracking-[0.2em] text-[#00ffff]/85">${escapeHtml(cat.label)}</span>
            <span class="h-px flex-1 bg-white/8"></span>
            <span class="font-fira text-[10px] text-[#666]">${catTools.length}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            ${catTools.map((t) => renderDropdownOption(t)).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  container.querySelectorAll<HTMLButtonElement>('[data-tool-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toolId as ToolId;
      if (!id) return;
      selectTool(id, true);
    });
  });
}

function updateCliSnippet(tool: ToolMeta): void {
  const snippetEl = document.getElementById('cli-snippet')!;
  snippetEl.textContent = tool.cliTemplate(window.location.origin, visitorIp);
}

function selectTool(id: ToolId, updateHash = false, initialTab?: string): void {
  activeAbort?.abort();
  activeAbort = null;
  activeSpeedCleanup?.();
  activeSpeedCleanup = null;
  activeToolCleanup?.();
  activeToolCleanup = null;
  activeTool = id;

  if (updateHash) {
    history.replaceState(null, '', `#${id}`);
  }

  const tool = TOOLS.find((t) => t.id === id) ?? TOOLS[0];
  setWorkspaceVisible(true);
  setPickerOpen(false);
  renderToolOptions();

  document.getElementById('workspace-title')!.textContent = tool.name;
  document.getElementById('workspace-desc')!.textContent = tool.desc;
  updateCliSnippet(tool);

  const controlsEl = document.getElementById('tool-controls')!;
  const outputEl = document.getElementById('tool-output')!;
  outputEl.innerHTML = '';

  const presetsEl = document.getElementById('workspace-presets')!;
  const presetItems = [...tool.presets];

  presetsEl.innerHTML = presetItems
    .map(
      (p) =>
        `<button type="button" data-preset-val="${escapeHtml(p.value)}" class="px-2.5 py-1 rounded-md border border-white/10 bg-black/70 font-fira text-[11px] text-[#aaa] hover:text-[#f3eb2c] hover:border-[#f3eb2c]/50 transition-colors cursor-pointer">${escapeHtml(p.label)}</button>`,
    )
    .join('');

  presetsEl.querySelectorAll<HTMLButtonElement>('[data-preset-val]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = controlsEl.querySelector<HTMLInputElement>('#tool-primary-input');
      if (input) {
        input.value = btn.dataset.presetVal ?? '';
        input.dispatchEvent(new Event('input'));
        input.focus();
      }
    });
  });

  const resetSubTool = () => {
    activeAbort?.abort();
    activeAbort = null;
    activeToolCleanup?.();
    activeToolCleanup = null;
  };

  switch (id) {
    case 'myip':
      mountTabbedTool(
        controlsEl,
        outputEl,
        [
          { id: 'myip', label: 'My IP & Headers', mount: mountMyIp },
          { id: 'geo', label: 'Lookup Any IP / Domain', mount: mountGeo },
        ],
        initialTab,
        resetSubTool,
      );
      break;
    case 'ping':
      mountPing(controlsEl, outputEl);
      break;
    case 'traceroute':
      mountTraceroute(controlsEl, outputEl);
      break;
    case 'dns':
      mountTabbedTool(
        controlsEl,
        outputEl,
        [
          { id: 'dns', label: 'Forward DNS', mount: mountDns },
          { id: 'reverse', label: 'Reverse DNS / FCrDNS', mount: mountReverse },
        ],
        initialTab,
        resetSubTool,
      );
      break;
    case 'propagation':
      mountPropagation(controlsEl, outputEl);
      break;
    case 'whois':
      mountWhois(controlsEl, outputEl);
      break;
    case 'port':
      mountPort(controlsEl, outputEl);
      break;
    case 'mac':
      mountMacTool(controlsEl, outputEl);
      break;
    case 'proxy':
      mountProxy(controlsEl, outputEl);
      break;
    case 'rbl':
      mountRbl(controlsEl, outputEl);
      break;
    case 'spf':
      mountTabbedTool(
        controlsEl,
        outputEl,
        [
          { id: 'spf', label: 'SPF Policy Tester', mount: mountSpf },
          { id: 'dmarc', label: 'DMARC & DKIM', mount: mountDmarcDkimTool },
          { id: 'smtp', label: 'SMTP Banner / EHLO', mount: mountSmtpTool },
        ],
        initialTab,
        resetSubTool,
      );
      break;
    case 'tls':
      mountTlsTool(controlsEl, outputEl);
      break;
    case 'headers':
      mountHeadersTool(controlsEl, outputEl);
      break;
    case 'jwt':
      mountJwtTool(controlsEl, outputEl);
      break;
    case 'bandwidth':
      mountBandwidth(controlsEl, outputEl);
      break;
    case 'subnet':
      mountTabbedTool(
        controlsEl,
        outputEl,
        [
          { id: 'subnet', label: 'Subnet / CIDR', mount: mountSubnet },
          { id: 'ipv4to6', label: 'IPv4 ↔ IPv6', mount: mountIpv4ToIpv6 },
        ],
        initialTab,
        resetSubTool,
      );
      break;
    case 'sla':
      mountSla(controlsEl, outputEl);
      break;
    case 'epoch':
      mountEpoch(controlsEl, outputEl);
      break;
    case 'days':
      mountDays(controlsEl, outputEl);
      break;
    case 'jsonsort':
      mountTabbedTool(
        controlsEl,
        outputEl,
        [
          { id: 'sort', label: 'Format & Sort', mount: mountJsonSort },
          { id: 'browser', label: 'Tree Browser', mount: mountJsonBrowser },
          { id: 'convert', label: 'Data Converter', mount: mountDataConvertTool },
          { id: 'xml', label: 'XML → JSON', mount: mountXmlToJson },
        ],
        initialTab,
        resetSubTool,
      );
      break;
    case 'base64':
      mountTabbedTool(
        controlsEl,
        outputEl,
        [
          { id: 'base64', label: 'Base64', mount: mountBase64 },
          { id: 'url', label: 'URL & Query Inspector', mount: mountUrl },
          { id: 'htmlhex', label: 'HTML Entities & Hex', mount: mountHtmlHexTool },
        ],
        initialTab,
        resetSubTool,
      );
      break;
    case 'cron':
      mountCron(controlsEl, outputEl);
      break;
    case 'regex':
      mountRegex(controlsEl, outputEl);
      break;
    case 'diff':
      mountDiffTool(controlsEl, outputEl);
      break;
    case 'uuid':
      mountUuidTool(controlsEl, outputEl);
      break;
    case 'chmod':
      mountChmodTool(controlsEl, outputEl);
      break;
    case 'markdown':
      mountMarkdownTool(controlsEl, outputEl);
      break;
    case 'ascii':
      mountAscii(controlsEl, outputEl);
      break;
    case 'units':
      mountUnits(controlsEl, outputEl);
      break;
    case 'hook':
      mountHook(controlsEl, outputEl);
      break;
    case 'irishtax':
      mountIrishTax(controlsEl, outputEl);
      break;
    case 'soil':
      mountSoil(controlsEl, outputEl);
      break;
    case 'paint':
      mountPaintTool(controlsEl, outputEl);
      break;
    case 'password':
      mountPassword(controlsEl, outputEl);
      break;
    case 'hash':
      mountHash(controlsEl, outputEl);
      break;
    case 'color':
      mountColor(controlsEl, outputEl);
      break;
    case 'image':
      activeToolCleanup = mountImageTool(controlsEl, outputEl);
      break;
    case 'snake':
      activeToolCleanup = mountSnakeTool(controlsEl, outputEl);
      break;
    case 'api':
      activeToolCleanup = mountApiExplorerTool(controlsEl, outputEl);
      break;
  }
}

async function hydrateVisitorIp(): Promise<void> {
  try {
    const data = await apiGet<{ client: ClientIpInfo; geo: GeoInfo | null }>('/api/me');
    visitorIp = data.client.ip;

    // Refresh presets & CLI snippet if visitor IP loaded after initial mount
    const current = TOOLS.find((t) => t.id === activeTool);
    if (current) updateCliSnippet(current);
  } catch {
    // Ignore visitor IP hydration errors
  }
}

function setupEmbeddedSearch(): void {
  if (window.parent === window) return;

  let highlights: HTMLElement[] = [];
  let activeIndex = -1;
  let lastOrigin = 'https://justanother.engineer';

  const postToParent = (payload: Record<string, unknown>) => {
    window.parent.postMessage(payload, lastOrigin);
  };

  const clearHighlights = () => {
    const marks = document.querySelectorAll('.search-highlight');
    const parentsToNormalize = new Set<HTMLElement>();

    marks.forEach((mark) => {
      const parent = mark.parentNode as HTMLElement | null;
      if (parent) {
        parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
        parentsToNormalize.add(parent);
      }
    });

    parentsToNormalize.forEach((parent) => parent.normalize());
    highlights = [];
    activeIndex = -1;
  };

  const getRegexForQuery = (query: string): RegExp | null => {
    if (!query.trim()) return null;
    try {
      return new RegExp(query, 'gi');
    } catch {
      const escaped = query.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');
      return new RegExp(escaped, 'gi');
    }
  };

  const highlightTextNode = (node: Text, regex: RegExp): HTMLElement[] => {
    const text = node.nodeValue || '';
    regex.lastIndex = 0;
    if (!text || !regex.test(text)) return [];
    regex.lastIndex = 0;

    const parent = node.parentNode as HTMLElement | null;
    if (!parent) return [];

    const fragment = document.createDocumentFragment();
    const newMarks: HTMLElement[] = [];
    let match: RegExpExecArray | null;
    let lastIndex = 0;
    let count = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex++;
        continue;
      }
      if (match.index > lastIndex) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const mark = document.createElement('mark');
      mark.className = 'search-highlight px-0.5';
      mark.textContent = match[0];
      fragment.appendChild(mark);
      newMarks.push(mark);

      lastIndex = regex.lastIndex;
      count++;
      if (count > 500) break;
    }

    if (lastIndex < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
    parent.replaceChild(fragment, node);
    return newMarks;
  };

  const updateActiveHighlight = () => {
    if (highlights.length === 0) return;
    highlights.forEach((h) => h.classList.remove('search-highlight-active'));
    const active = highlights[activeIndex];
    if (active) {
      active.classList.add('search-highlight-active');
      const rect = active.getBoundingClientRect();
      postToParent({
        type: 'jae-search-scroll',
        top: rect.top + window.scrollY,
      });
    }
  };

  const runSearch = (query: string) => {
    clearHighlights();
    const regex = getRegexForQuery(query);
    if (!regex) {
      postToParent({ type: 'jae-search-results', total: 0, activeIndex: -1 });
      return;
    }

    const root = document.querySelector('main') ?? document.body;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parent = node.parentNode as HTMLElement | null;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName.toLowerCase();
        if (['script', 'style', 'noscript', 'textarea', 'input', 'select', 'option'].includes(tag)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || !node.nodeValue.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const textNodes: Text[] = [];
    let current: Node | null;
    while ((current = walker.nextNode())) {
      textNodes.push(current as Text);
    }

    for (const node of textNodes) {
      highlights.push(...highlightTextNode(node, regex));
    }

    if (highlights.length > 0) {
      activeIndex = 0;
      updateActiveHighlight();
    }
    postToParent({ type: 'jae-search-results', total: highlights.length, activeIndex });
  };

  window.addEventListener('message', (event: MessageEvent) => {
    if (
      event.origin !== 'https://justanother.engineer' &&
      event.origin !== 'https://www.justanother.engineer' &&
      event.origin !== 'http://localhost:4321' &&
      event.origin !== 'http://127.0.0.1:4321'
    ) {
      return;
    }
    lastOrigin = event.origin;
    const data = event.data as { type?: unknown; query?: unknown; delta?: unknown } | null;
    if (!data || typeof data.type !== 'string') return;

    if (data.type === 'jae-search-query' && typeof data.query === 'string') {
      runSearch(data.query);
    } else if (data.type === 'jae-search-clear') {
      clearHighlights();
    } else if (data.type === 'jae-search-step' && typeof data.delta === 'number') {
      if (highlights.length === 0) return;
      activeIndex = (activeIndex + data.delta + highlights.length) % highlights.length;
      updateActiveHighlight();
      postToParent({ type: 'jae-search-results', total: highlights.length, activeIndex });
    }
  });

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      window.parent.postMessage({ type: 'jae-search-toggle' }, '*');
    } else if (e.key === 'Escape') {
      window.parent.postMessage({ type: 'jae-search-close' }, '*');
    }
  });
}

function setupParentResizeSync(): void {
  if (window.parent === window) return;

  const target = document.querySelector('main') ?? document.body;
  let rafId = 0;

  const postHeight = () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const height = Math.ceil(target.getBoundingClientRect().height);
      window.parent.postMessage({ type: 'jae-tools-resize', height }, '*');
    });
  };

  const ro = new ResizeObserver(postHeight);
  ro.observe(target);

  const mo = new MutationObserver(postHeight);
  mo.observe(target, { childList: true, subtree: true, attributes: true });

  document.addEventListener('toggle', postHeight, true);
  window.addEventListener('resize', postHeight);
  postHeight();
  setTimeout(postHeight, 150);
  setTimeout(postHeight, 600);
}

function setupNavigationControls(): void {
  const backBtn = document.getElementById('tool-picker-back');
  const backIcon = document.getElementById('tool-picker-back-icon');
  const searchIcon = document.getElementById('picker-search-icon');
  const searchInput = document.getElementById('picker-search-input') as HTMLInputElement | null;
  const clearBtn = document.getElementById('picker-search-clear');

  if (backIcon) {
    backIcon.innerHTML = renderIconSvg(ArrowLeft, 14);
  }
  if (searchIcon) {
    searchIcon.innerHTML = renderIconSvg(Search, 14);
  }
  if (clearBtn) {
    clearBtn.innerHTML = renderIconSvg(X, 13);
  }

  backBtn?.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    goHome();
  });

  // ESC in a tool view returns to the tool list. If focus is inside a text field,
  // the first ESC only blurs it so in-progress typing isn't lost by accident.
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented || activeTool === null) return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const el = document.activeElement as HTMLElement | null;
    if (
      el &&
      (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
    ) {
      el.blur();
      return;
    }
    e.preventDefault();
    goHome();
  });

  const syncSearch = (val: string) => {
    pickerQuery = val;
    pickerHighlightIdx = 0;
    clearBtn?.classList.toggle('hidden', val.trim().length === 0);
    renderToolOptions();
  };

  searchInput?.addEventListener('input', () => {
    syncSearch(searchInput.value);
  });

  searchInput?.addEventListener('keydown', (e: KeyboardEvent) => {
    const q = pickerQuery.trim();
    if (e.key === 'ArrowDown' && q.length > 0) {
      const matches = getFuzzyMatchedTools(q);
      if (matches.length > 0) {
        e.preventDefault();
        pickerHighlightIdx = (pickerHighlightIdx + 1) % matches.length;
        renderToolOptions();
      }
    } else if (e.key === 'ArrowUp' && q.length > 0) {
      const matches = getFuzzyMatchedTools(q);
      if (matches.length > 0) {
        e.preventDefault();
        pickerHighlightIdx = (pickerHighlightIdx - 1 + matches.length) % matches.length;
        renderToolOptions();
      }
    } else if (e.key === 'Enter' && q.length > 0) {
      const matches = getFuzzyMatchedTools(q);
      const chosen = matches[pickerHighlightIdx] ?? matches[0];
      if (chosen) {
        e.preventDefault();
        selectTool(chosen.id, true);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (pickerQuery.length > 0) {
        searchInput.value = '';
        syncSearch('');
      }
    }
  });

  clearBtn?.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    syncSearch('');
  });

}

function resolveHashTarget(rawHash: string): { tool: ToolId; tab?: string } | null {
  const key = rawHash.replace(/^#/, '');
  if (!key) return null;
  const alias = TOOL_HASH_ALIASES[key];
  if (alias) return alias;
  if (TOOLS.some((t) => t.id === key)) return { tool: key as ToolId };
  return null;
}

function init(): void {
  setupParentResizeSync();
  setupEmbeddedSearch();
  setupNavigationControls();
  const initial = resolveHashTarget(window.location.hash);

  // Wire up CLI copy
  const copyCliBtn = document.getElementById('copy-cli-btn')!;
  const copyCliLabel = document.getElementById('copy-cli-label')!;
  copyCliBtn.addEventListener('click', () => {
    const cmd = document.getElementById('cli-snippet')!.textContent ?? '';
    void copyText(cmd, copyCliLabel, 'COPY CMD');
  });

  window.addEventListener('hashchange', () => {
    const next = resolveHashTarget(window.location.hash);
    if (!next) {
      if (activeTool !== null) clearActiveTool();
      return;
    }
    if (next.tool !== activeTool || next.tab) {
      selectTool(next.tool, false, next.tab);
    }
  });

  // Keep lucide icons used in bundle tree-shaking clean
  void Network;
  void Check;
  void Copy;
  void ArrowDownAZ;
  void EthernetPort;
  void Globe;
  void Link2;

  if (initial) {
    selectTool(initial.tool, false, initial.tab);
  } else {
    // Landing page: no tool selected, tool menu expanded by default
    clearActiveTool();
  }
  void hydrateVisitorIp();
}

init();
