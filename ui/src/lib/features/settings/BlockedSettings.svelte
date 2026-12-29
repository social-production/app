<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import PersonName from '#lib/components/people/PersonName.svelte';
  import { resolve } from '$app/paths';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { BlockRow } from '#lib/domain/blocks.ts';
  import { myBlocks, unblockPerson } from '#lib/services/blocks.ts';
  import { explain } from '#lib/services/errors.ts';
  import { namesAsTheyCome } from '#lib/services/names.ts';

  import '#lib/components/styles/ux/blocking.css';

  /** Settings › Blocked people (ADR 0133, approved mockup): who you blocked, and Unblock. */
  let rows = $state<BlockRow[]>([]);
  let names = $state<Record<string, string>>({});
  let error = $state<string>();

  async function load(): Promise<void> {
    try {
      rows = await myBlocks();
      void namesAsTheyCome(
        rows.map((r) => r.agent),
        (agent, name) => (names[agent] = name),
      );
    } catch (e) {
      error = explain(e);
    }
  }

  $effect(() => void load());

  async function unblock(agent: string): Promise<void> {
    error = undefined;
    try {
      await unblockPerson(agent);
      await load();
    } catch (e) {
      error = explain(e);
    }
  }
</script>

<section class="settings-section" id="settings-blocked">
  <h2>{t('Blocked people')}</h2>
  <p class="section-intro">
    {t('They can’t message you, and you don’t see what they post. They aren’t told.')}
  </p>
  <div class="card stack flush">
    {#if rows.length}
      <ul class="blocked-rows">
        {#each rows as row (row.agent)}
          <li>
            <div>
              <a href={resolve('/profile/[agent]', { agent: row.agent })}
                ><PersonName name={names[row.agent]} /></a
              >
              <small>{t('Blocked {date}', { date: shortDate(row.at) })}</small>
            </div>
            <button class="set-pill" type="button" onclick={() => void unblock(row.agent)}
              >{t('Unblock')}</button
            >
          </li>
        {/each}
      </ul>
    {:else}
      <p class="blocked-none">{t('You haven’t blocked anyone.')}</p>
    {/if}
  </div>
  {#if rows.length}
    <p class="blocked-note">
      {t(
        'Unblocking shows their content again from then on. Invitations turned away while they were blocked don’t come back.',
      )}
    </p>
  {/if}
  {#if error}<p class="warning-card" role="alert">{error}</p>{/if}
</section>
