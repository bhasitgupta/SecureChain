import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import './ProofStory.css';

const STEPS = [
  { title: 'Upload the record', text: 'The original file goes into secure storage and stays exactly as it was submitted.' },
  { title: 'Take its fingerprint', text: 'SHA-256 turns the exact bytes into one unique code. Change a single character and the code changes completely.' },
  { title: 'Combine the batch', text: 'Fingerprints are paired and hashed again until a single root stands for every record in the batch.' },
  { title: 'Anchor it on Polygon', text: 'Only the root is written to the blockchain. Anyone can check a file against it later, and the file itself stays private.' },
];

// Real SHA-256 values of four sample strings and their Merkle parents.
const HASH = 'fe6f1a516b802993c669c205f4086f40a957d9eba64678ec8a8846c074c45e0b';
const LEAVES = [
  { x: 110, label: 'fe6f1a51' },
  { x: 250, label: '7b0298da' },
  { x: 390, label: 'a23f77ed' },
  { x: 530, label: '1e36572b' },
];
const PARENTS = [
  { x: 180, label: '3cf3a25a' },
  { x: 460, label: 'b6155101' },
];
const ROOT = 'ba7cb61e';
const LEAF_Y = 440;
const PARENT_Y = 290;
const ROOT_Y = 140;
const ROWS = HASH.match(/.{1,8}/g);

function curve(x1, y1, x2, y2) {
  const mid = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
}

function HashRow({ progress, index, value }) {
  const at = 0.222 + index * 0.0125;
  const text = useTransform(progress, [at, at + 0.012], [0, 1]);
  const line = useTransform(progress, [at, at + 0.012], [1, 0]);
  const y = 208 + index * 22;
  return (
    <>
      <motion.rect style={{ opacity: line }} x="246" y={y - 8} width={index % 3 === 2 ? 92 : 148} height="7" rx="3.5" fill="#CBD5E1" />
      <motion.text style={{ opacity: text }} x="246" y={y} className="story-hash">{value}</motion.text>
    </>
  );
}

function Node({ progress, at, x, y, label, tone = 'pale' }) {
  const opacity = useTransform(progress, [at, at + 0.03], [0, 1]);
  const scale = useTransform(progress, [at, at + 0.045], [0.6, 1]);
  return (
    <motion.g style={{ opacity, scale }}>
      <rect className={`story-node story-node-${tone}`} x={x - 56} y={y - 23} width="112" height="46" rx="12" />
      <text className={`story-label story-label-${tone}`} x={x} y={y + 5} textAnchor="middle">{label}</text>
    </motion.g>
  );
}

function Branch({ progress, from, to, d, hot }) {
  const pathLength = useTransform(progress, [from, to], [0, 1]);
  const opacity = useTransform(progress, [from, from + 0.005], [0, 1]);
  return <motion.path style={{ pathLength, opacity }} d={d} fill="none" stroke={hot ? '#FF0000' : '#64748B'} strokeWidth={hot ? 3 : 2} strokeLinecap="round" />;
}

function Block({ progress, x, from, label }) {
  const shift = useTransform(progress, [0.78, 0.88], [from, 0]);
  const opacity = useTransform(progress, [0.78, 0.85], [0, 1]);
  return (
    <motion.g style={{ x: shift, opacity }}>
      <rect className="story-block" x={x - 74} y="206" width="148" height="148" rx="24" />
      <text className="story-label story-label-slate" x={x} y="286" textAnchor="middle">{label}</text>
    </motion.g>
  );
}

function Stage({ progress }) {
  const docY = useTransform(progress, [0, 0.12], [90, 0]);
  const docOpacity = useTransform(progress, [0, 0.07, 0.43, 0.47], [0.35, 1, 1, 0]);
  const toLeafX = useTransform(progress, [0.38, 0.47], [0, LEAVES[0].x - 320]);
  const toLeafY = useTransform(progress, [0.38, 0.47], [0, LEAF_Y - 280]);
  const docScale = useTransform(progress, [0.38, 0.47], [1.25, 0.3]);
  const docShift = useTransform([docY, toLeafY], ([a, b]) => a + b);

  const scanY = useTransform(progress, [0.18, 0.35], [95, 470]);
  const scanOpacity = useTransform(progress, [0.17, 0.19, 0.34, 0.36], [0, 1, 1, 0]);

  const treeOpacity = useTransform(progress, [0.74, 0.8], [1, 0]);
  const treeY = useTransform(progress, [0.74, 0.82], [0, 70]);
  const rootY = useTransform(progress, [0.74, 0.84], [0, 280 - ROOT_Y]);
  const rootOpacity = useTransform(progress, [0.64, 0.67], [0, 1]);
  const rootPop = useTransform(progress, [0.64, 0.68, 0.74, 0.84], [0.6, 1, 1, 1]);
  const blockSize = useTransform(progress, [0.74, 0.84], [0, 1]);
  const width = useTransform(blockSize, [0, 1], [132, 156]);
  const height = useTransform(blockSize, [0, 1], [52, 156]);
  const boxX = useTransform(width, w => 320 - w / 2);
  const boxY = useTransform(height, h => ROOT_Y - h / 2);
  const radius = useTransform(blockSize, [0, 1], [14, 26]);

  const links = useTransform(progress, [0.86, 0.92], [0, 1]);
  const check = useTransform(progress, [0.9, 0.96], [0, 1]);
  const doneOpacity = useTransform(progress, [0.89, 0.93], [0, 1]);
  const doneY = useTransform(progress, [0.89, 0.95], [16, 0]);

  return (
    <svg className="story-svg" viewBox="0 0 640 560" role="img" aria-label="A document is hashed, combined into a Merkle tree and anchored in a block on Polygon">
      <motion.g style={{ opacity: treeOpacity, y: treeY }}>
        {LEAVES.map((leaf, i) => (
          <Branch key={leaf.x} progress={progress} from={0.5} to={0.56} hot={i === 0}
            d={curve(leaf.x, LEAF_Y - 23, PARENTS[i < 2 ? 0 : 1].x, PARENT_Y + 23)} />
        ))}
        {PARENTS.map((parent, i) => (
          <Branch key={parent.x} progress={progress} from={0.58} to={0.64} hot={i === 0}
            d={curve(parent.x, PARENT_Y - 23, 320, ROOT_Y + 26)} />
        ))}
        {LEAVES.map((leaf, i) => (
          <Node key={leaf.label} progress={progress} at={i === 0 ? 0.43 : 0.45 + i * 0.012} x={leaf.x} y={LEAF_Y} label={leaf.label} tone={i === 0 ? 'hot' : 'pale'} />
        ))}
        {PARENTS.map((parent, i) => (
          <Node key={parent.label} progress={progress} at={0.55} x={parent.x} y={PARENT_Y} label={parent.label} tone={i === 0 ? 'hot' : 'pale'} />
        ))}
      </motion.g>

      <Block progress={progress} x={106} from={-120} label="Previous" />
      <Block progress={progress} x={534} from={120} label="Next" />
      <motion.path style={{ pathLength: links, opacity: links }} d="M242 280 H180" stroke="#FF0000" strokeWidth="4" strokeLinecap="round" />
      <motion.path style={{ pathLength: links, opacity: links }} d="M398 280 H460" stroke="#FF0000" strokeWidth="4" strokeLinecap="round" />

      <motion.g style={{ y: rootY, opacity: rootOpacity, scale: rootPop }}>
        <motion.rect x={boxX} y={boxY} width={width} height={height} rx={radius} fill="#FF0000" />
        <text className="story-label story-label-root" x="320" y={ROOT_Y + 6} textAnchor="middle">{ROOT}</text>
      </motion.g>

      <motion.g style={{ opacity: doneOpacity, y: doneY }}>
        <circle cx="222" cy="440" r="15" fill="#10B981" />
        <motion.path style={{ pathLength: check }} d="M215 440 l5 5 l9 -10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <text className="story-done" x="248" y="446">Anchored on Polygon</text>
      </motion.g>

      <motion.g style={{ x: toLeafX, y: docShift, scale: docScale, opacity: docOpacity }}>
        <rect x="216" y="130" width="208" height="304" rx="18" fill="#FFFFFF" />
        <rect x="246" y="158" width="86" height="11" rx="5.5" fill="#0F172A" />
        <circle cx="386" cy="164" r="11" fill="#FF0000" />
        {ROWS.map((row, i) => <HashRow key={row} progress={progress} index={i} value={row} />)}
        <rect x="246" y="396" width="60" height="9" rx="4.5" fill="#E2E8F0" />
      </motion.g>
      <motion.g style={{ y: scanY, opacity: scanOpacity }}>
        <rect x="156" y="-34" width="328" height="34" fill="url(#scan)" />
        <rect x="156" y="-1.5" width="328" height="3" rx="1.5" fill="#FF0000" />
      </motion.g>
      <defs>
        <linearGradient id="scan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF0000" stopOpacity="0" />
          <stop offset="1" stopColor="#FF0000" stopOpacity="0.22" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const STOPS = [0.13, 0.4, 0.7, 1];

export default function ProofStory() {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 160, damping: 34, restDelta: 0.0005 });
  const progress = calm ? scrollYProgress : smooth;

  useMotionValueEvent(scrollYProgress, 'change', p => {
    setActive(p < 0.17 ? 0 : p < 0.41 ? 1 : p < 0.74 ? 2 : 3);
  });

  const goTo = index => {
    const el = ref.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + STOPS[index] * (el.offsetHeight - window.innerHeight), behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <section className="story" id="how-it-works" ref={ref}>
      <div className="story-pin">
        <div className="story-copy">
          <h2>How a record becomes proof</h2>
          <ol className="story-steps">
            {STEPS.map((step, i) => (
              <li key={step.title} className={i === active ? 'is-active' : i < active ? 'is-done' : ''}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === active ? 'step' : undefined}>
                  <span className="story-step-num">{i + 1}</span>
                  <span className="story-step-title">{step.title}</span>
                </button>
                <div className="story-step-body"><p>{step.text}</p></div>
              </li>
            ))}
          </ol>
        </div>
        <div className="story-stage"><Stage progress={progress} /></div>
      </div>
    </section>
  );
}
