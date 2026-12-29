import { t } from '#lib/i18n/index.ts';
import type { FeedbackInput, FeedbackItem, FeedbackVote } from '#lib/domain/feedback.ts';
import { withVote } from '#lib/domain/feedback.ts';
import { explain } from '#lib/services/errors.ts';
import { createFeedback, listFeedback, voteFeedback } from '#lib/services/feedback.ts';
import { namesFor } from '#lib/services/names.ts';
import { requireViewer } from '#lib/stores/authNotice.svelte.ts';

/** web's FeedbackPage state: the list, the compose sheet, and votes shown at once
 *  (rolled back if the write fails). */
export class FeedbackState {
  items = $state<FeedbackItem[]>([]);
  names = $state<Record<string, string>>({});
  loading = $state(true);
  error = $state('');
  composeOpen = $state(false);
  composePending = $state(false);
  composeMessage = $state('');
  voting = $state<string[]>([]);

  async load(): Promise<void> {
    try {
      const items = await listFeedback();
      await this.learnNames(items);
      this.items = items;
      this.error = '';
    } catch {
      this.error = t('Could not load feedback right now.');
    } finally {
      this.loading = false;
    }
  }

  compose(): void {
    if (!requireViewer('Sign in to share feedback.')) return;
    this.composeMessage = '';
    this.composeOpen = true;
  }

  async submit(input: FeedbackInput): Promise<void> {
    this.composePending = true;
    this.composeMessage = '';
    try {
      const item = await createFeedback(input);
      await this.learnNames([item]);
      this.items = [item, ...this.items.filter((i) => i.id !== item.id)];
      this.composeOpen = false;
    } catch (e) {
      this.composeMessage = explain(e) || t('Could not submit feedback.');
    } finally {
      this.composePending = false;
    }
  }

  async vote(id: string, vote: FeedbackVote): Promise<void> {
    if (!requireViewer('Sign in to vote on platform feedback.')) return;
    const before = this.items.find((i) => i.id === id);
    if (!before) return;
    this.merge(withVote(before, vote));
    this.voting = [...this.voting, id];
    try {
      const after = await voteFeedback(id, vote);
      if (after) this.merge(after);
    } catch {
      this.merge(before);
    } finally {
      this.voting = this.voting.filter((v) => v !== id);
    }
  }

  private merge(item: FeedbackItem): void {
    this.items = this.items.map((i) => (i.id === item.id ? item : i));
  }

  private async learnNames(items: FeedbackItem[]): Promise<void> {
    const unknown = items.map((i) => i.author).filter((a) => !(a in this.names));
    await namesFor(unknown, (agent, name) => (this.names[agent] = name));
  }
}
