// =====================================================================
//  BANORNA I KAPPLÖPNINGEN
//  De ligger i platforms/banor.js, och ritas med samma tecken där.
//  Alla banor från bana 3 (Svampskogen) och framåt är med, om de har
//  en start (@) och ett mål (|). Spelet slumpar vilken bana man får.
// =====================================================================
const LOPPBANOR = BANOR.slice(2).filter((b) => b.karta.some((r) => r.includes("@")) && b.karta.some((r) => r.includes("|")));
