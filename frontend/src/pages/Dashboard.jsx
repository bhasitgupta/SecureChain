import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DOC_STATES, NETWORK } from '../utils/constants';
import { formatDate, truncateAddress, truncateHash } from '../utils/formatters';
import { fetchDashboardStats, fetchAuditEvents, fetchDocuments } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ExternalLink, ScrollText } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import './Dashboard.css';

const EMPTY_STATS = {
  identities: 0, assets: 0, documents: 0, verifiedDocs: 0, merkleRoots: 0, anchors: 0, pendingProofs: 0,
};

const STATE_LABELS = {
  UPLOADING: 'Uploading',
  DURABLY_STORED: 'Stored',
  HASHED: 'Hashed',
  OCR_PROCESSING: 'Text extraction',
  PROOF_READY: 'Proof ready',
  MERKLE_BATCHED: 'Batched',
  ANCHOR_PENDING: 'Anchor pending',
  ANCHORED: 'Anchored',
  VERIFIABLE: 'Verifiable',
};

const isTxHash = (hash) => typeof hash === 'string' && /^0x[0-9a-fA-F]{64}$/.test(hash);
const shorten = (value) => (typeof value === 'string' && /^0x[0-9a-fA-F]{40}$/.test(value) ? truncateAddress(value) : value);

export default function Dashboard() {
  const { role } = useAuth();
  const [statsData, setStatsData] = useState(EMPTY_STATS);
  const [recentEvents, setRecentEvents] = useState([]);
  const [docList, setDocList] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const stats = await fetchDashboardStats();
        if (stats) {
          setStatsData({
            identities: stats.identitiesCount || 0,
            assets: stats.assetsCount || 0,
            documents: stats.documentsCount || 0,
            verifiedDocs: stats.verifiableVersionsCount || 0,
            merkleRoots: stats.batchesCount || 0,
            anchors: stats.anchoredBatchesCount || 0,
            pendingProofs: Math.max(0, (stats.versionsCount || 0) - (stats.verifiableVersionsCount || 0)),
          });
        }
      } catch { /* keep zeros when stats are unavailable */ }

      try {
        const events = await fetchAuditEvents({ limit: 5 });
        if (events && events.length > 0) setRecentEvents(events);
      } catch { /* keep the empty state */ }

      try {
        const docs = await fetchDocuments();
        if (docs && docs.length > 0) setDocList(docs);
      } catch { /* keep the empty state */ }
    }
    loadData();
  }, []);

  const stats = [
    { label: 'Registered identities', value: statsData.identities },
    { label: 'Digital assets', value: statsData.assets },
    { label: 'Documents', value: statsData.documents },
    { label: 'Verifiable versions', value: statsData.verifiedDocs },
  ];

  const anchors = [
    { label: 'Merkle roots', value: statsData.merkleRoots },
    { label: 'Anchored batches', value: statsData.anchors },
    { label: 'Pending proofs', value: statsData.pendingProofs },
  ];

  const recentTransactions = recentEvents.filter(e => isTxHash(e.tx_hash)).slice(0, 3);
  const explorer = NETWORK.blockExplorer.replace(/\/$/, '');
  const canSeeAudit = role && role !== 'USER';

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Identities, assets and document proofs at a glance</p>
      </div>

      <dl className="stat-strip">
        {stats.map(s => (
          <div key={s.label} className="stat">
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="dashboard-split">
        <section className="card">
          <h2 className="card-title">Document pipeline</h2>
          <ol className="pipeline">
            {DOC_STATES.map(state => {
              const count = docList.filter(d => (d.status || d.state) === state).length;
              return (
                <li key={state} className={count > 0 ? 'pipeline-active' : ''}>
                  <span className="pipeline-count">{count}</span>
                  <span className="pipeline-label">{STATE_LABELS[state] || state}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card">
          <h2 className="card-title">Blockchain anchors</h2>
          <dl className="anchor-stats">
            {anchors.map(a => (
              <div key={a.label}>
                <dt>{a.label}</dt>
                <dd>{a.value}</dd>
              </div>
            ))}
          </dl>
          {recentTransactions.length > 0 && (
            <>
              <h3 className="anchor-subtitle">Latest transactions</h3>
              <ul className="anchor-list">
                {recentTransactions.map((e, i) => (
                  <li key={e.id || i}>
                    <a href={`${explorer}/tx/${e.tx_hash}`} target="_blank" rel="noreferrer" className="font-mono text-action">
                      {truncateHash(e.tx_hash)} <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <span className="text-secondary">{e.block_number ? `Block ${e.block_number}` : 'Block not recorded'}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section>
        <div className="dashboard-section-head">
          <h2 className="card-title">Recent activity</h2>
          {canSeeAudit && <Link className="btn btn-secondary btn-sm" to="/audit">View audit trail</Link>}
        </div>
        {recentEvents.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={ScrollText}
              message="No activity recorded"
              description="Registrations, role changes and anchored documents will be listed here."
            />
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Actor</th>
                  <th>Target</th>
                  <th>Block</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.slice(0, 5).map((e, idx) => {
                  const name = e.event || e.event_name || 'Event';
                  return (
                    <tr key={e.id || idx}>
                      <td><span className={`badge badge-${getEventColor(name)}`}>{name.replace(/([a-z])([A-Z])/g, '$1 $2')}</span></td>
                      <td className="font-mono text-sm">{shorten(e.actor || (e.decoded && e.decoded.account)) || 'System'}</td>
                      <td className="text-sm">{shorten(e.target || (e.decoded && e.decoded.target) || e.contract_addr) || '-'}</td>
                      <td className="font-mono text-sm">{e.block || e.block_number || '-'}</td>
                      <td className="text-sm text-secondary">{formatDate(e.timestamp || e.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function getEventColor(event) {
  if (event.includes('Mint') || event.includes('Register')) return 'success';
  if (event.includes('Suspend') || event.includes('Revok')) return 'error';
  return 'info';
}
