# Firestore rules tests

The security test suite uses the Firestore Emulator and
`@firebase/rules-unit-testing`. It uses the demo project ID
`demo-safeguard-rules`, so it does not connect to or modify the configured
Firebase project.

Requirements: Node.js 20 or newer and JDK 21 or newer. The emulator listens on
`127.0.0.1:8085` as configured in `firebase.json`. Firebase CLI downloads its
Firestore emulator JAR on the first run.

```powershell
npm.cmd install
npm.cmd run test:rules
```

The tests seed fixtures with rules disabled, then exercise authenticated and
unauthenticated Firestore client requests against the checked-in
`firestore.rules` file.
