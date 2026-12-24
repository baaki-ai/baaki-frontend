function switchTheme() {
  const page = document.documentElement
  const deviceIsDark = matchMedia('(prefers-color-scheme: dark)').matches
  const current = page.style.colorScheme || (deviceIsDark ? 'dark' : 'light')
  const next = current === 'dark' ? 'light' : 'dark'

  page.style.colorScheme = next
  localStorage.setItem('theme', next)
}

export default function ThemeToggle() {
  return (
    <button
      type="button"
      className="button outline icon"
      onClick={switchTheme}
      aria-label="Switch between light and dark mode"
      title="Switch between light and dark mode"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
    </button>
  )
}
