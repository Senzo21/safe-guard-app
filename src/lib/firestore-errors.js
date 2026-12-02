export const getCrimeReportsErrorMessage = (error) => {
  switch (error?.code) {
    case "permission-denied":
      return "Firestore denied access to the verified crime report map. Confirm this account is signed in and deploy the current firestore.rules.";
    case "unauthenticated":
    case "auth/unauthenticated":
      return "You are not signed in to Firebase Authentication. Sign in, then reload the threat map.";
    case "auth/network-request-failed":
      return "Firebase Authentication could not reach its service. Check your connection, then retry signing in.";
    case "failed-precondition":
      return `Firestore requires an index for this query. Create the index using the Firebase error link. ${error.message || ""}`.trim();
    case "unavailable":
    case "network-request-failed":
      return "Firestore is unavailable or the network request failed. Check your connection and retry.";
    default:
      return `Could not load the verified crime report map (${error?.code || "unknown error"}). ${error?.message || "Check Firebase configuration and Firestore access."}`;
  }
};
