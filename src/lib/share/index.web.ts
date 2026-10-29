export type ShareResult = 'shared' | 'copied' | 'failed'

/**
 * Shares `message` with the browser's share sheet where there is one, and otherwise
 * copies it so it can be pasted into a chat or an email. Never throws.
 */
export async function shareText(message: string): Promise<ShareResult> {
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ text: message })
      return 'shared'
    }
  } catch (error) {
    // Closing the share sheet is not a failure
    if (error instanceof DOMException && error.name === 'AbortError') return 'shared'
  }
  try {
    await navigator.clipboard.writeText(message)
    return 'copied'
  } catch {
    return 'failed'
  }
}
