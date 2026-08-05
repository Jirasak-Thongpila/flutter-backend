'use client';

import React, { useEffect, useState } from 'react';

interface AuditLog {
  id: string;
  user_id: string | null;
  user_email: string | null;
  fname: string | null;
  lname: string | null;
  action: string;
  details: any;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export default function LogsDashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [inputKey, setInputKey] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterAction, setFilterAction] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    setMounted(true);
    const savedKey = sessionStorage.getItem('admin_logs_key');
    if (savedKey) {
      setAdminKey(savedKey);
      verifyAndFetchLogs(savedKey, '');
    }
  }, []);

  const verifyAndFetchLogs = async (keyToUse: string, actionFilter: string) => {
    setLoading(true);
    setAuthError('');
    try {
      const url = actionFilter ? `/api/logs?action=${encodeURIComponent(actionFilter)}` : '/api/logs';
      const res = await fetch(url, {
        headers: {
          'x-admin-key': keyToUse,
        },
      });

      if (res.status === 401) {
        setIsAuthenticated(false);
        setAuthError('Incorrect Admin Passcode. Access Denied.');
        sessionStorage.removeItem('admin_logs_key');
        return;
      }

      const data = await res.json();
      if (res.ok && data.logs) {
        setIsAuthenticated(true);
        setAdminKey(keyToUse);
        sessionStorage.setItem('admin_logs_key', keyToUse);
        setLogs(data.logs);
      } else {
        setAuthError(data.error || 'Failed to fetch audit logs.');
      }
    } catch (error) {
      console.error('Failed to load logs:', error);
      setAuthError('Connection error to log server.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputKey.trim()) return;
    verifyAndFetchLogs(inputKey.trim(), filterAction);
  };

  const handleAdminLogout = () => {
    setIsAuthenticated(false);
    setAdminKey('');
    setInputKey('');
    sessionStorage.removeItem('admin_logs_key');
  };

  useEffect(() => {
    if (mounted && isAuthenticated && adminKey) {
      verifyAndFetchLogs(adminKey, filterAction);
    }
  }, [filterAction]);

  const getBadgeClass = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes('LOGIN') || act.includes('REGISTER')) return 'badge-auth';
    if (act.includes('CREATE')) return 'badge-create';
    if (act.includes('UPDATE')) return 'badge-update';
    if (act.includes('DELETE')) return 'badge-delete';
    if (act.includes('ERROR')) return 'badge-error';
    return 'badge-default';
  };

  if (!mounted) {
    return (
      <div style={styles.container}>
        <style>{cssStyles}</style>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>📜 Audit & System Logs</h1>
            <p style={styles.subtitle}>Admin Access Verification</p>
          </div>
        </header>
        <div style={styles.card}>
          <div style={styles.emptyState}>Loading admin dashboard...</div>
        </div>
      </div>
    );
  }

  // Admin Passcode Lock Screen
  if (!isAuthenticated) {
    return (
      <div style={styles.authContainer}>
        <style>{cssStyles}</style>
        <div style={styles.authCard}>
          <div style={styles.lockIcon}>🔒</div>
          <h2 style={styles.authTitle}>Admin Access Required</h2>
          <p style={styles.authSubtitle}>Please enter the Admin Passcode to view System Audit Logs.</p>

          <form onSubmit={handleAdminLogin}>
            <input
              type="password"
              placeholder="Enter Admin Passcode..."
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              style={styles.authInput}
              autoFocus
            />

            {authError && <div style={styles.errorMessage}>{authError}</div>}

            <button type="submit" style={styles.authButton} disabled={loading}>
              {loading ? 'Verifying...' : 'Unlock Logs Dashboard 🔓'}
            </button>
          </form>
          <div style={styles.passcodeHint}>
            Default key in development: <code>admin1234</code> (set <code>ADMIN_KEY</code> in .env)
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Admin Dashboard
  return (
    <div style={styles.container}>
      <style>{cssStyles}</style>

      {/* Header */}
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>📜 Audit & System Logs</h1>
          <p style={styles.subtitle}>Real-time API activity, user events, and security logs dashboard</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => verifyAndFetchLogs(adminKey, filterAction)} style={styles.refreshBtn} disabled={loading}>
            {loading ? 'Refreshing...' : '🔄 Refresh Logs'}
          </button>
          <button onClick={handleAdminLogout} style={styles.logoutBtn}>
            🔒 Lock Admin
          </button>
        </div>
      </header>

      {/* Filter Toolbar */}
      <div style={styles.toolbar}>
        <div style={styles.searchBox}>
          <input
            type="text"
            placeholder="Filter by action (e.g. USER_LOGIN, CREATE_TRANSACTION)..."
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            style={styles.input}
          />
        </div>
        <div style={styles.stats}>
          <span>Total Recorded Events: <strong>{logs.length}</strong></span>
        </div>
      </div>

      {/* Logs Table */}
      <div style={styles.card}>
        {loading && logs.length === 0 ? (
          <div style={styles.emptyState}>Loading event logs...</div>
        ) : logs.length === 0 ? (
          <div style={styles.emptyState}>
            No logs found for this filter. Run <code>schema.sql</code> on Neon DB if table <code>audit_logs</code> is not created yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Timestamp</th>
                  <th style={styles.th}>Action</th>
                  <th style={styles.th}>User</th>
                  <th style={styles.th}>IP Address</th>
                  <th style={styles.th}>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={styles.tr}>
                    <td style={styles.tdTime} suppressHydrationWarning>
                      {new Date(log.created_at).toLocaleString('th-TH')}
                    </td>
                    <td style={styles.td}>
                      <span className={`badge ${getBadgeClass(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {log.user_email ? (
                        <div>
                          <strong>{log.user_email}</strong>
                          <br />
                          <small style={{ color: '#8b949e' }}>
                            {log.fname} {log.lname}
                          </small>
                        </div>
                      ) : (
                        <span style={{ color: '#6e7681' }}>Guest / Anonymous</span>
                      )}
                    </td>
                    <td style={styles.tdCode}>{log.ip_address || '-'}</td>
                    <td style={styles.td}>
                      {log.details ? (
                        <button onClick={() => setSelectedLog(log)} style={styles.viewBtn}>
                          View Data 🔍
                        </button>
                      ) : (
                        <span style={{ color: '#484f58' }}>None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedLog && (
        <div style={styles.modalBackdrop} onClick={() => setSelectedLog(null)}>
          <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>Log Details [{selectedLog.action}]</h3>
              <button onClick={() => setSelectedLog(null)} style={styles.closeBtn}>✕</button>
            </div>
            <pre style={styles.jsonPre}>
              {JSON.stringify(selectedLog.details, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  authContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#0d1117',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#c9d1d9',
    padding: '20px',
  },
  authCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '12px',
    padding: '36px',
    maxWidth: '400px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
  },
  lockIcon: {
    fontSize: '44px',
    marginBottom: '12px',
  },
  authTitle: {
    margin: '0 0 8px 0',
    color: '#f0f6fc',
    fontSize: '22px',
    fontWeight: 700,
  },
  authSubtitle: {
    margin: '0 0 24px 0',
    color: '#8b949e',
    fontSize: '14px',
    lineHeight: 1.4,
  },
  authInput: {
    width: '100%',
    padding: '12px 14px',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#f0f6fc',
    fontSize: '15px',
    boxSizing: 'border-box',
    marginBottom: '16px',
    outline: 'none',
  },
  authButton: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#238636',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '15px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  errorMessage: {
    color: '#f85149',
    backgroundColor: 'rgba(248,81,73,0.1)',
    border: '1px solid rgba(248,81,73,0.3)',
    borderRadius: '6px',
    padding: '10px',
    fontSize: '13px',
    marginBottom: '16px',
  },
  passcodeHint: {
    marginTop: '20px',
    fontSize: '12px',
    color: '#6e7681',
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '32px 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#c9d1d9',
    backgroundColor: '#0d1117',
    minHeight: '100vh',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    borderBottom: '1px solid #30363d',
    paddingBottom: '16px',
  },
  title: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#f0f6fc',
    margin: 0,
  },
  subtitle: {
    color: '#8b949e',
    margin: '4px 0 0 0',
    fontSize: '14px',
  },
  refreshBtn: {
    backgroundColor: '#238636',
    color: '#ffffff',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '13px',
  },
  logoutBtn: {
    backgroundColor: '#21262d',
    color: '#f85149',
    border: '1px solid #30363d',
    padding: '10px 16px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '13px',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    gap: '16px',
  },
  searchBox: {
    flex: 1,
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#f0f6fc',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  stats: {
    fontSize: '14px',
    color: '#8b949e',
  },
  card: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    overflow: 'hidden',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    fontSize: '14px',
  },
  th: {
    backgroundColor: '#21262d',
    color: '#8b949e',
    padding: '12px 16px',
    fontWeight: 600,
    borderBottom: '1px solid #30363d',
  },
  tr: {
    borderBottom: '1px solid #21262d',
  },
  td: {
    padding: '12px 16px',
  },
  tdTime: {
    padding: '12px 16px',
    fontSize: '13px',
    color: '#8b949e',
    whiteSpace: 'nowrap',
  },
  tdCode: {
    padding: '12px 16px',
    fontFamily: 'monospace',
    fontSize: '13px',
    color: '#79c0ff',
  },
  viewBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    color: '#58a6ff',
    padding: '4px 10px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  emptyState: {
    padding: '48px',
    textAlign: 'center',
    color: '#8b949e',
    fontSize: '15px',
  },
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    width: '90%',
    maxWidth: '600px',
    padding: '20px',
    color: '#f0f6fc',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#8b949e',
    fontSize: '18px',
    cursor: 'pointer',
  },
  jsonPre: {
    backgroundColor: '#0d1117',
    padding: '16px',
    borderRadius: '6px',
    color: '#7ee787',
    fontFamily: 'monospace',
    fontSize: '13px',
    maxHeight: '350px',
    overflowY: 'auto',
  },
};

const cssStyles = `
  .badge {
    display: inline-block;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.5px;
  }
  .badge-auth { background-color: rgba(56, 139, 253, 0.15); color: #58a6ff; border: 1px solid rgba(56, 139, 253, 0.4); }
  .badge-create { background-color: rgba(46, 160, 67, 0.15); color: #3fb950; border: 1px solid rgba(46, 160, 67, 0.4); }
  .badge-update { background-color: rgba(210, 153, 34, 0.15); color: #d29922; border: 1px solid rgba(210, 153, 34, 0.4); }
  .badge-delete { background-color: rgba(248, 81, 73, 0.15); color: #f85149; border: 1px solid rgba(248, 81, 73, 0.4); }
  .badge-error { background-color: rgba(218, 54, 51, 0.2); color: #ff7b72; border: 1px solid rgba(218, 54, 51, 0.5); }
  .badge-default { background-color: rgba(110, 118, 129, 0.15); color: #8b949e; border: 1px solid rgba(110, 118, 129, 0.4); }
`;
