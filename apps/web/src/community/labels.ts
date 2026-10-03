const LABELS: Record<string, string> = {
  gentle: 'Gentle', moderate: 'Moderate', demanding: 'Demanding',
  pending: 'In review', approved: 'Approved', rejected: 'Rejected', withdrawn: 'Withdrawn',
  spam: 'Spam', offensive: 'Offensive content', unplayable: 'Cannot play the stage', privacy: 'Privacy concern', other: 'Other issue',
  open: 'Open', dismissed: 'Dismissed', action_taken: 'Action taken',
  native: 'Native input', equivalent: 'Equivalent controls', replay: 'Run replay', synthetic: 'Synthetic input',
}

/** Presentation only; API filters and writes retain the original enum values. */
export function communityLabel(value: string) { return LABELS[value] ?? value.replaceAll('_', ' ').replace(/^./, first => first.toUpperCase()) }
