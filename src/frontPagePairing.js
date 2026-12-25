// Editor-only. Count the saved sequence, independently of the editor's grid width.
// A featured card ends the preceding run and never consumes a pair position.
export function frontPagePairing(items, manualHighlights) {
  const cards = []
  const leading = { count: 0 }
  let run = leading
  for (const [index, item] of items.entries()) {
    const featured = manualHighlights ? item.highlighted === true : index === 0
    if (featured) {
      run = { featured: true, count: 0 }
      cards.push(run)
    } else {
      run.count++
      const position = run.count % 2 === 1 ? 1 : 2
      if (position === 2) cards[index - 1].unpaired = false
      cards.push({ featured: false, position, unpaired: position === 1 })
    }
  }
  return { cards, leadingCount: leading.count }
}
