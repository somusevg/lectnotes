import { useEffect, useRef, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';

// Google caps its button at 400x40, so scale it to the available auth panel width.
export default function GoogleButton(props) {
  const box = useRef(null);
  const [size, setSize] = useState(null);

  useEffect(() => {
    const target = box.current.parentElement;
    const measure = () => {
      const width = target.getBoundingClientRect().width;
      if (!width) return;
      const scale = Math.max(1, width / 400);
      setSize({ scale, width: Math.floor(width / scale) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="google-signin" style={{ height: size && 40 * size.scale }}>
      {size && (
        <div style={{ width: size.width, transform: `scale(${size.scale})`, transformOrigin: 'top left' }}>
          <GoogleLogin {...props} size="large" logo_alignment="center" width={String(size.width)} />
        </div>
      )}
    </div>
  );
}
