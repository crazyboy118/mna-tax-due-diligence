import { useEffect, useState } from 'react';
import { Modal } from './ui';

// Browser ka install event module load pe hi pakad lete hain, taaki login ke baad bhi na chhute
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

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export default function InstallApp() {
  const [, force] = useState(0);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    return () => subs.delete(f);
  }, []);

  if (isStandalone()) return null; // app already installed and open as app
  const ios = isIOS();
  if (!deferred && !ios) return null; // browser does not support install

  const install = async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      force((n) => n + 1);
    } else {
      setHelp(true); // iPhone: manual steps
    }
  };

  return (
    <>
      <button className="btn primary install-btn" onClick={install}>Install App</button>
      {help && (
        <Modal title="Install on iPhone" onClose={() => setHelp(false)}>
          <ol style={{ lineHeight: 1.8, paddingLeft: 20 }}>
            <li>Open this site in <b>Safari</b></li>
            <li>Tap the <b>Share</b> button</li>
            <li>Choose <b>Add to Home Screen</b></li>
            <li>Tap <b>Add</b></li>
          </ol>
        </Modal>
      )}
    </>
  );
}
