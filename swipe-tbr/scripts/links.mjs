// Prints the organiser link and the club link. Member links are listed in the app's Organiser
// screen, which is opened with the organiser link.
//   TBR_SHEET_ID=... TBR_SECRET=... node scripts/links.mjs https://your-site.netlify.app/swipe-tbr
import crypto from "node:crypto";

const { TBR_SHEET_ID: sheet, TBR_SECRET: secret } = process.env;
const site = (process.argv[2] || "https://YOUR-SITE.netlify.app/swipe-tbr").replace(/\/+$/, "");
if (!sheet || !secret) {
  console.error("Set TBR_SHEET_ID and TBR_SECRET to the same values as on Netlify.");
  process.exit(1);
}
const sign = (kind) =>
  crypto.createHmac("sha256", secret).update(`${sheet}|${kind}|0`).digest().toString("base64url").slice(0, 22);
console.log("Organiser link (keep it to yourself):");
console.log(`  ${site}/#${sign("organiser")}`);
console.log("Club link (read only, for anyone in the club):");
console.log(`  ${site}/#${sign("club")}`);
