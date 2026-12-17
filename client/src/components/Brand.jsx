import { Link } from 'react-router-dom';

export function Brand({ light = false, compact = false }) {
  return (
    <Link to="/" className={`brand ${light ? 'brand-light' : ''} ${compact ? 'brand-compact' : ''}`} aria-label="LectNotes home">
      <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
      <span className="brand-word">lectnotes<span className="brand-period">.</span></span>
    </Link>
  );
}
