import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toArpaName } from '../src/server/tools/dns.ts';
import { decodeDnsWireResponse } from '../src/server/tools/propagation.ts';
import { expandSpfMacro } from '../src/server/tools/spf.ts';
import { parseWhoisSummary } from '../src/server/tools/whois.ts';

const questionName = 'records.example.test';

function labelBytes(label: string): number[] {
  return Array.from(new TextEncoder().encode(label));
}

function countedText(text: string): number[] {
  const bytes = labelBytes(text);
  return [bytes.length, ...bytes];
}

function nameBytes(name: string): number[] {
  return [...name.split('.').flatMap(countedText), 0];
}

function word(value: number): number[] {
  return [(value >>> 8) & 255, value & 255];
}

function dword(value: number): number[] {
  return [...word(value >>> 16), ...word(value)];
}

function responseWithRecord(type: number, data: number[]): Uint8Array {
  return Uint8Array.from([
    ...word(1), ...word(0x8180), ...word(1), ...word(1), ...word(0), ...word(0),
    ...nameBytes(questionName), ...word(type), ...word(1),
    ...word(0xc00c), ...word(type), ...word(1), ...dword(900), ...word(data.length), ...data,
  ]);
}

describe('offline DNS and registration record formatting', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => {
      throw new Error('Offline formatting tests cannot fetch');
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each([
    { type: 'AAAA', code: 28, bytes: [0x2001, 0x0db8, 0, 0, 0, 0, 0, 42].flatMap(word), data: '2001:db8:0:0:0:0:0:2a' },
    { type: 'NS', code: 2, bytes: nameBytes('ns.example.test'), data: 'ns.example.test' },
    { type: 'CNAME', code: 5, bytes: nameBytes('alias.example.test'), data: 'alias.example.test' },
    { type: 'PTR', code: 12, bytes: nameBytes('host.example.test'), data: 'host.example.test' },
    { type: 'MX', code: 15, bytes: [...word(30), ...nameBytes('mail.example.test')], data: '30 mail.example.test' },
    { type: 'TXT', code: 16, bytes: [...countedText('policy='), ...countedText('example')], data: 'policy=example' },
    {
      type: 'SOA', code: 6,
      bytes: [...nameBytes('ns.example.test'), ...nameBytes('hostmaster.example.test'), ...[2026121101, 7200, 300, 86400, 600].flatMap(dword)],
      data: 'ns.example.test hostmaster.example.test 2026121101 7200 300 86400 600',
    },
    { type: 'SRV', code: 33, bytes: [...[5, 15, 443].flatMap(word), ...nameBytes('service.example.test')], data: '5 15 443 service.example.test' },
    { type: 'CAA', code: 257, bytes: [128, ...countedText('issue'), ...labelBytes('ca.example.test')], data: '128 issue "ca.example.test"' },
  ])('decodes $type record values with their owner and TTL', ({ type, code, bytes, data }) => {
    expect(decodeDnsWireResponse(responseWithRecord(code, bytes), 'A')).toEqual({
      rcode: 0,
      records: [{ name: questionName, type, ttl: 900, data }],
    });
  });

  it.each([
    ['192.0.2.45', '45.2.0.192.in-addr.arpa'],
    ['2001:0DB8::42', '2.4.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa'],
    ['::', '0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.ip6.arpa'],
  ])('formats %s as a full reverse DNS name', (address, reverseName) => {
    expect(toArpaName(address)).toBe(reverseName);
  });

  it('rejects reverse-name formatting of a hostname instead of an IP address', () => {
    expect(() => toArpaName(questionName)).toThrow('Invalid IP address for reverse lookup.');
  });

  it('builds a registration summary from alternate field names without duplicates', () => {
    const lines = [
      'Sponsoring Registrar: Example Registrar',
      'OrgName: Example Registrant',
      'RegDate: 2020-04-02',
      'Last Modified: 2024-06-03',
      'paid-till: 2028-03-19',
      'Registrant Country: CA',
      'NetName: EXAMPLE-DOCS',
      'inetnum: 192.0.2.0/24',
      'Name Server: NS1.EXAMPLE.TEST.',
      'nserver: ns1.example.test 192.0.2.1',
      'nameserver: NS2.EXAMPLE.TEST.',
      'Domain Status: clientTransferProhibited (locked)',
      'Status: clientTransferProhibited',
      'Status: ok',
    ];
    expect(parseWhoisSummary(lines.join('\r\n'))).toEqual({
      registrar: 'Example Registrar',
      organization: 'Example Registrant',
      created: '2020-04-02',
      updated: '2024-06-03',
      expires: '2028-03-19',
      country: 'CA',
      netName: 'EXAMPLE-DOCS',
      cidr: '192.0.2.0/24',
      nameServers: ['ns1.example.test', 'ns2.example.test'],
      status: ['clientTransferProhibited', 'ok'],
    });
  });

  it('shows missing registration attributes as absent, not invented defaults', () => {
    expect(parseWhoisSummary('Notice: no registration details')).toEqual({
      registrar: null,
      organization: null,
      created: null,
      updated: null,
      expires: null,
      country: null,
      netName: null,
      cidr: null,
      nameServers: [],
      status: [],
    });
  });

  it('formats a policy explanation with sender, client address, and fixed UTC timestamp', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));

    const formatted = expandSpfMacro('%{S}|%{h}|%{p}|%{c}|%{t}|%{x}|%%|%_|%-', {
      domain: 'example.test',
      sender: 'mailbox+alerts@example.test',
      helo: 'mailer.example.test',
      ip: '192.0.2.42',
    });

    expect(formatted).toBe('mailbox%2Balerts%40example.test|mailer.example.test|unknown|192.0.2.42|1704067200|%{x}|%| |%20');
  });
});
