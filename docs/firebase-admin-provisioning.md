# Trusted Firebase administrator provisioning

SafeGuard authorizes moderation with the Firebase Authentication custom claim
`admin == true`. Firestore client rules only read that claim; they do not allow
clients to create, change, or remove administrative privileges.

Provision or revoke an administrator only from a trusted environment using the
Firebase Admin SDK and an operator identity with the minimum required Firebase
Authentication permissions. Do not put this code, service-account credentials,
or an admin-grant endpoint in the browser app.

```js
const { getAuth } = require("firebase-admin/auth");

async function grantAdmin(uid) {
  const auth = getAuth();
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
}

async function revokeAdmin(uid) {
  const auth = getAuth();
  const user = await auth.getUser(uid);
  const claims = { ...(user.customClaims || {}) };
  delete claims.admin;
  await auth.setCustomUserClaims(uid, claims);
}
```

Run the code in a controlled administrative environment initialized with the
Admin SDK and credentials for the intended Firebase project. Verify the target
UID independently before granting access and record the change in the team's
access-management process. After a claim change, the administrator must refresh
their Firebase ID token or sign in again before the app reflects the new role.

The scheduled functions use the Admin SDK and therefore bypass Firestore rules.
Keep their service-account IAM permissions restricted and review server-side
reads/writes separately from these client rules.

## Existing verified crime reports

The new map reads the sanitized `crimeReportMap` projection. Existing verified
documents in `crimeReports` will not appear there until a trusted Admin SDK
backfill creates projections. Run `node functions/scripts/backfill-crime-report-map.js`
once from a secured environment with Application Default Credentials and
`GOOGLE_CLOUD_PROJECT` set to the intended project, after reviewing the project
selection and script output. The script requires `createdAt` timestamps and
skips reports whose coordinates or map fields are invalid.
