export function ViewSwitch({ three, onChange, available }: { three: boolean; onChange: (v: boolean) => void; available: boolean }) {
  return (
    <div className="segmented" role="group" aria-label="View">
      <button type="button" aria-pressed={three && available} disabled={!available} onClick={() => onChange(true)}>3D</button>
      <button type="button" aria-pressed={!three || !available} onClick={() => onChange(false)}>Flat</button>
    </div>
  );
}
