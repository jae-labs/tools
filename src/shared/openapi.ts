export type ApiTagId =
  | 'network'
  | 'dns-security'
  | 'speed'
  | 'utilities'
  | 'webhooks'
  | 'meta';

export type ApiHttpMethod = 'GET' | 'POST' | 'DELETE' | 'HEAD' | 'ANY';

export interface ApiTagMeta {
  id: ApiTagId;
  name: string;
  description: string;
}

export interface ApiParamSpec {
  name: string;
  in: 'path' | 'query';
  type: 'string' | 'number' | 'boolean';
  required?: boolean;
  description: string;
  example?: string;
  defaultValue?: string;
  enum?: readonly string[];
}

export interface ApiBodySpec {
  contentType: string;
  description: string;
  example: string;
}

export interface ApiEndpointSpec {
  id: string;
  method: ApiHttpMethod;
  extraMethods?: readonly ('HEAD')[];
  path: string;
  tag: ApiTagId;
  summary: string;
  description: string;
  responseType: 'application/json' | 'application/octet-stream' | 'text/event-stream';
  responseSummary: string;
  params: readonly ApiParamSpec[];
  body?: ApiBodySpec;
  streamNote?: string;
}

export interface EndpointRequestPreview {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  url: string;
  curl: string;
  headers: Record<string, string>;
  body: string | null;
}

export const DEFAULT_PUBLIC_ORIGIN = 'https://tools.justanother.engineer';

export const API_TAGS: readonly ApiTagMeta[] = [
  {
    id: 'network',
    name: 'Network & IP',
    description: 'Client IP inspection, latency probes, traceroute, ports, geolocation, CIDR, and MAC OUI lookups.',
  },
  {
    id: 'dns-security',
    name: 'DNS & Security',
    description: 'DNS records, global propagation, WHOIS/RDAP, blocklists, SPF/DMARC/DKIM/SMTP, TLS, and HTTP headers.',
  },
  {
    id: 'speed',
    name: 'Speed & Regions',
    description: 'Multi-region Prisma Compute node discovery and raw download/upload throughput endpoints.',
  },
  {
    id: 'utilities',
    name: 'Calculators & Utilities',
    description: 'SLA availability budgets, Unix epoch conversion, Irish tax, passwords, hashes, and IDs.',
  },
  {
    id: 'webhooks',
    name: 'Webhooks',
    description: 'Ephemeral webhook catcher channels, event inspection, live SSE streams, and mock response config.',
  },
  {
    id: 'meta',
    name: 'Meta',
    description: 'Self-describing machine-readable OpenAPI specification.',
  },
] as const;

export const API_ENDPOINTS: readonly ApiEndpointSpec[] = [
  {
    id: 'get-me',
    method: 'GET',
    path: '/api/me',
    tag: 'network',
    summary: 'Visitor IP and geolocation',
    description: 'Returns your resolved client IP metadata and geolocation lookup.',
    responseType: 'application/json',
    responseSummary: 'JSON object containing `client` IP metadata and `geo` lookup results.',
    params: [],
  },
  {
    id: 'get-info',
    method: 'GET',
    path: '/api/info',
    tag: 'network',
    summary: 'Visitor IP, connection, and sanitized headers',
    description: 'Returns client IP, geolocation, connection attributes, and sanitized HTTP request headers.',
    responseType: 'application/json',
    responseSummary: 'JSON object containing `client`, `geo`, `connection`, and sanitized `headers`.',
    params: [],
  },
  {
    id: 'get-ping',
    method: 'GET',
    extraMethods: ['HEAD'],
    path: '/api/ping',
    tag: 'network',
    summary: 'Host RTT probe or speed-test ping',
    description:
      'Measures ICMP/TCP round-trip latency when `host` is supplied, or acts as a lightweight regional RTT probe when `host` is omitted.',
    responseType: 'application/json',
    responseSummary: 'JSON RTT probe summary (`samples`, `stats`, or `{ ok, seq, region, ts }`).',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        description: 'Target hostname or public IPv4/IPv6 address. Omit for fast regional speed-test ping.',
        example: '1.1.1.1',
      },
      {
        name: 'mode',
        in: 'query',
        type: 'string',
        description: 'Probe transport mode.',
        defaultValue: 'auto',
        enum: ['auto', 'icmp', 'tcp'],
        example: 'tcp',
      },
      {
        name: 'port',
        in: 'query',
        type: 'number',
        description: 'TCP port when `mode=tcp` or falling back to TCP connect.',
        example: '443',
      },
      {
        name: 'count',
        in: 'query',
        type: 'number',
        description: 'Number of ping probes to send.',
        defaultValue: '4',
        example: '4',
      },
      {
        name: 'seq',
        in: 'query',
        type: 'string',
        description: 'Optional sequence echo token.',
      },
    ],
  },
  {
    id: 'get-traceroute',
    method: 'GET',
    path: '/api/traceroute',
    tag: 'network',
    summary: 'Hop-by-hop route trace',
    description: 'Traces the network path to a destination host, or probes a single hop (`?hop=N`).',
    responseType: 'application/json',
    responseSummary: 'JSON traceroute hops array or single-hop probe object.',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Target hostname or public IP address.',
        example: '1.1.1.1',
      },
      {
        name: 'maxHops',
        in: 'query',
        type: 'number',
        description: 'Maximum TTL hops for full traceroute.',
        defaultValue: '18',
      },
      {
        name: 'hop',
        in: 'query',
        type: 'number',
        description: 'Probe only one specific hop number (1-30).',
      },
    ],
  },
  {
    id: 'get-port',
    method: 'GET',
    path: '/api/port',
    tag: 'network',
    summary: 'TCP port reachability check',
    description: 'Checks whether specified TCP ports are open, closed, or filtered on a public host.',
    responseType: 'application/json',
    responseSummary: 'JSON array of port check statuses and connection latencies.',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Target hostname or public IP address.',
        example: '1.1.1.1',
      },
      {
        name: 'ports',
        in: 'query',
        type: 'string',
        description: 'Comma-separated list of TCP ports (alias: `port`).',
        defaultValue: '80,443',
        example: '80,443',
      },
    ],
  },
  {
    id: 'get-proxy',
    method: 'GET',
    path: '/api/proxy',
    tag: 'network',
    summary: 'Proxy and ASN risk check',
    description: 'Inspects proxy headers (when checking your own IP), common proxy ports, and ASN risk signals.',
    responseType: 'application/json',
    responseSummary: 'JSON proxy detection flags, risk indicators, and ASN metadata.',
    params: [
      {
        name: 'ip',
        in: 'query',
        type: 'string',
        description: 'Public IPv4/IPv6 address to check (defaults to caller IP).',
        example: '1.1.1.1',
      },
    ],
  },
  {
    id: 'get-geo',
    method: 'GET',
    path: '/api/geo',
    tag: 'network',
    summary: 'IP or domain geolocation lookup',
    description: 'Resolves geolocation, ASN, and ISP metadata for an IP address or hostname (defaults to caller IP).',
    responseType: 'application/json',
    responseSummary: 'JSON object with `target`, `resolvedIp`, and `geo`.',
    params: [
      {
        name: 'target',
        in: 'query',
        type: 'string',
        description: 'Public IP address or domain (alias: `ip`). Defaults to caller IP.',
        example: '1.1.1.1',
      },
    ],
  },
  {
    id: 'get-subnet',
    method: 'GET',
    path: '/api/subnet',
    tag: 'network',
    summary: 'IPv4/IPv6 CIDR subnet calculation',
    description: 'Computes network range, broadcast/usable hosts, masks, binary octets, and splits for a CIDR block.',
    responseType: 'application/json',
    responseSummary: 'JSON IPv4 or IPv6 subnet calculation breakdown.',
    params: [
      {
        name: 'cidr',
        in: 'query',
        type: 'string',
        required: true,
        description: 'IPv4 or IPv6 CIDR notation (alias: `ip`).',
        example: '192.0.2.0/24',
      },
      {
        name: 'mask',
        in: 'query',
        type: 'string',
        description: 'Optional dotted netmask override when `cidr` has no prefix.',
      },
    ],
  },
  {
    id: 'get-mac',
    method: 'GET',
    path: '/api/mac',
    tag: 'network',
    summary: 'IEEE OUI MAC vendor and ARP lookup',
    description: 'Looks up IEEE OUI vendors by MAC address, searches by vendor name, or parses bulk ARP tables.',
    responseType: 'application/json',
    responseSummary: 'JSON MAC vendor match, search results, or bulk lookup summary.',
    params: [
      {
        name: 'q',
        in: 'query',
        type: 'string',
        description: 'Auto-detected MAC address or vendor search term (when `mac`/`vendor`/`bulk` are omitted).',
        example: '00:00:0C:12:34:56',
      },
      {
        name: 'mac',
        in: 'query',
        type: 'string',
        description: 'Explicit MAC or OUI prefix to resolve.',
      },
      {
        name: 'vendor',
        in: 'query',
        type: 'string',
        description: 'Search registered IEEE OUI blocks by vendor name.',
      },
      {
        name: 'bulk',
        in: 'query',
        type: 'string',
        description: 'Newline-delimited list of MACs or raw `arp -a` output.',
      },
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        description: 'Maximum vendor search results to return.',
        defaultValue: '50',
      },
    ],
  },
  {
    id: 'get-dns',
    method: 'GET',
    path: '/api/dns',
    tag: 'dns-security',
    summary: 'DNS record query',
    description: 'Queries DNS records with TTLs for a hostname or domain.',
    responseType: 'application/json',
    responseSummary: 'JSON DNS answers grouped by record type with TTLs.',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Domain or hostname to query.',
        example: 'google.com',
      },
      {
        name: 'type',
        in: 'query',
        type: 'string',
        description: 'DNS record type to query.',
        defaultValue: 'ALL',
        enum: ['ALL', 'A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA', 'CAA', 'SRV', 'PTR'],
        example: 'A',
      },
    ],
  },
  {
    id: 'get-reverse',
    method: 'GET',
    path: '/api/reverse',
    tag: 'dns-security',
    summary: 'Reverse DNS (PTR & FCrDNS)',
    description: 'Resolves PTR hostnames for an IP and verifies forward-confirmed reverse DNS.',
    responseType: 'application/json',
    responseSummary: 'JSON PTR hostnames and FCrDNS verification status.',
    params: [
      {
        name: 'ip',
        in: 'query',
        type: 'string',
        description: 'IPv4 or IPv6 address (defaults to caller IP).',
        example: '1.1.1.1',
      },
    ],
  },
  {
    id: 'get-propagation',
    method: 'GET',
    path: '/api/propagation',
    tag: 'dns-security',
    summary: 'Global DNS propagation check',
    description: 'Checks DNS answers across 6 Prisma Compute regions and 9 worldwide public DoH resolvers.',
    responseType: 'application/json',
    responseSummary: 'JSON propagation matrix across regional nodes and global resolvers.',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Hostname to query globally (alias: `domain`).',
        example: 'google.com',
      },
      {
        name: 'type',
        in: 'query',
        type: 'string',
        description: 'DNS record type.',
        defaultValue: 'A',
        enum: ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA', 'CAA'],
        example: 'A',
      },
      {
        name: 'expected',
        in: 'query',
        type: 'string',
        description: 'Optional expected record value to highlight matches.',
      },
      {
        name: 'local',
        in: 'query',
        type: 'boolean',
        description: 'When `true`, runs only the local regional resolver fan-out.',
      },
      {
        name: 'offset',
        in: 'query',
        type: 'number',
        description: 'Pagination offset for resolver batching.',
      },
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        description: 'Pagination limit for resolver batching.',
      },
    ],
  },
  {
    id: 'get-whois',
    method: 'GET',
    path: '/api/whois',
    tag: 'dns-security',
    summary: 'WHOIS / RDAP registration lookup',
    description: 'Retrieves domain registrar, lifecycle dates, nameservers, or IP allocation data.',
    responseType: 'application/json',
    responseSummary: 'JSON parsed registration summary plus raw WHOIS/RDAP payload.',
    params: [
      {
        name: 'query',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Domain name or public IP address (alias: `host`).',
        example: 'google.com',
      },
    ],
  },
  {
    id: 'get-rbl',
    method: 'GET',
    path: '/api/rbl',
    tag: 'dns-security',
    summary: 'Multi-zone DNSBL / RBL check',
    description: 'Queries curated IP and domain DNS blocklists with optional pagination.',
    responseType: 'application/json',
    responseSummary: 'JSON DNSBL listing results per zone.',
    params: [
      {
        name: 'target',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Public IPv4 address or domain name (alias: `ip`).',
        example: '1.1.1.1',
      },
      {
        name: 'offset',
        in: 'query',
        type: 'number',
        description: 'Zone batch offset.',
      },
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        description: 'Maximum zones to query in this batch.',
      },
    ],
  },
  {
    id: 'get-spf',
    method: 'GET',
    path: '/api/spf',
    tag: 'dns-security',
    summary: 'Evaluate SPF policy (GET)',
    description: 'Evaluates an RFC 7208 SPF policy for a domain and optional sender IP/HELO or custom record.',
    responseType: 'application/json',
    responseSummary: 'JSON SPF verdict, lookup count, mechanism tree, and warnings.',
    params: [
      {
        name: 'domain',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Domain whose SPF record to evaluate.',
        example: 'google.com',
      },
      {
        name: 'ip',
        in: 'query',
        type: 'string',
        description: 'Optional connecting mail server IPv4/IPv6 address.',
        example: '8.8.8.8',
      },
      {
        name: 'sender',
        in: 'query',
        type: 'string',
        description: 'Optional RFC5321.MailFrom address.',
      },
      {
        name: 'helo',
        in: 'query',
        type: 'string',
        description: 'Optional SMTP HELO/EHLO identity.',
      },
      {
        name: 'record',
        in: 'query',
        type: 'string',
        description: 'Optional custom `v=spf1 ...` policy string to simulate.',
      },
    ],
  },
  {
    id: 'post-spf',
    method: 'POST',
    path: '/api/spf',
    tag: 'dns-security',
    summary: 'Evaluate SPF policy (POST)',
    description: 'Evaluates an RFC 7208 SPF policy using a JSON request body (supports custom simulated records).',
    responseType: 'application/json',
    responseSummary: 'JSON SPF verdict, lookup count, mechanism tree, and warnings.',
    params: [],
    body: {
      contentType: 'application/json',
      description: 'JSON payload with `domain` and optional `senderIp`/`ip`, `sender`, `helo`, `customRecord`/`record`.',
      example: JSON.stringify({ domain: 'google.com', senderIp: '8.8.8.8' }, null, 2),
    },
  },
  {
    id: 'get-dmarc',
    method: 'GET',
    path: '/api/dmarc',
    tag: 'dns-security',
    summary: 'DMARC record inspection',
    description: 'Queries `_dmarc.<domain>` TXT records and parses DMARC policy tags.',
    responseType: 'application/json',
    responseSummary: 'JSON parsed DMARC record, policy (`p`/`sp`), alignment, and reporting URIs.',
    params: [
      {
        name: 'domain',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Domain name to inspect.',
        example: 'google.com',
      },
    ],
  },
  {
    id: 'get-dkim',
    method: 'GET',
    path: '/api/dkim',
    tag: 'dns-security',
    summary: 'DKIM selector key lookup',
    description: 'Queries `<selector>._domainkey.<domain>` TXT records and parses the public key tags.',
    responseType: 'application/json',
    responseSummary: 'JSON DKIM key type, public key presence, and parsed TXT tags.',
    params: [
      {
        name: 'domain',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Signing domain.',
        example: 'google.com',
      },
      {
        name: 'selector',
        in: 'query',
        type: 'string',
        description: 'DKIM selector name.',
        defaultValue: 'default',
        example: '20230601',
      },
    ],
  },
  {
    id: 'get-smtp',
    method: 'GET',
    path: '/api/smtp',
    tag: 'dns-security',
    summary: 'SMTP banner and STARTTLS probe',
    description: 'Connects to a public mail server, captures the greeting banner, sends EHLO, and checks STARTTLS.',
    responseType: 'application/json',
    responseSummary: 'JSON SMTP banner, EHLO capabilities, STARTTLS support, and timing.',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Public SMTP hostname or IP address.',
        example: 'gmail-smtp-in.l.google.com',
      },
      {
        name: 'port',
        in: 'query',
        type: 'number',
        description: 'SMTP TCP port.',
        defaultValue: '587',
        example: '25',
      },
    ],
  },
  {
    id: 'get-tls',
    method: 'GET',
    path: '/api/tls',
    tag: 'dns-security',
    summary: 'TLS certificate and cipher inspection',
    description: 'Completes a TLS handshake and extracts protocol, cipher, SANs, validity, and certificate chain.',
    responseType: 'application/json',
    responseSummary: 'JSON TLS protocol/cipher details and full certificate chain metadata.',
    params: [
      {
        name: 'host',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Target HTTPS/TLS hostname.',
        example: 'google.com',
      },
      {
        name: 'port',
        in: 'query',
        type: 'number',
        description: 'TLS TCP port.',
        defaultValue: '443',
        example: '443',
      },
    ],
  },
  {
    id: 'get-headers',
    method: 'GET',
    path: '/api/headers',
    tag: 'dns-security',
    summary: 'HTTP headers and security audit',
    description: 'Fetches a public HTTP/HTTPS URL, traces redirects, and scores security headers.',
    responseType: 'application/json',
    responseSummary: 'JSON redirect hops, final status, response headers, and security header checks.',
    params: [
      {
        name: 'url',
        in: 'query',
        type: 'string',
        required: true,
        description: 'Public `http://` or `https://` URL to inspect.',
        example: 'https://example.com',
      },
    ],
  },
  {
    id: 'get-node',
    method: 'GET',
    path: '/api/node',
    tag: 'speed',
    summary: 'Current serving region metadata',
    description: 'Identifies the Prisma Compute region and runtime handling the current request.',
    responseType: 'application/json',
    responseSummary: 'JSON object with `region`, `regionInfo`, `runtime`, and `serverTime`.',
    params: [],
  },
  {
    id: 'get-nodes',
    method: 'GET',
    path: '/api/nodes',
    tag: 'speed',
    summary: 'Regional mirror node directory',
    description: 'Lists all configured Prisma Compute mirror nodes with the resolved current host.',
    responseType: 'application/json',
    responseSummary: 'JSON object containing `currentRegion` and `nodes` array.',
    params: [],
  },
  {
    id: 'get-snake-status',
    method: 'GET',
    path: '/api/snake/status',
    tag: 'speed',
    summary: 'Snakey arena status',
    description: 'Reports the current region, online human player count, bot count, and arena capacity for Snakey.',
    responseType: 'application/json',
    responseSummary: 'JSON object with `region`, `players`, `bots`, `capacity`, `ts`, and optional `health` runtime counters.',
    params: [],
  },
  {
    id: 'get-snake-leaderboard',
    method: 'GET',
    path: '/api/snake/leaderboard',
    tag: 'speed',
    summary: 'Snakey persisted online leaderboard',
    description: 'Returns the top persisted online Snakey scores stored in Postgres for this region.',
    responseType: 'application/json',
    responseSummary: 'JSON object with `region`, `entries` array, and `ts`.',
    params: [
      {
        name: 'limit',
        in: 'query',
        type: 'number',
        description: 'Maximum leaderboard entries to return (`1` to `25`).',
        defaultValue: '10',
        example: '10',
      },
    ],
  },
  {
    id: 'get-download',
    method: 'GET',
    extraMethods: ['HEAD'],
    path: '/api/download',
    tag: 'speed',
    summary: 'Stream incompressible download payload',
    description: 'Streams `bytes` (1 KiB to 64 MiB) of deterministic incompressible binary data for throughput testing.',
    responseType: 'application/octet-stream',
    responseSummary: 'Binary octet stream with `X-Payload-Bytes` and `Cache-Control: no-store, no-transform`.',
    params: [
      {
        name: 'bytes',
        in: 'query',
        type: 'number',
        description: 'Payload byte size (`1024` to `67108864`).',
        defaultValue: '8388608',
        example: '1024',
      },
    ],
  },
  {
    id: 'get-bandwidth',
    method: 'GET',
    extraMethods: ['HEAD'],
    path: '/api/bandwidth',
    tag: 'speed',
    summary: 'Bandwidth download stream alias',
    description: 'Alias for `/api/download` returning an incompressible binary payload stream.',
    responseType: 'application/octet-stream',
    responseSummary: 'Binary octet stream matching `/api/download`.',
    params: [
      {
        name: 'bytes',
        in: 'query',
        type: 'number',
        description: 'Payload byte size (`1024` to `67108864`).',
        defaultValue: '8388608',
        example: '1024',
      },
    ],
  },
  {
    id: 'post-upload',
    method: 'POST',
    path: '/api/upload',
    tag: 'speed',
    summary: 'Measure upload throughput',
    description: 'Consumes the incoming request body stream and reports received bytes, elapsed time, and Mbps.',
    responseType: 'application/json',
    responseSummary: 'JSON throughput measurement `{ ok, bytesReceived, durationMs, mbps, region, ts }`.',
    params: [],
    body: {
      contentType: 'application/json',
      description: 'Arbitrary body payload to measure upload stream absorption.',
      example: JSON.stringify({ probe: 'throughput-sample', payload: '0123456789abcdef' }),
    },
  },
  {
    id: 'get-sla',
    method: 'GET',
    path: '/api/sla',
    tag: 'utilities',
    summary: 'SLA availability and downtime calculator',
    description:
      'Calculates allowed downtime for a target SLA (`?pct=`), compares two SLAs (`?compare=`), or converts downtime duration into availability (`?down=`).',
    responseType: 'application/json',
    responseSummary: 'JSON SLA breakdown, side-by-side comparison, or reverse availability result.',
    params: [
      {
        name: 'pct',
        in: 'query',
        type: 'number',
        description: 'Availability percentage target (alias: `sla`).',
        defaultValue: '99.9',
        example: '99.95',
      },
      {
        name: 'compare',
        in: 'query',
        type: 'number',
        description: 'Optional second SLA percentage to compare against `pct`.',
      },
      {
        name: 'down',
        in: 'query',
        type: 'string',
        description: 'Reverse mode: downtime duration string (e.g. `45m`, `2h30m`).',
      },
      {
        name: 'period',
        in: 'query',
        type: 'string',
        description: 'Reverse-mode period window.',
        defaultValue: 'monthly',
        enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
      },
      {
        name: 'days',
        in: 'query',
        type: 'number',
        description: 'Optional custom period length in days for reverse mode.',
      },
    ],
  },
  {
    id: 'get-epoch',
    method: 'GET',
    path: '/api/epoch',
    tag: 'utilities',
    summary: 'Unix epoch and date converter',
    description: 'Converts Unix timestamps (auto-detecting s/ms/µs/ns) to human dates or parses date strings to epoch.',
    responseType: 'application/json',
    responseSummary: 'JSON normalized epoch units (`s`, `ms`, `us`, `ns`), ISO-8601 UTC string, and relative age.',
    params: [
      {
        name: 'ts',
        in: 'query',
        type: 'string',
        description: 'Numeric Unix timestamp (defaults to current epoch seconds).',
        example: '1700000000',
      },
      {
        name: 'unit',
        in: 'query',
        type: 'string',
        description: 'Input timestamp precision.',
        defaultValue: 'auto',
        enum: ['auto', 'seconds', 'milliseconds', 'microseconds', 'nanoseconds'],
      },
      {
        name: 'date',
        in: 'query',
        type: 'string',
        description: 'Optional ISO-8601 or human date string to convert into epoch timestamps.',
      },
    ],
  },
  {
    id: 'get-irishtax',
    method: 'GET',
    path: '/api/irishtax',
    tag: 'utilities',
    summary: '2026 Irish Income Tax, USC & PRSI calculator',
    description: 'Computes 2026 Irish PAYE, USC, PRSI, pension relief, and net take-home pay.',
    responseType: 'application/json',
    responseSummary: 'JSON object with normalized `inputs` and calculated `result` breakdown.',
    params: [
      {
        name: 'salary',
        in: 'query',
        type: 'number',
        description: 'Annual employment gross salary in EUR (alias: `employmentIncome`).',
        defaultValue: '60000',
        example: '75000',
      },
      {
        name: 'filing',
        in: 'query',
        type: 'string',
        description: 'Tax assessment status.',
        defaultValue: 'single',
        enum: ['single', 'marriedJoint', 'marriedSeparate'],
      },
      {
        name: 'bonus',
        in: 'query',
        type: 'number',
        description: 'Annual cash bonus in EUR.',
        defaultValue: '0',
      },
      {
        name: 'pension',
        in: 'query',
        type: 'number',
        description: 'Annual pension contribution in EUR.',
        defaultValue: '0',
      },
      {
        name: 'age',
        in: 'query',
        type: 'number',
        description: 'Taxpayer age (18-99) for pension relief bands.',
        defaultValue: '35',
      },
      {
        name: 'benefits',
        in: 'query',
        type: 'number',
        description: 'Taxable Benefit-in-Kind value in EUR.',
        defaultValue: '0',
      },
      {
        name: 'stockGains',
        in: 'query',
        type: 'number',
        description: 'Taxable RSU/ESPP/stock gain in EUR.',
        defaultValue: '0',
      },
      {
        name: 'rentalIncome',
        in: 'query',
        type: 'number',
        description: 'Taxable net rental income in EUR.',
        defaultValue: '0',
      },
      {
        name: 'otherIncome',
        in: 'query',
        type: 'number',
        description: 'Other taxable income in EUR.',
        defaultValue: '0',
      },
      {
        name: 'partnerSalary',
        in: 'query',
        type: 'number',
        description: 'Spouse/partner gross salary in EUR when married.',
        defaultValue: '0',
      },
      {
        name: 'partnerAge',
        in: 'query',
        type: 'number',
        description: 'Spouse/partner age (18-99).',
        defaultValue: '35',
      },
      {
        name: 'partnerPension',
        in: 'query',
        type: 'number',
        description: 'Spouse/partner pension contribution in EUR.',
        defaultValue: '0',
      },
      {
        name: 'partnerPaye',
        in: 'query',
        type: 'boolean',
        description: 'Whether partner has PAYE employment.',
        defaultValue: 'true',
      },
      {
        name: 'selfEmployed',
        in: 'query',
        type: 'boolean',
        description: 'Compute PRSI Class S instead of Class A.',
        defaultValue: 'false',
      },
    ],
  },
  {
    id: 'get-password',
    method: 'GET',
    path: '/api/password',
    tag: 'utilities',
    summary: 'Password, passphrase, and PIN generator',
    description: 'Generates cryptographically random passwords, diceware-style phrases, or numeric PINs with entropy estimates.',
    responseType: 'application/json',
    responseSummary: 'JSON generated credential, length, and entropy estimate.',
    params: [
      {
        name: 'type',
        in: 'query',
        type: 'string',
        description: 'Generator mode.',
        defaultValue: 'random',
        enum: ['random', 'memorable', 'pin'],
      },
      {
        name: 'length',
        in: 'query',
        type: 'number',
        description: 'Character or digit count (`random` or `pin`).',
        example: '20',
      },
      {
        name: 'numbers',
        in: 'query',
        type: 'boolean',
        description: 'Include digits in `random` passwords.',
        defaultValue: 'true',
      },
      {
        name: 'symbols',
        in: 'query',
        type: 'boolean',
        description: 'Include symbols in `random` passwords.',
        defaultValue: 'true',
      },
      {
        name: 'words',
        in: 'query',
        type: 'number',
        description: 'Word count for `memorable` passphrases.',
      },
      {
        name: 'separator',
        in: 'query',
        type: 'string',
        description: 'Word separator for `memorable` passphrases.',
        enum: ['hyphen', 'space', 'period', 'underscore', 'none'],
      },
      {
        name: 'capitalize',
        in: 'query',
        type: 'boolean',
        description: 'Capitalize words in `memorable` passphrases.',
      },
      {
        name: 'includeNumber',
        in: 'query',
        type: 'boolean',
        description: 'Append a number to a `memorable` passphrase.',
      },
    ],
  },
  {
    id: 'get-hash',
    method: 'GET',
    path: '/api/hash',
    tag: 'utilities',
    summary: 'Cryptographic digest, HMAC, and bcrypt',
    description: 'Computes MD5/SHA digests, optional HMAC digests, or bcrypt hashes and hash verifications (cost capped at 12).',
    responseType: 'application/json',
    responseSummary: 'JSON digest map, single-algorithm digest, or bcrypt hash/verification result.',
    params: [
      {
        name: 'text',
        in: 'query',
        type: 'string',
        description: 'Input text to hash.',
        example: 'hello world',
      },
      {
        name: 'algo',
        in: 'query',
        type: 'string',
        description: 'Digest algorithm or `all`.',
        defaultValue: 'all',
        enum: ['all', 'md5', 'sha1', 'sha256', 'sha384', 'sha512', 'bcrypt'],
        example: 'sha256',
      },
      {
        name: 'format',
        in: 'query',
        type: 'string',
        description: 'Output encoding for non-bcrypt digests.',
        defaultValue: 'hex',
        enum: ['hex', 'HEX', 'base64'],
      },
      {
        name: 'key',
        in: 'query',
        type: 'string',
        description: 'Optional HMAC shared secret key.',
      },
      {
        name: 'rounds',
        in: 'query',
        type: 'number',
        description: 'bcrypt cost factor (`4..12`) when `algo=bcrypt`.',
      },
      {
        name: 'verify',
        in: 'query',
        type: 'string',
        description: 'Existing bcrypt hash to verify against `text` when `algo=bcrypt`.',
      },
    ],
  },
  {
    id: 'get-id',
    method: 'GET',
    path: '/api/id',
    tag: 'utilities',
    summary: 'Batch UUID / ULID / NanoID generator',
    description: 'Generates batches of UUID v4, UUID v7, ULID, or NanoID identifiers.',
    responseType: 'application/json',
    responseSummary: 'JSON object with `{ type, count, ids }`.',
    params: [
      {
        name: 'type',
        in: 'query',
        type: 'string',
        description: 'Identifier format.',
        defaultValue: 'uuidv4',
        enum: ['uuidv4', 'uuidv7', 'ulid', 'nanoid'],
        example: 'uuidv7',
      },
      {
        name: 'count',
        in: 'query',
        type: 'number',
        description: 'Number of IDs to generate.',
        defaultValue: '5',
        example: '5',
      },
      {
        name: 'length',
        in: 'query',
        type: 'number',
        description: 'Length for `nanoid` identifiers.',
        defaultValue: '21',
      },
    ],
  },
  {
    id: 'any-hook-capture',
    method: 'ANY',
    path: '/hook/{channel}',
    tag: 'webhooks',
    summary: 'Capture live webhook HTTP requests',
    description:
      'Accepts any HTTP method (plus optional subpath `/hook/{channel}/...`), records headers/query/body into the channel store, and replies using the channel config.',
    responseType: 'application/json',
    responseSummary: 'Configured custom response, or default JSON receipt with `eventId`, `method`, and `bytes`.',
    params: [
      {
        name: 'channel',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Channel ID (2-48 lowercase letters, digits, hyphens, or underscores).',
        example: 'api-explorer-demo',
      },
    ],
    body: {
      contentType: 'application/json',
      description: 'Arbitrary request payload recorded into the channel inspector.',
      example: JSON.stringify({ event: 'ping', source: 'api-explorer' }, null, 2),
    },
  },
  {
    id: 'get-hook-events',
    method: 'GET',
    path: '/api/hook/{channel}/events',
    tag: 'webhooks',
    summary: 'List captured webhook events',
    description: 'Returns captured HTTP requests and active mock response config for a webhook channel.',
    responseType: 'application/json',
    responseSummary: 'JSON channel snapshot with `events`, `config`, and `maxEvents`.',
    params: [
      {
        name: 'channel',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Webhook channel ID.',
        example: 'api-explorer-demo',
      },
    ],
  },
  {
    id: 'delete-hook-events',
    method: 'DELETE',
    path: '/api/hook/{channel}/events',
    tag: 'webhooks',
    summary: 'Clear captured webhook events',
    description: 'Deletes all recorded requests in the channel and notifies active SSE listeners.',
    responseType: 'application/json',
    responseSummary: 'JSON acknowledgement `{ ok: true, channel }`.',
    params: [
      {
        name: 'channel',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Webhook channel ID.',
        example: 'api-explorer-demo',
      },
    ],
  },
  {
    id: 'get-hook-stream',
    method: 'GET',
    path: '/api/hook/{channel}/stream',
    tag: 'webhooks',
    summary: 'Stream webhook events (SSE)',
    description: 'Opens a Server-Sent Events stream emitting `init`, `request`, and `cleared` events.',
    responseType: 'text/event-stream',
    responseSummary: 'Server-Sent Events (`text/event-stream`) feed with 15s keep-alive pings.',
    streamNote: 'Long-lived SSE stream. Try-it reads the initial snapshot event and closes the connection cleanly.',
    params: [
      {
        name: 'channel',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Webhook channel ID.',
        example: 'api-explorer-demo',
      },
    ],
  },
  {
    id: 'post-hook-config',
    method: 'POST',
    path: '/api/hook/{channel}/config',
    tag: 'webhooks',
    summary: 'Configure webhook mock response',
    description: 'Updates HTTP status code, Content-Type, and custom body returned by `/hook/{channel}`.',
    responseType: 'application/json',
    responseSummary: 'JSON acknowledgement `{ ok: true, channel, config }`.',
    params: [
      {
        name: 'channel',
        in: 'path',
        type: 'string',
        required: true,
        description: 'Webhook channel ID.',
        example: 'api-explorer-demo',
      },
    ],
    body: {
      contentType: 'application/json',
      description: 'JSON object with optional `status`, `contentType`, and `body`.',
      example: JSON.stringify(
        {
          status: 202,
          contentType: 'application/json',
          body: '{"accepted":true}',
        },
        null,
        2,
      ),
    },
  },
  {
    id: 'get-openapi',
    method: 'GET',
    path: '/api/openapi.json',
    tag: 'meta',
    summary: 'OpenAPI 3.1 specification',
    description: 'Returns the machine-readable OpenAPI 3.1.0 JSON schema for all server endpoints.',
    responseType: 'application/json',
    responseSummary: 'OpenAPI 3.1.0 JSON document.',
    params: [],
  },
] as const;

function mapOpenApiParameter(param: ApiParamSpec): Record<string, unknown> {
  const schema: Record<string, unknown> = { type: param.type };
  if (param.defaultValue !== undefined) {
    schema.default =
      param.type === 'number'
        ? Number(param.defaultValue)
        : param.type === 'boolean'
          ? param.defaultValue === 'true'
          : param.defaultValue;
  }
  if (param.enum && param.enum.length > 0) {
    schema.enum = [...param.enum];
  }
  const out: Record<string, unknown> = {
    name: param.name,
    in: param.in,
    required: param.in === 'path' ? true : Boolean(param.required),
    description: param.description,
    schema,
  };
  if (param.example !== undefined) {
    out.example = param.example;
  }
  return out;
}

function buildOperationObject(
  endpoint: ApiEndpointSpec,
  methodOverride?: string,
): Record<string, unknown> {
  const operationId = methodOverride
    ? `${endpoint.id}-${methodOverride.toLowerCase()}`
    : endpoint.id;
  const tagName = API_TAGS.find((t) => t.id === endpoint.tag)?.name ?? endpoint.tag;

  const operation: Record<string, unknown> = {
    operationId,
    summary: methodOverride ? `${endpoint.summary} (${methodOverride})` : endpoint.summary,
    description: endpoint.description,
    tags: [tagName],
  };

  if (endpoint.params.length > 0) {
    operation.parameters = endpoint.params.map(mapOpenApiParameter);
  }

  if (endpoint.body && methodOverride !== 'GET' && methodOverride !== 'HEAD') {
    operation.requestBody = {
      description: endpoint.body.description,
      required: false,
      content: {
        [endpoint.body.contentType]: {
          schema: { type: 'object' },
          example: endpoint.body.example,
        },
      },
    };
  }

  operation.responses = {
    '200': {
      description: endpoint.responseSummary,
      ...(methodOverride === 'HEAD'
        ? {}
        : {
            content: {
              [endpoint.responseType]: {
                schema:
                  endpoint.responseType === 'application/json'
                    ? { type: 'object' }
                    : { type: 'string' },
              },
            },
          }),
    },
    '400': {
      description: 'Validation or SSRF boundary error (`{ error: string }`).',
    },
  };

  return operation;
}

export function buildOpenApiDocument(serverUrl = DEFAULT_PUBLIC_ORIGIN): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const endpoint of API_ENDPOINTS) {
    if (!paths[endpoint.path]) {
      paths[endpoint.path] = {};
    }
    const pathItem = paths[endpoint.path]!;

    if (endpoint.method === 'ANY') {
      for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
        pathItem[method] = buildOperationObject(endpoint, method.toUpperCase());
      }
    } else {
      pathItem[endpoint.method.toLowerCase()] = buildOperationObject(endpoint);
      for (const extra of endpoint.extraMethods ?? []) {
        pathItem[extra.toLowerCase()] = buildOperationObject(endpoint, extra);
      }
    }
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'tools.justanother.engineer API',
      version: '1.0.0',
      description: 'Network diagnostics, DNS/email security probes, calculators, and ephemeral webhook endpoints.',
    },
    servers: [{ url: serverUrl }],
    tags: API_TAGS.map((tag) => ({
      name: tag.name,
      description: tag.description,
    })),
    paths,
  };
}

function shellSingleQuote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

export function getDefaultParamValues(endpoint: ApiEndpointSpec): Record<string, string> {
  const values: Record<string, string> = {};
  for (const param of endpoint.params) {
    if (param.example !== undefined) {
      values[param.name] = param.example;
    } else if (param.defaultValue !== undefined && param.required) {
      values[param.name] = param.defaultValue;
    } else {
      values[param.name] = '';
    }
  }
  return values;
}

export function buildEndpointRequestPreview(
  endpoint: ApiEndpointSpec,
  values: Record<string, string>,
  origin = DEFAULT_PUBLIC_ORIGIN,
  bodyText?: string,
  methodOverride?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
): EndpointRequestPreview {
  let resolvedPath = endpoint.path;
  const searchParams = new URLSearchParams();

  for (const param of endpoint.params) {
    const raw = (values[param.name] ?? '').trim();
    if (param.in === 'path') {
      const segment = raw || param.example || param.defaultValue || 'demo-channel';
      resolvedPath = resolvedPath.replace(`{${param.name}}`, encodeURIComponent(segment));
    } else if (raw !== '') {
      searchParams.set(param.name, raw);
    }
  }

  const query = searchParams.toString();
  const pathWithQuery = query ? `${resolvedPath}?${query}` : resolvedPath;
  const cleanOrigin = origin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}${pathWithQuery}`;

  const method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' =
    methodOverride ?? (endpoint.method === 'ANY' ? 'POST' : endpoint.method === 'HEAD' ? 'GET' : endpoint.method);

  const hasBody = method !== 'GET' && method !== 'DELETE' && (bodyText ?? endpoint.body?.example ?? '') !== '';
  const finalBody = hasBody ? (bodyText ?? endpoint.body?.example ?? null) : null;
  const headers: Record<string, string> = {};
  if (finalBody !== null && endpoint.body?.contentType) {
    headers['Content-Type'] = endpoint.body.contentType;
  }

  const parts = ['curl', '-sS'];
  if (method !== 'GET') {
    parts.push('-X', method);
  }
  for (const [k, v] of Object.entries(headers)) {
    parts.push('-H', shellSingleQuote(`${k}: ${v}`));
  }
  if (finalBody !== null) {
    parts.push('-d', shellSingleQuote(finalBody));
  }
  parts.push(shellSingleQuote(fullUrl));

  return {
    method,
    path: pathWithQuery,
    url: fullUrl,
    curl: parts.join(' '),
    headers,
    body: finalBody,
  };
}
