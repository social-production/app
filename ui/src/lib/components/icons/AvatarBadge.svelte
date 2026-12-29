<script lang="ts">
  import { NAME_COMING, type Avatar } from '#lib/domain/people.ts';
  import { avatarSource } from '#lib/components/people/avatarSource.ts';

  /** Ported from web's AvatarBadge: the picture, or initials when there is none. */
  interface Props {
    name: string;
    avatar?: Avatar | null;
    /** Whose face it is: their photo is looked up when no `avatar` is given. */
    agent?: string | null;
    size?: 'xs' | 'sm' | 'md';
    /** A ready picture URL (a group's photo), used before `avatar` and `agent`. */
    src?: string | null;
  }

  let { name, avatar = null, agent = null, size = 'md', src = null }: Props = $props();

  const source = avatarSource();
  const photo = $derived(avatar ?? (agent && source ? (source.of(agent) ?? null) : null));

  // A name on its way has no letter or colour yet: a plain grey circle, not a wrong letter.
  const coming = $derived(name === NAME_COMING);
  // One letter on a solid colour picked from the name (feed cards A, ADR 0125).
  const initials = $derived(
    name
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 1)
      .toUpperCase() || 'S',
  );
  const SHADES = ['#5b5f97', '#2f7a4b', '#9a5a2e', '#3b6ea5', '#8e4b7d', '#4d7c6f', '#a0453b'];
  const shade = $derived(
    coming
      ? 'color-mix(in srgb, var(--text-main) 9%, transparent)'
      : SHADES[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 7],
  );
  const url = $derived(
    photo ? URL.createObjectURL(new Blob([photo.bytes.slice()], { type: photo.mime })) : null,
  );
  $effect(() => () => {
    if (url) URL.revokeObjectURL(url);
  });
</script>

<span
  class:size-xs={size === 'xs'}
  class:size-sm={size === 'sm'}
  class:size-md={size === 'md'}
  class="avatar-badge"
  style:--avatar-shade={shade}
>
  {#if src || url}
    <img alt="" class="avatar-image" src={src ?? url} />
  {:else if !coming}
    {initials}
  {/if}
</span>

<style>
  .avatar-badge {
    display: inline-grid;
    place-items: center;
    overflow: hidden;
    border-radius: 999px;
    background: var(--avatar-shade);
    color: #fff;
    font-weight: 500;
    flex-shrink: 0;
  }

  .size-xs {
    width: 18px;
    height: 18px;
    font-size: 9px;
  }

  .size-sm {
    width: 34px;
    height: 34px;
    font-size: 14px;
  }

  .size-md {
    width: 42px;
    height: 42px;
    font-size: 17px;
  }

  .avatar-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
