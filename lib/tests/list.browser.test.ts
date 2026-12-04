import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import '../src/style.css';
import './test-style.css';
import NGFFViewer from '../src/viewer';
import { page } from 'vitest/browser';
import { createSetQueryParams, mockSimpleGraph } from './mock/setup';

const originalUrl = window.location.href;

const setQueryParams = createSetQueryParams(originalUrl);

describe('ListView', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', originalUrl);
  });

  afterEach(() => {
    window.history.replaceState(null, '', originalUrl);
    vi.unstubAllGlobals();
  });

  it('Load list', async () => {
    // Load tree
    setQueryParams({ source: 'http://example.com', view: 'list' });
    mockSimpleGraph();
    await render();
    await expect.element(page.getByRole('button', { name: /My Collection/ })).toBeInTheDocument();

    // Expand nodes
    await page.getByRole('button', { name: /My Multiscale/ }).click();
    await page.getByRole('button', { name: /My Multiscale/ }).click();
    await page.getByRole('button', { name: /0/ }).click();
    await expect.element(page.getByRole('button', { name: /1/ })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(7);
  });

  it('Load next level', async () => {
    setQueryParams({ source: 'http://example.com', view: 'list' });
    mockSimpleGraph();
    await render();
    await page.getByRole('button', { name: 'Load next level' }).click();
    expect(fetch).toHaveBeenCalledTimes(2);
    await expect.element(page.getByRole('button', { name: /0/ })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: /1/ })).toBeInTheDocument();
  });

  it('Load all nodes', async () => {
    setQueryParams({ source: 'http://example.com', view: 'list' });
    mockSimpleGraph();
    await render();
    await expect.element(page.getByRole('button', { name: 'all' })).toBeInTheDocument();
    await page.getByRole('button', { name: 'all' }).click();
    expect(fetch).toHaveBeenCalledTimes(2);
    await expect.element(page.getByRole('button', { name: /0/ })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: /1/ })).toBeInTheDocument();
  });

  it('Select node from URL', async () => {
    setQueryParams({
      source: 'http://example.com',
      view: 'list',
      select: '5a563561-045a-c4b3-21d3-47caaf2213d2/2af30595-7e45-a73f-e506-f0771180562c'
    });
    mockSimpleGraph();
    await render();
    await page.getByRole('button', { name: 'Load next level' }).click();
    expect(fetch).toHaveBeenCalledTimes(4);
    await expect.element(page.getByRole('button', { name: /0/ })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: /1/ })).toBeInTheDocument();
  });

  async function render() {
    const element = document.createElement('div');
    element.id = 'test';
    document.body.appendChild(element);
    new NGFFViewer('test');
  }
});
