import type { UrgentReport } from '#lib/domain/urgent.ts';
import { explain } from '#lib/services/errors.ts';
import { voteOnReport } from '#lib/services/moderation.ts';
import { removeReported, uncover, urgentReports, type Uncovered } from '#lib/services/urgent.ts';

/** The child abuse reports waiting for this moderator, one at a time (ADR 0184). */
export class UrgentState {
  reports = $state<UrgentReport[]>([]);
  loaded = $state(false);
  error = $state('');
  busy = $state(false);
  /** What the moderator chose to look at; nothing is read before that. */
  shown = $state<Uncovered | null>(null);
  /** What the last decision did, above the next report. */
  notice = $state<'removed' | 'cleared' | null>(null);

  readonly current = $derived<UrgentReport | undefined>(this.reports[0]);

  async load(): Promise<void> {
    this.error = '';
    try {
      this.reports = await urgentReports();
    } catch (e) {
      this.error = explain(e);
    }
    this.loaded = true;
  }

  async uncover(): Promise<void> {
    await this.run(async (report) => {
      this.shown = await uncover(report);
    });
  }

  async remove(): Promise<void> {
    await this.run(async (report) => {
      await removeReported(report);
      this.next('removed');
    });
  }

  async clear(): Promise<void> {
    await this.run(async (report) => {
      await voteOnReport({ seed: report.seed }, report.report, false);
      this.next('cleared');
    });
  }

  private next(done: 'removed' | 'cleared'): void {
    this.notice = done;
    this.shown = null;
    this.reports = this.reports.slice(1);
  }

  private async run(act: (report: UrgentReport) => Promise<void>): Promise<void> {
    const report = this.current;
    if (!report || this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await act(report);
    } catch (e) {
      this.error = explain(e);
    } finally {
      this.busy = false;
    }
  }
}
