import { WhatsAppIcon } from './WhatsAppIcon';

const WA_NUMBER = '6282252009575';
const WA_MESSAGE = encodeURIComponent(
  'Halo Admin Dosen AI, saya ingin berdiskusi mengenai fitur yang tersedia atau permintaan fitur baru.'
);

export function WhatsAppFloat() {
  const href = `https://wa.me/${WA_NUMBER}?text=${WA_MESSAGE}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Hubungi Admin Dosen AI via WhatsApp 082252009575"
      title="Diskusi fitur via WhatsApp (082252009575)"
      className="print:hidden group fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 h-13 px-3.5 sm:px-4 rounded-full text-white font-bold text-xs sm:text-sm shadow-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
      style={{
        backgroundColor: '#16A34A',
        boxShadow: '0 10px 26px rgba(22, 163, 74, 0.38)',
      }}
    >
      <WhatsAppIcon className="w-[22px] h-[22px] shrink-0" />
      <span className="hidden sm:inline whitespace-nowrap">Tanya Admin</span>
    </a>
  );
}
