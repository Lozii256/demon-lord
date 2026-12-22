// A layer starts after the ENTIRE shield already on the unit. Damage consumes
// that prefix first. Later grants never move the prefix or replenish this layer.
// Call once per hit for each observed layer with the SAME total absorbed.
export function spendWard(layer, absorbed) {
  const used = Math.min(layer.amount, Math.max(0, absorbed - layer.before))
  layer.before = Math.max(0, layer.before - absorbed)
  layer.amount -= used
  return used
}
