import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import '../src/style.css';
import './test-style.css';
import NGFFViewer from '../src/viewer';
import { page } from 'vitest/browser';
import { createSetQueryParams, mockSimpleGraph } from './mock/setup';
import treeSvg from './reference/tree.svg';

const originalUrl = window.location.href;

const setQueryParams = createSetQueryParams(originalUrl);

describe('TreeView', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', originalUrl);
  });

  afterEach(() => {
    window.history.replaceState(null, '', originalUrl);
    vi.unstubAllGlobals();
  });

  it('Load tree and export it as image', async () => {
    // Load tree
    setQueryParams({ source: 'http://example.com' });
    mockSimpleGraph();
    await render();
    await expect.element(page.getByRole('button', { name: 'My Collection' })).toBeInTheDocument();

    // Expand nodes
    await page.getByRole('button', { name: 'My Multiscale' }).click();
    await page.getByRole('button', { name: 'Array 0' }).click();
    await expect.element(page.getByRole('button', { name: 'Array 1' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(5);

    // Export SVG
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    await page.getByRole('button', { name: 'Export SVG' }).click();
    expect(createUrl).toHaveBeenCalledTimes(1);
    const blob = createUrl.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('image/svg+xml');
    const exported = await blob.text();
    const expected = atob(treeSvg.substring('data:image/svg+xml;base64,'.length));
    expect(exported).toBe(expected);

    // Export PNG
    await page.getByRole('button', { name: 'Export PNG' }).click();
    expect(createUrl).toHaveBeenCalledTimes(2);
    createUrl.mockRestore();
  });

  it('Load next level', async () => {
    setQueryParams({ source: 'http://example.com' });
    mockSimpleGraph();
    await render();
    await page.getByRole('button', { name: 'Load next level' }).click();
    expect(fetch).toHaveBeenCalledTimes(2);
    await expect.element(page.getByRole('button', { name: 'Array 0' })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Array 1' })).toBeInTheDocument();
  });

  it('Load all nodes', async () => {
    setQueryParams({ source: 'http://example.com' });
    mockSimpleGraph();
    await render();
    await expect.element(page.getByRole('button', { name: 'all' })).toBeInTheDocument();
    await page.getByRole('button', { name: 'all' }).click();
    expect(fetch).toHaveBeenCalledTimes(4);
    await expect.element(page.getByRole('button', { name: 'Array 0' })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Array 1' })).toBeInTheDocument();
  });

  it('Select node from URL', async () => {
    setQueryParams({
      source: 'http://example.com',
      select: '5a563561-045a-c4b3-21d3-47caaf2213d2/2af30595-7e45-a73f-e506-f0771180562c'
    });
    mockSimpleGraph();
    await render();
    await page.getByRole('button', { name: 'Load next level' }).click();
    expect(fetch).toHaveBeenCalledTimes(6);
    await expect.element(page.getByRole('button', { name: 'Array 0' })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Array 1' })).toBeInTheDocument();
  });

  async function render() {
    const element = document.createElement('div');
    element.id = 'test';
    document.body.appendChild(element);
    new NGFFViewer('test');
    await page.getByRole('group').findElement();
  }
});
