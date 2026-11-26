import React, { useState, useEffect } from 'react';
import { X, Check, FileText, Link, Clock, Hotel, Plane, Train, Ticket, Paperclip, UploadCloud, Trash2, Wallet, Receipt } from 'lucide-react';
import {
  type BookingDetails,
  type BookingType,
  getCurrencySymbol,
  normalizeCurrencyCode,
  normalizeExternalUrl
} from '../types/trip';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';

interface BookingModalProps {
  isOpen: boolean;
  activityName: string;
  existingBooking?: BookingDetails | null;
  onSaveBooking: (booking: BookingDetails, options?: { syncToExpense?: boolean }) => void;
  onRemoveBooking?: () => void;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  activityName,
  existingBooking,
  onSaveBooking,
  onRemoveBooking,
  onClose
}) => {
  const toast = useToast();
  const { currentUser } = useAuth();
  const currency = normalizeCurrencyCode(currentUser?.preferredCurrency || 'INR');
  const currencySymbol = getCurrencySymbol(currency);

  const [type, setType] = useState<BookingType>(existingBooking?.type || 'hotel');
  const [providerName, setProviderName] = useState(existingBooking?.providerName || '');
  const [referenceCode, setReferenceCode] = useState(existingBooking?.referenceCode || '');
  const [timing, setTiming] = useState(existingBooking?.timing || '');
  const [checkInTime, setCheckInTime] = useState(existingBooking?.checkInTime || '');
  const [checkOutTime, setCheckOutTime] = useState(existingBooking?.checkOutTime || '');
  const [bookingUrl, setBookingUrl] = useState(existingBooking?.bookingUrl || '');
  const [costStr, setCostStr] = useState(existingBooking?.cost ? String(existingBooking.cost) : '');
  const [syncToExpense, setSyncToExpense] = useState(!existingBooking?.expenseId);
  const [notes, setNotes] = useState(existingBooking?.notes || '');
  const [attachmentName, setAttachmentName] = useState(existingBooking?.attachmentName || '');
  const [attachmentData, setAttachmentData] = useState(existingBooking?.attachmentData || '');
  const [attachmentType, setAttachmentType] = useState(existingBooking?.attachmentType || '');

  useEffect(() => {
    if (existingBooking) {
      setType(existingBooking.type || 'hotel');
      setProviderName(existingBooking.providerName || '');
      setReferenceCode(existingBooking.referenceCode || '');
      setTiming(existingBooking.timing || '');
      setCheckInTime(existingBooking.checkInTime || '');
      setCheckOutTime(existingBooking.checkOutTime || '');
      setBookingUrl(existingBooking.bookingUrl || '');
      setCostStr(existingBooking.cost ? String(existingBooking.cost) : '');
      setSyncToExpense(!existingBooking.expenseId);
      setNotes(existingBooking.notes || '');
      setAttachmentName(existingBooking.attachmentName || '');
      setAttachmentData(existingBooking.attachmentData || '');
      setAttachmentType(existingBooking.attachmentType || '');
    } else {
      setType('hotel');
      setProviderName('');
      setReferenceCode('');
      setTiming('');
      setCheckInTime('');
      setCheckOutTime('');
      setBookingUrl('');
      setCostStr('');
      setSyncToExpense(true);
      setNotes('');
      setAttachmentName('');
      setAttachmentData('');
      setAttachmentType('');
    }
  }, [existingBooking, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate allowed formats: PDF, Image, Word document
    const nameLower = file.name.toLowerCase();
    const isPdf = nameLower.endsWith('.pdf') || file.type.includes('pdf');
    const isImage = /\.(jpg|jpeg|png|webp|svg|gif)$/i.test(nameLower) || file.type.startsWith('image/');
    const isWord = /\.(doc|docx)$/i.test(nameLower) || file.type.includes('word') || file.type.includes('officedocument');

    if (!isPdf && !isImage && !isWord) {
      toast.error('Please upload a PDF, image (.jpg, .png, .webp), or Word document (.doc, .docx)', 'Unsupported File');
      return;
    }

    setAttachmentName(file.name);
    setAttachmentType(file.type || (isPdf ? 'application/pdf' : isWord ? 'application/msword' : 'image'));

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentData(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachmentName('');
    setAttachmentData('');
    setAttachmentType('');
  };

  const parsedCost = parseFloat(costStr);
  const validCost = Number.isFinite(parsedCost) && parsedCost > 0 ? parsedCost : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveBooking(
      {
        id: existingBooking?.id || `bk-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        type,
        providerName: providerName.trim(),
        referenceCode: referenceCode.trim() || undefined,
        timing: timing.trim() || undefined,
        checkInTime: type === 'hotel' ? (checkInTime || undefined) : undefined,
        checkOutTime: type === 'hotel' ? (checkOutTime || undefined) : undefined,
        bookingUrl: normalizeExternalUrl(bookingUrl),
        cost: validCost,
        expenseId: existingBooking?.expenseId,
        notes: notes.trim() || undefined,
        attachmentName: attachmentName || undefined,
        attachmentData: attachmentData || undefined,
        attachmentType: attachmentType || undefined
      },
      { syncToExpense: Boolean(validCost && syncToExpense) }
    );
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '560px' }}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: '1.2rem' }}>{existingBooking ? 'Edit Booking & Logistics' : 'Attach Booking & Logistics'}</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              For: <strong>{activityName}</strong>
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {/* Booking Type Selector */}
          <div className="form-group">
            <label className="form-label" style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.6rem' }}>
              Booking Category
            </label>
            <div className="modal-type-grid-4">
              {[
                { id: 'hotel', label: 'Hotel/Stay', icon: <Hotel size={18} /> },
                { id: 'flight', label: 'Flight', icon: <Plane size={18} /> },
                { id: 'train', label: 'Train/Bus', icon: <Train size={18} /> },
                { id: 'activity', label: 'Tour/Ticket', icon: <Ticket size={18} /> }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`booking-category-chip ${type === item.id ? 'active' : ''}`}
                  onClick={() => setType(item.id as BookingType)}
                >
                  <div className="booking-category-icon">{item.icon}</div>
                  <span className="booking-category-label">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Provider / Hotel Name (Full Width) */}
          <div className="form-group">
            <label className="form-label">{type === 'hotel' ? 'Hotel Name' : 'Provider Name'}</label>
            <input
              type="text"
              className="input-field"
              placeholder={type === 'hotel' ? 'e.g. Grand View Hotel' : type === 'flight' ? 'e.g. Indigo Flight 6E-204' : type === 'train' ? 'e.g. Vande Bharat Express' : 'e.g. Guided City Tour'}
              value={providerName}
              onChange={(e) => setProviderName(e.target.value)}
              style={{ paddingLeft: '1rem', width: '100%' }}
            />
          </div>

          {type === 'hotel' ? (
            <div className="modal-form-grid-2">
              <div className="form-group">
                <label className="form-label">
                  <Clock size={13} /> Check-in Time
                </label>
                <input
                  type="time"
                  className="input-field"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  style={{ paddingLeft: '1rem' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  <Clock size={13} /> Check-out Time
                </label>
                <input
                  type="time"
                  className="input-field"
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                  style={{ paddingLeft: '1rem' }}
                />
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">
                <Clock size={13} /> Departure / Scheduled Time
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. 10:30 AM Departure • Platform 4"
                value={timing}
                onChange={(e) => setTiming(e.target.value)}
                style={{ paddingLeft: '1rem' }}
              />
            </div>
          )}

          <div className="modal-form-grid-2">
            <div className="form-group">
              <label className="form-label">
                <FileText size={13} /> Confirmation / PNR Code (Optional)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. PNR-8492A"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                style={{ paddingLeft: '1rem' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                <Link size={13} /> Reservation / Ticket Link (Optional)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="https://..."
                value={bookingUrl}
                onChange={(e) => setBookingUrl(e.target.value)}
                style={{ paddingLeft: '1rem' }}
              />
            </div>
          </div>

          <div className="modal-form-grid-2">
            <div className="form-group">
              <label className="form-label">
                <Wallet size={13} /> Booking Cost ({currency}, Optional)
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <span style={{ position: 'absolute', left: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input-field"
                  placeholder="e.g. 8500"
                  value={costStr}
                  onChange={(e) => setCostStr(e.target.value)}
                  style={{ paddingLeft: '2.2rem', width: '100%' }}
                />
              </div>
            </div>

            <div className="form-group" style={{ justifyContent: 'flex-end' }}>
              <label className="form-label">
                <Receipt size={13} /> Expense Sync
              </label>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.62rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  cursor: validCost ? 'pointer' : 'not-allowed',
                  opacity: validCost ? 1 : 0.55,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)'
                }}
              >
                <input
                  type="checkbox"
                  checked={Boolean(validCost && syncToExpense)}
                  disabled={!validCost}
                  onChange={(e) => setSyncToExpense(e.target.checked)}
                  style={{ accentColor: 'var(--accent-sunset)', width: '15px', height: '15px' }}
                />
                <span>
                  {existingBooking?.expenseId ? 'Update linked expense' : 'Also log to Trip Expenses'}
                </span>
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              <FileText size={13} /> Notes / Seat / Room Details (Optional)
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Breakfast included, Terminal 2, Window seat 14A"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ paddingLeft: '1rem' }}
            />
          </div>

          {/* Attachment Upload (PDF, Image, Word Doc) */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Paperclip size={13} /> Attachment (PDF, Image, Word Doc)
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 600 }}>
                Optional
              </span>
            </label>

            {attachmentName ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--accent-sunset-light)',
                borderRadius: 'var(--radius-md)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden' }}>
                  <FileText size={18} color="var(--accent-sunset)" style={{ flexShrink: 0 }} />
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {attachmentName}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Ready to attach
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ color: '#f43f5e', background: 'transparent', border: 'none', padding: '0.2rem 0.5rem', cursor: 'pointer' }}
                  onClick={handleRemoveAttachment}
                  title="Remove attachment"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ) : (
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  padding: '1.2rem 1rem',
                  background: 'var(--bg-surface-elevated)',
                  border: '1.5px dashed var(--border-medium)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <UploadCloud size={22} color="var(--accent-sunset)" />
                <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Upload PDF, Image, or Word Document
                </span>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Supports .pdf, .png, .jpg, .doc, .docx
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,application/pdf,image/*,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </label>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
            {existingBooking && onRemoveBooking ? (
              <button
                type="button"
                className="btn btn-sm"
                style={{ color: '#f43f5e', background: 'transparent', border: 'none' }}
                onClick={() => {
                  onRemoveBooking();
                  onClose();
                }}
              >
                Remove Booking
              </button>
            ) : <div />}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                <Check size={16} />
                <span>Save Booking</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
