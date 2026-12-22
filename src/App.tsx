import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import './sable.css';
import { PRODUCT_COLORWAYS as finishes, EU_SIZES, type LightboxPlate, type ProductColorway } from './sable-data';
import type { BagItem, OrderConfirmation } from './StoreOverlay';
import { Hero, Campaign, Collection, Lookbook, Film, Arrow, Frame } from './Nocturne';
import Studio from './Studio';
import {Entry, shouldShowEntry} from './Entry';

const SizeGuideModal = lazy(() => import('./StoreOverlay').then(m => ({ default: m.SizeGuideModal })));
const BagDrawer = lazy(() => import('./StoreOverlay').then(m => ({ default: m.BagDrawer })));
const CheckoutOverlay = lazy(() => import('./StoreOverlay').then(m => ({ default: m.CheckoutOverlay })));
const LightboxModal = lazy(() => import('./StoreOverlay').then(m => ({ default: m.LightboxModal })));


function readBag(): BagItem[] {
 const merged = new Map<string,BagItem>();
 try {
  const rows = JSON.parse(localStorage.getItem('sable-bag') || '[]');
  if (!Array.isArray(rows)) return [];
  for (const entry of rows) {
   const e = typeof entry === 'string' ? {size:entry} : entry;
   if (!e || !EU_SIZES.includes(String(e.size))) continue;
   const c = finishes.find(c => c.id === e.colorwayId || c.name === (e.colorwayName || e.colorway)) || finishes[0];
   const id = c.id + ':' + e.size;
   const qty = Math.min(10, (merged.get(id)?.qty || 0) + Math.max(1, Math.floor(Number(e.qty) || 1)));
   merged.set(id,{id,colorwayId:c.id,colorwayName:c.name,size:String(e.size),price:c.price,qty,swatch:c.swatch});
  }
 } catch {}
 return Array.from(merged.values());
}

export default function Sable() {
 const [entry, setEntry] = useState(shouldShowEntry);
 const enterStore = useCallback(()=>setEntry(false),[]);
 const [film, setFilm] = useState(false);
 const [menu, setMenu] = useState(false);
 const [quantity, setQuantity] = useState(1);
 const [error, setError] = useState('');
 const [notice, setNotice] = useState('');
 const opener = useRef<HTMLElement|null>(null);
 const toggle = useRef<HTMLButtonElement>(null);
 const [colorwayIndex, setColorwayIndex] = useState(0);
 const [bag, setBag] = useState<BagItem[]>(readBag);
 const [selectedSize, setSelectedSize] = useState('');
 const [bagOpen, setBagOpen] = useState(false);
 const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
 const [checkoutOpen, setCheckoutOpen] = useState(false);
 const [lightbox, setLightbox] = useState<LightboxPlate | null>(null);
 const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
 const [email, setEmail] = useState('');
 const [signed, setSigned] = useState(false);


 const cw = finishes[colorwayIndex];
 const locked = entry || bagOpen || sizeGuideOpen || checkoutOpen || !!lightbox || film;
 useEffect(() => {
  try { setSigned(!!localStorage.getItem('sable-drop02')) } catch {}
  const key = (e:KeyboardEvent) => {
   if(e.key === 'Escape' && toggle.current?.getAttribute('aria-expanded')==='true'){
    setMenu(false); toggle.current.focus();
   }
  };
  window.addEventListener('keydown',key);
  return () => window.removeEventListener('keydown',key);
 }, []);
 useEffect(() => {
  if (!locked) {
   const el=opener.current;
   if(el?.isConnected)el.focus({preventScroll:true});
   return;
  }
  document.documentElement.style.overflow = 'hidden';
  return () => { document.documentElement.style.overflow = '' };
 }, [locked]);

 function saveBag(next: BagItem[]) {
  setBag(next);
  try {
   localStorage.setItem('sable-bag', JSON.stringify(next));
  } catch {}
 }

 function add(size: string, colorway: ProductColorway, qty: number) {
  const id = colorway.id + ':' + size;
  const existing = bag.find(item => item.id === id);
  const next = existing
   ? bag.map(item => (item.id === id ? { ...item, qty: Math.min(10, item.qty + qty) } : item))
   : [...bag, { id, colorwayId: colorway.id, colorwayName: colorway.name, size, price: colorway.price, qty, swatch: colorway.swatch }];
  saveBag(next);
  setConfirmation(null);
  setBagOpen(true);
 }

 function updateQty(id: string, delta: number) {
  saveBag(bag.map(item => (item.id === id ? { ...item, qty: Math.max(1, Math.min(10, item.qty + delta)) } : item)));
 }

 function removeItem(id: string) {
  saveBag(bag.filter(item => item.id !== id));
 }


 const bagCount = bag.reduce((sum, item) => sum + item.qty, 0);
 const props = {index:colorwayIndex, select:setColorwayIndex, play:()=>setFilm(true)};
 const guide = () => setSizeGuideOpen(true);
 const openBag = () => {setMenu(false);setBagOpen(true)};
 const links = <><a href="#collection">Collection</a><a href="#atelier">3D Studio</a><a href="#origin">Campaign</a><a href="#lookbook">Lookbook</a></>;
 return (<>
  <div inert={locked} onFocusCapture={e=>{opener.current=e.target as HTMLElement}}>
   <a className="skip" href="#boot">Skip to shopping</a>
   <header className="mast" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setMenu(false)}}>
    <a className="brand" href="#top" onClick={()=>setMenu(false)}>SABLE</a>
    <button ref={toggle} className="menu" aria-expanded={menu} aria-controls="pages" onClick={()=>setMenu(!menu)}>{menu?'Close':'Menu'} <span>{menu?'−':'+'}</span></button>
    <nav id="pages" aria-label="Main" data-open={menu} onClick={()=>setMenu(false)}>{links}</nav>
    <button className="bagLink" onClick={openBag}>
     <svg width="19" height="22" viewBox="0 0 20 22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.35"><path d="M3 7h14l1 13H2L3 7ZM6.5 9V5a3.5 3.5 0 0 1 7 0v4"/></svg>
     Bag ({bagCount})
    </button>
   </header>
   <main onClick={()=>setMenu(false)} id="main-content">
    <Hero {...props}/>
    <Campaign play={props.play} inspect={setLightbox}/>
    <Collection {...props}/>
    <section id="atelier" className="purchase" aria-label="3D studio and shop">
     <Studio index={colorwayIndex} paused={locked} inspect={setLightbox}/>
     <div id="boot" className="buy" tabIndex={-1}>
      <div className="row micro"><span>{cw.refCode}</span><span>Edition of 300</span></div>
      <h2>The Rosette Boot</h2>
      <a className="selectedPreview" href="#atelier"><Frame index={colorwayIndex}/><span>Inspect {cw.name} ↑</span></a>
      <div className="row choice" aria-live="polite"><span>{cw.name}</span><span>${cw.price} USD</span></div>
      <p className="desc">{cw.desc}</p>
      <div className="options" role="group" aria-label="Choose finish">
       {finishes.map((c,i)=><button key={c.id} aria-label={c.name} aria-pressed={i===colorwayIndex} onClick={()=>setColorwayIndex(i)}><i style={{background:c.swatch}}/>{c.shortName}</button>)}
      </div>
      <div className="row"><b>Size · EU {selectedSize}</b><button className="under" onClick={guide}>Size guide ↗</button></div>
      <div className="sizes" role="group" aria-label="EU shoe size">
       {EU_SIZES.map(s=><button key={s} aria-pressed={selectedSize===s} onClick={()=>{setSelectedSize(s);setError('')}}>{s}</button>)}
      </div>
      <div role="alert" className="error">{error}</div>
      <div className="actions">
       <div className="count" role="group" aria-label="Pairs">
        <button aria-label="Fewer pairs" disabled={quantity===1} onClick={()=>setQuantity(quantity-1)}>−</button>
        {quantity}
        <button aria-label="More pairs" disabled={quantity===10} onClick={()=>setQuantity(quantity+1)}>+</button>
       </div>
       <button className="solid" onClick={()=>{
        if(!selectedSize){setError('Select an EU size first.');document.querySelector<HTMLButtonElement>('.sizes button')?.focus();return}
        add(selectedSize,cw,quantity);
       }}>Add to bag · ${(quantity*cw.price).toLocaleString('en-US')} <Arrow/></button>
      </div>
      <details><summary>Materials &amp; care</summary><p>{cw.atelierNote} Woven elastic gussets and a leather pull at the heel. Buff lightly with a dry cloth and keep away from direct heat.</p></details>
      <details><summary>Delivery &amp; fit</summary><p>Complimentary insured express delivery in 2–3 business days. Take your usual EU size or size up between sizes.</p></details>
     </div>
    </section>
    <Lookbook inspect={setLightbox}/>
   </main>
   <footer id="dispatch">
    <div><span className="micro">Private dispatch · Drop 02</span><h2>Next edition</h2>
     <form onSubmit={e=>{e.preventDefault();try{localStorage.setItem('sable-drop02',email);setSigned(true);setNotice('Saved on this device only.')}catch{setNotice('Storage unavailable. Email was not saved.')}}}>
      <input type="email" aria-label="Email address" placeholder="Email address" required value={email} onChange={e=>setEmail(e.target.value)}/><button>Join <Arrow/></button>
     </form>
     <small role="status">{notice || (signed?'Saved on this device only.':'Preview only. Email stays on this device.')}</small>
    </div>
    <nav aria-label="Footer">{links}<button onClick={guide}>Size guide</button><button onClick={openBag}>Bag ({bagCount})</button></nav>
    <a className="wordmark" href="#top" aria-label="SABLE back to top">SABLE</a>
    <div className="row micro"><span>© SABLE · Drop 01</span><a href="#top">Back to top ↑</a></div>
   </footer>
  </div>
  {entry && <Entry close={enterStore}/>}
  {film && <Film close={()=>setFilm(false)}/>}
   {sizeGuideOpen && (
    <Suspense fallback={null}>
     <SizeGuideModal open={sizeGuideOpen} currentSize={selectedSize} onSelectSize={size=>{setSelectedSize(size);setError('')}} onClose={() => setSizeGuideOpen(false)} />
    </Suspense>
   )}
   {bagOpen && (
    <Suspense fallback={null}>
     <BagDrawer
      open={bagOpen}
      bag={bag}
      onUpdateQty={updateQty}
      onRemove={removeItem}
      onCheckout={() => {
       setBagOpen(false);
       setConfirmation(null);
       setCheckoutOpen(true);
      }}
      onClose={() => setBagOpen(false)}
     />
    </Suspense>
   )}
   {checkoutOpen && (
    <Suspense fallback={null}>
     <CheckoutOverlay
      open={checkoutOpen}
      bag={bag}
      confirmation={confirmation}
      onCompleteOrder={order => {
       setConfirmation(order);
       saveBag([]);
      }}
      onBackToBag={() => {
       setCheckoutOpen(false);
       setBagOpen(true);
      }}
      onClose={() => {
       setCheckoutOpen(false);
       setConfirmation(null);
      }}
     />
    </Suspense>
   )}
   {lightbox && (
    <Suspense fallback={null}>
     <LightboxModal plate={lightbox} onClose={() => setLightbox(null)} />
    </Suspense>
   )}
  </>
 );
}
