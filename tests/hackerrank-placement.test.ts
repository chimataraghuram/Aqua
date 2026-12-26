import { afterEach, describe, expect, it, vi } from 'vitest';
import { placeHackerRankPill } from '../src/content/hackerrank/placement';

class FixtureElement {
  dataset: Record<string, string> = {};
  parentElement: FixtureElement | null = null;
  nextElementSibling: FixtureElement | null = null;
  textContent = '';
  visible = true;
  isEditor = false;
  controls: FixtureElement[] = [];
  editors: FixtureElement[] = [];
  getClientRects() { return this.visible ? [{}] : []; }
  getAttribute() { return null; }
  contains() { return false; }
  closest(selector: string) { return selector.startsWith('button') ? this : null; }
  matches() { return this.isEditor; }
  compareDocumentPosition() { return 4; }
  querySelectorAll(selector: string) { return selector.includes('monaco') ? this.editors : this.controls; }
  before(pill: FixtureElement) { pill.remove(); pill.parentElement = this.parentElement; pill.nextElementSibling = this; }
  prepend(pill: FixtureElement) { pill.remove(); pill.parentElement = this; }
  remove() { this.parentElement = null; this.nextElementSibling = null; }
}
function layout(label: string) {
  const workspace = new FixtureElement();
  const toolbar = new FixtureElement();
  const editor = new FixtureElement();
  editor.isEditor = true;
  const themeControl = new FixtureElement();
  workspace.editors = [editor];
  workspace.controls = [themeControl];
  editor.parentElement = workspace;
  toolbar.parentElement = workspace;
  themeControl.parentElement = toolbar;
  themeControl.textContent = label;
  return { workspace, editor, toolbar, themeControl };
}

afterEach(() => vi.unstubAllGlobals());
describe('HackerRank editor placement', () => {
  it('remounts one pill by the editor control when the editor moves into and out of fullscreen', () => {
    const normal = layout('Change Theme');
    const fullscreen = layout('Change Theme');
    const doc = { body: {}, fullscreenElement: null as FixtureElement | null, querySelectorAll: () => [normal.editor] };
    vi.stubGlobal('document', doc);
    vi.stubGlobal('HTMLElement', FixtureElement);
    vi.stubGlobal('Node', { DOCUMENT_POSITION_FOLLOWING: 4 });
    vi.stubGlobal('getComputedStyle', () => ({ visibility: 'visible' }));
    const pill = new FixtureElement();
    pill.dataset.state = 'syncing';
    const update = () => placeHackerRankPill(pill as unknown as HTMLElement);

    update();
    expect(pill.nextElementSibling).toBe(normal.themeControl);
    expect(pill.parentElement).toBe(normal.toolbar);
    doc.fullscreenElement = fullscreen.workspace;
    update();
    expect(pill.nextElementSibling).toBe(fullscreen.themeControl);
    expect(pill.dataset.state).toBe('syncing');
    doc.fullscreenElement = normal.editor;
    update();
    expect(pill.parentElement).toBe(normal.editor);
    expect(pill.dataset.placement).toBe('hackerrank-fullscreen-editor');
    doc.fullscreenElement = null;
    update();
    expect(pill.nextElementSibling).toBe(normal.themeControl);
    normal.editor.visible = false;
    update();
    expect(pill.dataset.placement).toBe('hackerrank-pending');
  });

  it('falls back beside the editor while its toolbar is unavailable', () => {
    const normal = layout('Unrelated control');
    vi.stubGlobal('document', { body: {}, fullscreenElement: null, querySelectorAll: () => [normal.editor] });
    vi.stubGlobal('HTMLElement', FixtureElement);
    vi.stubGlobal('Node', { DOCUMENT_POSITION_FOLLOWING: 4 });
    vi.stubGlobal('getComputedStyle', () => ({ visibility: 'visible' }));
    const pill = new FixtureElement();
    placeHackerRankPill(pill as unknown as HTMLElement);
    expect(pill.dataset.placement).toBe('hackerrank-editor');
    expect(pill.nextElementSibling).toBe(normal.editor);
  });
});
