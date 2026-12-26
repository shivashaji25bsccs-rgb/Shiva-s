export function DogIllustration({ className = 'w-24 h-24' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="60" r="54" fill="#E0F2FE" />
      <ellipse cx="32" cy="54" rx="12" ry="22" transform="rotate(-12 32 54)" fill="#0D9488" />
      <ellipse cx="88" cy="54" rx="12" ry="22" transform="rotate(12 88 54)" fill="#0D9488" />
      <circle cx="60" cy="62" r="28" fill="#FFFFFF" stroke="#0D9488" strokeWidth="3" />
      <circle cx="49" cy="57" r="4" fill="#0F172A" />
      <circle cx="71" cy="57" r="4" fill="#0F172A" />
      <ellipse cx="60" cy="67" rx="6" ry="4.5" fill="#0D9488" />
      <path d="M52 75C55 79 65 79 68 75" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M56 77C56 82 64 82 64 77" fill="#FB7185" />
    </svg>
  );
}

export function CatIllustration({ className = 'w-24 h-24' }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="60" r="54" fill="#DCFCE7" />
      <path d="M34 52L28 24L52 38Z" fill="#14B8A6" stroke="#0D9488" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M86 52L92 24L68 38Z" fill="#14B8A6" stroke="#0D9488" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="60" cy="64" r="27" fill="#FFFFFF" stroke="#0D9488" strokeWidth="3" />
      <circle cx="50" cy="60" r="4" fill="#0F172A" />
      <circle cx="70" cy="60" r="4" fill="#0F172A" />
      <path d="M57 67L60 70L63 67H57Z" fill="#F43F5E" />
      <path d="M52 74C56 77 64 77 68 74" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M26 62H40M26 68H40M80 62H94M80 68H94" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
