import type { User } from 'firebase/auth'

export default function TodayPage({ user }: { user: User }) {
  return (
    <main className="narrow">
      <h1>Hello, {user.displayName ?? user.email}</h1>
      <p>You're signed in as {user.email}.</p>
    </main>
  )
}
