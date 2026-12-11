import { isRegionInstalled } from '@telixon/core';
import { installAllRegions } from '@telixon/core/all';
import { createFreezeMonitor } from '../shared/freeze-monitor';
import { mustGet } from '../shared/must-get';
import { renderNav } from '../shared/nav';
import { renderReport } from '../shared/render-report';
import '../style.css';

renderNav('sync-init');

const monitor = createFreezeMonitor(mustGet('#spinner', HTMLElement), mustGet('#fps', HTMLElement));
const runButton = mustGet('#run', HTMLButtonElement);

runButton.addEventListener('click', () => {
  runButton.disabled = true;
  void monitor
    .measureSync(() => installAllRegions())
    .then((report) => {
      renderReport(report);
      runButton.textContent = isRegionInstalled('US') ? 'Regions installed' : 'Install failed';
    });
});
