
const admin = require("firebase-admin");

async function main() {
  console.log("====================================");
  console.log("BURN CREEK NOTIFICATION ENGINE V1.0");
  console.log("====================================");

  const secret = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (!secret) {
    throw new Error("Firebase secret saknas.");
  }

  const serviceAccount = JSON.parse(secret);

  if (serviceAccount.project_id !== "burncreekspeedshop") {
    throw new Error("Fel Firebase-projekt.");
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  const db = admin.firestore();

  const collections = [
    { name: "Depåloggen", path: "posts" },
    { name: "Kalendern", path: "events" },
    { name: "Skrotnisselagret", path: "parts" },
    { name: "Gästmek", path: "guests" },
    { name: "Förslagslådan", path: "suggestions" },
    { name: "Medlemsbehörigheter", path: "member_access" }
  ];

  console.log("Ansluten till Firebase.");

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
  console.error("Anslutningstest misslyckades:", error.code || error.message);
  process.exitCode = 1;
});
