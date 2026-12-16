import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';
import { createRoot } from 'react-dom/client';
import { PhoneField } from './PhoneField';

installAllRegions();
defineTelixonElements();

const root = document.getElementById('root');
if (root === null) throw new Error('The page lacks the root.');
createRoot(root).render(<PhoneField />);
