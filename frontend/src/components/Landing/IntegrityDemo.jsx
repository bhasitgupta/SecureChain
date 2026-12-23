import { useMemo, useState } from 'react';
import { ethers } from 'ethers';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import './IntegrityDemo.css';

// Sample records for the demo. Hashing follows packages/merkle: a leaf is
// keccak256(id, version, sha256) and pairs are sorted before hashing.
const RECORDS = [
  { id: 'issue-register', name: 'Issue register', text: 'Issue 40 radio sets to Unit 14 on 12 March.' },
  { id: 'inspection-note', name: 'Inspection note', text: 'Vehicle 7 passed inspection.' },
  { id: 'transfer-order', name: 'Transfer order', text: 'Move item 212 to Depot 3.' },
  { id: 'audit-memo', name: 'Audit memo', text: 'Stock count matches ledger.' },
];

const hashLeaf = (id, text) => ethers.solidityPackedKeccak256(
  ['bytes32', 'bytes32', 'bytes32'],
  [ethers.id(id), ethers.id('v1'), ethers.sha256(ethers.toUtf8Bytes(text))],
);

const hashPair = (a, b) => ethers.solidityPackedKeccak256(
  ['bytes32', 'bytes32'],
  BigInt(a) < BigInt(b) ? [a, b] : [b, a],
);

function buildTree(firstText) {
  const leaves = RECORDS.map((r, i) => hashLeaf(r.id, i === 0 ? firstText : r.text));
  const left = hashPair(leaves[0], leaves[1]);
  const right = hashPair(leaves[2], leaves[3]);
  return { leaves, left, right, root: hashPair(left, right) };
}

const SEALED = buildTree(RECORDS[0].text);
const short = (hash) => hash.slice(2, 10);

function Node({ label, hash, sealedHash }) {
  const changed = hash !== sealedHash;
  return (
    <div className={`demo-node ${changed ? 'demo-node-changed' : ''}`}>
      <span className="demo-node-label">{label}</span>
      <code>{short(hash)}</code>
    </div>
  );
}

export default function IntegrityDemo() {
  const [text, setText] = useState(RECORDS[0].text);
  const tree = useMemo(() => buildTree(text), [text]);
  const intact = tree.root === SEALED.root;
  const line = (changed) => (changed ? 'demo-line demo-line-changed' : 'demo-line');

  return (
    <section className="demo" id="integrity-check" aria-label="Integrity check demonstration">
      <div className="demo-field">
        <label htmlFor="demo-record">Edit this sealed record</label>
        <textarea
          id="demo-record"
          rows={2}
          maxLength={160}
          spellCheck={false}
          value={text}
          onChange={e => setText(e.target.value)}
        />
      </div>

      <div className="demo-tree">
        <div className="demo-row demo-row-4">
          {RECORDS.map((r, i) => (
            <Node key={r.id} label={r.name} hash={tree.leaves[i]} sealedHash={SEALED.leaves[i]} />
          ))}
        </div>
        <svg className="demo-lines" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true">
          <path className={line(!intact)} d="M50 0V14H100V28" />
          <path className="demo-line" d="M150 0V14H100M250 0V14H300V28M350 0V14H300" />
        </svg>
        <div className="demo-row demo-row-2">
          <Node label="Pair 1" hash={tree.left} sealedHash={SEALED.left} />
          <Node label="Pair 2" hash={tree.right} sealedHash={SEALED.right} />
        </div>
        <svg className="demo-lines" viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true">
          <path className={line(!intact)} d="M100 0V14H200V28" />
          <path className="demo-line" d="M300 0V14H200" />
        </svg>
        <div className="demo-row demo-row-1">
          <Node label="Root" hash={tree.root} sealedHash={SEALED.root} />
        </div>
      </div>

      <div className={`demo-result ${intact ? 'demo-result-ok' : 'demo-result-bad'}`}>
        <p role="status">
          {intact ? <CheckCircle2 size={20} aria-hidden="true" /> : <XCircle size={20} aria-hidden="true" />}
          <span>
            {intact
              ? <>Root matches the sealed value <code>{short(SEALED.root)}</code>.</>
              : <>Root no longer matches <code>{short(SEALED.root)}</code>. The record was changed.</>}
          </span>
        </p>
        {intact ? (
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setText(RECORDS[0].text.replace('40', '45'))}>
            Change 40 to 45
          </button>
        ) : (
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setText(RECORDS[0].text)}>
            <RotateCcw size={14} aria-hidden="true" /> Restore
          </button>
        )}
      </div>
    </section>
  );
}
