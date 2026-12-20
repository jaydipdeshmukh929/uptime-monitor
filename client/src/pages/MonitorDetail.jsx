import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errorMessage } from '../api/client';

export default function MonitorDetail() {
  const { id } = useParams();
  const [monitor, setMonitor] = useState(null);
  const [stats, setStats] = useState(null);
  const [checks, setChecks] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [m, s, c] = await Promise.all([
          api.get(`/monitors/${id}`),
          api.get(`/monitors/${id}/stats`),
          api.get(`/monitors/${id}/checks`, { params: { limit: 60 } }),
        ]);
        setMonitor(m.data.monitor);
        setStats(s.data);
        setChecks(c.data.checks.map((x) => ({ ...x, time: new Date(x.checkedAt).toLocaleTimeString() })));
      } catch (err) {
        setError(errorMessage(err));
      }
    };
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [id]);

  if (error) return <div className="container"><p className="error">{error}</p><Link to="/">Back</Link></div>;
  if (!monitor || !stats) return <div className="container"><p>Loading...</p></div>;

  return (
    <div className="container">
      <Link to="/">← Back</Link>
      <h2>{monitor.name} <span className={`badge ${monitor.currentStatus}`}>{monitor.currentStatus}</span></h2>
      <p className="muted">{monitor.url}</p>

      <div className="row stats">
        <div className="card"><div className="muted">Uptime (24h)</div><strong>{stats.uptimePercent ?? '–'}%</strong></div>
        <div className="card"><div className="muted">Avg response</div><strong>{stats.avgResponseMs ?? '–'} ms</strong></div>
        <div className="card"><div className="muted">Checks (24h)</div><strong>{stats.totalChecks}</strong></div>
      </div>

      <div className="card" style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={checks}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis unit=" ms" />
            <Tooltip />
            <Line type="monotone" dataKey="responseTimeMs" stroke="#2563eb" dot={false} connectNulls={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h3>Recent incidents</h3>
      {stats.incidents.length === 0 ? <p>No incidents 🎉</p> : (
        <table className="card">
          <thead><tr><th>Started</th><th>Resolved</th><th>Duration</th><th>Reason</th></tr></thead>
          <tbody>
            {stats.incidents.map((i) => (
              <tr key={i._id}>
                <td>{new Date(i.startedAt).toLocaleString()}</td>
                <td>{i.resolvedAt ? new Date(i.resolvedAt).toLocaleString() : <em>ongoing</em>}</td>
                <td>{i.durationMs ? `${Math.round(i.durationMs / 1000)} s` : '–'}</td>
                <td>{i.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}