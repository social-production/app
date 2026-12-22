import { t } from '#lib/i18n/index.ts';

/** Direct-use policy wording, as on web (web/src/lib/copy/directUsePolicy.ts). */

export const DIRECT_USE_CORE = t(
  'Activity here is for direct mutual use only. Do not charge fees, sell outputs, gate participation with money, or use this to earn income.',
);

export const DIRECT_USE_CREATE = t(
  'Projects and services on Social Production are for direct community use. Nothing produced or offered may be sold, and pooled costs cover materials only — not profit.',
);

export const DIRECT_USE_EVENT_CREATE = t(
  'Events must stay free to join. Do not plan ticket sales, paid entry, or paid facilitation through this platform.',
);

export const DIRECT_USE_REQUEST = t(
  'Help and service activity here is voluntary mutual aid. No payment is expected, accepted, or offered for the work.',
);

export const DIRECT_USE_PLAN = t(
  'Plans must describe work for direct use only. Do not plan to sell outputs, charge for access, or run paid facilitation.',
);

/** web/src/lib/copy/softwareLicensePolicy.ts */
export const SOFTWARE_LICENSE_LABEL = 'AGPL v3';
export const SOFTWARE_LICENSE_TITLE = t('AGPL v3 by default — keep the commons open');
export const SOFTWARE_LICENSE_BODY = t(
  'Software plans on Social Production use the GNU Affero General Public License v3. That keeps source open, requires improvements to flow back when the software is offered as a service, and blocks private capture of collectively produced code.',
);
export const SOFTWARE_LICENSE_WHY = [
  t('Derivative work stays open source instead of becoming proprietary.'),
  t(
    'Network/service use still requires publishing modifications (closes the GPL service loophole).',
  ),
  t('The output stays in the commons for direct use — not private commercial enclosure.'),
];
