<script lang="ts" generics="P extends number, C extends number, Z extends string">
  // Tolerance class as three selects: pitch diameter grade, crest diameter grade and position.
  interface Props {
    /** Start of the selects' names. */
    name: string;
    legend: string;
    /** Name of the crest diameter: major for the screw, minor for the nut. */
    crestLabel: string;
    pitchGrades: readonly P[];
    crestGrades: readonly C[];
    positions: readonly Z[];
    pitch: P;
    crest: C;
    position: Z;
    onchange: (pitch: P, crest: C, position: Z) => void;
  }

  let {
    name,
    legend,
    crestLabel,
    pitchGrades,
    crestGrades,
    positions,
    pitch,
    crest,
    position,
    onchange,
  }: Props = $props();
</script>

<fieldset>
  <legend>{legend}</legend>
  <label>
    <span>Pitch</span>
    <select
      name="{name}-pitch"
      class="input"
      bind:value={() => pitch, (v) => onchange(v, crest, position)}
    >
      {#each pitchGrades as grade (grade)}<option value={grade}>{grade}</option>{/each}
    </select>
  </label>
  <label>
    <span>{crestLabel}</span>
    <select
      name="{name}-crest"
      class="input"
      bind:value={() => crest, (v) => onchange(pitch, v, position)}
    >
      {#each crestGrades as grade (grade)}<option value={grade}>{grade}</option>{/each}
    </select>
  </label>
  <label>
    <span>Position</span>
    <select
      name="{name}-position"
      class="input"
      bind:value={() => position, (v) => onchange(pitch, crest, v)}
    >
      {#each positions as p (p)}<option value={p}>{p}</option>{/each}
    </select>
  </label>
</fieldset>

<style>
  fieldset {
    display: flex;
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  label {
    display: flex;
    flex-direction: column;
    font-size: 11px;
    color: var(--text-secondary);
  }

  select {
    font-size: 15px;
    color: var(--text-primary);
  }
</style>
