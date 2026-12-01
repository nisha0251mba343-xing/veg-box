import React, { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';

export function ContactPage() {
  const { firebaseUser } = useAuth();
  const { settings } = useStore();

  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [email, setEmail] = useState(firebaseUser?.email || '');

  useEffect(() => {
    if (firebaseUser) {
      setName((prev) => prev || firebaseUser.displayName || '');
      setEmail((prev) => prev || firebaseUser.email || '');
    }
  }, [firebaseUser]);
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSent(false);

    if (message.trim().length < 5) {
      setErrorMsg('Please enter a message of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim().slice(0, 120),
        email: email.trim().slice(0, 160),
        message: message.trim().slice(0, 2000),
        status: 'Open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (phone.trim()) payload.phone = phone.trim().slice(0, 24);
      if (firebaseUser?.uid) payload.userId = firebaseUser.uid;

      await addDoc(collection(db, 'contactMessages'), payload).catch((err) =>
        handleFirestoreError(err, OperationType.CREATE, 'contactMessages')
      );

      setSent(true);
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="font-display text-3xl font-semibold text-[#111C16]">Contact Us</h1>
          <p className="text-sm text-[#4F6056] leading-relaxed">
            Have questions about vegetable boxes, delivery coverage in Dehradun, or custom orders? Send us a message and it will appear directly in the Admin Dashboard.
          </p>

          <div className="bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-3 text-sm">
            <div>
              <p className="text-xs text-[#5B6D62]">Location</p>
              <p className="font-medium text-[#111C16]">
                {settings.location || 'Dehradun, Uttarakhand, India'}
              </p>
            </div>
            {settings.contactAddress && (
              <div>
                <p className="text-xs text-[#5B6D62]">Dispatch Details</p>
                <p className="text-[#4F6056]">{settings.contactAddress}</p>
              </div>
            )}
            {settings.contactEmail && (
              <div>
                <p className="text-xs text-[#5B6D62]">Email</p>
                <p className="text-[#111C16]">{settings.contactEmail}</p>
              </div>
            )}
            {settings.contactPhone && (
              <div>
                <p className="text-xs text-[#5B6D62]">Phone</p>
                <p className="text-[#111C16]">{settings.contactPhone}</p>
              </div>
            )}
            {settings.deliveryAreas && (
              <div>
                <p className="text-xs text-[#5B6D62]">Serviceable Areas</p>
                <p className="text-[#4F6056]">{settings.deliveryAreas}</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E2E8E3] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-display text-xl font-semibold text-[#111C16]">Send an Enquiry</h2>

            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">Message *</label>
              <textarea
                rows={4}
                required
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about delivery zones, box contents, or subscriptions..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#DCE5DF] rounded-lg focus:outline-none focus:border-[#1B5E3A]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-[#B91C1C] bg-[#FEF2F2] px-3 py-2 rounded-lg">{errorMsg}</p>
            )}
            {sent && (
              <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-3 py-2.5 rounded-lg">
                Your enquiry has been saved to our database. Thank you for reaching out.
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg hover:bg-[#154A2E] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
