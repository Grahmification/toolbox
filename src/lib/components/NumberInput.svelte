<script lang="ts">
  // Labelled number field. While the text isn't a valid number the field is marked invalid and the
  // value keeps its last valid state.
  import { untrack } from 'svelte';

  interface Props {
    label: string;
    name: string;
    value: number | null;
    min?: number;
    max?: number;
    unit?: string;
    /** Allows an empty field, which gives null. The placeholder says what's used instead. */
    placeholder?: string;
    onchange: (value: number | null) => void;
  }

  let {
    label,
    name,
    value,
    min = -Infinity,
    max = Infinity,
    unit = 'mm',
    placeholder,
    onchange,
  }: Props = $props();

  const show = (v: number | null) => (v === null ? '' : String(v));

  /** The number, null for an allowed empty field, or undefined if invalid. */
  function parse(input: string): number | null | undefined {
    const trimmed = input.trim().replace(',', '.');
    if (trimmed === '') return placeholder === undefined ? undefined : null;
    const number = Number(trimmed);
    return Number.isFinite(number) && number >= min && number <= max ? number : undefined;
  }

  let text = $state(untrack(() => show(value)));
  const invalid = $derived(parse(text) === undefined);

  // Follow changes from outside, but leave text such as "1.0" alone while it's being typed.
  $effect(() => {
    const next = value;
    untrack(() => {
      if (parse(text) !== next) text = show(next);
    });
  });

  function oninput() {
    const next = parse(text);
    if (next !== undefined) onchange(next);
  }
</script>

<label class="field">
  <span class="label">{label}{unit ? ` (${unit})` : ''}</span>
  <input
    class="input"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    {name}
    {placeholder}
    aria-invalid={invalid}
    bind:value={text}
    {oninput}
  />
</label>

<style>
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

  .input {
    width: 110px;
    font-variant-numeric: tabular-nums;
  }
</style>
