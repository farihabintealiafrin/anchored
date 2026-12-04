import { APP_NAME, TAGLINE } from '../config/app.js';

// The calm frame around every sign-in screen. Shows nothing personal.
export default function AuthLayout({ children }) {
  return (
    <main className="app-bg flex min-h-dvh items-center justify-center p-4">
      <div className="anim-rise w-full max-w-md rounded-soft border border-line bg-surface p-8 text-ink shadow-xl">
        <div className="mb-6 text-center">
          <p aria-hidden="true" className="text-4xl">⚓</p>
          <h1 className="font-heading text-4xl">{APP_NAME}</h1>
          <p className="mt-1 text-muted">{TAGLINE}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
