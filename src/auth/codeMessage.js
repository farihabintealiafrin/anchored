/** What to say when a 6-digit code wasn't accepted, by what actually happened. */
export function codeMessage(error) {
  if (error?.name === 'AuthRetryableFetchError' || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return "Couldn't reach the sign-in service just now. Check your connection and try again.";
  }
  if (error?.status === 429) return 'That was a few tries close together. Wait a minute, then try the newest code.';
  return "That code didn't work. Codes change every 30 seconds, so try the newest one.";
}
