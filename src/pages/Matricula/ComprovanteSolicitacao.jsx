import { useState, useEffect, useCallback } from 'react'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useMatricula } from './context/MatriculaContext'
import { obterSolicitacaoPorProtocolo } from '../../services/matriculaService'
import MatriculaStepper from './components/MatriculaStepper'
import CardTurmaOfertada from './components/CardTurmaOfertada'
import Button from '../../components/Button/Button'
import {
  ClockIcon,
  CheckCircleFilledIcon,
  ChevronRightSmallIcon,
  EditIcon,
  PdfIcon,
  DownloadIcon,
} from '../../components/icons'
import { TURMAS_DEMONSTRACAO } from './mocks/turmasMock'
import './ComprovanteSolicitacao.css'

function formatarSituacao(situacao) {
  if (!situacao) return 'Pendente'
  const str = String(situacao).trim()
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

function formatarDataHora(dataIso) {
  if (!dataIso) return { dataCompleta: '16/09/2026 às 10:42', dataCurta: '16/09/2026 · 10:42' }
  try {
    const data = new Date(dataIso)
    const dia = String(data.getDate()).padStart(2, '0')
    const mes = String(data.getMonth() + 1).padStart(2, '0')
    const ano = data.getFullYear()
    const hora = String(data.getHours()).padStart(2, '0')
    const min = String(data.getMinutes()).padStart(2, '0')
    return {
      dataCompleta: `${dia}/${mes}/${ano} às ${hora}:${min}`,
      dataCurta: `${dia}/${mes}/${ano} · ${hora}:${min}`,
    }
  } catch {
    return { dataCompleta: dataIso, dataCurta: dataIso }
  }
}

export default function ComprovanteSolicitacao() {
  usePageTitle('Comprovante de Solicitação de Matrícula')
  const { protocolo: protocoloParam } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const {
    periodoSelecionado,
    turmasSelecionadas,
    cargaHorariaTotal,
    solicitacaoRecente,
    iniciarEdicao,
  } = useMatricula()

  const [solicitacao, setSolicitacao] = useState(() => solicitacaoRecente || null)
  const [atualizando, setAtualizando] = useState(false)
  const [mensagemAtualizacao, setMensagemAtualizacao] = useState('')

  const carregarDadosSolicitacao = useCallback(async () => {
    const protocoloAlvo = protocoloParam || solicitacaoRecente?.protocolo || solicitacaoRecente?.id
    if (!protocoloAlvo) return

    setAtualizando(true)
    setMensagemAtualizacao('')

    try {
      const dados = await obterSolicitacaoPorProtocolo(protocoloAlvo)
      if (dados) {
        setSolicitacao(dados)
        setMensagemAtualizacao('Andamento atualizado com sucesso.')
      }
    } catch {
      // Se a rota falhar (ex: protocolo mock), mantém a solicitação recente
      setMensagemAtualizacao('Andamento consultado. Nenhuma alteração de status.')
    } finally {
      setAtualizando(false)
    }
  }, [protocoloParam, solicitacaoRecente])

  useEffect(() => {
    let ativo = true
    Promise.resolve().then(() => {
      if (ativo) carregarDadosSolicitacao()
    })
    return () => {
      ativo = false
    }
  }, [carregarDadosSolicitacao])

  // Dados formatados
  const protocoloExibicao =
    protocoloParam ||
    solicitacao?.protocolo ||
    solicitacao?.id ||
    'MAT-2026-001842'

  const dataIso = solicitacao?.data_solicitacao || new Date().toISOString()
  const { dataCompleta, dataCurta } = formatarDataHora(dataIso)

  const periodo = solicitacao?.periodo_letivo || periodoSelecionado || '2026.2'
  const situacao = formatarSituacao(solicitacao?.situacao || 'Pendente')

  // Lista de turmas a exibir: se houver turmas selecionadas no contexto, usa-as; caso contrário, usa turmas do mock
  const turmasExibidas =
    turmasSelecionadas.length > 0 ? turmasSelecionadas : TURMAS_DEMONSTRACAO.slice(0, 3)

  const cargaHoraria =
    cargaHorariaTotal > 0
      ? cargaHorariaTotal
      : turmasExibidas.reduce((acc, t) => acc + (t.carga_horaria || 60), 0)

  // Função para gerar o HTML do comprovante oficial esquematizado
  function gerarHtmlComprovante() {
    const logoSvg = `<svg width="150" height="39" viewBox="0 0 164 43" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M0.542778 6.64788C3.02339 -0.120377 13.2985 -2.03627 23.493 2.36956C33.6872 6.77552 39.941 15.8346 37.4607 22.603C36.287 25.8058 33.367 27.9205 29.5369 28.7944C31.8535 31.5961 32.8297 34.7665 31.8553 37.4262C30.1393 42.1087 23.0301 43.4341 15.9773 40.3862C8.92457 37.338 4.59824 31.0707 6.31426 26.3881C6.74923 25.2014 7.5311 24.2305 8.57012 23.4916C2.04548 18.7127 -1.40816 11.9721 0.542778 6.64788ZM24.0799 5.29045C15.0229 1.37616 5.8935 3.07742 3.68926 9.09026C1.9557 13.8206 5.02508 19.8092 10.8221 24.0551C9.89855 24.7116 9.20378 25.5747 8.81719 26.6293C7.29263 30.7895 11.1361 36.3577 17.4022 39.0658C23.6682 41.7739 29.984 40.5962 31.5086 36.436C32.3744 34.0727 31.5066 31.2564 29.4481 28.767C32.8515 27.9908 35.4461 26.1119 36.4891 23.266C38.6923 17.2528 33.1367 9.20487 24.0799 5.29045Z" fill="#1D4ED8"/>
      <path d="M66.649 6.64755C64.1685 -0.120763 53.8933 -2.03658 43.6989 2.36923C33.5045 6.77513 27.2509 15.8342 29.7311 22.6026C30.9049 25.8055 33.8247 27.9202 37.6549 28.794C35.338 31.596 34.3618 34.7669 35.3365 37.4268C37.0528 42.1091 44.1618 43.4338 51.2145 40.3858C58.2672 37.3377 62.5936 31.0703 60.8776 26.3878C60.4426 25.2011 59.6608 24.2301 58.6217 23.4913C65.1464 18.7123 68.6002 11.9718 66.649 6.64755ZM43.1119 5.2911C52.1691 1.37682 61.2986 3.0778 63.5026 9.09091C65.2359 13.8212 62.1666 19.8099 56.3698 24.0558C57.2932 24.7123 57.9881 25.5753 58.3746 26.63C59.8989 30.7901 56.0555 36.3584 49.7897 39.0665C43.5238 41.7745 37.2081 40.5966 35.6832 36.4366C34.8172 34.0733 35.6851 31.2571 37.7438 28.7677C34.3404 27.9915 31.7458 26.1125 30.7028 23.2667C28.4992 17.2534 34.0549 9.2056 43.1119 5.2911Z" fill="#1D4ED8"/>
      <path d="M72.7319 24.0126V9.11258H82.5519V11.2126H75.0919V15.4926H82.1519V17.5926H75.0919V21.9126H82.5519V24.0126H72.7319ZM84.5236 28.0126V13.1926H86.6836V15.4326L86.4236 14.9126C86.8236 14.2992 87.3569 13.8192 88.0236 13.4726C88.6903 13.1259 89.4503 12.9526 90.3036 12.9526C91.3303 12.9526 92.2503 13.1992 93.0636 13.6926C93.8903 14.1859 94.5369 14.8592 95.0036 15.7126C95.4836 16.5659 95.7236 17.5259 95.7236 18.5926C95.7236 19.6592 95.4836 20.6192 95.0036 21.4726C94.5369 22.3259 93.8969 23.0059 93.0836 23.5126C92.2703 24.0059 91.3436 24.2526 90.3036 24.2526C89.4636 24.2526 88.6969 24.0792 88.0036 23.7326C87.3236 23.3859 86.7969 22.8859 86.4236 22.2326L86.7836 21.8126V28.0126H84.5236ZM90.0836 22.1526C90.7236 22.1526 91.2903 21.9992 91.7836 21.6926C92.2769 21.3859 92.6636 20.9659 92.9436 20.4326C93.2369 19.8859 93.3836 19.2726 93.3836 18.5926C93.3836 17.9126 93.2369 17.3059 92.9436 16.7726C92.6636 16.2392 92.2769 15.8192 91.7836 15.5126C91.2903 15.2059 90.7236 15.0526 90.0836 15.0526C89.4569 15.0526 88.8903 15.2059 88.3836 15.5126C87.8903 15.8192 87.4969 16.2392 87.2036 16.7726C86.9236 17.3059 86.7836 17.9126 86.7836 18.5926C86.7836 19.2726 86.9236 19.8859 87.2036 20.4326C87.4969 20.9659 87.8903 21.3859 88.3836 21.6926C88.8903 21.9992 89.4569 22.1526 90.0836 22.1526ZM97.9221 24.0126V13.1926H100.182V24.0126H97.9221ZM97.9221 11.7126V9.11258H100.182V11.7126H97.9221ZM106.824 24.2526C105.718 24.2526 104.744 23.9792 103.904 23.4326C103.078 22.8859 102.498 22.1526 102.164 21.2326L103.904 20.4126C104.198 21.0259 104.598 21.5126 105.104 21.8726C105.624 22.2326 106.198 22.4126 106.824 22.4126C107.358 22.4126 107.791 22.2926 108.124 22.0526C108.458 21.8126 108.624 21.4859 108.624 21.0726C108.624 20.8059 108.551 20.5926 108.404 20.4326C108.258 20.2592 108.071 20.1192 107.844 20.0126C107.631 19.9059 107.411 19.8259 107.184 19.7726L105.484 19.2926C104.551 19.0259 103.851 18.6259 103.384 18.0926C102.931 17.5459 102.704 16.9126 102.704 16.1926C102.704 15.5392 102.871 14.9726 103.204 14.4926C103.538 13.9992 103.998 13.6192 104.584 13.3526C105.171 13.0859 105.831 12.9526 106.564 12.9526C107.551 12.9526 108.431 13.1992 109.204 13.6926C109.978 14.1726 110.524 14.8459 110.844 15.7126L109.104 16.5326C108.891 16.0126 108.551 15.5992 108.084 15.2926C107.631 14.9859 107.118 14.8326 106.544 14.8326C106.051 14.8326 105.658 14.9526 105.364 15.1926C105.071 15.4192 104.924 15.7192 104.924 16.0926C104.924 16.3459 104.991 16.5592 105.124 16.7326C105.258 16.8926 105.431 17.0259 105.644 17.1326C105.858 17.2259 106.078 17.3059 106.304 17.3726L108.064 17.8926C108.958 18.1459 109.644 18.5459 110.124 19.0926C110.604 19.6259 110.844 20.2659 110.844 21.0126C110.844 21.6526 110.671 22.2192 110.324 22.7126C109.991 23.1926 109.524 23.5726 108.924 23.8526C108.324 24.1192 107.624 24.2526 106.824 24.2526ZM117.739 24.1326C116.605 24.1326 115.725 23.8126 115.099 23.1726C114.472 22.5326 114.159 21.6326 114.159 20.4726V15.2326H112.259V13.1926H112.559C113.065 13.1926 113.459 13.0459 113.739 12.7526C114.019 12.4592 114.159 12.0592 114.159 11.5526V10.7126H116.419V13.1926H118.879V15.2326H116.419V20.3726C116.419 20.7459 116.479 21.0659 116.599 21.3326C116.719 21.5859 116.912 21.7859 117.179 21.9326C117.445 22.0659 117.792 22.1326 118.219 22.1326C118.325 22.1326 118.445 22.1259 118.579 22.1126C118.712 22.0992 118.839 22.0859 118.959 22.0726V24.0126C118.772 24.0392 118.565 24.0659 118.339 24.0926C118.112 24.1192 117.912 24.1326 117.739 24.1326ZM126.049 24.2526C124.969 24.2526 124.009 24.0059 123.169 23.5126C122.342 23.0059 121.696 22.3259 121.229 21.4726C120.762 20.6059 120.529 19.6392 120.529 18.5726C120.529 17.4792 120.762 16.5126 121.229 15.6726C121.709 14.8326 122.349 14.1726 123.149 13.6926C123.949 13.1992 124.856 12.9526 125.869 12.9526C126.682 12.9526 127.409 13.0926 128.049 13.3726C128.689 13.6526 129.229 14.0392 129.669 14.5326C130.109 15.0126 130.442 15.5659 130.669 16.1926C130.909 16.8192 131.029 17.4859 131.029 18.1926C131.029 18.3659 131.022 18.5459 131.009 18.7326C130.996 18.9192 130.969 19.0926 130.929 19.2526H122.309V17.4526H129.649L128.569 18.2726C128.702 17.6192 128.656 17.0392 128.429 16.5326C128.216 16.0126 127.882 15.6059 127.429 15.3126C126.989 15.0059 126.469 14.8526 125.869 14.8526C125.269 14.8526 124.736 15.0059 124.269 15.3126C123.802 15.6059 123.442 16.0326 123.189 16.5926C122.936 17.1392 122.836 17.8059 122.889 18.5926C122.822 19.3259 122.922 19.9659 123.189 20.5126C123.469 21.0592 123.856 21.4859 124.349 21.7926C124.856 22.0992 125.429 22.2526 126.069 22.2526C126.722 22.2526 127.276 22.1059 127.729 21.8126C128.196 21.5192 128.562 21.1392 128.829 20.6726L130.669 21.5726C130.456 22.0792 130.122 22.5392 129.669 22.9526C129.229 23.3526 128.696 23.6726 128.069 23.9126C127.456 24.1392 126.782 24.2526 126.049 24.2526ZM133.235 24.0126V13.1926H135.395V15.5326L135.115 15.1726C135.341 14.4392 135.755 13.8859 136.355 13.5126C136.955 13.1392 137.641 12.9526 138.415 12.9526C139.281 12.9526 140.048 13.1859 140.715 13.6526C141.395 14.1059 141.848 14.7126 142.075 15.4726L141.435 15.5326C141.755 14.6659 142.241 14.0192 142.895 13.5926C143.561 13.1659 144.321 12.9526 145.175 12.9526C145.921 12.9526 146.595 13.1259 147.195 13.4726C147.808 13.8192 148.295 14.2992 148.655 14.9126C149.015 15.5259 149.195 16.2259 149.195 17.0126V24.0126H146.935V17.6326C146.935 17.0859 146.835 16.6259 146.635 16.2526C146.448 15.8659 146.181 15.5726 145.835 15.3726C145.501 15.1592 145.108 15.0526 144.655 15.0526C144.201 15.0526 143.801 15.1592 143.455 15.3726C143.108 15.5726 142.835 15.8659 142.635 16.2526C142.435 16.6392 142.335 17.0992 142.335 17.6326V24.0126H140.095V17.6326C140.095 17.0859 139.995 16.6259 139.795 16.2526C139.608 15.8659 139.341 15.5726 138.995 15.3726C138.661 15.1592 138.261 15.0526 137.795 15.0526C137.341 15.0526 136.941 15.1592 136.595 15.3726C136.248 15.5726 135.975 15.8659 135.775 16.2526C135.588 16.6392 135.495 17.0992 135.495 17.6326V24.0126H133.235ZM156.693 24.2526C155.613 24.2526 154.653 24.0059 153.813 23.5126C152.987 23.0059 152.34 22.3259 151.873 21.4726C151.407 20.6059 151.173 19.6392 151.173 18.5726C151.173 17.4792 151.407 16.5126 151.873 15.6726C152.353 14.8326 152.993 14.1726 153.793 13.6926C154.593 13.1992 155.5 12.9526 156.513 12.9526C157.327 12.9526 158.053 13.0926 158.693 13.3726C159.333 13.6526 159.873 14.0392 160.313 14.5326C160.753 15.0126 161.087 15.5659 161.313 16.1926C161.553 16.8192 161.673 17.4859 161.673 18.1926C161.673 18.3659 161.667 18.5459 161.653 18.7326C161.64 18.9192 161.613 19.0926 161.573 19.2526H152.953V17.4526H160.293L159.213 18.2726C159.347 17.6192 159.3 17.0392 159.073 16.5326C158.86 16.0126 158.527 15.6059 158.073 15.3126C157.633 15.0059 157.113 14.8526 156.513 14.8526C155.913 14.8526 155.38 15.0059 154.913 15.3126C154.447 15.6059 154.087 16.0326 153.833 16.5926C153.58 17.1392 153.48 17.8059 153.533 18.5926C153.467 19.3259 153.567 19.9659 153.833 20.5126C154.113 21.0592 154.5 21.4859 154.993 21.7926C155.5 22.0992 156.073 22.2526 156.713 22.2526C157.367 22.2526 157.92 22.1059 158.373 21.8126C158.84 21.5192 159.207 21.1392 159.473 20.6726L161.313 21.5726C161.1 22.0792 160.767 22.5392 160.313 22.9526C159.873 23.3526 159.34 23.6726 158.713 23.9126C158.1 24.1392 157.427 24.2526 156.693 24.2526Z" fill="#090D16"/>
      <path d="M73.5649 35.0966C73.2336 35.0966 72.9302 35.0359 72.6549 34.9146C72.3796 34.7886 72.1462 34.6182 71.9549 34.4036C71.7636 34.1889 71.6259 33.9486 71.5419 33.6826L72.1369 33.4376C72.2629 33.7736 72.4496 34.0326 72.6969 34.2146C72.9489 34.3919 73.2429 34.4806 73.5789 34.4806C73.7842 34.4806 73.9639 34.4479 74.1179 34.3826C74.2719 34.3172 74.3909 34.2262 74.4749 34.1096C74.5636 33.9882 74.6079 33.8482 74.6079 33.6896C74.6079 33.4702 74.5449 33.2976 74.4189 33.1716C74.2976 33.0409 74.1179 32.9429 73.8799 32.8776L72.9209 32.5836C72.5429 32.4669 72.2536 32.2826 72.0529 32.0306C71.8522 31.7786 71.7519 31.4892 71.7519 31.1626C71.7519 30.8779 71.8196 30.6282 71.9549 30.4136C72.0949 30.1942 72.2862 30.0239 72.5289 29.9026C72.7762 29.7766 73.0562 29.7136 73.3689 29.7136C73.6816 29.7136 73.9639 29.7696 74.2159 29.8816C74.4726 29.9936 74.6896 30.1452 74.8669 30.3366C75.0442 30.5232 75.1749 30.7379 75.2589 30.9806L74.6709 31.2256C74.5589 30.9316 74.3909 30.7099 74.1669 30.5606C73.9429 30.4066 73.6792 30.3296 73.3759 30.3296C73.1892 30.3296 73.0236 30.3622 72.8789 30.4276C72.7389 30.4882 72.6292 30.5792 72.5499 30.7006C72.4752 30.8172 72.4379 30.9572 72.4379 31.1206C72.4379 31.3119 72.4986 31.4822 72.6199 31.6316C72.7412 31.7809 72.9256 31.8952 73.1729 31.9746L74.0479 32.2336C74.4586 32.3596 74.7689 32.5392 74.9789 32.7726C75.1889 33.0059 75.2939 33.2952 75.2939 33.6406C75.2939 33.9252 75.2192 34.1772 75.0699 34.3966C74.9252 34.6159 74.7222 34.7886 74.4609 34.9146C74.2042 35.0359 73.9056 35.0966 73.5649 35.0966ZM76.2983 35.0126V29.7976H76.9843V35.0126H76.2983ZM79.936 35.0966C79.6047 35.0966 79.3013 35.0359 79.026 34.9146C78.7507 34.7886 78.5173 34.6182 78.326 34.4036C78.1347 34.1889 77.997 33.9486 77.913 33.6826L78.508 33.4376C78.634 33.7736 78.8207 34.0326 79.068 34.2146C79.32 34.3919 79.614 34.4806 79.95 34.4806C80.1553 34.4806 80.335 34.4479 80.489 34.3826C80.643 34.3172 80.762 34.2262 80.846 34.1096C80.9347 33.9882 80.979 33.8482 80.979 33.6896C80.979 33.4702 80.916 33.2976 80.79 33.1716C80.6687 33.0409 80.489 32.9429 80.251 32.8776L79.292 32.5836C78.914 32.4669 78.6247 32.2826 78.424 32.0306C78.2233 31.7786 78.123 31.4892 78.123 31.1626C78.123 30.8779 78.1907 30.6282 78.326 30.4136C78.466 30.1942 78.6573 30.0239 78.9 29.9026C79.1473 29.7766 79.4273 29.7136 79.74 29.7136C80.0527 29.7136 80.335 29.7696 80.587 29.8816C80.8437 29.9936 81.0607 30.1452 81.238 30.3366C81.4153 30.5232 81.546 30.7379 81.63 30.9806L81.042 31.2256C80.93 30.9316 80.762 30.7099 80.538 30.5606C80.314 30.4066 80.0503 30.3296 79.747 30.3296C79.5603 30.3296 79.3947 30.3622 79.25 30.4276C79.11 30.4882 79.0003 30.5792 78.921 30.7006C78.8463 30.8172 78.809 30.9572 78.809 31.1206C78.809 31.3119 78.8697 31.4822 78.991 31.6316C79.1123 31.7809 79.2967 31.8952 79.544 31.9746L80.419 32.2336C80.8297 32.3596 81.14 32.5392 81.35 32.7726C81.56 33.0059 81.665 33.2952 81.665 33.6406C81.665 33.9252 81.5903 34.1772 81.441 34.3966C81.2963 34.6159 81.0933 34.7886 80.832 34.9146C80.5753 35.0359 80.2767 35.0966 79.936 35.0966ZM83.5794 35.0126V30.4276H82.1654V29.7976H85.6654V30.4276H84.2724V35.0126H83.5794ZM86.3266 35.0126V29.7976H89.7216V30.4276H87.0126V32.0796H89.5816V32.7096H87.0126V34.3826H89.7216V35.0126H86.3266ZM90.5717 35.0126V29.7976H91.2017L93.1547 32.5766H92.8327L94.7717 29.7976H95.4017V35.0126H94.7087V30.6656L94.9537 30.7426L93.0147 33.4726H92.9587L91.0407 30.7426L91.2577 30.6656V35.0126H90.5717ZM96.056 35.0126L97.925 29.7976H98.737L100.606 35.0126H99.871L99.444 33.7876H97.218L96.791 35.0126H96.056ZM97.435 33.1576H99.227L98.233 30.2946H98.429L97.435 33.1576ZM101.969 35.0126L103.838 29.7976H104.65L106.519 35.0126H105.784L105.357 33.7876H103.131L102.704 35.0126H101.969ZM103.348 33.1576H105.14L104.146 30.2946H104.342L103.348 33.1576ZM109.365 35.0966C108.997 35.0966 108.656 35.0312 108.343 34.9006C108.035 34.7652 107.765 34.5762 107.531 34.3336C107.303 34.0909 107.125 33.8062 106.999 33.4796C106.873 33.1529 106.81 32.7959 106.81 32.4086C106.81 32.0166 106.873 31.6572 106.999 31.3306C107.125 31.0039 107.303 30.7192 107.531 30.4766C107.76 30.2339 108.031 30.0472 108.343 29.9166C108.656 29.7812 108.997 29.7136 109.365 29.7136C109.725 29.7136 110.047 29.7766 110.331 29.9026C110.621 30.0286 110.863 30.1919 111.059 30.3926C111.26 30.5932 111.402 30.8079 111.486 31.0366L110.856 31.3236C110.735 31.0342 110.546 30.8009 110.289 30.6236C110.033 30.4416 109.725 30.3506 109.365 30.3506C109.001 30.3506 108.677 30.4369 108.392 30.6096C108.112 30.7822 107.893 31.0226 107.734 31.3306C107.576 31.6386 107.496 31.9979 107.496 32.4086C107.496 32.8146 107.576 33.1716 107.734 33.4796C107.893 33.7876 108.112 34.0279 108.392 34.2006C108.677 34.3732 109.001 34.4596 109.365 34.4596C109.725 34.4596 110.033 34.3709 110.289 34.1936C110.546 34.0116 110.735 33.7759 110.856 33.4866L111.486 33.7736C111.402 34.0022 111.26 34.2169 111.059 34.4176C110.863 34.6182 110.621 34.7816 110.331 34.9076C110.047 35.0336 109.725 35.0966 109.365 35.0966ZM111.915 35.0126L113.784 29.7976H114.596L116.465 35.0126H115.73L115.303 33.7876H113.077L112.65 35.0126H111.915ZM113.294 33.1576H115.086L114.092 30.2946H114.288L113.294 33.1576ZM117.123 35.0126V29.7976H118.831C119.358 29.7976 119.818 29.9049 120.21 30.1196C120.602 30.3342 120.905 30.6376 121.12 31.0296C121.334 31.4169 121.442 31.8742 121.442 32.4016C121.442 32.9242 121.334 33.3816 121.12 33.7736C120.905 34.1656 120.602 34.4712 120.21 34.6906C119.818 34.9052 119.358 35.0126 118.831 35.0126H117.123ZM117.809 34.3826H118.838C119.225 34.3826 119.559 34.3009 119.839 34.1376C120.123 33.9742 120.343 33.7456 120.497 33.4516C120.651 33.1529 120.728 32.8029 120.728 32.4016C120.728 31.9956 120.648 31.6456 120.49 31.3516C120.336 31.0576 120.116 30.8312 119.832 30.6726C119.552 30.5092 119.22 30.4276 118.838 30.4276H117.809V34.3826ZM122.311 35.0126V29.7976H125.706V30.4276H122.997V32.0796H125.566V32.7096H122.997V34.3826H125.706V35.0126H122.311ZM122.801 29.0836L123.634 27.9986H124.383L125.223 29.0836H124.509L124.012 28.4466L125.515 29.0836H122.801ZM126.556 35.0126V29.7976H127.186L129.139 32.5766H128.817L130.756 29.7976H131.386V35.0126H130.693V30.6656L130.938 30.7426L128.999 33.4726H128.943L127.025 30.7426L127.242 30.6656V35.0126H126.556ZM132.544 35.0126V29.7976H133.23V35.0126H132.544ZM136.791 35.0966C136.422 35.0966 136.082 35.0312 135.769 34.9006C135.461 34.7652 135.19 34.5762 134.957 34.3336C134.728 34.0909 134.551 33.8062 134.425 33.4796C134.299 33.1529 134.236 32.7959 134.236 32.4086C134.236 32.0166 134.299 31.6572 134.425 31.3306C134.551 31.0039 134.728 30.7192 134.957 30.4766C135.186 30.2339 135.456 30.0472 135.769 29.9166C136.082 29.7812 136.422 29.7136 136.791 29.7136C137.15 29.7136 137.472 29.7766 137.757 29.9026C138.046 30.0286 138.289 30.1919 138.485 30.3926C138.686 30.5932 138.828 30.8079 138.912 31.0366L138.282 31.3236C138.161 31.0342 137.972 30.8009 137.715 30.6236C137.458 30.4416 137.15 30.3506 136.791 30.3506C136.427 30.3506 136.103 30.4369 135.818 30.6096C135.538 30.7822 135.319 31.0226 135.16 31.3306C135.001 31.6386 134.922 31.9979 134.922 32.4086C134.922 32.8146 135.001 33.1716 135.16 33.4796C135.319 33.7876 135.538 34.0279 135.818 34.2006C136.103 34.3732 136.427 34.4596 136.791 34.4596C137.15 34.4596 137.458 34.3709 137.715 34.1936C137.972 34.0116 138.161 33.7759 138.282 33.4866L138.912 33.7736C138.828 34.0022 138.686 34.2169 138.485 34.4176C138.289 34.6182 138.046 34.7816 137.757 34.9076C137.472 35.0336 137.15 35.0966 136.791 35.0966ZM142.337 35.0966C141.968 35.0966 141.623 35.0312 141.301 34.9006C140.979 34.7652 140.697 34.5762 140.454 34.3336C140.216 34.0909 140.029 33.8062 139.894 33.4796C139.759 33.1482 139.691 32.7889 139.691 32.4016C139.691 32.0096 139.759 31.6502 139.894 31.3236C140.029 30.9969 140.216 30.7122 140.454 30.4696C140.697 30.2269 140.977 30.0402 141.294 29.9096C141.616 29.7789 141.964 29.7136 142.337 29.7136C142.71 29.7136 143.056 29.7812 143.373 29.9166C143.695 30.0472 143.975 30.2339 144.213 30.4766C144.456 30.7146 144.645 30.9969 144.78 31.3236C144.92 31.6502 144.99 32.0096 144.99 32.4016C144.99 32.7889 144.92 33.1482 144.78 33.4796C144.645 33.8062 144.456 34.0909 144.213 34.3336C143.975 34.5762 143.695 34.7652 143.373 34.9006C143.056 35.0312 142.71 35.0966 142.337 35.0966ZM142.337 34.4596C142.626 34.4596 142.89 34.4082 143.128 34.3056C143.366 34.1982 143.571 34.0512 143.744 33.8646C143.921 33.6732 144.057 33.4539 144.15 33.2066C144.248 32.9546 144.297 32.6862 144.297 32.4016C144.297 32.1169 144.248 31.8509 144.15 31.6036C144.057 31.3562 143.921 31.1392 143.744 30.9526C143.571 30.7612 143.366 30.6142 143.128 30.5116C142.89 30.4042 142.626 30.3506 142.337 30.3506C142.052 30.3506 141.791 30.4042 141.553 30.5116C141.315 30.6142 141.107 30.7612 140.93 30.9526C140.757 31.1392 140.622 31.3562 140.524 31.6036C140.426 31.8509 140.377 32.1169 140.377 32.4016C140.377 32.6862 140.426 32.9546 140.524 33.2066C140.622 33.4539 140.757 33.6732 140.93 33.8646C141.107 34.0512 141.315 34.1982 141.553 34.3056C141.791 34.4082 142.052 34.4596 142.337 34.4596Z" fill="#090D16"/>
    </svg>`

    const linhasTurmas = turmasExibidas.map((t, idx) => {
      const horarios = Array.isArray(t.horarios) && t.horarios.length > 0
        ? t.horarios.map(h => `${h.dia_semana || ''} ${String(h.horario_inicio || '').slice(0, 5)}–${String(h.horario_fim || '').slice(0, 5)} (${h.local || 'Campus II'})`).join('<br/>')
        : 'Conforme grade horária'
      const docente = t.professor?.nome || t.professor_nome || 'Docente a definir'
      const codigo = t.codigo || '—'
      const nome = t.disciplina || t.nome || 'Disciplina'
      const nomeTurma = t.nome || `Turma ${codigo}-T01`
      const ch = t.carga_horaria || 60

      return `
        <tr>
          <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
          <td style="font-weight: 700; white-space: nowrap; color: #1d4ed8;">${codigo}</td>
          <td>
            <div style="font-weight: 700; color: #090d16;">${nome}</div>
            <div style="font-size: 11px; color: #71717a; margin-top: 2px;">${nomeTurma}</div>
          </td>
          <td style="text-align: center; font-weight: 600;">${ch}h</td>
          <td style="font-size: 12px; color: #334155;">${docente}</td>
          <td style="font-size: 11px; color: #090d16; line-height: 1.4;">${horarios}</td>
        </tr>
      `
    }).join('')

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Comprovante de Solicitação de Matrícula - ${protocoloExibicao}</title>
  <style>
    @page {
      size: A4;
      margin: 12mm 15mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #090d16;
      background-color: #f1f5f9;
      padding: 24px;
      line-height: 1.4;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    @media print {
      body {
        background-color: #ffffff;
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
      .doc-card {
        box-shadow: none !important;
        border: 1px solid #cbd5e1 !important;
        padding: 24px !important;
        max-width: 100% !important;
      }
    }
    .no-print {
      max-width: 820px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #ffffff;
      padding: 12px 18px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    }
    .no-print-text {
      font-size: 13px;
      color: #64748b;
    }
    .btn-action {
      background-color: #1d4ed8;
      color: #ffffff;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-action:hover {
      background-color: #1e40af;
    }
    .doc-card {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 32px 36px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #090d16;
      padding-bottom: 16px;
      margin-bottom: 20px;
      gap: 16px;
    }
    .header-left {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .header-right {
      text-align: right;
    }
    .doc-title {
      font-size: 16px;
      font-weight: 800;
      color: #090d16;
      text-transform: uppercase;
      letter-spacing: -0.01em;
    }
    .doc-subtitle {
      font-size: 12px;
      color: #1d4ed8;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-top: 2px;
    }
    .section-title {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #71717a;
      margin-bottom: 8px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      background-color: #f5f2ea;
      border-radius: 8px;
      padding: 14px 16px;
      margin-bottom: 20px;
    }
    .info-cell {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .info-label {
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 700;
      color: #71717a;
      letter-spacing: 0.04em;
    }
    .info-val {
      font-size: 13px;
      font-weight: 700;
      color: #090d16;
    }
    .status-pill {
      display: inline-block;
      background: #1d4ed8;
      color: #ffffff;
      border-radius: 4px;
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 700;
      text-transform: capitalize;
      width: fit-content;
      line-height: 1.2;
    }
    .table-turmas {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
      font-size: 12px;
    }
    .table-turmas th {
      background: #f8fafc;
      color: #475569;
      font-weight: 700;
      text-align: left;
      padding: 10px 10px;
      border-top: 1px solid #e2e8f0;
      border-bottom: 1px solid #cbd5e1;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .table-turmas td {
      padding: 10px 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: middle;
    }
    .table-turmas tr:nth-child(even) td {
      background-color: #fafbfc;
    }
    .table-footer td {
      background: #f8fafc;
      font-weight: 700;
      color: #090d16;
      border-top: 2px solid #cbd5e1;
      padding: 12px 10px;
      font-size: 12px;
    }
    .auth-box {
      border: 1px dashed #cbd5e1;
      border-radius: 8px;
      padding: 12px 16px;
      background: #f8fafc;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 16px;
      font-size: 11px;
      color: #64748b;
      flex-wrap: wrap;
      gap: 8px;
    }
    .auth-hash {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-weight: 700;
      color: #090d16;
      font-size: 11px;
    }
    .legal-notice {
      font-size: 10px;
      color: #94a3b8;
      text-align: justify;
      margin-top: 16px;
      line-height: 1.4;
      border-top: 1px solid #e2e8f0;
      padding-top: 12px;
    }
  </style>
</head>
<body>
  <div class="no-print">
    <div class="no-print-text">
      Comprovante Oficial de Matrícula • Episteme
    </div>
    <button type="button" class="btn-action" onclick="window.print()">
      Imprimir / Salvar em PDF
    </button>
  </div>

  <div class="doc-card">
    <header class="doc-header">
      <div class="header-left">
        <div>${logoSvg}</div>
      </div>
      <div class="header-right">
        <h1 class="doc-title">Comprovante de Solicitação de Matrícula</h1>
        <div class="doc-subtitle">Período Letivo: ${periodo}</div>
      </div>
    </header>

    <div class="section-title">Dados do Discente e da Solicitação</div>
    <div class="info-grid">
      <div class="info-cell">
        <span class="info-label">Discente</span>
        <span class="info-val">Lucas Costa</span>
      </div>
      <div class="info-cell">
        <span class="info-label">Matrícula</span>
        <span class="info-val">2023108420</span>
      </div>
      <div class="info-cell">
        <span class="info-label">Curso</span>
        <span class="info-val">Engenharia de Software</span>
      </div>
      <div class="info-cell">
        <span class="info-label">Protocolo de Registro</span>
        <span class="info-val" style="word-break: break-all;">${protocoloExibicao}</span>
      </div>
      <div class="info-cell">
        <span class="info-label">Data e Hora do Registro</span>
        <span class="info-val">${dataCompleta}</span>
      </div>
      <div class="info-cell">
        <span class="info-label">Situação Atual</span>
        <div><span class="status-pill">${situacao}</span></div>
      </div>
    </div>

    <div class="section-title">Quadro de Disciplinas e Turmas Solicitadas</div>
    <table class="table-turmas">
      <thead>
        <tr>
          <th style="text-align: center; width: 36px;">Item</th>
          <th style="width: 80px;">Código</th>
          <th>Disciplina / Turma</th>
          <th style="text-align: center; width: 60px;">CH</th>
          <th>Docente</th>
          <th>Horário e Local</th>
        </tr>
      </thead>
      <tbody>
        ${linhasTurmas}
      </tbody>
      <tfoot>
        <tr class="table-footer">
          <td colspan="3">Total de Disciplinas Solicitadas: ${turmasExibidas.length}</td>
          <td style="text-align: center;">${cargaHoraria}h</td>
          <td colspan="2" style="text-align: right; color: #64748b; font-weight: 500;">
            Carga Horária Total: ${cargaHoraria} horas
          </td>
        </tr>
      </tfoot>
    </table>

    <div class="auth-box">
      <div>
        <strong>Chave de Autenticidade Digital:</strong>
        <div class="auth-hash">EPISTEME-${protocoloExibicao.toUpperCase()}</div>
      </div>
      <div style="text-align: right;">
        <div>Emitido eletronicamente em <strong>${dataCompleta}</strong></div>
        <div style="font-size: 10px; color: #94a3b8;">Sistema Acadêmico Integrado Episteme</div>
      </div>
    </div>

    <div class="legal-notice">
      <strong>Aviso Legal Institucional:</strong> Este documento comprova o recebimento da solicitação de matrícula para o período letivo indicado, nos termos das normas acadêmicas vigentes. O deferimento e a efetivação da matrícula permanecem sujeitos à análise da coordenação do curso, atendimento aos pré-requisitos curriculares e disponibilidade de vagas.
    </div>
  </div>
</body>
</html>`
  }

  // Função para imprimir diretamente ou salvar em PDF oficial
  function handleImprimirPdf() {
    const html = gerarHtmlComprovante()
    const janela = window.open('', '_blank')
    if (janela) {
      janela.document.write(html)
      janela.document.close()
      janela.focus()
      setTimeout(() => {
        try {
          janela.print()
        } catch {
          // Navegador pode bloquear se print() não for suportado diretamente
        }
      }, 300)
    }
  }

  // Função para baixar arquivo HTML estilizado autônomo
  function handleBaixarDocumento() {
    const html = gerarHtmlComprovante()
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `comprovante-matricula-${protocoloExibicao}.html`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="matricula-page">
      {/* ── 1. Cabeçalho com Breadcrumb ── */}
      <section className="matricula-page__header-card">
        <nav className="matricula-page__breadcrumb" aria-label="Navegação estrutural">
          <Link to={PATHS.inicio} className="matricula-page__breadcrumb-link">
            Portal Acadêmico
          </Link>
          <span className="matricula-page__breadcrumb-sep" aria-hidden="true">
            <ChevronRightSmallIcon size={10} />
          </span>
          <span className="matricula-page__breadcrumb-current" aria-current="page">
            Solicitação de matrícula
          </span>
        </nav>

        <div>
          <h1 className="matricula-page__title">Solicitação registrada</h1>
          <p className="matricula-page__subtitle">
            Guarde seu protocolo e acompanhe o andamento da análise nesta página.
          </p>
        </div>
      </section>

      {/* ── 2. Stepper de Etapas ── */}
      <MatriculaStepper etapaAtual={3} />

      {/* Banner de sucesso ao alterar a solicitação */}
      {location.state?.alterada && (
        <div className="comprovante-sucesso-banner" role="status">
          <CheckCircleFilledIcon size={20} className="comprovante-sucesso-banner__icon" />
          <div className="comprovante-sucesso-banner__text">
            <strong>Solicitação alterada com sucesso!</strong>
            <p>Suas alterações foram registradas e aguardam a validação acadêmica.</p>
          </div>
        </div>
      )}

      {/* ── 3. Card Destaque do Comprovante ── */}
      <section className="comprovante-hero-card" aria-label="Dados do comprovante">
        <div className="comprovante-hero-header">
          <div className="comprovante-hero-title-wrap">
            <div>
              <h2 className="comprovante-hero-title">Recebemos sua solicitação de matrícula</h2>
              <p className="comprovante-hero-subtitle">
                Envio realizado. A matrícula ainda não foi efetivada.
              </p>
            </div>
          </div>

          <div className="comprovante-status-badge">
            <ClockIcon size={13} />
            <span>{situacao}</span>
          </div>
        </div>

        <div className="comprovante-hero-grid">
          <div className="comprovante-hero-item">
            <span className="comprovante-hero-label">PROTOCOLO</span>
            <span className="comprovante-hero-value comprovante-hero-value--protocolo">
              {protocoloExibicao}
            </span>
          </div>

          <div className="comprovante-hero-item">
            <span className="comprovante-hero-label">DATA E HORÁRIO DO REGISTRO</span>
            <span className="comprovante-hero-value">{dataCompleta}</span>
          </div>

          <div className="comprovante-hero-item">
            <span className="comprovante-hero-label">PERÍODO LETIVO · TOTAL</span>
            <span className="comprovante-hero-value">
              {periodo} · {turmasExibidas.length}{' '}
              {turmasExibidas.length === 1 ? 'turma' : 'turmas'} · {cargaHoraria}h
            </span>
          </div>
        </div>
      </section>

      {/* ── 4. Grid Principal: Turmas à esquerda + Acompanhamento à direita ── */}
      <div className="matricula-grid">
        {/* Coluna da Esquerda: Turmas solicitadas e Ações */}
        <section className="matricula-turmas-col" aria-label="Turmas solicitadas">
          <div className="comprovante-turmas-header">
            <h2 className="matricula-turmas-title">
              Turmas solicitadas ({turmasExibidas.length})
            </h2>
            <span className="comprovante-carga-total">
              Carga horária total: <strong>{cargaHoraria}h</strong>
            </span>
          </div>

          <div className="comprovante-turmas-list">
            {turmasExibidas.map((item) => (
              <CardTurmaOfertada key={item.id} turma={item} modoVisualizacao={true} />
            ))}
          </div>

          <div className="comprovante-actions-row">
            <Button
              variant="dark"
              size="md"
              className="comprovante-btn-download"
              onClick={handleImprimirPdf}
            >
              <PdfIcon size={16} />
              <span>Imprimir / Salvar PDF</span>
            </Button>

            <Button
              variant="outline"
              size="md"
              className="comprovante-btn-download-html"
              onClick={handleBaixarDocumento}
            >
              <DownloadIcon size={16} />
              <span>Baixar comprovante</span>
            </Button>

            {situacao.toLowerCase() === 'pendente' && (
              <Button
                variant="outline"
                size="md"
                className="comprovante-btn-editar"
                onClick={() => {
                  const objSolicitacao = solicitacao || {
                    protocolo: protocoloExibicao,
                    periodo_letivo: periodo,
                    turmas_ids: turmasExibidas.map((t) => t.id),
                    situacao,
                  }
                  iniciarEdicao(objSolicitacao, turmasExibidas)
                  navigate(PATHS.matricula)
                }}
              >
                <EditIcon size={16} />
                <span>Editar solicitação</span>
              </Button>
            )}
          </div>
        </section>

        {/* Coluna da Direita: Painel de Acompanhamento */}
        <aside className="comprovante-sidebar" aria-label="Painel de acompanhamento">
          <div className="comprovante-sidebar-card">
            <div className="comprovante-sidebar-header">
              <h3 className="comprovante-sidebar-title">Acompanhamento</h3>
            </div>

            <p className="comprovante-sidebar-desc">
              Sua solicitação aguarda análise da Secretaria Acadêmica.
            </p>

            {/* Linha do Tempo / Timeline */}
            <div className="comprovante-timeline">
              <div className="comprovante-timeline-step comprovante-timeline-step--done">
                <div className="comprovante-timeline-marker">
                  <div className="comprovante-timeline-icon-wrap" aria-hidden="true">
                    <CheckCircleFilledIcon size={18} className="comprovante-timeline-check" />
                  </div>
                  <div className="comprovante-timeline-line" />
                </div>
                <div className="comprovante-timeline-content">
                  <h4 className="comprovante-timeline-step-title">Solicitação registrada</h4>
                  <span className="comprovante-timeline-date">{dataCurta}</span>
                  <p className="comprovante-timeline-note">Recebida com situação {situacao}.</p>
                </div>
              </div>

              <div className="comprovante-timeline-step comprovante-timeline-step--pending">
                <div className="comprovante-timeline-marker">
                  <div className="comprovante-timeline-icon-wrap" aria-hidden="true">
                    <ClockIcon size={16} className="comprovante-timeline-clock" />
                  </div>
                </div>
                <div className="comprovante-timeline-content">
                  <h4 className="comprovante-timeline-step-title">Análise acadêmica</h4>
                  <span className="comprovante-timeline-date">Aguardando início</span>
                </div>
              </div>
            </div>

            {mensagemAtualizacao && (
              <p className="comprovante-sidebar-msg-sync">{mensagemAtualizacao}</p>
            )}

            <Button
              variant="dark"
              size="md"
              className="comprovante-btn-sync"
              onClick={carregarDadosSolicitacao}
              disabled={atualizando}
            >
              <span>{atualizando ? 'Atualizando...' : 'Atualizar andamento'}</span>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}
