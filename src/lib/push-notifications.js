import { doc, setDoc } from "firebase/firestore";
import { getToken, isSupported, onMessage } from "firebase/messaging";
import { auth, db, getMessagingClient } from "@/api/firebase";

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

const saveToken = async (token) => {
  if (!auth.currentUser) return;

  await setDoc(doc(db, "users", auth.currentUser.uid, "notificationTokens", encodeURIComponent(token)), {
    token,
    platform: "web",
    updated_at: new Date().toISOString(),
  }, { merge: true });
};

export const enablePushNotifications = async () => {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    throw new Error("This browser does not support push notifications.");
  }
  if (!VAPID_KEY) {
    throw new Error("VITE_FIREBASE_VAPID_KEY is required before push notifications can be enabled.");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission;
  if (!(await isSupported())) throw new Error("Firebase Messaging is not supported in this browser.");

  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const messaging = await getMessagingClient();
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) throw new Error("Unable to create a notification token.");
  await saveToken(token);
  return permission;
};

export const listenForForegroundMessages = async (handler) => {
  if (!(await isSupported())) return () => {};
  const messaging = await getMessagingClient();
  return onMessage(messaging, handler);
};
