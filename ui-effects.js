/* Presentation-only interactions. No account, weather, or payroll data is changed. */
(function () {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastScreen = null;
  let scheduled = false;
  let lightFrame = 0;
  function motionOff() { return reduceMotion.matches || document.documentElement.classList.contains('ui-still'); }
  let lastIndex=-1,deck;
  // Only the two-column layout reads this height. On a phone, writing it would restyle the whole page after every tab change.
  const twoColumns=window.matchMedia('(min-width:960px) and (min-height:580px)');
  const setDeckHeight=target=>{const parent=target.closest('.app-shell');if(parent&&twoColumns.matches)parent.style.setProperty('--studio-deck-height',Math.ceil(target.getBoundingClientRect().height)+'px')};
  const measureDeck=window.ResizeObserver?new ResizeObserver(entries=>{for(const {target} of entries)setDeckHeight(target)}):null;
  twoColumns.addEventListener?.('change',()=>{if(deck)setDeckHeight(deck)});
  function sync() {
    scheduled = false;
    const visualOff = typeof window.anyVisualFxEnabled === 'function' && !window.anyVisualFxEnabled();
    document.documentElement.classList.toggle('ui-still', reduceMotion.matches || visualOff);
    const shell = document.querySelector('.app-shell[data-screen]');
    if (!shell) return;
    const screen = shell.dataset.screen;
    const panel=shell.querySelector('.sky-deck');
    if(deck!==panel&&measureDeck){measureDeck.disconnect();deck=panel;if(deck)measureDeck.observe(deck)}
    if (screen !== lastScreen) {
      const items=[...shell.querySelectorAll('.v4-nav-item')],idx=items.findIndex(el=>el.getAttribute('aria-current')==='page');
      if(idx!==-1 && lastIndex!==-1 && !motionOff()){
        const button=items[idx];
        button.style.setProperty('--travel',lastIndex-idx);
        button.classList.add('moved');
        // Cards come in from the side of the button that was pressed (real.css). Taken off again so later redraws stay still.
        shell.dataset.enter=idx>lastIndex?'r':'l';
        setTimeout(()=>{delete shell.dataset.enter},1000);
      }
      lastIndex=idx;
      lastScreen=screen;
    }
  }
  const app = document.getElementById('app');
  if (app) new MutationObserver(() => {
    // A new page has to get its entrance before it is painted once, or it shows up at rest for one frame and then jumps.
    const now = app.querySelector('.app-shell[data-screen]');
    if (now && now.dataset.screen !== lastScreen) { sync(); return; }
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(sync);
  }).observe(app, { childList: true, subtree: true });
  sync();

  document.addEventListener('pointerdown', event => {
    if (motionOff() || (event.button !== undefined && event.button !== 0)) return;
    const button = event.target.closest('button,summary,[role="button"]');
    if (!button || button.disabled) return;
    button.classList.add('ui-pressed');
    const release=()=>{
      button.classList.remove('ui-pressed');
      document.removeEventListener('pointerup',release);
      document.removeEventListener('pointercancel',release);
      clearTimeout(timeout);
    };
    document.addEventListener('pointerup',release);
    document.addEventListener('pointercancel',release);
    const timeout=setTimeout(release,750);
    const box = button.getBoundingClientRect();
    const size = Math.max(box.width, box.height) * 1.6;
    const ripple = document.createElement('span');
    ripple.className = 'ui-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    Object.assign(ripple.style, {
      width: size + 'px', height: size + 'px',
      left: event.clientX - box.left - size / 2 + 'px',
      top: event.clientY - box.top - size / 2 + 'px'
    });
    // Only the ripple is clipped; raised icons and holiday rails retain their edges.
    if (getComputedStyle(button).position === 'static') button.style.position = 'relative';
    const clip = document.createElement('span');
    clip.className = 'ui-ripple-clip';
    clip.setAttribute('aria-hidden', 'true');
    clip.appendChild(ripple);
    button.appendChild(clip);
    window.setTimeout(() => clip.remove(), 500);
  }, { passive: true });

  document.addEventListener('pointermove', event => {
    if (motionOff() || event.pointerType !== 'mouse' || lightFrame) return;
    const card = event.target.closest('[data-depth]');
    if (!card) return;
    lightFrame = requestAnimationFrame(() => {
      lightFrame = 0;
      if (!card.isConnected) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--light-x', ((event.clientX-r.left)/r.width*100).toFixed(1)+'%');
      card.style.setProperty('--light-y', ((event.clientY-r.top)/r.height*100).toFixed(1)+'%');
      card.style.setProperty('--tilt-x', ((.5-(event.clientY-r.top)/r.height)*2.4).toFixed(2)+'deg');
      card.style.setProperty('--tilt-y', (((event.clientX-r.left)/r.width-.5)*2.4).toFixed(2)+'deg');
    });
  }, { passive: true });
  document.addEventListener('pointerout',event=>{const card=event.target.closest('[data-depth]');if(card&&!card.contains(event.relatedTarget)){card.style.setProperty('--tilt-x','0deg');card.style.setProperty('--tilt-y','0deg')}},{passive:true});
})();
