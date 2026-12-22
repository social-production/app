import { msg, t } from '#lib/i18n/index.ts';
import {
  endsAfter,
  hoursAfter,
  inputMicros,
  scheduleLabel,
  type HelpRoleDraft,
} from '#lib/domain/helpRequests.ts';
import { emptyPlaceValue, fitLabel, intentPlace, type PlaceValue } from '#lib/domain/places.ts';
import { LOCATION_LABEL_MAX, type LocationChoice } from '#lib/domain/projects.ts';
import { explain } from '#lib/services/errors.ts';
import { createHelpRequest } from '#lib/services/helpRequests.ts';

export const HELP_STEPS = [
  { id: 'basics', title: t('Basics'), question: t('What do you need help with?') },
  { id: 'location', title: t('Location'), question: t('Where is it?') },
  { id: 'timing', title: t('Timing'), question: t('When do you need help?') },
  { id: 'scope', title: t('Scope'), question: t('Where should people find it?') },
  { id: 'roles', title: t('Roles'), question: t('Who do you need?') },
  { id: 'overview', title: t('Overview'), question: t('Check and publish') },
] as const;

type StepId = (typeof HELP_STEPS)[number]['id'];

/** web's CreateHelpRequestPage draft: basics, location, timing, tags, roles (ADR 0067). */
export class HelpCreateState {
  step = $state(0);
  title = $state('');
  body = $state('');
  intent = $state<LocationChoice>('physical');
  /** The Location step's picker (web's `locationValue`). */
  placeValue = $state<PlaceValue>(emptyPlaceValue());
  neededAt = $state(hoursAfter(null, 2));
  endsAt = $state('');
  tags = $state<string[]>([]);
  roles = $state<HelpRoleDraft[]>([{ label: '', description: '', slots: 1 }]);
  /** Photos of what needs doing (ADR 0151). */
  photos = $state<File[]>([]);
  submitting = $state(false);
  message = $state<string>();

  get place(): string {
    return this.placeValue.displayLabel;
  }

  setPlace(value: PlaceValue): void {
    this.placeValue = { ...value, displayLabel: fitLabel(value.displayLabel, LOCATION_LABEL_MAX) };
  }

  constructor() {
    this.endsAt = hoursAfter(this.neededAt, 2);
  }

  readonly stepId = $derived<StepId>(HELP_STEPS[this.step]?.id ?? 'basics');
  readonly namedRoles = $derived(this.roles.filter((r) => r.label.trim()));
  readonly locationLabel = $derived(
    this.intent === 'online'
      ? msg('Online')
      : this.intent === 'physical'
        ? this.place.trim() || msg('Add a location')
        : msg('Choose physical or online'),
  );
  readonly schedule = $derived(scheduleLabel(this.neededAt, this.endsAt));

  /** web's buildValidationMessages, per step (web needs a channel tag; the app has none yet). */
  readonly problems = $derived.by(() => ({
    basics: [
      !this.title.trim() && t('Request title is required.'),
      !this.body.trim() && t('Description is required.'),
    ],
    location: [
      this.intent === 'later' && t('Choose a physical or online location before publishing.'),
      this.intent === 'physical' && !this.place.trim() && t('Location is required.'),
    ],
    timing: [
      !this.neededAt && t('When you need help is required.'),
      !this.endsAt && t('An end time is required.'),
      this.neededAt &&
        this.endsAt &&
        !endsAfter(this.neededAt, this.endsAt) &&
        t('End time must be after the start time.'),
    ],
    scope: [this.tags.length === 0 && t('Choose at least one channel or community tag.')],
    roles: [this.namedRoles.length === 0 && t('Add at least one role (for example, Driver).')],
  }));
  readonly missing = $derived(
    ((this.problems as Record<string, (string | false | '')[]>)[this.stepId] ?? []).filter(
      (m): m is string => !!m,
    ),
  );
  readonly allProblems = $derived(
    Object.values(this.problems)
      .flat()
      .filter((m): m is string => !!m),
  );

  setNeededAt(value: string): void {
    this.neededAt = value;
    if (!this.endsAt || !endsAfter(value, this.endsAt)) this.endsAt = hoursAfter(value, 2);
  }

  addRole(): void {
    this.roles = [...this.roles, { label: '', description: '', slots: 1 }];
  }

  removeRole(index: number): void {
    if (this.roles.length > 1) this.roles = this.roles.filter((_, i) => i !== index);
  }

  /** The new request's listing id, or undefined with `message` set. */
  async submit(): Promise<string | undefined> {
    if (this.allProblems.length > 0) {
      this.message = this.allProblems[0];
      return undefined;
    }
    this.submitting = true;
    this.message = undefined;
    try {
      const location = this.intent === 'online' ? msg('Online') : this.place.trim();
      return await createHelpRequest({
        title: this.title.trim(),
        body: this.body.trim(),
        online: this.intent === 'online',
        location,
        place: intentPlace(this.intent, this.placeValue, location, 'approximate'),
        startsAt: inputMicros(this.neededAt),
        endsAt: inputMicros(this.endsAt),
        tags: this.tags,
        roles: this.namedRoles.map((r) => ({ ...r, label: r.label.trim() })),
        photos: this.photos,
      });
    } catch (e) {
      this.message = explain(e);
      return undefined;
    } finally {
      this.submitting = false;
    }
  }
}
