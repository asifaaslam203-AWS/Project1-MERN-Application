import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  const [home, setHome] = useState('');
  const [error, setError] = useState('');

  async function login(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.target)))
      });
      if (!res.ok) return setError(res.status === 429 ? 'Too many attempts. Try later.' : 'Wrong username or password');
      const { token } = await res.json();
      const page = await fetch('/api/home', { headers: { Authorization: `Bearer ${token}` } });
      setHome((await page.json()).message);
    } catch {
      setError('Server is not reachable');
    }
  }

  if (home) return <main><h1>Home</h1><p>{home}</p><button onClick={() => setHome('')}>Log out</button></main>;
  return (
    <main>
      <h1>Sign in</h1>
      <form onSubmit={login}>
        <label>Username<input name="username" required /></label>
        <label>Password<input name="password" type="password" required /></label>
        <button>Sign in</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
