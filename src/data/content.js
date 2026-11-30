export const NAME = "ahmad faraz";
export const EMAIL = "ahmadfarazpz@gmail.com";
export const TAGLINE = "security researcher · full-stack developer";

export const socials = [
  { id: "x", label: "X", href: "https://x.com/pzahmadfaraz" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/pirzadaahmadfaraz/" },
  { id: "github", label: "GitHub", href: "https://github.com/pirzada-ahmadfaraz" },
  { id: "mail", label: "Copy email", href: `mailto:${EMAIL}` },
];

export const sections = [
  {
    label: "work",
    rows: [
      { name: "swiftshot", desc: "macos capture suite", href: "https://swiftshot.online" },
      { name: "pingly", desc: "uptime monitor", href: "https://pinglyy.vercel.app/" },
      { name: "payflow", desc: "cardano payment gateway", href: "https://github.com/pirzada-ahmadfaraz/PayFlow" },
      { name: "meet vault", desc: "webrtc video calls", href: "https://github.com/pirzada-ahmadfaraz/MeetVault" },
      { name: "crypto vault", desc: "multi-chain web wallet", href: "https://crypto-vault-project.vercel.app/" },
    ],
  },
  {
    label: "security",
    // The write-ups row is added in Home.jsx (its post count comes from the markdown files).
    rows: [],
  },
  {
    label: "certificates",
    // One row per certificate: name, what it was for, date (meta), href to the verification page.
    rows: [
      {
        name: "cleartax vdp",
        desc: "appreciation · vulnerability disclosure",
        meta: "sep ’26",
        href: "https://cyber.comolho.com/verify-certificate/7d7942af-0b3c-499c-8c54-7aee31185e4b/",
      },
      {
        name: "pbctf 5.0",
        desc: "ctf participation · point blank",
        meta: "jul ’26",
        href: "https://certificate.givemycertificate.com/c/da017ce4-633f-49e4-93e2-91be1ccfab55",
      },
      {
        name: "allcargo",
        desc: "appreciation · bug bounty program",
        meta: "jun ’26",
        href: "https://cyber.comolho.com/verify-certificate/dd3b129f-f10d-468a-8c05-6a32407d57db/",
      },
    ],
  },
];
