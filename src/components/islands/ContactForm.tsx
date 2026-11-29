import { useState, type FormEvent } from 'react';
import { site } from '../../data';

/** A static site has no mail server, so the form opens the visitor's own email app. */
export default function ContactForm() {
  const { email } = site.profile;
  const [status, setStatus] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = `${form.get('message')}\n\nFrom ${form.get('name')}`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(String(form.get('subject')))}&body=${encodeURIComponent(body)}`;
    setStatus('Your email app should now be open with the message. If nothing happened, copy the address instead.');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setStatus('Address copied.'); }
    catch { setStatus(`Copying is blocked. The address is ${email}`); }
  };
  if (!email) return <p className="notice">Contact by email is not set up yet. Add an address in <code>src/data/profile.ts</code> to enable this form.</p>;
  return (
    <form className="contact-form" onSubmit={submit}>
      <label>Your name<input name="name" type="text" required autoComplete="name" /></label>
      <label>Subject<input name="subject" type="text" required /></label>
      <label>Message<textarea name="message" rows={5} required /></label>
      <div className="link-row">
        <button type="submit" className="button">Open in email app</button>
        <button type="button" className="button button--quiet" onClick={() => void copy()}>Copy address</button>
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
