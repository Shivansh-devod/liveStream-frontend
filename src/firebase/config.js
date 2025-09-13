// Firebase configuration
// Replace these with your actual Firebase config from Firebase Console
// Go to: Project Settings > General > Your apps > Web app

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDwJqF2qveG7Oy7YtAVSGkvw2XlkW-Jyvg",
  authDomain: "livestream-7e2bb.firebaseapp.com",
  projectId: "livestream-7e2bb",
  storageBucket: "livestream-7e2bb.firebasestorage.app",
  messagingSenderId: "861313143480",
  appId: "1:861313143480:web:3b2bc8788e64e71699da4d",
  measurementId: "G-YZ42Y6B9WN",
};



// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Google Auth Provider
export const googleProvider = new GoogleAuthProvider();

export default app;
