import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ExternalLink, Minus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CONTRACT_ADDRESSES, NETWORK } from '../utils/constants';
import WalletSelector from '../components/Auth/WalletSelector';
import TextSizeControl from '../components/Common/TextSizeControl';
import IntegrityDemo from '../components/Landing/IntegrityDemo';
import useEscapeKey from '../hooks/useEscapeKey';
import dialogRef from '../utils/dialogRef';
import useScrollProgress from '../hooks/useScrollProgress';
import './Landing.css';

const REPO_URL = 'https://github.com/bhasitgupta/SecureChain';

const STEPS = [
  { title: 'Upload the file', text: 'The document goes to file storage. Its contents are never written to the blockchain.' },
  { title: 'Take its fingerprint', text: 'SHA-256 reduces the file to 64 characters. Change one byte and the fingerprint is completely different.' },
  { title: 'Combine the fingerprints', text: 'Fingerprints are paired and hashed into a Merkle tree until a single root stands for the whole batch.' },
  { title: 'Seal the root', text: 'The root is written to the document registry contract. The contract rejects a second write to the same batch.' },
];

// Mirrors the role checks in contracts/src
const ROLES = ['Admin', 'Manager', 'Auditor', 'User'];
const PERMISSIONS = [
  { action: 'Assign and revoke roles', allowed: ['Admin'] },
  { action: 'Mint, allocate and retire assets', allowed: ['Admin'] },
  { action: 'Seal document batches', allowed: ['Admin'] },
  { action: 'Authorise any asset transfer', allowed: ['Admin', 'Manager'] },
  { action: 'Review the audit trail', allowed: ['Admin', 'Manager', 'Auditor'] },
];

const CONTRACTS = [
  { key: 'IdentityAndAccessManager', title: 'Identity and access', text: 'Holds registered identities and the role of each wallet.' },
  { key: 'DocumentAnchorRegistry', title: 'Document registry', text: 'Stores sealed Merkle roots with their block and time.' },
  { key: 'EnterpriseAssetNFT', title: 'Asset register', text: 'Records each asset as an ERC-721 token with its owner.' },
  { key: 'RecoveryManager', title: 'Account recovery', text: 'Moves a lost account to a new owner after a waiting period.' },
];

export default function Landing() {
  const { isConnected } = useAuth();
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const stepsRef = useScrollProgress();

  const closeModal = () => setModalOpen(false);

  useEscapeKey(modalOpen, closeModal);

  const handleCtaClick = () => {
    if (isConnected) {
      navigate('/dashboard');
      return;
    }
    setModalOpen(true);
  };

  const ctaLabel = isConnected ? 'Open dashboard' : 'Connect wallet';
  const explorer = NETWORK.blockExplorer.replace(/\/$/, '');

  return (
    <div className="lp">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <div className="lp-strip">
        <div className="lp-wrap lp-strip-inner">
          <span>Running on {NETWORK.name}</span>
          <TextSizeControl inverse />
        </div>
      </div>

      <header className="lp-header">
        <div className="lp-wrap lp-header-inner">
          <a href="/" aria-label="SecureChain home"><img src="/logo-full.png" alt="SecureChain" className="lp-logo" /></a>
          <nav className="lp-nav" aria-label="Page sections">
            <a href="#how-it-works">How it works</a>
            <a href="#roles">Roles</a>
            <a href="#contracts">Contracts</a>
          </nav>
          <button type="button" className="btn btn-primary" onClick={handleCtaClick}>{ctaLabel}</button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="lp-hero">
          <div className="lp-wrap lp-hero-inner">
            <div className="lp-hero-copy">
              <h1>Know when a record has been changed.</h1>
              <p>
                SecureChain registers identities, assets and documents, then seals their
                fingerprints on a public blockchain so later edits can be detected.
              </p>
              <div className="lp-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleCtaClick}>{ctaLabel}</button>
                <a className="btn btn-secondary btn-lg" href="#how-it-works">See how it works</a>
              </div>
            </div>
            <IntegrityDemo />
          </div>
        </section>

        <section className="lp-section" id="how-it-works">
          <div className="lp-wrap lp-split">
            <div className="lp-split-head">
              <h2>From file to sealed proof</h2>
              <p>The four steps that seal a document version.</p>
            </div>
            <ol className="lp-steps" ref={stepsRef}>
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="lp-step-num" aria-hidden="true">{i + 1}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-section lp-section-tint" id="roles">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <h2>Each role can do only its own job</h2>
              <p>The smart contracts check the caller's role before they accept a change.</p>
            </div>
            <div className="table-container" tabIndex={0} role="region" aria-label="Permissions by role">
              <table className="table lp-roles">
                <thead>
                  <tr>
                    <th scope="col">Action</th>
                    {ROLES.map(r => <th scope="col" key={r}>{r}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSIONS.map(p => (
                    <tr key={p.action}>
                      <th scope="row">{p.action}</th>
                      {ROLES.map(r => (
                        <td key={r}>
                          {p.allowed.includes(r)
                            ? <Check size={20} className="lp-yes" role="img" aria-label="Allowed" />
                            : <Minus size={20} className="lp-no" role="img" aria-label="Not allowed" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="lp-section" id="contracts">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <h2>Check the contracts yourself</h2>
              <p>All four are deployed on {NETWORK.name}. Open any address to read its transactions.</p>
            </div>
            <ul className="lp-contracts">
              {CONTRACTS.map(c => (
                <li key={c.key}>
                  <div>
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                  </div>
                  <a href={`${explorer}/address/${CONTRACT_ADDRESSES[c.key]}`} target="_blank" rel="noreferrer">
                    <code>{CONTRACT_ADDRESSES[c.key]}</code>
                    <ExternalLink size={16} aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-inner">
          <p>
            SecureChain is an independent open source project. It runs on a test network and is
            not operated or endorsed by any government body.
          </p>
          <nav aria-label="Project">
            <a href={REPO_URL} target="_blank" rel="noreferrer">Source code</a>
            <a href={`${REPO_URL}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">Report a vulnerability</a>
            <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">MIT License</a>
          </nav>
        </div>
      </footer>

      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal-content lp-dialog animate-fade-scale"
            role="dialog"
            aria-modal="true"
            aria-labelledby="connect-title"
            tabIndex={-1}
            ref={dialogRef}
            onClick={e => e.stopPropagation()}
          >
            <div className="lp-dialog-head">
              <h2 id="connect-title">Connect wallet</h2>
              <button type="button" className="btn-icon btn-ghost" onClick={closeModal} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <WalletSelector onSuccess={() => { setModalOpen(false); navigate('/dashboard'); }} />
          </div>
        </div>
      )}
    </div>
  );
}
