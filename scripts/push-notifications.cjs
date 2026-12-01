
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
const { createHash } = require("node:crypto");

const ADMIN_UID = "wnY0PQypRDO4ui3nx5mWdIbPr2o1";
const TV_UID = "JiDtTXe9CCPAba68nRLhY8SIZR63";

const sources = [
  { path: "posts", text: "Nytt inlägg i Depåloggen!" },
  { path: "events", text: "Nytt eller uppdaterat evenemang!", updates: true },
  { path: "parts", text: "Ny reservdel i lagret!" },
  { path: "guests", text: "Ny bokningsförfrågan!" },
  { path: "suggestions", text: "Ett nytt förslag har inkommit!" }
];

async function main() {
  console.log("BURN CREEK NOTIFICATION ENGINE V2.0");

  const account = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT
  );

  if (account.project_id !== "burncreekspeedshop") {
    throw new Error("Fel Firebase-projekt.");
  }

  const app = initializeApp({
    credential: cert(account)
  });

  const db = getFirestore(app);
  const messaging = getMessaging(app);

  const stateRef = db.collection("notification_engine")
    .doc("state_v2");

  const stateDoc = await stateRef.get();
  const previous = stateDoc.exists
    ? stateDoc.data().collections
    : {};

  const current = {};
  const changes = [];

  for (const source of sources) {
    const snapshot = await db.collection(source.path).get();

    const records = {};
    let count = 0;

    for (const item of snapshot.docs) {
      const key = createHash("sha256")
        .update(item.id)
        .digest("hex");

      const version = source.updates
        ? item.updateTime.seconds + ":" +
          item.updateTime.nanoseconds
        : item.createTime.seconds + ":" +
          item.createTime.nanoseconds;

      records[key] = version;

      if (
        stateDoc.exists &&
        previous[source.path] &&
        previous[source.path][key] !== version
      ) {
        count++;
      }
    }

    current[source.path] = records;

    console.log(source.path + ": " + count + " förändringar");

    if (count > 0) {
      changes.push({
        text: source.text,
        count
      });
    }
  }

  const nextState = {
    collections: current,
    updatedAt: new Date()
  };

  if (Buffer.byteLength(JSON.stringify(nextState)) > 700000) {
    throw new Error("Referensläget är för stort.");
  }

  if (!stateDoc.exists) {
    await stateRef.set(nextState);
    console.log("REFERENSLÄGE SKAPAT");
    console.log("Inga gamla notiser skickades.");
    return;
  }

  if (changes.length === 0) {
    await stateRef.set(nextState);
    console.log("Inga nya händelser.");
    return;
  }

  const approved = await db.collection("member_access")
    .where("approved", "==", true)
    .get();

  const allowed = new Set([
    ADMIN_UID,
    ...approved.docs.map(doc => doc.id)
  ]);

  allowed.delete(TV_UID);

  const devices = new Map();

  for (const uid of allowed) {
    const snapshot = await db.collection("push_devices")
      .doc(uid)
      .collection("devices")
      .get();

    for (const device of snapshot.docs) {
      const token = device.data().token;

      if (typeof token !== "string" || !token) {
        continue;
      }

      if (!devices.has(token)) {
        devices.set(token, []);
      }

      devices.get(token).push(device.ref);
    }
  }

  console.log("Registrerade enheter: " + devices.size);

  // Spara före utskick för att undvika dubbla
  // notiser om en körning avbryts.
  await stateRef.set(nextState);

  let success = 0;
  let failed = 0;

  for (const change of changes) {
    const body = change.count > 1
      ? change.text + " (" + change.count + " förändringar)"
      : change.text;

    for (const [token, refs] of devices) {
      try {
        await messaging.send({
          token,
          notification: {
            title: "Burn Creek Speedshop",
            body
          }
        });

        success++;

      } catch (error) {
        failed++;

        const code = error.code || "unknown";
        console.log("FCM: " + code);

        if (
          code === "messaging/registration-token-not-registered" ||
          code === "messaging/invalid-registration-token"
        ) {
          for (const ref of refs) {
            await db.runTransaction(async tx => {
              const latest = await tx.get(ref);
              if (
                latest.exists &&
                latest.data().token === token
              ) {
                tx.delete(ref);
              }
            });
          }
        }
      }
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
