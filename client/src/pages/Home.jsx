import { useAuth } from '../AuthContext';

export default function Home() {
  const { seller, logout } = useAuth();
  return (
    <main className="page">
      <h1>Hi, {seller.name}</h1>
      <p>Your orders will appear here.</p>
      <button onClick={logout}>Log out</button>
    </main>
  );
}