/* Dublê de firebase/auth. Exporta exatamente o que o app importa — faltar um
   nome quebra a varredura de dependências do Vite antes de qualquer tela abrir. */
export const getAuth = () => ({})
export const signOut = async () => {}
export const onAuthStateChanged = (_a, cb) => { setTimeout(() => cb({ uid: 'ALUNO1' }), 0); return () => {} }
export const signInWithEmailAndPassword = async () => ({ user: { uid: 'ALUNO1' } })
export const createUserWithEmailAndPassword = async () => ({ user: { uid: 'NOVO' } })
export const sendPasswordResetEmail = async () => {}
export const updatePassword = async () => {}
export const updateEmail = async () => {}
export const deleteUser = async () => {}
