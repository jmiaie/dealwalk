import { hostingSetupWarning } from "./firebase/app.ts";
import { useSession } from "./features/useSession.ts";
import { SessionProvider } from "./features/SessionProvider.tsx";
import { PropertyHome } from "./features/properties/PropertyHome.tsx";
import type { ReadySession } from "./features/sessionContext.ts";
import { useWalkStore } from "./features/useWalkStore.ts";
import { WalkPage } from "./features/walk/WalkPage.tsx";

export default function App() {
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  );
}

function Shell() {
  const { state, actions } = useSession();
  const setupWarning = hostingSetupWarning();
  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true">
            D
          </span>
          <div>
            <p className="brand-name">DealWalk</p>
            <p className="brand-note">On device when it can. Cloud when it should.</p>
          </div>
        </div>
        {state.status === "ready" ? (
          <div className="account">
            <span>
              {state.session.mode === "local"
                ? "This browser only"
                : state.session.anonymous
                  ? "Guest"
                  : state.session.email || "Signed in"}
            </span>
            {state.session.mode === "firebase" ? (
              <button type="button" className="text-button" onClick={() => void actions.signOut()}>
                Sign out
              </button>
            ) : (
              <button type="button" className="text-button" onClick={actions.clearLocal}>
                Clear local walks
              </button>
            )}
          </div>
        ) : null}
      </header>
      <main id="main">
        {setupWarning ? (
          <p className="error banner" role="alert">
            {setupWarning}
          </p>
        ) : null}
        {state.status === "loading" ? <p className="empty">Opening DealWalk…</p> : null}
        {state.status === "signed-out" ? (
          <SignIn error={state.error} onGuest={() => void actions.signInGuest()} />
        ) : null}
        {state.status === "ready" ? <Workspace session={state.session} /> : null}
      </main>
      <footer>
        <p>Rough rehab ranges are not bids. English only. Apache-2.0, Jeff Milam.</p>
      </footer>
    </div>
  );
}

function Workspace({ session }: { session: ReadySession }) {
  const store = useWalkStore(session);
  return (
    <>
      {store.error ? (
        <p className="error banner" role="alert">
          {store.error}{" "}
          <button type="button" className="linkish" onClick={store.clearError}>
            Dismiss
          </button>
        </p>
      ) : null}
      {store.active ? <WalkPage session={session} store={store} /> : <PropertyHome session={session} store={store} />}
    </>
  );
}

function SignIn({ error, onGuest }: { error: string | null; onGuest: () => void }) {
  return (
    <section className="card sign-in">
      <p className="eyebrow">DealWalk</p>
      <h1>Sign in to keep the walk.</h1>
      <p className="lede">
        Guest sign-in is the free path for a judge. Walks are stored under that guest id. Enable Anonymous in Firebase Authentication if this page stays here.
      </p>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="button-row">
        <button type="button" onClick={onGuest}>
          Continue as guest
        </button>
      </div>
    </section>
  );
}
