import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowDown, ArrowUpRight, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import WalletSelector from '../components/Auth/WalletSelector';
import ProofStory from '../components/Landing/ProofStory';
import Capabilities from '../components/Landing/Capabilities';
import './Landing.css';

const HeroVault = lazy(() => import('../components/Landing/HeroVault'));

const EASE = [0.16, 1, 0.3, 1];
const HEADLINE = ['Your sovereign', 'partner in every', 'transaction'];
const MANIFESTO = 'We protect every record, every step of the way. Cryptographic proof replaces paperwork, and no one can quietly change what was written.';

function Word({ progress, range, children }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

function Manifesto() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.5'] });
  const words = MANIFESTO.split(' ');
  return (
    <section className="lex-manifesto">
      <p ref={ref}>
        {words.map((word, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, Math.min(1, (i + 3) / words.length)]}>{word}</Word>
        ))}
      </p>
    </section>
  );
}

export default function Landing() {
  const { isConnected } = useAuth();
  const navigate = useNavigate();
  const calm = useReducedMotion();
  const [modalOpen, setModalOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', y => setScrolled(y > 24));

  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const copyY = useTransform(heroProgress, [0, 1], [0, calm ? 0 : -90]);
  const copyOpacity = useTransform(heroProgress, [0, 0.65], [1, 0]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = e => e.key === 'Escape' && setModalOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const enter = () => (isConnected ? navigate('/dashboard') : setModalOpen(true));
  const label = isConnected ? 'Go to Dashboard' : 'Connect Wallet';
  const rise = delay => ({
    initial: calm ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EASE, delay },
  });

  return (
    <div className="lex-landing">
      <header className={`lex-nav ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="lex-nav-container">
          <img src="/logo-full.png" alt="SecureChain" className="lex-brand-logo-full" />
          <nav className="lex-nav-links" aria-label="Main">
            <a href="#how-it-works">How it works</a>
            <a href="#platform">Platform</a>
          </nav>
          <button className="lex-nav-cta" onClick={enter}>{label} <ArrowUpRight size={16} /></button>
        </div>
      </header>

      <main>
        <section className="lex-hero" ref={heroRef}>
          <div className="lex-hero-container">
            <motion.div className="lex-hero-copy" style={{ y: copyY, opacity: copyOpacity }}>
              <h1 className="lex-hero-title" aria-label={HEADLINE.join(' ')}>
                {HEADLINE.map((line, i) => (
                  <span className="lex-line" key={line} aria-hidden="true">
                    <motion.span
                      initial={calm ? false : { y: '110%' }}
                      animate={{ y: 0 }}
                      transition={{ duration: 1.1, ease: EASE, delay: 0.1 + i * 0.1 }}
                    >
                      {line}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.p className="lex-hero-tagline" {...rise(0.5)}>
                Secure identity, controlled access and verifiable asset ownership for every record you hold.
              </motion.p>
              <motion.div className="lex-hero-actions" {...rise(0.62)}>
                <button className="lex-hero-btn" onClick={enter}>{label} <ArrowUpRight size={18} /></button>
                <a className="lex-hero-more" href="#how-it-works">See how it works <ArrowDown size={16} /></a>
              </motion.div>
            </motion.div>
            <div className="lex-hero-object">
              <Suspense fallback={null}><HeroVault progress={heroProgress} /></Suspense>
            </div>
          </div>
        </section>

        <Manifesto />
        <ProofStory />
        <Capabilities />

        <section className="lex-close">
          <img src="/logo-icon.png" alt="" className="lex-close-mark" />
          <h2>Put your records beyond doubt</h2>
          <button className="lex-hero-btn" onClick={enter}>{label} <ArrowUpRight size={18} /></button>
        </section>
      </main>

      <footer className="lex-footer">
        <div className="lex-footer-inner">
          <img src="/logo-full.png" alt="SecureChain" className="lex-footer-logo" />
          <span>© {new Date().getFullYear()} SecureChain</span>
        </div>
      </footer>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="lex-modal-backdrop"
            onClick={() => setModalOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="lex-modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="connect-title"
              onClick={e => e.stopPropagation()}
              initial={{ y: 32, scale: 0.96 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 16, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            >
              <div className="lex-modal-header">
                <h3 className="lex-modal-title" id="connect-title">Connect your wallet</h3>
                <button className="lex-modal-close" aria-label="Close" autoFocus onClick={() => setModalOpen(false)}><X size={18} /></button>
              </div>
              <div className="lex-modal-body">
                <WalletSelector onSuccess={() => { setModalOpen(false); navigate('/dashboard'); }} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
