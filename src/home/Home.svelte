<script lang="ts">
  // Landing page: a card per calculator.
  import Header from '../lib/components/Header.svelte';

  const base = import.meta.env.BASE_URL;

  const CALCS = [
    {
      href: `${base}screws`,
      icon: 'screw',
      title: 'Screw dimensions',
      description:
        'Dimensioned drawings and tolerances for metric socket cap, countersunk and button head screws.',
    },
    {
      href: `${base}nuts`,
      icon: 'nut',
      title: 'Nut dimensions',
      description:
        'Dimensioned drawings and tolerances for metric hex nuts, thin (jam) nuts and nylon-insert lock nuts.',
    },
  ];
</script>

<Header />

<main class="page">
  <section class="panel">
    <h2 class="panel-title">Calculators</h2>
    <ul class="cards">
      {#each CALCS as calc (calc.href)}
        <li>
          <a class="card" href={calc.href}>
            <svg class="card-icon" viewBox="0 0 32 32" aria-hidden="true">
              {#if calc.icon === 'screw'}
                <!-- Socket head cap screw from the side: head, socket, threaded shank. -->
                <rect x="7.5" y="2.5" width="17" height="9" rx="1.5" />
                <path d="M13.5 2.5v3.5h5V2.5" />
                <path d="M11 11.5v16l2 2h6l2-2v-16" />
                <path class="thin" d="M11 15.5l10-2M11 19l10-2M11 22.5l10-2M11 26l10-2" />
              {:else}
                <!-- Hex nut from above: hexagon, chamfer circle, threaded hole. -->
                <path d="M29 16l-6.5 11.26h-13L3 16l6.5-11.26h13z" />
                <circle class="thin" cx="16" cy="16" r="10.5" />
                <circle cx="16" cy="16" r="5" />
                <path class="thin" d="M16 9.5a6.5 6.5 0 1 1-6.5 6.5" />
              {/if}
            </svg>
            <span class="card-text">
              <span class="card-title">{calc.title}</span>
              <span class="muted small-text">{calc.description}</span>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>
</main>

<style>
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .card {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    height: 100%;
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-2);
    color: inherit;
    text-decoration: none;
    transition: border-color 0.12s;
  }

  .card:hover {
    border-color: var(--highlight);
  }

  .card:hover .card-title,
  .card:hover .card-icon {
    color: var(--highlight);
  }

  .card-text {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .card-icon {
    flex: none;
    width: 36px;
    height: 36px;
    margin-top: 2px;
    color: var(--accent);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: color 0.12s;
  }

  .card-icon .thin {
    stroke-width: 1;
  }

  .card-title {
    font-weight: 600;
    color: var(--accent);
  }
</style>
