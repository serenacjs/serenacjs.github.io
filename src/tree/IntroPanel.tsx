import { ExternalLink, ArrowLeft, ArrowRight, ArrowUp, GraduationCap, Mail } from 'lucide-react';
import about from '../../data/about.json';
import LinkPreview from '../../components/LinkPreview';

interface IntroPanelProps {
  open: boolean;
  slow?: boolean; // gentler timing, used when it opens by itself
  onToggle: (open: boolean) => void;
}

/** Right-hand column: greeting + name; "About me" lifts everything into place from below. */
export default function IntroPanel({ open, slow = false, onToggle }: IntroPanelProps) {
  const c = about.contact;
  const rise = (i: number) => ({ transitionDelay: open ? `${(180 + i * 90) * (slow ? 2 : 1)}ms` : '0ms' });

  return (
    <section className={`intro ${open ? 'is-open' : ''}`} aria-label="About Serena">
      <header className="intro-header">
        {/* "← back" fades in where the greeting was once About me is open */}
        <div className="intro-top">
          <p className="intro-greeting">{about.greeting}</p>
          <button type="button" className="intro-back" onClick={() => onToggle(false)} aria-label="Back, hide about me" tabIndex={open ? 0 : -1}>
            <ArrowLeft size={16} strokeWidth={1.4} /> back
          </button>
        </div>
        <div className="intro-name-row">
          <div>
            <h1 className="intro-name">{about.name}.</h1>
            <p className="intro-alt-name">({about.altName})</p>
          </div>
        </div>
        <button type="button" className="intro-about-btn" onClick={() => onToggle(true)} aria-expanded={open} tabIndex={open ? -1 : 0}>
          About me <ArrowRight size={16} strokeWidth={1.4} />
        </button>
      </header>

      <div className="intro-body" aria-hidden={!open}>
        <p className="rise intro-sub" style={rise(0)}>
          {about.subtitle}
        </p>
        <p className="rise intro-desc" style={rise(1)}>
          {about.description}
        </p>
        <div className="rise" style={rise(2)}>
          <p className="intro-label intro-label-body">Currently, I'm...</p>
          <ul className="intro-current">
            {about.current.map((item) => (
              <li key={item.role + item.org}>
                <span>{item.role}</span>
                <span className="intro-muted">
                  {' @ '}
                  <LinkPreview label={item.org} href={item.link} image={item.preview} tabIndex={open ? 0 : -1} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="rise intro-hint" style={rise(3)}>
          <ArrowLeft className="hint-left" size={15} strokeWidth={1.4} />
          <ArrowUp className="hint-up" size={15} strokeWidth={1.4} /> click on any lantern to view details
        </p>

        <div className="rise intro-contact" style={rise(4)}>
          <svg className="sketch-rule" viewBox="0 0 300 6" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 3.5 C60 2 120 4.5 180 3 S260 2.4 298 3.6" fill="none" stroke="currentColor" strokeWidth="1" filter="url(#rough)" />
          </svg>
          <p className="intro-label">contact</p>
          <div className="intro-links">
            <a href={`mailto:${c.email}`} className="intro-email" tabIndex={open ? 0 : -1}>
              <Mail size={14} strokeWidth={1.5} /> email: {c.email}
            </a>
            <a href={c.scholar} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}>
              <GraduationCap size={15} strokeWidth={1.5} /> google scholar
            </a>
            <a href={c.linkedin} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}>
              <img src="/icon/linkedin.png" alt="" /> linkedin
            </a>
            <a href={c.github} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}>
              <img src="/icon/github.svg" alt="" /> github
            </a>
            <a href={c.resume} target="_blank" rel="noopener noreferrer" className="intro-resume" tabIndex={open ? 0 : -1}>
              <ExternalLink size={14} strokeWidth={1.5} /> resume / CV
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
