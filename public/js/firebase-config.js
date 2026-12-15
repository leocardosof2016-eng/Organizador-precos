import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Substitua pelos dados do seu projeto no Console do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCYOehqZjSrWNZ1VDzyKLjMlo1JsGF9DPA",
  authDomain: "rs-organizador-de-precos.firebaseapp.com",
  databaseURL: "https://rs-organizador-de-precos-default-rtdb.firebaseio.com",
  projectId: "rs-organizador-de-precos",
  storageBucket: "rs-organizador-de-precos.firebasestorage.app",
  messagingSenderId: "343286289943",
  appId: "1:343286289943:web:61d8aa1afdfb0a12a9ae52",
  measurementId: "G-5X5SVK94GQ"
};

// E-mail oficial do administrador (deve ser idêntico ao das Firestore Rules)
export const EMAIL_CHEFE = "leocardosof2016@gmail.com";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Habilita persistência offline nativa no navegador (IndexedDB)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});