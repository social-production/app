/** What counts as text people see (ADR 0164). Tune the check here, not in scan.mjs. */
const set = (words) => new Set(words.trim().split(/\s+/));

/** Attributes of plain HTML elements that people see or hear. */
export const SHOWN_ATTRIBUTES = set(`
  aria-label aria-description aria-roledescription aria-valuetext aria-placeholder
  title alt placeholder label`);

/** Props, properties and variables that never hold words for people. */
export const TECHNICAL_NAMES = set(`
  class className rootClass rowClass cardClass style d viewBox points transform type kind mode
  value defaultValue id labelledById key icon tone variant shareKind font family rel href
  src accept autocomplete inputmode url path method headers mime algorithm state level phase getting subtype`);

/** Props and properties whose value is always a word for people, whatever its case. */
export const LABEL_NAMES = set(`
  label title text hint noun itemLabel kindLabel submitLabel confirmLabel cancelLabel buttonLabel
  copyLabel placeholder summary detail kicker lead body`);

/** Calls whose text arguments are never shown. */
export const TECHNICAL_CALLS = set(`
  includes has get set startsWith endsWith indexOf split join replace replaceAll match test
  querySelector querySelectorAll closest matches getItem setItem removeItem addEventListener
  removeEventListener dispatchEvent CustomEvent createElement createElementNS setAttribute
  getAttribute removeAttribute log warn error debug info getContext setContext import callZome
  callCell projectCell sharedRead requireViewer RegExp URL onVote onChoose vote cardCalendarHref measureText fillText`);

/**
 * Files whose plain strings are listed without a `msg()`. The holo layer may not import i18n;
 * its errors are translated by services/errors.ts where they are shown.
 */
export const AUTOMATIC = ['lib/holo/'];

export const hasWords = (text) => /\p{L}{2,}/u.test(text);

/** A web address, a key or a CSS length on its own: the same in every language. */
export const isAddress = (text) =>
  /^(https?:\S*|\S*…|#\S+|-?\d+px.*)$/.test(text.trim()) && !/^\p{Lu}\p{Ll}+…$/u.test(text);

const CODE =
  /[<>[\]=]|[{}](?<!\{\w+\})(?!\w+\})|;(?! \p{L})|^[\w-]+\/[\w.*+-]+$|^#|^\.|\w\(|--|__|^\w+:\w|\bpx\b/u;

/** Sentence-like or capitalised, and not code, a path, CSS or an identifier. */
export function readsAsText(value, inTemplate = false) {
  const text = value.trim();
  if (/^["“'(]?\p{Lu}[\p{L}'’…]*[,:]?( \S+){2,}$/u.test(text) && !/[<>=]/.test(text)) return true;
  if (CODE.test(text)) return false;
  if (/^\p{Lu}\p{Ll}+$/u.test(text)) return true;
  if (/^[A-Z][a-z]+[A-Z]/.test(text) && !text.includes(' ')) return false;
  if (inTemplate)
    return /(^|[\s(…])\p{L}[\p{L}'’]+(?=[\s.,:;!?…)]|$)/u.test(text) && / /.test(value);
  return /[\p{L},.'’)!?] ["“(\p{L}\d]/u.test(text) || /^\p{Lu}\p{Ll}+[\p{P}]/u.test(text);
}

/** Names and formats that are the same in every language. */
export const UNCHANGED = new Set([
  'Social Production',
  'Google Maps',
  'Apple Maps',
  'Waze',
  'WhatsApp',
  'Telegram',
  'Facebook',
  'Safari',
  'Chrome',
  'Firefox',
  'Edge',
  'Linux',
  'Mac',
  'Windows',
  'Android',
  'AGPL v3',
]);

/**
 * Words this device writes for somebody else's (pushes, share messages). They stay English
 * until the reader's own device words them (ADR 0114, ADR 0164), so they are listed as "sent".
 */
export const SENT = [
  'lib/services/pushNotices.ts',
  'lib/services/pushAsks.ts',
  'lib/services/callNotices.ts',
  'lib/services/chatNotices.ts',
  'lib/services/notices.ts',
  'lib/services/shares.ts',
  'lib/services/networkSoftware.ts',
];
export const SENT_CALLS = set(
  'notify notifyMentions shareMessage shareNotice createProject addValue',
);

/** Values the code writes or compares that happen to read as words, by file. */
export const DATA = {
  'lib/components/assets/GettingChoice.svelte': ['Collect', 'Delivery', 'Fund'],
  'lib/components/cards/CommentActivityCard.svelte': ['no voter'],
  'lib/components/cards/SignalStrip.svelte': ['Demand', 'Oppose'],
  'lib/components/cards/VoteStrip.svelte': ['Demand', 'Oppose'],
  'lib/components/cards/postPhotoSource.ts': ['no photo source'],
  'lib/components/moderation/reportActions.ts': [
    'ReportControl needs provideReportActions in the shell.',
  ],
  'lib/domain/activityForm.ts': ['Event', 'Production', 'Organisation', 'Access', 'Distribution'],
  'lib/domain/activityRail.ts': ['Phase', 'Update', 'Edit'],
  'lib/domain/discussions.ts': ['Demand', 'Oppose'],
  'lib/domain/eventSchedule.ts': ['not specified', 'to be determined'],
  'lib/domain/handOver.ts': ['Sent', 'Received', 'Returned'],
  'lib/domain/linkHistory.ts': ['Open', 'Passed', 'Rejected'],
  'lib/domain/myCalendar.ts': ['PRODID:-//Social Production//Calendar//EN'],
  'lib/domain/plans.ts': ['Event', 'Production', 'Organisation', 'Access', 'Distribution'],
  'lib/domain/share.ts': ['help request'],
  'lib/services/helpRequests.ts': ['help request'],
  'lib/features/map/mapView.ts': ['failed to fetch', 'load failed'],
  'lib/features/projects/create/eventCreateState.svelte.ts': ['Event'],
  'lib/features/projects/detail/heldSignal.ts': ['Demand', 'Oppose'],
  'lib/features/projects/phases/PlanPhase.svelte': ['Production'],
  'lib/features/projects/scopes/CreateScope.svelte': ['local-gardening', 'neighborhood-group'],
  'lib/features/projects/discussions/discussionState.svelte.ts': ['signed out'],
  'lib/features/projects/help/helpState.svelte.ts': ['signed out'],
  'lib/features/settings/qr/profileCode.ts': ['No image'],
  'lib/services/scopeImages.ts': ['Remove'],
};

/** Files that hold no words for people: fonts, PDF operators. */
export const WORDLESS = ['lib/components/qr/canvasKit.ts', 'lib/features/projects/qrcard/pdf.ts'];

/** Files whose loose text is listed without failing, while another change has them open. */
export const WAITING = [];

/** Rust's sentences with a value inside that no reader's app translates: chat messages one
 * person's node writes to another, and a question the UI words itself. */
export const SENT_FILLED = [
  'How well does this plan satisfy "{label}"?',
  'Reason: {}',
  'Request "{}" · {}',
  'View request: {href}',
  'When: {start} – {end}',
];

/** Lower-case words that stand in for a name the app doesn't have. */
export const STAND_INS = set('unknown member them someone somebody none anyone nobody you');
