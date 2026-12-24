import ThemeToggle from './ThemeToggle'

export default function Header() {
  return (
    <header className="cloth header">
      <a className="logo" href="/">
        <span lang="hi">बाकी</span> Baaki
      </a>
      <ThemeToggle />
      <a className="button outline" href="/sign-in">Sign in</a>
      <a className="button" href="/sign-up">Sign up</a>
    </header>
  )
}
