// DocuVoice mark (concept A, "Speaking Page"). Inline SVG keeps the CSP strict: no external image loads.
export default function Logo({size=40}:{size?:number}){
 return <svg width={size} height={size} viewBox="0 0 128 128" role="img" aria-label="DocuVoice logo">
  <defs><linearGradient id="dv-logo-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1D4E89"/><stop offset="1" stopColor="#14A39A"/></linearGradient></defs>
  <rect width="128" height="128" rx="28" fill="url(#dv-logo-gradient)"/>
  <path d="M42 24h32l20 20v56a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#fff"/>
  <path d="M74 24v14a6 6 0 0 0 6 6h14z" fill="#BFE6E2"/>
  <g fill="#1D4E89"><rect x="43" y="71" width="6" height="12" rx="3"/><rect x="53" y="61" width="6" height="32" rx="3"/><rect x="63" y="53" width="6" height="48" rx="3" fill="#14A39A"/><rect x="73" y="63" width="6" height="28" rx="3"/><rect x="83" y="72" width="6" height="10" rx="3"/></g>
 </svg>;
}
