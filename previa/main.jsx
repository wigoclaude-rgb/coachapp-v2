import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AlunoHome from '../src/pages/aluno/AlunoHome.jsx'
import PersonalHome from '../src/pages/personal/PersonalHome.jsx'
import CriarTreino from '../src/pages/personal/CriarTreino.jsx'
import AlunoDetalhe from '../src/pages/personal/AlunoDetalhe.jsx'
import Login from '../src/pages/Login.jsx'
import CadastroPersonal from '../src/pages/CadastroPersonal.jsx'
import { PERFIL_ALUNO, PERFIL_PERSONAL } from './dados.js'
import Galeria from './galeria.jsx'
import '../src/estilos/tokens.css'
import '../src/estilos/primitivos.css'
import '../src/styles.css'

const nada = () => {}
createRoot(document.getElementById('raiz')).render(
  <BrowserRouter>
    <Routes>
      <Route path="/aluno/*" element={<AlunoHome user={{ uid: 'ALUNO1' }} perfil={PERFIL_ALUNO} onSair={nada} />} />
      <Route path="/personal/*" element={<PersonalHome user={{ uid: 'PERS1' }} perfil={PERFIL_PERSONAL} onSair={nada} />} />
      <Route path="/editor" element={<CriarTreino user={{ uid: 'PERS1' }} />} />
      <Route path="/personal-treino/:alunoId" element={<CriarTreino user={{ uid: 'PERS1' }} />} />
      <Route path="/personal-aluno/:alunoId" element={<AlunoDetalhe user={{ uid: 'PERS1' }} />} />
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro-personal" element={<CadastroPersonal />} />
      <Route path="/ui" element={<Galeria />} />
      <Route path="*" element={<AlunoHome user={{ uid: 'ALUNO1' }} perfil={PERFIL_ALUNO} onSair={nada} />} />
    </Routes>
  </BrowserRouter>
)
