
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const path = require("path");

const serviceAccount = require(
  path.join(__dirname, "../serviceAccountKey.json")
);

const uid = "ESnj6djCpcVdYAYlbJhixulCOhl2";

async function setAdmin() {
  try {
    if (serviceAccount.project_id !== "safe-guard-app-f00cc") {
      throw new Error("Wrong Firebase service account project!");
    }

    const app = initializeApp({
      credential: cert(serviceAccount),
    });

    const auth = getAuth(app);

    const user = await auth.getUser(uid);

    if (user.email !== "luthernakumba2000@gmail.com") {
      throw new Error("UID does not belong to the expected account!");
    }

    const existingClaims = user.customClaims || {};

    await auth.setCustomUserClaims(uid, {
      ...existingClaims,
      admin: true,
    });

    console.log("SUCCESS: Admin permission granted!");
    console.log("Email:", user.email);
    console.log("UID:", uid);
    console.log("Admin:", true);

  } catch (error) {
    console.error("FAILED:", error.message);
    process.exitCode = 1;
  }
}

setAdmin();
