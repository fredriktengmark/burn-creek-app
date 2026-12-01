
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

async function main() {
  console.log("====================================");
  console.log("BURN CREEK NOTIFICATION ENGINE V1.1");
  console.log("====================================");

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

  console.log("Firebase SDK initialiserat.");

  const collections = [
    { name: "Depåloggen", path: "posts" },
    { name: "Kalendern", path: "events" },
    { name: "Skrotnisselagret", path: "parts" },
    { name: "Gästmek", path: "guests" },
    { name: "Förslagslådan", path: "suggestions" },
    { name: "Medlemsbehörigheter", path: "member_access" }
  ];

  for (const collection of collections) {
    const snapshot = await db
      .collection(collection.path)
      .count()
      .get();

    console.log(
      `${collection.name}: ${snapshot.data().count} dokument`
    );
  }

  console.log("------------------------------------");
  console.log("Anslutningstest godkänt.");
  console.log("Inga dokument har ändrats.");
  console.log("Inga pushnotiser har skickats.");
  console.log("------------------------------------");
}

main().catch((error) => {
  console.error(
    "Anslutningstest misslyckades:",
    error.code || error.message
  );
  process.exitCode = 1;
});
