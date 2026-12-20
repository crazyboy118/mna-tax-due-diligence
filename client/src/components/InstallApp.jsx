import { useEffect, useState } from 'react';
import { Modal } from './ui';

// Chrome/Edge/Android ka install event module load pe hi pakad lete hain
let deferred = null;
const subs = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    subs.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    subs.forEach((f) => f());
  });
}

const ua = () => navigator.userAgent;
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(ua()) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPad
const isMacSafari = () =>
  !isIOS() && /^((?!chrome|chromium|crios|fxios|edg|opr|android).)*safari/i.test(ua());

const DARK = '#1b2a3a';
const TEAL = '#2f7a78';
const hl = { color: TEAL };

export default function InstallApp({ floating = false }) {
  const [, force] = useState(0);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    return () => subs.delete(f);
  }, []);

  if (isStandalone()) return null; // already opened as an installed app
  const ios = isIOS();
  const macSafari = isMacSafari();
  if (!deferred && !ios && !macSafari) return null; // browser cannot install

  const install = async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      force((n) => n + 1);
    } else {
      setHelp(true); // Safari: manual steps
    }
  };

  return (
    <>
      <button
        className={floating ? 'btn primary install-float' : 'btn primary install-btn install-side'}
        onClick={install}
      >
        Install App
      </button>
      {help && (
        <div style={{ color: DARK }}>
          <Modal title={ios ? 'Install on iPhone or iPad' : 'Install on Mac'} onClose={() => setHelp(false)}>
            <ol style={{ lineHeight: 2, paddingLeft: 22, fontSize: 18, fontWeight: 600, color: DARK }}>
              {ios ? (
                <>
                  <li>Open this site in <b style={hl}>Safari</b></li>
                  <li>Tap the <b style={hl}>Share</b> button (square with an arrow)</li>
                  <li>Scroll down and tap <b style={hl}>Add to Home Screen</b></li>
                  <li>Tap <b style={hl}>Add</b></li>
                </>
              ) : (
                <>
                  <li>In the Safari menu bar, click <b style={hl}>File</b></li>
                  <li>Choose <b style={hl}>Add to Dock</b></li>
                  <li>Click <b style={hl}>Add</b></li>
                </>
              )}
            </ol>
          </Modal>
        </div>
      )}
    </>
  );
}
