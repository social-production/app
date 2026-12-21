<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { supportShare, type HoldingBody } from '#lib/domain/holding.ts';

  import StandingDot from './StandingDot.svelte';

  /** One holding body in the Assets › Holding bodies list (approved mockup, 3 Dec). */
  interface Props {
    body: HoldingBody;
    href: string;
    busy?: boolean;
    onMark: (mark: 'support' | 'oppose' | 'neutral') => void;
  }

  let { body, href, busy = false, onMark }: Props = $props();

  const share = $derived(supportShare(body));
  const toggle = (m: 'support' | 'oppose') => onMark(body.myMark === m ? 'neutral' : m);
</script>

<li class="hb-row">
  <a class="hb-main" {href}>
    <b>{body.legalName}</b>
    <span>{body.form} · {body.jurisdictions.join(', ')}</span>
  </a>
  <div class="hb-facts">
    <StandingDot standing={body.standing} />
    <span class="hb-meter" aria-hidden="true"><i style={`width:${share}%`}></i></span>
    <span class="hb-share"
      >{t('{n}% support', { n: share })}<small
        >{body.quorum === null
          ? t('{n} votes', { n: body.support + body.oppose })
          : t('{n} of {q} votes · needs 66%', {
              n: body.support + body.oppose,
              q: body.quorum,
            })}</small
      ></span
    >
  </div>
  <div class="hb-vote" role="group" aria-label={t('Your vote on {name}', { name: body.legalName })}>
    <button
      type="button"
      class:on={body.myMark === 'support'}
      aria-pressed={body.myMark === 'support'}
      disabled={busy}
      onclick={() => toggle('support')}>{t('Support')}</button
    >
    <button
      type="button"
      class:on={body.myMark === 'oppose'}
      aria-pressed={body.myMark === 'oppose'}
      disabled={busy}
      onclick={() => toggle('oppose')}>{t('Oppose')}</button
    >
  </div>
</li>
