import { useState } from 'react';
import { api } from './api';

export default function SendDialog({ order, type, brand, onClose, onError }) {
  const hasPay = !!brand.paymentDetails;
  const hasLoc = !!(brand.pickupLocation || brand.mapsLink);
  const [pay, setPay] = useState(type === 'payment' && hasPay);
  const [loc, setLoc] = useState(type === 'ready' && hasLoc);

  const go = async () => {
    const w = window.open('', '_blank');
    onClose();
    try {
      const m = await api(`/orders/${order._id}/message?type=${type}&pay=${pay ? 1 : 0}&loc=${loc ? 1 : 0}`);
      w.location.href = m.link;
    } catch (e) {
      w?.close();
      onError(e.message);
    }
  };

  return (
    <div className="modal" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2>{type === 'payment' ? 'Payment reminder' : 'Ready message'}</h2>
        <p className="muted">To {order.customerName}. Choose what to include:</p>
        <label className="check">
          <input type="checkbox" checked={pay} disabled={!hasPay} onChange={(e) => setPay(e.target.checked)} />
          Payment details {!hasPay && <small className="muted">(add in Settings)</small>}
        </label>
        <label className="check">
          <input type="checkbox" checked={loc} disabled={!hasLoc} onChange={(e) => setLoc(e.target.checked)} />
          Location and map link {!hasLoc && <small className="muted">(add in Settings)</small>}
        </label>
        <div className="row">
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button type="button" onClick={go}>Send on WhatsApp</button>
        </div>
      </div>
    </div>
  );
}