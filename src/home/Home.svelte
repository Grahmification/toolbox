<script lang="ts">
  // Landing page: a card per calculator.
  import Header from '../lib/components/Header.svelte';

  const base = import.meta.env.BASE_URL;

  const CALCS = [
    {
      href: `${base}screws`,
      title: 'Screw dimensions',
      description:
        'Dimensioned drawings and tolerances for metric socket cap, countersunk and button head screws.',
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
            <span class="card-title">{calc.title}</span>
            <span class="muted small-text">{calc.description}</span>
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
    flex-direction: column;
    gap: 4px;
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

  .card:hover .card-title {
    color: var(--highlight);
  }

  .card-title {
    font-weight: 600;
    color: var(--accent);
  }
</style>
