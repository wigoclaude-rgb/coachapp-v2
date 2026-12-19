/* Dublê de src/firebase.js — precisa exportar TUDO que o app importa dele,
   incluindo `firebaseConfig`, que o PersonalHome usa para criar o app
   secundário do cadastro de aluno. */
export const firebaseConfig = { apiKey: 'falso', databaseURL: 'http://localhost' }
export const auth = { currentUser: { uid: 'ALUNO1' } }
export const db = {}
export const storage = {}
export const app = {}
export default { auth, db, storage, app, firebaseConfig }
