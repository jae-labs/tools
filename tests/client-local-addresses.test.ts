// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();

function stat(label: string) {
  const title = Array.from(field('#tool-output').querySelectorAll('p')).find((p) => p.textContent === label);
  return title?.nextElementSibling?.textContent;
}

it('switches between point-to-point IPv4 and IPv6 ranges and never keeps invalid results on screen', () => {
  openTool('#subnet');
  edit('#tool-primary-input', '192.0.2.0');
  edit('#subnet-mask', '255.255.255.254');
  expect(stat('NETWORK')).toBe('192.0.2.0/31');
  expect(stat('USABLE HOSTS')).toBe('2');
  expect(stat('FIRST USABLE')).toBe('192.0.2.0');
  expect(stat('LAST USABLE')).toBe('192.0.2.1');

  edit('#subnet-mask', '');
  edit('#tool-primary-input', '2001:db8::1/127');
  expect(stat('NETWORK')).toBeUndefined();
  expect(stat('IPv6 NETWORK')).toBe('2001:db8::/127');
  expect(stat('TOTAL ADDRESSES')).toBe('2');
  expect(stat('LAST ADDRESS')).toBe('2001:db8::1');

  edit('#tool-primary-input', '2001:db8::1/129');
  const output = field('#tool-output');
  expect(stat('IPv6 NETWORK')).toBeUndefined();
  expect(output.textContent).toContain('[ERROR]');
  edit('#tool-primary-input', '2001:db8::1/128');
  expect(stat('TOTAL ADDRESSES')).toBe('1');
  expect(output.textContent).not.toContain('SUBNET SPLIT');
  expect(output.textContent).not.toContain('[ERROR]');
});

it('copies the exact displayed mapped address, then clears obsolete rows after rejected or blank input', () => {
  openTool('#ipv4to6');
  const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
  try {
    edit('#tool-primary-input', '::ffff:192.0.2.17');
    expect(stat('RESOLVED IPv4')).toBe('192.0.2.17');
    expect(stat('DETECTED INPUT')).toContain('IPv4-mapped');
    const mapped = '::ffff:c000:211';
    expect(stat('IPv4-MAPPED IPv6')).toBe(mapped);
    const copy = field(`[data-copy-ip6="${mapped}"]`);
    expect(copy.closest('tr')?.children[1]?.textContent).toBe(mapped);
    copy.click();
    expect(clipboard.mock.calls).toEqual([[mapped]]);

    edit('#tool-primary-input', '2001:db8::17');
    const output = field('#tool-output');
    expect(output.textContent).toContain('does not embed an IPv4');
    expect(output.querySelector('table')).toBeNull();
    edit('#tool-primary-input', '');
    expect(output.textContent).toBe('');
    expect(clipboard).toHaveBeenCalledTimes(1);
  } finally {
    clipboard.mockRestore();
    field('#tool-picker-back').click();
  }
});
