import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import '../src/style.css';
import './test-style.css';
import NGFFViewer from '../src/viewer';
import { page } from 'vitest/browser';
import { createSetQueryParams, mockGraphWithManyMultiscales } from './mock/setup';

const originalUrl = window.location.href;

const setQueryParams = createSetQueryParams(originalUrl);

describe('ImagesView', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', originalUrl);
  });

  afterEach(() => {
    window.history.replaceState(null, '', originalUrl);
    vi.unstubAllGlobals();
  });

  it('Load images by scrolling the page', async () => {
    setQueryParams({ source: 'http://example.com', view: 'images' });
    mockGraphWithManyMultiscales();
    await render();
    await expect
      .element(
        page.getByText(
          "Some multiscale nodes are not loaded. Thumbnails won't be displayed. Click nodes below to load."
        )
      )
      .toBeInTheDocument();
    await expect.poll(() => page.getByRole('img').elements()).toHaveLength(11);

    await expect.element(page.getByText(/multiscale_5/)).toBeInViewport();
    await expect.element(page.getByText(/multiscale_19/)).not.toBeInViewport();

    const container = document.querySelector('.ngff-rfc8-viewer-images-graph-root')!;
    container.scrollTop = container.scrollHeight;
    await expect.element(page.getByText(/multiscale_19/)).toBeInViewport();
    await expect.poll(() => page.getByRole('img').elements()).toHaveLength(20);
    await page.getByText(/multiscale_19/).click();
    await expect.element(page.getByText(/Multiscale 19/)).toBeInViewport();

    container.scrollTop = 0;
    await expect.element(page.getByText(/multiscale_0/)).toBeInViewport();

    await expect
      .element(
        page.getByText(
          "Some multiscale nodes are not loaded. Thumbnails won't be displayed. Click nodes below to load."
        )
      )
      .not.toBeVisible();
  });

  async function render() {
    const element = document.createElement('div');
    element.id = 'test';
    document.body.appendChild(element);
    new NGFFViewer('test');
  }
});
