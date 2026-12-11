import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';
import { hydrateRoot } from 'react-dom/client';
import { App } from './App';

// The page offers every region, installed once before the elements come to life.
installAllRegions();
defineTelixonElements();

const root = document.getElementById('root');
if (root === null) throw new Error('The page lacks the root.');
hydrateRoot(root, <App />);
