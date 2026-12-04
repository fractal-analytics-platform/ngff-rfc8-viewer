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

export function mockGraphWithManyMultiscales() {
  const root = { ...collection };
  root.attributes.ome.nodes = [];

  const multiscales: any[] = [];

  for (let i = 0; i < 20; i++) {
    const ome = { ...multiscale.attributes.ome };
    ome.id = `multiscale_${i}`;
    ome.name = `Multiscale ${i}`;
    const ct = ome.coordinateTransformations[0];
    ome.coordinateTransformations = [
      {
        ...ct,
        input: { ...ct.input, ref: ome.id }
      }
    ];
    multiscales.push({
      ...multiscale,
      attributes: { ome }
    });

    root.attributes.ome.nodes.push({
      type: 'multiscale',
      id: ome.id,
      name: ome.name,
      path: {
        type: 'zarr',
        format: 'relative',
        href: `./image-${i}`
      }
    });
  }

  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url) => {
      if (typeof url === 'string') {
        return {
          ok: true,
          status: 200,
          json: async () => {
            if (url === 'http://example.com/zarr.json') {
              return root;
            }
            const match = url.match(/http:\/\/example\.com\/image-(\d+)\/zarr\.json/);
            if (match) {
              return multiscales[Number(match[1])];
            }
            return array;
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
