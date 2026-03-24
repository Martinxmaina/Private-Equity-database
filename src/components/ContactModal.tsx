import { X, Mail, Phone, MapPin, Building2, Linkedin, ExternalLink, Activity, Globe, Verified, Clock, Trash2 } from 'lucide-react';
import type { Contact } from '../types/database';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface ContactModalProps {
  contact: Contact | any | null;
  onClose: () => void;
  /** If set, shows a delete control (parent runs confirm + API). */
  onRequestDelete?: (contact: Contact) => void;
}

function VerificationBadge({ status }: { status?: any }) {
  const norm = status ? String(status).toLowerCase() : '';
  if (norm === 'good' || norm === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#059669] bg-[#ecfdf5] px-2 py-1 rounded-md leading-none border border-[#059669]/20 font-sans">
        <Verified size={10} /> Verified
      </span>
    );
  }
  if (norm === 'invalid') {
    return (
      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#dc2626] bg-[#fef2f2] px-2 py-1 rounded-md leading-none border border-[#dc2626]/20 font-sans">
        Invalid
      </span>
    );
  }
  if (norm === 'catch_all' || norm === 'risky') {
    return (
      <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#b45309] bg-[#fffbeb] px-2 py-1 rounded-md leading-none border border-[#b45309]/20 font-sans">
        Risky
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-[#d97706] bg-[#fffbeb] px-2 py-1 rounded-md leading-none border border-[#d97706]/20 font-sans">
      <Clock size={10} /> Pending
    </span>
  );
}

function DataRow({ label, value, icon: Icon, href }: { label: string; value?: any; icon?: any; href?: string }) {
  if (value === undefined || value === null || value === '' || value === 'N/A') return null;
  
  // Bulletproof rendering for arrays or objects from JSONB columns
  const displayValue = Array.isArray(value) 
    ? value.filter(Boolean).join(', ') 
    : typeof value === 'object' ? JSON.stringify(value) : String(value);

  if (!displayValue) return null;

  return (
    <div className="flex items-start gap-3 py-2 border-b border-[#c6c6c6]/10 last:border-0 hover:surface-low spring-transition px-2 -mx-2 rounded-lg group">
      {Icon && <Icon size={14} className="text-[#474747] mt-0.5 shrink-0" />}
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-[#474747] uppercase tracking-wider mb-0.5">{label}</p>
        {href ? (
          <a href={href} className="text-sm font-medium text-[#131b2e] hover:underline block truncate" target="_blank" rel="noopener noreferrer">
            {displayValue}
          </a>
        ) : (
          <p className="text-sm font-medium text-[#131b2e] break-words">{displayValue}</p>
        )}
      </div>
    </div>
  );
}

export default function ContactModal({ contact, onClose, onRequestDelete }: ContactModalProps) {
  const navigate = useNavigate();

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (contact) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEscape);
    };
  }, [contact, onClose]);

  if (!contact) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#000000]/20" onClick={onClose} />
      
      <div 
        className="relative w-full max-w-sm max-h-[90vh] overflow-y-auto surface-lowest rounded-3xl shadow-2xl fade-up flex flex-col"
        style={{ backgroundColor: '#ffffff' }}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 surface-lowest px-5 py-4 border-b border-[#c6c6c6]/20 flex items-start justify-between">
          <div className="flex gap-3 items-center min-w-0">
            <div className="w-12 h-12 rounded-2xl surface-low flex items-center justify-center font-bold text-xl text-[#131b2e] shrink-0 border border-[#c6c6c6]/20">
              {contact.first_name?.charAt(0) || contact.name?.charAt(0) || '?'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <h2 style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }} className="text-xl font-bold text-[#131b2e] leading-none truncate">
                  {contact.name || 'Unknown'}
                </h2>
                <VerificationBadge status={contact.email_verification_status} />
              </div>
              <p className="text-xs text-[#474747] font-medium leading-snug truncate">
                {contact.title} <br className="hidden sm:inline" />
                <span className="hidden sm:inline"> • </span>
                <button 
                  onClick={() => {
                    if (contact.firm_id) {
                      onClose();
                      navigate(`/firms/${contact.firm_id}`);
                    }
                  }}
                  className="font-bold text-[#131b2e] hover:underline truncate text-left"
                >
                  {contact.organization_name || contact.firm_name || 'No Organization'}
                </button>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onRequestDelete && (
              <button
                type="button"
                title="Delete contact"
                onClick={() => onRequestDelete(contact)}
                className="p-1.5 text-[#474747] hover:text-[#dc2626] hover:bg-[#fef2f2] rounded-full spring-transition"
                aria-label="Delete contact"
              >
                <Trash2 size={18} strokeWidth={2} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 -mr-1.5 text-[#474747] hover:text-[#131b2e] hover:surface-low rounded-full spring-transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-6">
          
          <div className="space-y-6">
            <section>
              <h3 className="text-xs font-bold text-[#131b2e] uppercase tracking-widest mb-3 flex items-center gap-2">
                <Activity size={12} className="text-[#474747]" /> Identity & Role
              </h3>
              <DataRow label="First Name" value={contact.first_name} />
              <DataRow label="Last Name" value={contact.last_name} />
              <DataRow label="Seniority" value={contact.seniority} />
              <DataRow label="Function" value={contact.functional} />
              <DataRow label="Role Category" value={contact.role_category} />
            </section>

            <section>
              <h3 className="text-xs font-bold text-[#131b2e] uppercase tracking-widest mb-3 flex items-center gap-2">
                <ExternalLink size={12} className="text-[#474747]" /> Contact
              </h3>
              <DataRow label="Business Email" value={contact.email} icon={Mail} />
              <DataRow label="Personal Email" value={contact.personal_email} icon={Mail} />
              <DataRow label="Phone Number" value={contact.phone_numbers} icon={Phone} />
              <DataRow label="LinkedIn" value={contact.linkedin ? 'View Profile' : null} href={contact.linkedin || undefined} icon={Linkedin} />
            </section>
          </div>

          <div className="space-y-6">
            <section>
              <h3 className="text-xs font-bold text-[#131b2e] uppercase tracking-widest mb-3 flex items-center gap-2">
                <Building2 size={12} className="text-[#474747]" /> Organization
              </h3>
              <DataRow label="Industry" value={contact.organization_industry} />
              <DataRow label="Employee Count" value={contact.organization_size} />
              <DataRow label="Founded Year" value={contact.organization_founded_year} />
              <DataRow label="Website" value={contact.organization_website ? 'Visit Website' : null} href={contact.organization_website || undefined} icon={Globe} />
            </section>

            <section>
              <h3 className="text-xs font-bold text-[#131b2e] uppercase tracking-widest mb-3 flex items-center gap-2">
                <MapPin size={12} className="text-[#474747]" /> Location
              </h3>
              <DataRow label="City & State" value={[contact.city, contact.state]} />
              <DataRow label="Country" value={contact.country} />
            </section>
          </div>
          
          {(contact.organization_description || contact.organization_specialities) && (
            <div className="space-y-4 pt-4 border-t border-[#c6c6c6]/20">
              <h3 className="text-xs font-bold text-[#131b2e] uppercase tracking-widest mb-2 flex items-center gap-2">
                <Building2 size={12} className="text-[#474747]" /> Organization Details
              </h3>
              {contact.organization_description && (
                <div>
                  <p className="text-[10px] font-bold text-[#474747] uppercase tracking-wider mb-1">Description</p>
                  <p className="text-sm font-medium text-[#131b2e] leading-relaxed">{contact.organization_description}</p>
                </div>
              )}
              {contact.organization_specialities && (
                <div>
                  <p className="text-[10px] font-bold text-[#474747] uppercase tracking-wider mb-2">Specialties</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(typeof contact.organization_specialities === 'string' 
                      ? contact.organization_specialities.split(',') 
                      : Array.isArray(contact.organization_specialities) 
                        ? contact.organization_specialities 
                        : []
                    ).map((s: any, i: number) => (
                      <span key={i} className="text-[10px] font-bold text-[#131b2e] surface-low px-2 py-1 rounded">
                        {String(s).trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
