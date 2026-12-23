import { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, Check, Minus, Wallet } from 'lucide-react';
import AssetArt from '../Common/AssetArt';
import './Capabilities.css';

const PERMISSIONS = ['Mint assets', 'Allocate assets', 'Transfer assets', 'Anchor documents', 'Read the audit trail'];
// Mirrors the role permissions set in IdentityAndAccessManager.sol
const ROLES = [
  { name: 'Admin', can: [1, 1, 1, 1, 1] },
  { name: 'Manager', can: [0, 0, 1, 0, 1] },
  { name: 'Auditor', can: [0, 0, 0, 0, 1] },
  { name: 'User', can: [0, 0, 0, 0, 0] },
];

function IdentityVisual() {
  const calm = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 150, damping: 18 };
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-16, 16]), spring);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [12, -12]), spring);
  const shineX = useTransform(px, [-0.5, 0.5], ['20%', '80%']);
  const shineY = useTransform(py, [-0.5, 0.5], ['10%', '90%']);
  const shine = useTransform([shineX, shineY], ([x, y]) => `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.22), transparent 55%)`);

  const move = e => {
    if (calm) return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width - 0.5);
    py.set((e.clientY - box.top) / box.height - 0.5);
  };

  return (
    <div className="cap-id" onPointerMove={move} onPointerLeave={() => { px.set(0); py.set(0); }}>
      <motion.div className="cap-id-card" style={{ rotateX, rotateY }}>
        <div className="cap-id-top">
          <img src="/logo-icon.png" alt="" />
          <span className="cap-id-status"><Check size={14} strokeWidth={3} /> Active</span>
        </div>
        <div className="cap-id-chip" />
        <div className="cap-id-name">Registered identity</div>
        <div className="cap-id-did">did:pkh:eip155:80002</div>
        <motion.div className="cap-id-shine" style={{ background: shine }} />
      </motion.div>
    </div>
  );
}

function AccessVisual() {
  const [active, setActive] = useState(1);
  return (
    <div className="cap-access">
      <div className="cap-roles" role="group" aria-label="Choose a role to see what it can do">
        {ROLES.map((role, i) => (
          <button key={role.name} type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
            {i === active && <motion.span layoutId="role-pill" className="cap-role-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span>{role.name}</span>
          </button>
        ))}
      </div>
      <ul className="cap-perms">
        {PERMISSIONS.map((permission, i) => {
          const allowed = Boolean(ROLES[active].can[i]);
          return (
            <li key={permission} className={allowed ? 'is-on' : ''} style={{ transitionDelay: `${i * 35}ms` }}>
              <span>{permission}</span>
              <span className="cap-perm-mark">
                {allowed ? <Check size={15} strokeWidth={3} aria-label="Allowed" /> : <Minus size={15} strokeWidth={3} aria-label="Not allowed" />}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AssetVisual() {
  const [moved, setMoved] = useState(false);
  return (
    <div className="cap-assets">
      <div className="cap-lane">
        {['Department A', 'Department B'].map((owner, i) => (
          <div key={owner} className="cap-slot">
            <div className="cap-slot-well">
              {moved === Boolean(i) && (
                <motion.div layoutId="asset-token" className="cap-token" transition={{ type: 'spring', stiffness: 150, damping: 20 }}>
                  <AssetArt seed="securechain-token" />
                  <strong>Asset #1</strong>
                </motion.div>
              )}
            </div>
            <span className="cap-owner"><Wallet size={15} /> {owner}</span>
          </div>
        ))}
      </div>
      <button type="button" className="cap-transfer" onClick={() => setMoved(m => !m)}>
        {moved ? 'Send it back' : 'Transfer the asset'}
        <ArrowRight size={16} style={{ transform: moved ? 'rotate(180deg)' : 'none' }} />
      </button>
    </div>
  );
}

const CARDS = [
  {
    tone: 'white',
    title: 'Secure identity',
    text: 'Every person and organisation is registered on-chain under a W3C decentralised identifier. An administrator can suspend or revoke an identity at any time.',
    Visual: IdentityVisual,
  },
  {
    tone: 'mint',
    title: 'Controlled access',
    text: 'The smart contract decides who can do what, not the website. Pick a role to see the permissions it carries.',
    Visual: AccessVisual,
  },
  {
    tone: 'slate',
    title: 'Verifiable asset ownership',
    text: 'Each asset is a unique token with one clear owner. Every transfer is recorded, so the full ownership history can always be checked.',
    Visual: AssetVisual,
  },
];

function StackCard({ card, index, total, progress }) {
  const { Visual } = card;
  const scale = useTransform(progress, [index / total, 1], [1, 1 - (total - 1 - index) * 0.045]);
  return (
    <div className="cap-slide" style={{ '--i': index }}>
      <motion.article className={`cap-card cap-card-${card.tone}`} style={{ scale }}>
        <div className="cap-copy">
          <h3>{card.title}</h3>
          <p>{card.text}</p>
        </div>
        <div className="cap-visual"><Visual /></div>
      </motion.article>
    </div>
  );
}

export default function Capabilities() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  return (
    <section className="cap" id="platform" ref={ref}>
      {CARDS.map((card, i) => (
        <StackCard key={card.title} card={card} index={i} total={CARDS.length} progress={scrollYProgress} />
      ))}
    </section>
  );
}
