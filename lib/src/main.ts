import './style.css';
import NGFFViewer from './viewer';
import { NGFFGraph } from './graph';
import type { NGFFGraphContainer } from './pages/graph';
import { NGFFLoader } from './loader';
import { NGFFResolver } from './resolver';
import { TreeView } from './views/tree';
import { ListView } from './views/list';
import { ImagesView } from './views/images';

export { NGFFViewer, NGFFGraph, NGFFLoader, NGFFResolver, TreeView, ListView, ImagesView };

export type { NGFFGraphContainer };
export type * from './types';

(window as any).NGFFViewer = NGFFViewer;
