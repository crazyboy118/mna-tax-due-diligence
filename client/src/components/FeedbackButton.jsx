import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import api, { errMsg } from '../api';
import { Modal, ErrorText } from './ui';
import { track } from '../analytics';

const CATEGORIES = ['General', 'Bug', 'Feature request', 'Other'];

export default function FeedbackButton() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  const close = () => {
    setOpen(false); setDone(false); setRating(0);
    setMessage(''); setCategory(CATEGORIES[0]); setErr('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setErr('Please choose a rating');
    setBusy(true); setErr('');
    try {
      await api.post('/feedback', { rating, category, message, page: pathname });
      track('feedback_submitted', { rating, category });
      setDone(true);
    } catch (ex) { setErr(errMsg(ex)); } finally { setBusy(false); }
  };

  return (
    <>
      <button className="btn feedback-trigger" onClick={() => setOpen(true)}>Send feedback</button>
      {open && (
        <div style={{ color: '#1b2a3a' }}>
          <Modal title="Send feedback" onClose={close}>
            {done ? (
              <>
                <p>Thank you! Your feedback was sent.</p>
                <button className="btn primary" onClick={close}>Close</button>
              </>
            ) : (
              <form className="form" onSubmit={submit}>
                <label>How was your experience? (1 = poor, 5 = great)
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button type="button" key={n} className={n <= rating ? 'btn primary' : 'btn'}
                        onClick={() => setRating(n)} aria-label={`${n} out of 5`}>{n}</button>
                    ))}
                  </div>
                </label>
                <label>Type
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Your message (optional)
                  <textarea rows="4" maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
                </label>
                <ErrorText msg={err} />
                <button className="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Send'}</button>
              </form>
            )}
          </Modal>
        </div>
      )}
    </>
  );
}