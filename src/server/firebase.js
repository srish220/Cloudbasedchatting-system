import firebase from "firebase";

import "firebase/auth";
import "firebase/storage";
import "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAh6tIqG-h1Qtgfqvl1NgeDeD6dy_GFk4g",
  authDomain: "mycloudchat-82ffd.firebaseapp.com",
  databaseURL: "https://mycloudchat-82ffd-default-rtdb.firebaseio.com",
  projectId: "mycloudchat-82ffd",
  storageBucket: "mycloudchat-82ffd.firebasestorage.app",
  messagingSenderId: "595905711179",
  appId: "1:595905711179:web:3a16f5681a3d758fd011ce",
  measurementId: "G-S4V5Y81CMZ"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

export default firebase;