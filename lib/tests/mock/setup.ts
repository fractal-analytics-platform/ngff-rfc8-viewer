import { vi } from 'vitest';

import collection from './collection.json';
import multiscale from './multiscale.json';
import array from './array.json';

export function createSetQueryParams(originalUrl: string) {
  return function setQueryParams(params: Record<string, string>) {
    const url = new URL(originalUrl);
    url.search = new URLSearchParams(params).toString();
    window.history.replaceState(window.history.state, '', url.toString());
  };
}

export function mockSimpleGraph() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url) => {
      if (typeof url === 'string') {
        return {
          ok: true,
          status: 200,
          json: async () => {
            return {
              'http://example.com/zarr.json': collection,
              'http://example.com/image-00/zarr.json': multiscale,
              'http://example.com/image-00/s0/zarr.json': array
            }[url];
          }
        };
      } else {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => {
            return new TextEncoder().encode(JSON.stringify(array));
          }
        };
      }
    })
  );
}
