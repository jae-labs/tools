import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  mountChmodTool, mountDataConvertTool, mountDiffTool, mountHtmlHexTool, mountMarkdownTool, mountUuidTool,
} from '../src/client/tools/dev-tools.ts';

function decodeMarkup(value: string): string {
  return value.replaceAll('&quot;', '"').replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
}

class ElementStub {
  value = '';
  checked = false;
  textContent = '';
  dataset: Record<string, string> = {};
  private markup = '';
  private nodes = new Map<string, ElementStub>();
  private listeners = new Map<string, (event: { currentTarget: ElementStub }) => void>();

  get innerHTML() { return this.markup; }
  set innerHTML(markup: string) {
    this.markup = markup;
    this.nodes.clear();
  }

  addEventListener(event: string, handler: (event: { currentTarget: ElementStub }) => void) {
    this.listeners.set(event, handler);
  }

  fire(event: string, value = this.value) {
    this.value = value;
    const listener = this.listeners.get(event);
    if (!listener) throw new Error('Unbound input: ' + event);
    listener({ currentTarget: this });
  }

  byId(id: string): ElementStub | null {
    if (!this.markup.includes('id="' + id + '"')) return null;
    const existing = this.nodes.get(id);
    if (existing) return existing;
    const node = new ElementStub();
    const text = this.markup.match(new RegExp('<textarea id="' + id + '"[^>]*>([\\s\\S]*?)</textarea>'));
    const selected = this.markup.match(new RegExp('<select id="' + id + '"[^>]*>([\\s\\S]*?)</select>'));
    node.value = decodeMarkup(text?.[1] ??
      selected?.[1].match(/<option value="([^"]*)" selected>/)?.[1] ?? '');
    this.nodes.set(id, node);
    return node;
  }

  querySelectorAll(selector: string): ElementStub[] {
    const attr = selector.slice(1, -1);
    const key = attr.slice(5).replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    return [...this.markup.matchAll(new RegExp(attr + '="([^"]+)"', 'g'))].map(([, value]) => {
      const tag = attr + '=' + value;
      const node = this.nodes.get(tag) ?? new ElementStub();
      node.dataset[key] = value;
      this.nodes.set(tag, node);
      return node;
    });
  }
}

function mount(render: (controls: HTMLElement, output: HTMLElement) => void) {
  const controls = new ElementStub();
  const output = new ElementStub();
  const find = (id: string) => controls.byId(id) ?? output.byId(id);
  vi.stubGlobal('document', { getElementById: find });
  const clipboard = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText: clipboard } });
  vi.useFakeTimers();
  render(controls as unknown as HTMLElement, output as unknown as HTMLElement);
  return {
    controls,
    output,
    clipboard,
    field(id: string) {
      const element = find(id);
      if (!element) throw new Error('Control not visible: ' + id);
      return element;
    },
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('developer tool rendering', () => {
  it('updates diff counts for whitespace handling and swaps the two inputs', () => {
    const { output, field } = mount(mountDiffTool);
    field('diff-left').fire('input', 'first\nA & B');
    field('diff-right').fire('input', 'first \nC & D');
    expect(output.innerHTML).toContain('+2 added');
    field('diff-ignore-ws').checked = true;
    field('diff-ignore-ws').fire('input');
    expect(output.innerHTML).toContain('+1 added');
    expect(output.innerHTML).toContain('1 unchanged');
    expect(output.innerHTML).toContain('C &amp; D');
    field('diff-swap-btn').fire('click');
    expect(field('diff-left').value).toBe('first \nC & D');
    expect(field('diff-right').value).toBe('first\nA & B');
    field('diff-right').fire('input', 'first\nC & D');
    expect(output.innerHTML).toContain('Inputs are identical');
  });

  it('converts and copies structured data, swaps the formats and reports invalid input', () => {
    const { output, field, clipboard } = mount(mountDataConvertTool);
    field('dc-input').fire('input', '{"color":"blue","count":2}');
    expect(output.innerHTML).toContain('YAML Output');
    expect(output.innerHTML).toContain('color: blue');
    field('dc-copy').fire('click');
    expect(clipboard).toHaveBeenLastCalledWith(expect.stringContaining('count: 2'));
    field('dc-swap').fire('click');
    expect(field('dc-input').value).toContain('color: blue');
    expect(output.innerHTML).toContain('JSON Output');
    expect(output.innerHTML).toContain('&quot;count&quot;: 2');
    field('dc-to').fire('change', 'toml');
    expect(output.innerHTML).toContain('TOML Output');
    field('dc-from').fire('change', 'json');
    field('dc-input').fire('input', '{"unfinished"');
    expect(output.innerHTML).toContain('[ERROR]');
  });

  it('shows malformed CSV without losing the previous result, then recovers on correction', () => {
    const { output, field, clipboard } = mount(mountDataConvertTool);
    field('dc-from').fire('change', 'csv');
    field('dc-to').fire('change', 'json');
    field('dc-input').fire('input', 'id,note\nA,"first\nsecond"');
    expect(output.innerHTML).toContain('JSON Output');
    expect(output.innerHTML).toContain('first\\nsecond');

    const broken = 'id,note\nA,"unfinished\nB,another row';
    expect(() => field('dc-input').fire('input', broken)).not.toThrow();
    expect(field('dc-input').value).toBe(broken);
    expect(output.innerHTML).toContain('Unterminated quoted CSV field');
    expect(output.innerHTML).toContain('Previous JSON Output');
    expect(output.innerHTML).toContain('first\\nsecond');
    field('dc-copy').fire('click');
    expect(JSON.parse(clipboard.mock.lastCall?.[0] as string)).toEqual([{ id: 'A', note: 'first\nsecond' }]);

    field('dc-input').fire('input', 'id,note\nA,corrected');
    expect(output.innerHTML).toContain('corrected');
    expect(output.innerHTML).not.toContain('Previous JSON Output');
    expect(output.innerHTML).not.toContain('[ERROR]');
  });

  it('encodes and decodes UTF-8 and does not present invalid hex as a result', () => {
    const { controls, output, field, clipboard } = mount(mountHtmlHexTool);
    field('hh-input').fire('input', 'red & blue');
    expect(output.innerHTML).toContain('red &amp;amp; blue');
    field('hh-copy').fire('click');
    expect(clipboard).toHaveBeenCalledWith('red &amp; blue');
    controls.querySelectorAll('[data-hh-dir]')[1].fire('click');
    field('hh-input').fire('input', 'red &amp; blue');
    expect(output.innerHTML).toContain('red &amp; blue');
    controls.querySelectorAll('[data-hh-mode]')[1].fire('click');
    field('hh-input').fire('input', 'c3 a9');
    expect(output.innerHTML).toContain('é');
    field('hh-input').fire('input', 'zz');
    expect(output.innerHTML).toContain('Invalid hex string');
    expect(output.innerHTML).not.toContain('hh-copy');
    controls.querySelectorAll('[data-hh-dir]')[0].fire('click');
    field('hh-input').fire('input', 'é');
    expect(output.innerHTML).toContain('c3 a9');
  });

  it('syncs edited Markdown and preserves table changes through adding rows or columns', () => {
    const { controls, output, field, clipboard } = mount(mountMarkdownTool);
    field('md-editor').fire('input', '# Colors\n\n**Blue** and green.');
    expect(field('md-preview-pane').innerHTML).toMatch(/<strong[^>]*>Blue<\/strong>/);
    field('md-copy-html').fire('click');
    expect(clipboard).toHaveBeenLastCalledWith(expect.stringMatching(/<strong[^>]*>Blue<\/strong>/));
    controls.querySelectorAll('[data-md-tab]')[1].fire('click');
    expect(output.innerHTML).toContain('Generated GFM Table');

    controls.querySelectorAll('[data-tb-head]')[0].fire('input', 'Path');
    controls.querySelectorAll('[data-tb-align]')[0].fire('change', 'right');
    controls.querySelectorAll('[data-tb-cell]')[0].fire('input', 'Alpha|Beta');
    field('tb-add-row').fire('click');
    field('tb-add-col').fire('click');
    expect(output.innerHTML).toContain('Path');
    expect(output.innerHTML).toContain('Col 4');
    expect(output.innerHTML).toContain('Alpha\\|Beta');
    expect(controls.querySelectorAll('[data-tb-cell]')).toHaveLength(16);
    field('tb-copy-md').fire('click');
    expect(clipboard).toHaveBeenLastCalledWith(expect.stringMatching(/-+: \|/));
    controls.querySelectorAll('[data-md-tab]')[0].fire('click');
    expect(field('md-editor').value).toBe('# Colors\n\n**Blue** and green.');
  });
});

describe('ID generator and permissions calculator controls', () => {
  it('decodes an embedded UUIDv7 timestamp and clears stale results', () => {
    const { field } = mount(mountUuidTool);
    field('id-decode-input').fire('input', '00000000-0000-7000-8000-000000000000');
    expect(field('id-decode-result').textContent).toBe('UUIDV7 Timestamp: 1970-01-01T00:00:00.000Z (0 ms)');

    field('id-decode-input').fire('input', 'not-an-id');
    expect(field('id-decode-result').textContent).toBe('Not a valid UUIDv7 or ULID.');
    field('id-decode-input').fire('input', ' ');
    expect(field('id-decode-result').textContent).toBe('');
  });

  it('applies NanoID length and count limits and copies the displayed result', () => {
    const { controls, output, clipboard, field } = mount(mountUuidTool);
    controls.querySelectorAll('[data-id-kind]').find((node) => node.dataset.idKind === 'nanoid')?.fire('click');
    field('id-count-input').fire('change', '-2');
    field('id-nano-len').fire('change', '2');
    field('id-regen-btn').fire('click');

    expect(output.innerHTML).toContain('Generated NANOID (1)');
    field('id-copy-all').fire('click');
    const copied = clipboard.mock.calls[0][0];
    expect(copied).toMatch(/^[A-Za-z0-9_-]{4}$/);
    expect(output.innerHTML).toContain(`>${copied}</code>`);
  });

  it('keeps symbolic input and the read controls in sync with the displayed mode', () => {
    const { controls, output, field } = mount(mountChmodTool);
    field('chmod-path-input').fire('change', 'sample.txt');
    field('chmod-sym-input').fire('input', 'rw-r-----');
    expect(output.innerHTML).toContain('chmod 640 sample.txt');

    const groupRead = controls.querySelectorAll('[data-chmod]')
      .find((bit) => bit.dataset.chmod === 'group.read');
    expect(groupRead).toBeDefined();
    groupRead!.checked = false;
    groupRead!.fire('change');
    expect(output.innerHTML).toContain('chmod 600 sample.txt');
    expect(output.innerHTML).not.toContain('chmod 640 sample.txt');

    field('chmod-sym-input').fire('input', 'invalid');
    expect(output.innerHTML).toContain('chmod 600 sample.txt');
  });

  it('updates the displayed permission commands without accepting an invalid mode', () => {
    const { output, clipboard, field } = mount(mountChmodTool);
    field('chmod-path-input').fire('change', 'notes.txt');
    field('tool-primary-input').fire('input', '640');
    expect(output.innerHTML).toContain('chmod 640 notes.txt');
    expect(output.innerHTML).toContain('chmod u=rw,g=r,o= notes.txt');

    field('tool-primary-input').fire('input', '999');
    expect(output.innerHTML).toContain('chmod 640 notes.txt');
    expect(output.innerHTML).not.toContain('chmod 999');

    field('chmod-rec').checked = true;
    field('chmod-rec').fire('change');
    const command = 'chmod -R 640 notes.txt';
    const copy = output.querySelectorAll('[data-copy-cmd]').find((node) => node.dataset.copyCmd === command);
    expect(copy).toBeDefined();
    copy!.fire('click');
    expect(clipboard).toHaveBeenCalledWith(command);
  });
});

describe('ACL and attribute previews', () => {
  function openPreview(tab: string) {
    const view = mount(mountChmodTool);
    const button = view.controls.querySelectorAll('[data-chmod-tab]')
      .find((node) => node.dataset.chmodTab === tab);
    expect(button).toBeDefined();
    button!.fire('click');
    return view;
  }

  it('updates the displayed ACL when a named rule is added, edited, and removed', () => {
    const { controls, output, clipboard, field } = openPreview('acl');
    const target = 'sample-dir';
    field('acl-path').fire('change', target);
    field('acl-rec').checked = false;
    field('acl-rec').fire('change');
    field('acl-def').checked = true;
    field('acl-def').fire('change');
    field('acl-add').fire('click');

    controls.querySelectorAll('[data-acl-scope]')[2].fire('change', 'g');
    controls.querySelectorAll('[data-acl-name]')[2].fire('change', 'reviewers');
    const read = controls.querySelectorAll('[data-acl-bit]')
      .find((node) => node.dataset.aclBit === '2.read');
    expect(read).toBeDefined();
    read!.checked = false;
    read!.fire('change');

    expect(output.innerHTML).toContain(
      'setfacl -d -m u:www-data:rwx,g:deploy:r-x,g:reviewers:--- sample-dir',
    );
    controls.querySelectorAll('[data-acl-del]')[2].fire('click');
    expect(output.innerHTML).not.toContain('reviewers');
    expect(output.innerHTML).toContain('setfacl -d -m u:www-data:rwx,g:deploy:r-x sample-dir');

    const inspect = output.querySelectorAll('[data-copy-acl]')
      .find((node) => node.dataset.copyAcl === 'getfacl sample-dir');
    expect(inspect).toBeDefined();
    inspect!.fire('click');
    expect(clipboard).toHaveBeenCalledWith('getfacl sample-dir');
  });

  it('shows and copies the read-only attribute inspection command for the selected file', () => {
    const { output, clipboard, field } = openPreview('attrs');
    field('attr-path-input').fire('change', 'sample.txt');
    const read = 'getfattr -d -m - sample.txt';
    const copy = output.querySelectorAll('[data-copy-attr]').find((node) => node.dataset.copyAttr === read);
    expect(copy).toBeDefined();
    copy!.fire('click');
    expect(clipboard).toHaveBeenCalledWith(read);

    field('attr-path-input').fire('change', ' ');
    expect(output.innerHTML).toContain('getfattr -d -m - /path/to/file');
    expect(output.innerHTML).not.toContain(read);
  });
});
