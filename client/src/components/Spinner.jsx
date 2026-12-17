export function Spinner({ label = 'Loading' }) {
  return <span className="spinner-wrap" role="status"><span className="spinner" /><span className="sr-only">{label}</span></span>;
}
