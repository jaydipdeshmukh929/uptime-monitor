import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const empty = { name: '', url: '', intervalMinutes: 5, expectedStatus: 200 };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [monitors, setMonitors] = useState([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/monitors', { params: { status: filter || undefined, search: search || undefined } });
      setMonitors(data.monitors);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/monitors', { ...form, intervalMinutes: Number(form.intervalMinutes), expectedStatus: Number(form.expectedStatus) });
      setForm(empty);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const toggle = async (m) => {
    await api.patch(`/monitors/${m._id}`, { isActive: !m.isActive });
    load();
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete "${m.name}" and its history?`)) return;
    await api.delete(`/monitors/${m._id}`);
    load();
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="container">
      <header>
        <h1>Uptime Monitor</h1>
        <span>{user.name} <button className="link" onClick={logout}>Log out</button></span>
      </header>

      <form className="card row" onSubmit={add}>
        <input placeholder="Name" value={form.name} onChange={set('name')} required />
        <input placeholder="https://example.com" value={form.url} onChange={set('url')} required />
        <input type="number" min="1" max="60" title="Interval (min)" value={form.intervalMinutes} onChange={set('intervalMinutes')} />
        <input type="number" min="100" max="599" title="Expected status" value={form.expectedStatus} onChange={set('expectedStatus')} />
        <button>Add monitor</button>
      </form>
      {error && <p className="error">{error}</p>}

      <div className="row">
        <input placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="up">Up</option>
          <option value="down">Down</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      {loading ? <p>Loading...</p> : monitors.length === 0 ? <p>No monitors yet. Add one above.</p> : (
        <ul className="list">
          {monitors.map((m) => (
            <li key={m._id} className="card row between">
              <div>
                <span className={`badge ${m.isActive ? m.currentStatus : 'paused'}`}>{m.isActive ? m.currentStatus : 'paused'}</span>{' '}
                <Link to={`/monitors/${m._id}`}><strong>{m.name}</strong></Link>
                <div className="muted">{m.url} · every {m.intervalMinutes} min</div>
              </div>
              <div>
                <button onClick={() => toggle(m)}>{m.isActive ? 'Pause' : 'Resume'}</button>{' '}
                <button className="danger" onClick={() => remove(m)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}