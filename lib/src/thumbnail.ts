import { CSS_CLASS_PREFIX } from './constants';
import type { D3Node, OmeArray, OmeNode } from './types';
import * as omezarr from 'ome-zarr.js';
import * as zarr from 'zarrita';

const defaultWidth = 200;

export function createThumbnailImg(
  node: D3Node,
  baseUrl: string,
  width: number = defaultWidth,
  ssChildren: Array<OmeNode | OmeArray> = []
): HTMLDivElement {
  const imgElement = document.createElement('img');
  // set initial source for the image to data:url for a blank image
  imgElement.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

  const container = document.createElement('div');
  // set the container's width and height - css will 'fit' the image within it
  container.style.width = `${width}px`;
  container.style.height = `${width}px`;
  container.classList.add(`${CSS_CLASS_PREFIX}spinner`);
  container.classList.add(`${CSS_CLASS_PREFIX}thumbnail-container`);
  container.appendChild(imgElement);

  function showError(error: string) {
    imgElement.title = error;
    container.classList.remove(`${CSS_CLASS_PREFIX}spinner`);
    container.classList.add(`${CSS_CLASS_PREFIX}thumbnail-error`);
    container.appendChild(document.createElement('div')).innerHTML = '&#10005;';
  }

  const store = new zarr.FetchStore(baseUrl);

  const rfc8multiscales: Partial<OmeNode> = node.omeNode;
  if (
    (!('data' in rfc8multiscales) || !rfc8multiscales.data || rfc8multiscales.data.length === 0) &&
    (!ssChildren || ssChildren.length === 0)
  ) {
    showError('RFC8 multiscale node does not contain any nodes');
    return container;
  }

  const ssNodes =
    'data' in rfc8multiscales && rfc8multiscales.data && rfc8multiscales.data.length
      ? rfc8multiscales.data
      : ssChildren.map((node) => node as OmeArray);

  if (ssNodes.length === 0) {
    showError('No array OME nodes found');
    return container;
  }

  function createDataset(node: OmeArray): omezarr.Dataset | undefined {
    if ('downsamplingTransformations' in node && node.downsamplingTransformations) {
      const path = 'path' in node && node.path ? node.path.href : '';
      const scaleTransform = node.downsamplingTransformations.find((ct) => ct.type === 'scale');
      if (!scaleTransform?.scale) {
        showError('No scale transformation found for node: ' + path);
        console.log('No scale transformation found for node: ' + path);
        return {
          path: path,
          coordinateTransformations: []
        };
      }
      return {
        path: path,
        coordinateTransformations: [
          {
            type: 'scale' as const,
            scale: scaleTransform!.scale
          }
        ]
      };
    } else {
      return undefined;
    }
  }

  if (
    'coordinateSystems' in rfc8multiscales &&
    Array.isArray(rfc8multiscales.coordinateSystems) &&
    rfc8multiscales.coordinateSystems.length > 0 &&
    Array.isArray(rfc8multiscales.coordinateSystems[0].axes)
  ) {
    const ms: omezarr.Multiscale = {
      axes: rfc8multiscales.coordinateSystems[0].axes,
      datasets: ssNodes.map(createDataset).filter((d) => !!d) as [
        omezarr.Dataset,
        ...omezarr.Dataset[]
      ]
    };

    const v05Attrs = {
      ome: {
        version: '0.5',
        multiscales: [ms] as [omezarr.Multiscale, ...omezarr.Multiscale[]]
      }
    };

    omezarr.NgffImage.load(store, { attrs: v05Attrs })
      .then(async (ngffImg) => {
        // render the thumbnail image
        const rfc8Src = await ngffImg.render({ targetSize: 200, autoBoost: true });
        imgElement.src = rfc8Src;
        container.classList.remove(`${CSS_CLASS_PREFIX}spinner`);
        // add other info to tooltip
        const scaleInfo = ngffImg.getScales();
        const shapeInfo = await ngffImg.getShape();
        const calcShapesInfo = await ngffImg.calcShapes();
        const tooltip = `Full-size Shape: ${JSON.stringify(shapeInfo)}
Scales: ${JSON.stringify(scaleInfo)}
Shapes from Scales: ${JSON.stringify(calcShapesInfo)}`;
        imgElement.title = tooltip;
      })
      .catch((error) => {
        // handle error by displaying a 'X' and add an error message to the tooltip
        console.log('v05Attrs', v05Attrs);
        console.error('Error loading NGFF image:', error);
        showThumbnailError(container, error.toString());
      });
  } else {
    showThumbnailError(container, 'No coordinateSystems[0].axes list found');
  }

  return container;
}

function showThumbnailError(container: HTMLDivElement, message: string) {
  container.classList.remove(`${CSS_CLASS_PREFIX}spinner`);
  container.classList.add(`${CSS_CLASS_PREFIX}thumbnail-error`);
  container.title = message;
  container.appendChild(document.createElement('div')).innerHTML = '&#10005;';
}
