import config from "./firebase-config.js";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signOut,
} from "firebase/auth";
import { Capacitor, registerPlugin } from "@capacitor/core";
const native = Capacitor.isNativePlatform();
const plugin = registerPlugin("FirebaseAuthentication");
export function account(modal, change) {
  const btn = document.querySelector("#account");
  if (!config.apiKey) {
    btn.onclick = () =>
      modal(
        "<h2>Guest library</h2><p>Google sign-in is awaiting setup. Your books are saved on this device. Use Settings to export a backup.</p>",
      );
    btn.textContent = "Guest";
    return;
  }
  const auth = getAuth(initializeApp(config));
  btn.disabled = true;
  onAuthStateChanged(auth, (user) => {
    btn.disabled = false;
    btn.textContent = user ? "Account" : "Sign in";
    change(user?.uid || "");
  });
  btn.onclick = () => {
    const user = auth.currentUser;
    modal(
      "<h2>Reading App</h2><p id=identity></p><p>Each account has its own shelf on this device. Guest books stay in the guest library. Export a backup to move books between devices.</p><button class=green id=login></button><p id=authmsg role=status></p>",
    );
    document.querySelector("#identity").textContent =
      user?.email || "Guest library";
    const login = document.querySelector("#login"),
      message = document.querySelector("#authmsg");
    login.textContent = user ? "Sign out" : "Continue with Google";
    login.onclick = async () => {
      login.disabled = true;
      try {
        if (user) {
          if (native) await plugin.signOut();
          await signOut(auth);
        } else if (native) {
          const r = await plugin.signInWithGoogle();
          await signInWithCredential(
            auth,
            GoogleAuthProvider.credential(r.credential.idToken),
          );
        } else await signInWithPopup(auth, new GoogleAuthProvider());
        document.querySelector("dialog").close();
      } catch (e) {
        message.textContent =
          "Could not complete sign-in. Check your connection and allow Google pop-ups. " +
          (e.code || "");
        login.disabled = false;
      }
    };
  };
}
