// One-time: `node scripts/vapid-keys.mjs` → paste both values into the server's environment (Render).
// Keep the private key secret and do not regenerate later: existing subscribers would stop receiving notifications.
import {generateVapidKeys} from '../worker/push.js';
const {publicKey, privateKey} = await generateVapidKeys();
console.log(`VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\nVAPID_SUBJECT=mailto:<owner email>`);
