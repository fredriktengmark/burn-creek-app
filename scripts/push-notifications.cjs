
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

async function main() {
  console.log("BURN CREEK NOTIFICATION ENGINE V1.2");

  const secret = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (!secret) {
    throw new Error("Firebase secret saknas.");
  }

  const serviceAccount = JSON.parse(secret);

  if (serviceAccount.project_id !== "burncreekspeedshop") {
    throw new Error("Fel Firebase-projekt.");
  }

  const app = initializeApp({
    credential: cert(serviceAccount)
  });

  const db = getFirestore(app);
  const messaging = getMessaging(app);

  const adminUid = "wnY0PQypRDO4ui3nx5mWdIbPr2o1";

  const snapshot = await db
    .collection("push_devices")
    .doc(adminUid)
    .collection("devices")
    .get();

  const tokens = [...new Set(
    snapshot.docs
      .map(doc => doc.data().token)
      .filter(token =>
        typeof token === "string" && token.length > 0
      )
  )];

  console.log("Registrerade adminenheter: " + tokens.length);

  if (tokens.length === 0) {
    throw new Error("Inga registrerade enheter hittades.");
  }

  let success = 0;
  let failed = 0;

  for (const token of tokens) {
    try {
      await messaging.send({
        token,
        notification: {
          title: "Burn Creek Speedshop",
          body: "Testnotis! GitHub Actions ar nu anslutet till din mobil."
        },
        webpush: {
          notification: {
            tag: "burn-creek-test"
          }
        }
      });

      success++;
      console.log("PASS: Testnotis accepterad av FCM.");

    } catch (error) {
      failed++;
      console.log("FAIL: " + (error.code || "unknown"));
    }
  }

  console.log("============================");
  console.log("Lyckade utskick: " + success);
  console.log("Misslyckade utskick: " + failed);
  console.log("============================");

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error(error.code || error.message);
  process.exitCode = 1;
});
