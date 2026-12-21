import { useEffect, useRef, useState } from 'react';
import { loadAtlasFrame, type LightboxPlate } from './sable-data';
import './sable-store.css';

export interface BagItem {
 id: string;
 colorwayId: string;
 colorwayName: string;
 size: string;
 price: number;
 qty: number;
 swatch: string;
}

export interface OrderConfirmation {
 orderNumber: string;
 email: string;
 fullName: string;
 addressLine: string;
 city: string;
 postalCode: string;
 country: string;
 deliveryLabel: string;
 shippingCost: number;
 items: BagItem[];
 subtotal: number;
 total: number;
 createdAt: string;
}

const SIZE_CHART = [
 { eu: '36', usM: '4', usW: '6', uk: '3', cm: '23.0' },
 { eu: '37', usM: '5', usW: '7', uk: '4', cm: '23.7' },
 { eu: '38', usM: '5.5', usW: '7.5', uk: '4.5', cm: '24.3' },
 { eu: '39', usM: '6.5', usW: '8.5', uk: '5.5', cm: '25.0' },
 { eu: '40', usM: '7', usW: '9', uk: '6', cm: '25.7' },
 { eu: '41', usM: '8', usW: '10', uk: '7', cm: '26.3' },
 { eu: '42', usM: '9', usW: '11', uk: '8', cm: '27.0' },
 { eu: '43', usM: '10', usW: '12', uk: '9', cm: '27.7' },
 { eu: '44', usM: '11', usW: '13', uk: '10', cm: '28.3' },
 { eu: '45', usM: '12', usW: '14', uk: '11', cm: '29.0' },
 { eu: '46', usM: '13', usW: '15', uk: '12', cm: '29.7' }
];

function useDialogFocus(open: boolean, dialogRef: React.RefObject<HTMLElement | null>, onClose: () => void) {
 const onCloseRef = useRef(onClose);
 onCloseRef.current = onClose;

 useEffect(() => {
  if (!open) return;
  const opener = document.activeElement as HTMLElement | null;
  const el = dialogRef.current;

  const getFocusable = () =>
   el
    ? Array.from(
       el.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
       )
      ).filter(node => node.offsetParent !== null)
    : [];

  const focusTimer = window.setTimeout(() => {
   const focusables = getFocusable();
   focusables[0]?.focus({ preventScroll: true });
  }, 10);

  const onKey = (e: KeyboardEvent) => {
   if (e.key === 'Escape') {
    e.preventDefault();
    onCloseRef.current();
    return;
   }
   if (e.key === 'Tab') {
    const focusables = getFocusable();
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
     e.preventDefault();
     last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
     e.preventDefault();
     first.focus();
    }
   }
  };

  window.addEventListener('keydown', onKey);
  return () => {
   window.clearTimeout(focusTimer);
   window.removeEventListener('keydown', onKey);
   opener?.focus?.({ preventScroll: true });
  };
 }, [open, dialogRef]);
}

export function LightboxModal({
 plate,
 onClose
}: {
 plate: LightboxPlate | null;
 onClose: () => void;
}) {
 const ref = useRef<HTMLDivElement>(null);
 useDialogFocus(Boolean(plate), ref, onClose);
 if (!plate) return null;

 return (
  <div className="sable-overlay sable-overlay--center lightbox-overlay" data-lenis-prevent onClick={onClose}>
   <div
    ref={ref}
    className="lightbox-card"
    role="dialog"
    aria-modal="true"
    aria-label={plate.title}
    onClick={e => e.stopPropagation()}
   >
    <div className="lightbox-head">
     <div>
      <span className="mono gold">{plate.code}</span>
      <h3>{plate.title}</h3>
     </div>
     <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close image viewer">
      CLOSE ✕
     </button>
    </div>
    <div className="lightbox-media">
     <picture style={{ display: 'contents' }}>
      {plate.avif && <source type="image/avif" srcSet={plate.avif} />}
      <img src={plate.src} alt={plate.alt} />
     </picture>
    </div>
   </div>
  </div>
 );
}

export function SizeGuideModal({
 open,
 currentSize,
 onSelectSize,
 onClose
}: {
 open: boolean;
 currentSize: string;
 onSelectSize: (eu: string) => void;
 onClose: () => void;
}) {
 const ref = useRef<HTMLDivElement>(null);
 useDialogFocus(open, ref, onClose);

 if (!open) return null;

 return (
  <div className="sable-overlay sable-overlay--center" data-lenis-prevent onClick={onClose}>
   <div
    ref={ref}
    className="size-modal"
    role="dialog"
    aria-modal="true"
    aria-label="Rosette Boot size guide"
    onClick={e => e.stopPropagation()}
   >
    <div className="bag-drawer-head">
     <h2>SIZE GUIDE.</h2>
     <button type="button" className="bag-close" onClick={onClose} aria-label="Close size guide">
      CLOSE ✕
     </button>
    </div>
    <p className="size-modal-note">
     Cut on an Italian anatomical last in supple lambskin. Take your true EU size; size up only if between sizes.
    </p>
    <table className="size-table">
     <thead>
      <tr>
       <th>EU</th>
       <th>US M</th>
       <th>US W</th>
       <th>UK</th>
       <th>FOOT (CM)</th>
      </tr>
     </thead>
     <tbody>
      {SIZE_CHART.map(row => (
       <tr
        key={row.eu}
        data-selected={currentSize === row.eu}
        tabIndex={0}
        role="button"
        aria-label={`Select EU size ${row.eu}`}
        onClick={() => {
         onSelectSize(row.eu);
         onClose();
        }}
        onKeyDown={e => {
         if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectSize(row.eu);
          onClose();
         }
        }}
       >
        <td>{row.eu}</td>
        <td>{row.usM}</td>
        <td>{row.usW}</td>
        <td>{row.uk}</td>
        <td>{row.cm}</td>
       </tr>
      ))}
     </tbody>
    </table>
    <p className="mono size-table-hint">Tap any row to select that EU size.</p>
   </div>
  </div>
 );
}

function BagThumb({ colorwayId, colorwayName }: { colorwayId: string; colorwayName: string }) {
 const [url, setUrl] = useState<string>('');
 useEffect(() => {
  if (colorwayId === 'black-lambskin') return;
  let dead = false;
  const panel = colorwayId === 'bone' ? 1 : 2;
  loadAtlasFrame(3)
   .then(im => {
    if (dead) return;
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 200;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(im, panel * 560, 0, 560, 560, 0, 0, 200, 200);
    setUrl(c.toDataURL('image/webp'));
   })
   .catch(() => {});
  return () => {
   dead = true;
  };
 }, [colorwayId]);

 if (colorwayId === 'black-lambskin') {
  return <img src="/assets/pair-thumb.webp" width="200" height="200" alt={colorwayName} />;
 }
 if (url) {
  return <img src={url} width="200" height="200" alt={colorwayName} />;
 }
 return (
  <div
   className="bag-swatch-preview"
   style={{
    background: colorwayId === 'bone' ? '#090b0a' : '#eee9dd',
    color: colorwayId === 'bone' ? '#eee9dd' : '#090b0a'
   }}
  >
   RB
  </div>
 );
}

export function BagDrawer({
 open,
 bag,
 onUpdateQty,
 onRemove,
 onCheckout,
 onClose
}: {
 open: boolean;
 bag: BagItem[];
 onUpdateQty: (id: string, delta: number) => void;
 onRemove: (id: string) => void;
 onCheckout: () => void;
 onClose: () => void;
}) {
 const ref = useRef<HTMLElement>(null);
 useDialogFocus(open, ref, onClose);

 if (!open) return null;

 const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
 const count = bag.reduce((sum, item) => sum + item.qty, 0);

 return (
  <div className="sable-overlay bag-overlay" data-lenis-prevent onClick={onClose}>
   <aside
    ref={ref}
    className="bag-drawer"
    role="dialog"
    aria-modal="true"
    aria-label="Shopping bag"
    onClick={e => e.stopPropagation()}
   >
    <div className="bag-drawer-head">
     <h2>YOUR BAG ({count}).</h2>
     <button type="button" className="bag-close" onClick={onClose} aria-label="Close bag">
      CLOSE ✕
     </button>
    </div>

    <div className="bag-scroll">
     {bag.length === 0 ? (
      <div className="bag-empty">
       <p>Your bag is empty.</p>
       <span className="mono">Select a colorway and EU size in 03 / The Object.</span>
      </div>
     ) : (
      bag.map(item => (
       <div className="bag-row" key={item.id}>
        <div
         className="bag-thumb"
         style={{
          background:
           item.colorwayId === 'amber-stitch'
            ? '#eee9dd'
            : item.colorwayId === 'bone'
              ? '#090b0a'
              : 'var(--emerald)'
         }}
        >
         <BagThumb colorwayId={item.colorwayId} colorwayName={item.colorwayName} />
        </div>
        <div>
         <div className="bag-row-top">
          <strong>{item.colorwayName.toUpperCase()}</strong>
          <span className="mono">${(item.price * item.qty).toLocaleString('en-US')}</span>
         </div>
         <p className="mono bag-row-meta">
          EU {item.size} · ${item.price} EACH
         </p>
         <div className="bag-row-actions">
          <div className="qty-stepper" role="group" aria-label={`Quantity for ${item.colorwayName} EU ${item.size}`}>
           <button
            type="button"
            aria-label="Decrease quantity"
            disabled={item.qty <= 1}
            onClick={() => onUpdateQty(item.id, -1)}
           >
            −
           </button>
           <span>{item.qty}</span>
           <button
            type="button"
            aria-label="Increase quantity"
            disabled={item.qty >= 10}
            onClick={() => onUpdateQty(item.id, 1)}
           >
            +
           </button>
          </div>
          <button type="button" className="bag-remove" onClick={() => onRemove(item.id)}>
           Remove
          </button>
         </div>
        </div>
       </div>
      ))
     )}
    </div>

    <div className="bag-footer">
     <div className="bag-summary-line mono">
      <span>SHIPPING</span>
      <span>COMPLIMENTARY</span>
     </div>
     <div className="bag-summary-total">
      <span className="mono">ESTIMATED TOTAL</span>
      <strong>${subtotal.toLocaleString('en-US')} USD</strong>
     </div>
     {bag.length > 0 && (
      <button type="button" className="bag-cta" onClick={onCheckout}>
       <span>PROCEED TO CHECKOUT</span>
       <span>↗</span>
      </button>
     )}
     <button type="button" className="bag-cta-secondary" onClick={onClose}>
      CONTINUE EXPLORING
     </button>
    </div>
   </aside>
  </div>
 );
}

interface CheckoutFormState {
 email: string;
 phone: string;
 fullName: string;
 addressLine: string;
 city: string;
 postalCode: string;
 country: string;
 delivery: 'express' | 'courier';
 cardName: string;
 cardNumber: string;
 expiry: string;
 cvc: string;
}

const INITIAL_FORM: CheckoutFormState = {
 email: '',
 phone: '',
 fullName: '',
 addressLine: '',
 city: '',
 postalCode: '',
 country: 'United States',
 delivery: 'express',
 cardName: '',
 cardNumber: '',
 expiry: '',
 cvc: ''
};

function formatCard(raw: string) {
 return raw
  .replace(/\D/g, '')
  .slice(0, 16)
  .replace(/(.{4})/g, '$1 ')
  .trim();
}

function formatExpiry(raw: string) {
 const digits = raw.replace(/\D/g, '').slice(0, 4);
 if (digits.length <= 2) return digits;
 return digits.slice(0, 2) + ' / ' + digits.slice(2);
}

export function CheckoutOverlay({
 open,
 bag,
 confirmation,
 onCompleteOrder,
 onBackToBag,
 onClose
}: {
 open: boolean;
 bag: BagItem[];
 confirmation: OrderConfirmation | null;
 onCompleteOrder: (order: OrderConfirmation) => void;
 onBackToBag: () => void;
 onClose: () => void;
}) {
 const ref = useRef<HTMLElement>(null);
 const [form, setForm] = useState<CheckoutFormState>(INITIAL_FORM);
 const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormState, string>>>({});
 const [submitting, setSubmitting] = useState(false);

 useDialogFocus(open, ref, onClose);

 if (!open) return null;

 const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
 const shippingCost = form.delivery === 'courier' ? 45 : 0;
 const total = subtotal + shippingCost;

 const update = <K extends keyof CheckoutFormState>(key: K, value: CheckoutFormState[K]) => {
  setForm(prev => ({ ...prev, [key]: value }));
  if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
 };

 const fillDemo = () => {
  setForm({
   email: 'atelier@sable.example',
   phone: '+1 212 555 0148',
   fullName: 'Julian Vance',
   addressLine: '412 Mercer Street, Suite 4B',
   city: 'New York',
   postalCode: '10013',
   country: 'United States',
   delivery: form.delivery,
   cardName: 'JULIAN VANCE',
   cardNumber: '4242 4242 4242 4242',
   expiry: '09 / 29',
   cvc: '842'
  });
  setErrors({});
 };

 const validate = (): boolean => {
  const next: Partial<Record<keyof CheckoutFormState, string>> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
  if (form.fullName.trim().length < 2) next.fullName = 'Enter recipient full name.';
  if (form.addressLine.trim().length < 5) next.addressLine = 'Enter a complete street address.';
  if (form.city.trim().length < 2) next.city = 'Enter city.';
  if (form.postalCode.trim().length < 3) next.postalCode = 'Enter postal / ZIP code.';
  if (form.cardName.trim().length < 2) next.cardName = 'Enter name on card.';
  const cardDigits = form.cardNumber.replace(/\D/g, '');
  if (cardDigits.length < 15 || cardDigits.length > 16) next.cardNumber = 'Enter a 15–16 digit concept card number.';
  const expMatch = form.expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!expMatch) {
   next.expiry = 'Use MM / YY format.';
  } else {
   const mm = Number(expMatch[1]);
   const yy = 2000 + Number(expMatch[2]);
   const now = new Date();
   if (mm < 1 || mm > 12) next.expiry = 'Invalid month.';
   else if (yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1)) {
    next.expiry = 'Card expiry is in the past.';
   }
  }
  const cvcDigits = form.cvc.replace(/\D/g, '');
  if (cvcDigits.length < 3 || cvcDigits.length > 4) next.cvc = 'Enter 3–4 digit CVC.';

  setErrors(next);
  const firstKey = Object.keys(next)[0];
  if (firstKey) {
   const el = document.getElementById('chk-' + firstKey);
   el?.focus();
   return false;
  }
  return true;
 };

 const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  if (submitting || bag.length === 0) return;
  if (!validate()) return;
  setSubmitting(true);
  window.setTimeout(() => {
   const refNum = 'SBL-01-' + String(Math.floor(1000 + Math.random() * 9000));
   onCompleteOrder({
    orderNumber: refNum,
    email: form.email.trim(),
    fullName: form.fullName.trim(),
    addressLine: form.addressLine.trim(),
    city: form.city.trim(),
    postalCode: form.postalCode.trim(),
    country: form.country,
    deliveryLabel:
     form.delivery === 'courier'
      ? 'Same-Day Private Courier'
      : 'Complimentary Atelier Express (2–3 Days)',
    shippingCost,
    items: bag.map(x => ({ ...x })),
    subtotal,
    total,
    createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
   });
   setSubmitting(false);
  }, 500);
 };

 return (
  <div className="sable-overlay sable-overlay--full" data-lenis-prevent>
   <section ref={ref} className="checkout-page" role="dialog" aria-modal="true" aria-label="SABLE checkout">
    <div className="checkout-shell">
     <div className="checkout-topbar">
      <button type="button" className="checkout-back" onClick={confirmation ? onClose : onBackToBag}>
       {confirmation ? '← RETURN TO STORE' : '← BACK TO BAG'}
      </button>
      <span className="brand">
       SABLE<span>.</span>
      </span>
      <button type="button" className="checkout-back" onClick={onClose} aria-label="Close checkout">
       CLOSE ✕
      </button>
     </div>

     {confirmation ? (
      <div className="confirm-card" role="status">
       <p className="mono gold">01 / ALLOCATION CONFIRMED · {confirmation.orderNumber}</p>
       <h2>
        ORDER
        <br />
        CONFIRMED.
       </h2>
       <p className="confirm-lead">
        Allocation <strong>{confirmation.orderNumber}</strong> is logged for {confirmation.fullName}. Dispatch summary prepared for {confirmation.email} — no external charge occurred.
       </p>
       <div className="confirm-meta">
        <div>
         <small>DISPATCH TO</small>
         <p>
          {confirmation.fullName}
          <br />
          {confirmation.addressLine}
          <br />
          {confirmation.city}, {confirmation.postalCode} · {confirmation.country}
         </p>
        </div>
        <div>
         <small>COURIER &amp; DATE</small>
         <p>
          {confirmation.deliveryLabel}
          <br />
          Confirmed {confirmation.createdAt}
         </p>
        </div>
       </div>
       {confirmation.items.map(item => (
        <div className="checkout-item" key={item.id}>
         <div>
          <strong>ROSETTE BOOT · {item.colorwayName.toUpperCase()}</strong>
          <small>
           EU {item.size} · QTY {item.qty}
          </small>
         </div>
         <span className="mono">${(item.price * item.qty).toLocaleString('en-US')}</span>
        </div>
       ))}
       <div className="checkout-totals">
        <div>
         <span>Shipping</span>
         <span>{confirmation.shippingCost === 0 ? 'Complimentary' : `$${confirmation.shippingCost}`}</span>
        </div>
        <div className="checkout-grand">
         <span className="mono">TOTAL CONFIRMED</span>
         <strong>${confirmation.total.toLocaleString('en-US')} USD</strong>
        </div>
       </div>
       <button type="button" className="checkout-submit" onClick={onClose}>
        <span>CONTINUE EXPLORING SABLE</span>
        <span>↗</span>
       </button>
      </div>
     ) : (
      <div className="checkout-grid">
       <form onSubmit={handleSubmit} noValidate>
        <p className="mono gold">ATELIER CHECKOUT · DROP 01</p>
        <h2 className="checkout-heading">COMPLETE ACQUISITION.</h2>

        <div className="checkout-section">
         <div className="checkout-section-title">
          <span className="mono">01 / CONTACT</span>
          <button type="button" className="checkout-demo-btn" onClick={fillDemo}>
           Fill demo details
          </button>
         </div>
         <div className="checkout-fields">
          <div className="checkout-field" data-invalid={!!errors.email}>
           <label htmlFor="chk-email">Email Address *</label>
           <input
            id="chk-email"
            type="email"
            autoComplete="email"
            placeholder="you@domain.com"
            value={form.email}
            aria-invalid={!!errors.email}
            onChange={e => update('email', e.target.value)}
           />
           {errors.email && <span className="checkout-err">{errors.email}</span>}
          </div>
          <div className="checkout-field">
           <label htmlFor="chk-phone">Phone (Optional)</label>
           <input
            id="chk-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+1 212 555 0148"
            value={form.phone}
            onChange={e => update('phone', e.target.value)}
           />
          </div>
         </div>
        </div>

        <div className="checkout-section">
         <div className="checkout-section-title">
          <span className="mono">02 / SHIPPING ADDRESS</span>
         </div>
         <div className="checkout-fields">
          <div className="checkout-field checkout-field--full" data-invalid={!!errors.fullName}>
           <label htmlFor="chk-fullName">Full Name *</label>
           <input
            id="chk-fullName"
            type="text"
            autoComplete="name"
            placeholder="Full recipient name"
            value={form.fullName}
            aria-invalid={!!errors.fullName}
            onChange={e => update('fullName', e.target.value)}
           />
           {errors.fullName && <span className="checkout-err">{errors.fullName}</span>}
          </div>
          <div className="checkout-field checkout-field--full" data-invalid={!!errors.addressLine}>
           <label htmlFor="chk-addressLine">Street Address *</label>
           <input
            id="chk-addressLine"
            type="text"
            autoComplete="street-address"
            placeholder="Street, apartment or suite"
            value={form.addressLine}
            aria-invalid={!!errors.addressLine}
            onChange={e => update('addressLine', e.target.value)}
           />
           {errors.addressLine && <span className="checkout-err">{errors.addressLine}</span>}
          </div>
          <div className="checkout-field" data-invalid={!!errors.city}>
           <label htmlFor="chk-city">City *</label>
           <input
            id="chk-city"
            type="text"
            autoComplete="address-level2"
            placeholder="City"
            value={form.city}
            aria-invalid={!!errors.city}
            onChange={e => update('city', e.target.value)}
           />
           {errors.city && <span className="checkout-err">{errors.city}</span>}
          </div>
          <div className="checkout-field" data-invalid={!!errors.postalCode}>
           <label htmlFor="chk-postalCode">Postal / ZIP Code *</label>
           <input
            id="chk-postalCode"
            type="text"
            autoComplete="postal-code"
            placeholder="10013"
            value={form.postalCode}
            aria-invalid={!!errors.postalCode}
            onChange={e => update('postalCode', e.target.value)}
           />
           {errors.postalCode && <span className="checkout-err">{errors.postalCode}</span>}
          </div>
          <div className="checkout-field checkout-field--full">
           <label htmlFor="chk-country">Country / Region</label>
           <select
            id="chk-country"
            value={form.country}
            onChange={e => update('country', e.target.value)}
           >
            <option>United States</option>
            <option>United Kingdom</option>
            <option>France</option>
            <option>Italy</option>
            <option>Germany</option>
            <option>Canada</option>
            <option>Japan</option>
            <option>Australia</option>
           </select>
          </div>
         </div>
        </div>

        <div className="checkout-section">
         <div className="checkout-section-title">
          <span className="mono">03 / COURIER TIER</span>
         </div>
         <div className="delivery-options">
          <button
           type="button"
           className="delivery-option"
           aria-pressed={form.delivery === 'express'}
           onClick={() => update('delivery', 'express')}
          >
           <div>
            <strong>Complimentary Atelier Express</strong>
            <span>Insured air dispatch · 2–3 business days</span>
           </div>
           <span className="mono">$0</span>
          </button>
          <button
           type="button"
           className="delivery-option"
           aria-pressed={form.delivery === 'courier'}
           onClick={() => update('delivery', 'courier')}
          >
           <div>
            <strong>Same-Day Private Courier</strong>
            <span>Dedicated hand delivery (NYC / Paris / London)</span>
           </div>
           <span className="mono">$45</span>
          </button>
         </div>
        </div>

        <div className="checkout-section">
         <div className="checkout-section-title">
          <span className="mono">04 / CONCEPT PAYMENT</span>
         </div>
         <div className="checkout-fields">
          <div className="checkout-field checkout-field--full" data-invalid={!!errors.cardName}>
           <label htmlFor="chk-cardName">Name on Card *</label>
           <input
            id="chk-cardName"
            type="text"
            autoComplete="cc-name"
            placeholder="NAME ON CARD"
            value={form.cardName}
            aria-invalid={!!errors.cardName}
            onChange={e => update('cardName', e.target.value)}
           />
           {errors.cardName && <span className="checkout-err">{errors.cardName}</span>}
          </div>
          <div className="checkout-field checkout-field--full" data-invalid={!!errors.cardNumber}>
           <label htmlFor="chk-cardNumber">Card Number *</label>
           <input
            id="chk-cardNumber"
            type="text"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            value={form.cardNumber}
            aria-invalid={!!errors.cardNumber}
            onChange={e => update('cardNumber', formatCard(e.target.value))}
           />
           {errors.cardNumber && <span className="checkout-err">{errors.cardNumber}</span>}
          </div>
          <div className="checkout-field" data-invalid={!!errors.expiry}>
           <label htmlFor="chk-expiry">Expiry (MM / YY) *</label>
           <input
            id="chk-expiry"
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="09 / 29"
            value={form.expiry}
            aria-invalid={!!errors.expiry}
            onChange={e => update('expiry', formatExpiry(e.target.value))}
           />
           {errors.expiry && <span className="checkout-err">{errors.expiry}</span>}
          </div>
          <div className="checkout-field" data-invalid={!!errors.cvc}>
           <label htmlFor="chk-cvc">Security Code *</label>
           <input
            id="chk-cvc"
            type="text"
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder="842"
            maxLength={4}
            value={form.cvc}
            aria-invalid={!!errors.cvc}
            onChange={e => update('cvc', e.target.value.replace(/\D/g, '').slice(0, 4))}
           />
           {errors.cvc && <span className="checkout-err">{errors.cvc}</span>}
          </div>
         </div>
         <button type="submit" className="checkout-submit" disabled={submitting || bag.length === 0}>
          <span>{submitting ? 'CONFIRMING ORDER…' : `PLACE CONCEPT ORDER · $${total.toLocaleString('en-US')}`}</span>
          <span>↗</span>
         </button>
         <p className="mono checkout-concept-note">
          Concept storefront simulation. No real card network is contacted or charged.
         </p>
        </div>
       </form>

       <aside className="checkout-summary" aria-label="Order summary">
        <h3>ORDER SUMMARY.</h3>
        {bag.map(item => (
         <div className="checkout-item" key={item.id}>
          <div>
           <strong>ROSETTE BOOT · {item.colorwayName.toUpperCase()}</strong>
           <small>
            EU {item.size} · QTY {item.qty}
           </small>
          </div>
          <span className="mono">${(item.price * item.qty).toLocaleString('en-US')}</span>
         </div>
        ))}
        <div className="checkout-totals">
         <div>
          <span>Subtotal</span>
          <span>${subtotal.toLocaleString('en-US')}</span>
         </div>
         <div>
          <span>Courier</span>
          <span>{shippingCost === 0 ? 'Complimentary' : `$${shippingCost}`}</span>
         </div>
         <div>
          <span>Duties &amp; Taxes</span>
          <span>Included</span>
         </div>
         <div className="checkout-grand">
          <span className="mono">TOTAL</span>
          <strong>${total.toLocaleString('en-US')} USD</strong>
         </div>
        </div>
       </aside>
      </div>
     )}
    </div>
   </section>
  </div>
 );
}
