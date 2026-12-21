// Copie l'appli web (../web) dans desktop/web avant de lancer ou d'emballer.
const fs = require("fs");
const path = require("path");
const src = path.join(__dirname, "..", "..", "web");
const dst = path.join(__dirname, "..", "web");
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log("web copié dans", dst);
