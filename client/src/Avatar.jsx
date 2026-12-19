import { useRef } from 'react';
import { Icon } from './Icons';
import { resizeImage } from './imageUtils';

export default function Avatar({ src, onChange, size = 56 }) {
  const ref = useRef(null);
  const pick = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    onChange(await resizeImage(f, { max: 256, square: true }));
    e.target.value = '';
  };
  return (
    <>
      <button type="button" className="avatar" style={{ width: size, height: size }} onClick={() => ref.current.click()} aria-label="Change profile picture">
        {src ? <img src={src} alt="" /> : <Icon name="user" size={size * 0.5} />}
        <span className="cam"><Icon name="camera" size={12} /></span>
      </button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
    </>
  );
}