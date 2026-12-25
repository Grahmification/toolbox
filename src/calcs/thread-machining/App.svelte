<script lang="ts">
  // Thread machining: limits of a mating screw and nut thread, measurement over wires and thread
  // milling values, for any diameter and pitch.
  import Header from '../../lib/components/Header.svelte';
  import NumberInput from '../../lib/components/NumberInput.svelte';
  import { readParams, writeParams } from '../../lib/url';
  import ClassInput from './ClassInput.svelte';
  import Dimensions from './Dimensions.svelte';
  import Drawing from './drawing/Drawing.svelte';
  import { inputParams, RANGES, readInputs, sizeProblem, type Inputs } from './inputs';
  import { EXTERNAL_POSITIONS, formatClass, INTERNAL_POSITIONS } from './iso/classes';
  import { isStandard, STANDARD_SIZES } from './iso/presets';
  import { EXTERNAL_MAJOR_GRADES, EXTERNAL_PITCH_GRADES, INTERNAL_GRADES } from './iso/tables';
  import Measuring from './Measuring.svelte';
  import Milling from './Milling.svelte';
  import { calculate } from './results';

  const params = readParams();
  let inputs = $state.raw(readInputs(params));
  const change = (next: Partial<Inputs>) => (inputs = { ...inputs, ...next });

  const TABS = [
    { id: 'dimensions', label: 'Dimensions' },
    { id: 'measuring', label: 'Measuring' },
    { id: 'milling', label: 'Thread milling' },
  ] as const;
  type Tab = (typeof TABS)[number]['id'];
  let tab: Tab = $state(TABS.find((t) => t.id === params.get('tab'))?.id ?? 'dimensions');

  $effect(() => writeParams({ ...inputParams(inputs), tab: tab === 'dimensions' ? null : tab }));

  /** Arrow keys move between tabs, as only the selected one can be reached with the Tab key. */
  function onTabKey(e: KeyboardEvent & { currentTarget: HTMLElement }) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const index = TABS.findIndex((t) => t.id === tab);
    const next = (index + step + TABS.length) % TABS.length;
    tab = TABS[next]?.id ?? tab;
    e.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
  }

  /** Name of the dimension highlighted in both the drawing and the tables. */
  let active: string | null = $state(null);

  const problem = $derived(sizeProblem(inputs.d, inputs.pitch));
  const results = $derived(problem ? null : calculate(inputs));

  /** Sizes offered as presets: the ones in common use, to keep the list short. */
  const presets = STANDARD_SIZES.filter((s) => s.choice < 3 && s.d <= 100);
  const presetKey = (d: number, pitch: number) => `${d}x${pitch}`;
  const presetKeys = new Set(
    presets.flatMap((s) => [s.coarse ?? [], s.fine].flat().map((p) => presetKey(s.d, p))),
  );
  const currentKey = $derived(presetKey(inputs.d, inputs.pitch));

  function pickPreset(key: string) {
    const [d, pitch] = key.split('x').map(Number);
    if (d && pitch) change({ d, pitch });
  }
</script>

<Header title="Thread machining" />

<main class="page">
  <section class="panel controls" aria-label="Thread">
    <label class="field">
      <span class="label">Standard size</span>
      <select
        name="preset"
        class="input"
        value={presetKeys.has(currentKey) ? currentKey : ''}
        onchange={(e) => pickPreset(e.currentTarget.value)}
      >
        <option value="" disabled>{isStandard(inputs.d, inputs.pitch) ? 'Other' : 'Custom'}</option>
        <optgroup label="Coarse">
          {#each presets as s (s.d)}
            {#if s.coarse !== null}
              <option value={presetKey(s.d, s.coarse)}>M{s.d} × {s.coarse}</option>
            {/if}
          {/each}
        </optgroup>
        <optgroup label="Fine">
          {#each presets as s (s.d)}
            {#each s.fine as p (p)}
              <option value={presetKey(s.d, p)}>M{s.d} × {p}</option>
            {/each}
          {/each}
        </optgroup>
      </select>
    </label>
    <NumberInput
      label="Diameter"
      name="d"
      value={inputs.d}
      {...RANGES.d}
      onchange={(d) => d !== null && change({ d })}
    />
    <NumberInput
      label="Pitch"
      name="p"
      value={inputs.pitch}
      {...RANGES.pitch}
      onchange={(pitch) => pitch !== null && change({ pitch })}
    />
    <ClassInput
      name="ext"
      legend="Screw class: {formatClass(inputs.external)}"
      crestLabel="Major"
      pitchGrades={EXTERNAL_PITCH_GRADES}
      crestGrades={EXTERNAL_MAJOR_GRADES}
      positions={EXTERNAL_POSITIONS}
      pitch={inputs.external.pitch}
      crest={inputs.external.major}
      position={inputs.external.position}
      onchange={(pitch, major, position) => change({ external: { pitch, major, position } })}
    />
    <ClassInput
      name="int"
      legend="Nut class: {formatClass(inputs.internal)}"
      crestLabel="Minor"
      pitchGrades={INTERNAL_GRADES}
      crestGrades={INTERNAL_GRADES}
      positions={INTERNAL_POSITIONS}
      pitch={inputs.internal.pitch}
      crest={inputs.internal.minor}
      position={inputs.internal.position}
      onchange={(pitch, minor, position) => change({ internal: { pitch, minor, position } })}
    />
    <NumberInput
      label="Screw coating"
      unit="µm"
      name="extcoat"
      value={inputs.externalCoating}
      {...RANGES.coating}
      onchange={(v) => v !== null && change({ externalCoating: v })}
    />
    <NumberInput
      label="Nut coating"
      unit="µm"
      name="intcoat"
      value={inputs.internalCoating}
      {...RANGES.coating}
      onchange={(v) => v !== null && change({ internalCoating: v })}
    />
  </section>

  {#if results}
    {#if !results.standard || results.calculated || results.excluded}
      <div class="notes small-text">
        {#if !results.standard}<p>Not a standard combination of diameter and pitch.</p>{/if}
        {#if results.outsideStandard}
          <p>
            The standard only covers diameters over 0.99 mm and up to 355 mm. These tolerances
            extend its formulas beyond that, so treat them as a rough guide.
          </p>
        {:else if results.calculated}
          <p>
            Some of these tolerances aren't in the standard's tables, so they're calculated with its
            formulas.
          </p>
        {/if}
        {#if results.excluded}
          <p>
            The standard leaves out one of the chosen grades or positions for this pitch, as it's
            too coarse. Its tolerance is calculated.
          </p>
        {/if}
      </div>
    {/if}

    <section class="panel">
      <h2 class="panel-title">
        Engaged threads{inputs.externalCoating || inputs.internalCoating ? ', finished sizes' : ''}
      </h2>
      <Drawing pitch={inputs.pitch} {results} {active} onactive={(n) => (active = n)} />
    </section>

    <div>
      <div class="tabs" role="tablist" aria-label="Results" tabindex="-1" onkeydown={onTabKey}>
        {#each TABS as { id, label } (id)}
          <button
            type="button"
            role="tab"
            id="tab-{id}"
            aria-selected={tab === id}
            aria-controls="results"
            tabindex={tab === id ? 0 : -1}
            onclick={() => (tab = id)}
          >
            {label}
          </button>
        {/each}
      </div>
      <div id="results" role="tabpanel" aria-labelledby="tab-{tab}">
        {#if tab === 'dimensions'}
          <Dimensions {inputs} {results} {active} onactive={(n) => (active = n)} />
        {:else if tab === 'measuring'}
          <Measuring {inputs} {results} onchange={change} />
        {:else}
          <Milling {inputs} {results} onchange={change} />
        {/if}
      </div>
    </div>
  {:else}
    <p class="status error" role="alert">{problem}</p>
  {/if}
</main>

<footer class="footer">
  ISO metric threads (60°), single start. Tolerances are for a normal length of engagement. Check
  against the standard before relying on them for critical work, and prove out milling values with a
  test cut. The drawing is to scale, apart from the root of the nut, which may be any shape that
  clears the screw.
</footer>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  /* Less space around the footer than usual, so the page fits on a normal monitor. */
  .page {
    padding-bottom: 8px;
  }

  .footer {
    padding: 4px 12px 12px;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 12px 20px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .label {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .notes {
    color: var(--warn);
  }

  .notes p {
    margin: 0;
  }

  .tabs {
    display: flex;
    gap: 4px;
    margin-bottom: 12px;
    border-bottom: 1px solid var(--border);
  }

  .tabs button {
    padding: 7px 12px;
    border: 0;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    background: none;
    color: var(--text-secondary);
    font-weight: 500;
    cursor: pointer;
  }

  .tabs button:hover {
    color: var(--highlight);
  }

  .tabs button[aria-selected='true'] {
    border-bottom-color: var(--accent);
    color: var(--text-primary);
  }
</style>
