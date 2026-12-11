/* global Response */
// The worker half of the edge runtime smoke: runs inside workerd, installs one region, and reports
// the quick-start assertions through its fetch handler.
import { installRegions, parsePhoneNumber } from '../packages/core/dist/index.js';
import US from '../packages/core/dist/regions/US.js';

// Installed once at startup, the way an application does it.
installRegions(US);

export default {
  fetch() {
    const international = parsePhoneNumber('+12015550123');
    const national = parsePhoneNumber('(415) 555-0132', { defaultRegion: 'US' });
    return Response.json({
      valid: international.isValid(),
      region: international.getRegion(),
      e164: international.formatE164(),
      nationalE164: national.formatE164(),
    });
  },
};
