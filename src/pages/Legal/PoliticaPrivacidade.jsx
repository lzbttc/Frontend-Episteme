import { useNavigate } from 'react-router-dom'
import Button from '../../components/Button/Button'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import './LegalPage.css'

function PoliticaPrivacidade() {
  usePageTitle('Política de Privacidade')
  const navigate = useNavigate()
  const { token } = useAuth()

  return (
    <main className="legal-page">
      <article className="legal-page__card">
        <header className="legal-page__header">
          <span className="legal-page__badge">Documento Institucional</span>
          <h1 className="legal-page__title">Política de Privacidade</h1>
          <p className="legal-page__updated">
            Episteme — Sistema Acadêmico Institucional &bull; Atualizado em
            dezembro de 2026
          </p>
        </header>

        <section className="legal-page__section">
          <h2>1. Coleta e Uso de Dados</h2>
          <p>
            O Episteme coleta apenas os dados estritamente necessários para a
            gestão acadêmica de estudantes, docentes e coordenação, incluindo
            identificação institucional, matrícula, histórico acadêmico,
            frequência, avaliações e solicitações de documentos.
          </p>
        </section>

        <section className="legal-page__section">
          <h2>2. Proteção e Segurança</h2>
          <p>
            O acesso às informações é protegido por autenticação via token JWT e
            controle de perfil (Estudante, Docente e Coordenação). As senhas são
            armazenadas exclusivamente no servidor sob hash seguro e nunca são
            mantidas no navegador.
          </p>
        </section>

        <section className="legal-page__section">
          <h2>3. Compartilhamento e Direitos do Titular</h2>
          <p>
            Os dados acadêmicos não são comercializados nem compartilhados com
            terceiros fora das obrigações legais e institucionais previstas na
            LGPD (Lei nº 13.709/2018). Para correção ou esclarecimentos sobre
            seus dados, procure a Coordenação Acadêmica.
          </p>
        </section>

        <div className="legal-page__actions">
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate(token ? PATHS.inicio : PATHS.login)}
          >
            {token ? 'Voltar ao Portal' : 'Voltar ao Login'}
          </Button>
          <Button variant="outline" size="md" to={PATHS.termosUso}>
            Ver Termos de Uso
          </Button>
        </div>
      </article>
    </main>
  )
}

export default PoliticaPrivacidade
