import { useNavigate } from 'react-router-dom'
import Button from '../../components/Button/Button'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'
import './LegalPage.css'

function TermosUso() {
  usePageTitle('Termos de Uso')
  const navigate = useNavigate()
  const { token } = useAuth()

  return (
    <main className="legal-page">
      <article className="legal-page__card">
        <header className="legal-page__header">
          <span className="legal-page__badge">Documento Institucional</span>
          <h1 className="legal-page__title">Termos de Uso</h1>
          <p className="legal-page__updated">
            Episteme — Sistema Acadêmico Institucional &bull; Atualizado em
            dezembro de 2026
          </p>
        </header>

        <section className="legal-page__section">
          <h2>1. Aceitação dos Termos</h2>
          <p>
            Ao acessar e utilizar o portal acadêmico Episteme, estudantes,
            docentes e membros da coordenação concordam com estes Termos de Uso
            e com as normas internas da instituição.
          </p>
        </section>

        <section className="legal-page__section">
          <h2>2. Responsabilidades do Usuário</h2>
          <ul>
            <li>Manter a confidencialidade de suas credenciais de acesso.</li>
            <li>
              Utilizar o portal exclusivamente para finalidades acadêmicas e
              administrativas autorizadas ao seu perfil.
            </li>
            <li>
              Zelar pela veracidade das informações enviadas em matrículas,
              atividades e solicitações de documentos.
            </li>
          </ul>
        </section>

        <section className="legal-page__section">
          <h2>3. Disponibilidade e Suporte</h2>
          <p>
            A instituição empenha-se em manter o sistema disponível e seguro,
            podendo realizar manutenções programadas. Dúvidas operacionais podem
            ser encaminhadas pela Central de Ajuda ou canal da Coordenação.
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
          <Button variant="outline" size="md" to={PATHS.politicaPrivacidade}>
            Ver Política de Privacidade
          </Button>
        </div>
      </article>
    </main>
  )
}

export default TermosUso
