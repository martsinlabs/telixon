import { isRegionInstalled } from '@telixon/core';
import { loadAndInstallAllRegions } from '@telixon/core/all-lazy';
import { createFreezeMonitor } from '../shared/freeze-monitor';
import { mustGet } from '../shared/must-get';
import { renderNav } from '../shared/nav';
import { renderReport } from '../shared/render-report';
import '../style.css';

renderNav('async-init');

const monitor = createFreezeMonitor(mustGet('#spinner', HTMLElement), mustGet('#fps', HTMLElement));
const runButton = mustGet('#run', HTMLButtonElement);

runButton.addEventListener('click', () => {
  runButton.disabled = true;
  void monitor
    .measureAsync(() => loadAndInstallAllRegions())
    .then((report) => {
      renderReport(report);
      runButton.textContent = isRegionInstalled('US') ? 'Regions installed' : 'Install failed';
    });
});
