import { IcHalter } from './Icones.jsx'

/*
  Painel da marca nas telas de entrada (login e cadastro do personal).

  É a primeira coisa que alguém vê do produto. Antes era um cartão branco com
  "COACHAPP" em caixa alta, igual a qualquer tela de login de modelo. Aqui a
  moldura de ferro da casca já aparece, e o texto diz o que o app faz — sem
  números de marketing, que o app não tem como sustentar.

  No celular vira uma faixa curta no topo: o formulário é o que importa ali.
*/
export default function MarcaAuth() {
  return (
    <aside className="auth-lado" aria-hidden="true">
      <div className="auth-logo">
        <span className="logo-mark"><IcHalter /></span>
        <span className="cs-marca">Coach<em>App</em></span>
      </div>
      <div className="auth-frase">
        <p className="auth-titulo">O treino, a evolução e a mensalidade de cada aluno, no mesmo lugar.</p>
        <ul className="auth-itens">
          <li>O personal monta o plano; o aluno marca cada série na academia.</li>
          <li>Carga, frequência e avaliação física viram acompanhamento.</li>
          <li>O Pix acontece no banco; aqui você confere e dá baixa.</li>
        </ul>
      </div>
    </aside>
  )
}
