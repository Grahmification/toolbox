<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** Page title shown after the Toolbox link. Leave out on the toolbox home page. */
    title?: string;
    /** Controls placed at the right-hand end of the bar. */
    children?: Snippet;
  }

  let { title, children }: Props = $props();
</script>

<!-- Breadcrumb: main site › Toolbox › page -->
<header class="topbar">
  <nav class="brand" aria-label="Breadcrumb">
    <a class="crumb-site" href="https://grahmification.github.io/" title="grahmification.github.io">
      grahmification
    </a>
    <span class="crumb-sep" aria-hidden="true">›</span>
    {#if title}
      <a href={import.meta.env.BASE_URL}>Toolbox</a>
      <span class="crumb-sep" aria-hidden="true">›</span>
      <h1 class="crumb-page">{title}</h1>
    {:else}
      <h1 class="crumb-page">Toolbox</h1>
    {/if}
  </nav>
  {#if children}
    <div class="topbar-spacer"></div>
    {@render children()}
  {/if}
</header>

<style>
  .brand {
    display: flex;
    align-items: baseline;
    gap: 6px;
    min-width: 0;
  }

  .crumb-site {
    font-weight: 400;
    color: var(--text-secondary);
  }

  .crumb-sep {
    font-weight: 400;
    color: var(--text-secondary);
  }

  .crumb-page {
    margin: 0;
    font: inherit;
  }

  /* The main-site link is the first thing to go when space is short. */
  @media (max-width: 600px) {
    .crumb-site,
    .crumb-site + .crumb-sep {
      display: none;
    }
  }
</style>
