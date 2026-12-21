export default function Parcel3D() {
  return (
    <div className="cubewrap" aria-hidden="true">
      <div className="cube3d">
        {['front', 'back', 'right', 'left', 'top', 'bottom'].map((f) => <div key={f} className={'f ' + f} />)}
      </div>
    </div>
  );
}