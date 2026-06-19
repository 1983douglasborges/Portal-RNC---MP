import { User, Rnc } from './types';

export const SYSTEM_USERS: User[] = [
  {
    id: 'douglas_admin',
    username: 'douglas.borges@br.tuv.com',
    password: 'TUV@2026',
    name: 'Douglas Borges (Administrador)',
    role: 'ADMIN',
    organization: 'TÜV Rheinland (Administrador)',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=faces',
  },
  {
    id: 'renato',
    username: 'renato',
    password: '123',
    name: 'Renato Silva (Gerenciadora)',
    role: 'NOTIFICANTE',
    organization: 'TÜV Rheinland (Gerenciadora)',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
  },
  {
    id: 'carlos',
    username: 'carlos',
    password: '123',
    name: 'Carlos Oliveira (Tech Builder)',
    role: 'NOTIFICADO',
    organization: 'Tech Builder',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces',
  },
  {
    id: 'douglas_concrete',
    username: 'douglas',
    password: '123',
    name: 'Douglas Silva (Concrete S.A.)',
    role: 'NOTIFICADO',
    organization: 'Concrete S.A.',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=faces',
  },
  {
    id: 'mariana',
    username: 'mariana',
    password: '123',
    name: 'Mariana Costa (Cliente)',
    role: 'CLIENTE',
    organization: 'Cliente S.A. (PetroCorp)',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=faces',
  },
  {
    id: 'fiscal_campo',
    username: 'fiscal.campo@br.tuv.com',
    password: '123',
    name: 'Marcos Souza (Fiscal de Campo)',
    role: 'FISCAL',
    organization: 'TÜV Rheinland',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=100&h=100&fit=crop&crop=faces',
  }
];

export const CONSTRUTORAS = [
  'Tech Builder',
  'Concrete S.A.',
  'Construtora Souza',
  'Mendes Engenharia'
];

export const INITIAL_RNCS: Rnc[] = [
  {
    id: 'rnc-001',
    numero: '380_ASC_TB_NC_009',
    construtora: 'Tech Builder',
    dataEmissao: '2026-06-05',
    rietNo: 'CRS_CAS_081',
    itemRiet: 'Item 4.1.2 - Segurança',
    descricaoNaoConformidade: 'Projeto CPQ Spot - Na data do dia 05/06/2026, devido a falta de documentação obrigatória que não foi apresentada para o fiscal de obra (APR, DDS, PAE) no local da atividade na Avenida John Boid Dunlop - Campinas - SP. Na atividade de furo direcional (MND).',
    evidenciasAbertura: [
      {
        id: 'ev-1',
        url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=60',
        description: 'FOTO 01: Local da atividade, sem a documentação obrigatória em campo.',
        type: 'image',
        uploadedBy: 'renato',
        createdAt: '2026-06-05T09:34:00Z'
      }
    ],
    assinaturaGerenciadoraAbertura: {
      isSigned: true,
      signerName: 'Renato Silva',
      signerTitle: 'Técnico de Segurança do Trabalho - Reg. MTe/SP-406',
      date: '2026-06-05',
      dataUrl: 'SimulatedSignatureGerenciadora'
    },
    assinaturaConstrutoraRecebimento: {
      isSigned: true,
      signerName: 'Carlos Oliveira',
      signerTitle: 'Engenheiro Residente',
      date: '2026-06-05',
      dataUrl: 'SimulatedSignatureConstrutora'
    },
    // Progress is filled with actions proposed
    disposicaoSelecionada: 'reparar',
    acaoImediataDescricao: 'Intervenção imediata e paralisação das atividades para elaboração e assinatura de toda a documentação obrigatória das frentes de trabalho.',
    assinaturaConstrutoraDisposicao: {
      isSigned: true,
      signerName: 'Carlos Oliveira',
      signerTitle: 'Engenheiro Residente',
      date: '2026-06-06',
      dataUrl: 'SimulatedSignatureConstrutora'
    },
    assinaturaGerenciadoraDisposicao: {
      isSigned: true,
      signerName: 'Renato Silva',
      signerTitle: 'Supervisor de Obras',
      date: '2026-06-06',
      dataUrl: 'SimulatedSignatureGerenciadora'
    },
    causaRaizDescricao: 'Falha de comunicação interna na distribuição diária das ordens de serviço e pressa da equipe em campo para iniciar o furo direcional antes da chegada do engenheiro de segurança com as pastas físicas.',
    temAcoesCorretivas: 'sim',
    acoesCorretivasDescricao: 'Implantação de um sistema digital onde as ferramentas APR e DDS devem ser assinadas via tablet corporativo antes do deslocamento de qualquer equipe para o campo. Inspeção semanal surpresa nas frentes de trabalho.',
    prazoImplementacao: '2026-06-12',
    prazoVerificacaoEficacia: '2026-06-19',
    evidenciasAcoesCorretivas: [
      {
        id: 'ev-2',
        url: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=60',
        description: 'FOTO 02: Tablet e documentação do dia verificados e assinados eletronicamente na frente de furo direcional.',
        type: 'image',
        uploadedBy: 'carlos',
        createdAt: '2026-06-11T14:20:00Z'
      }
    ],
    assinaturaConstrutoraAcoes: {
      isSigned: true,
      signerName: 'Carlos Oliveira',
      signerTitle: 'Engenheiro Residente',
      date: '2026-06-11',
      dataUrl: 'SimulatedSignatureConstrutoraAcoes'
    },
    assinaturaGerenciadoraAcoes: {
      isSigned: false,
      signerName: '',
      signerTitle: '',
      date: ''
    },
    status: 'PENDING_NOTIFICANTE_EVALUATION' as any,
    history: [
      {
        status: 'DRAFT',
        updatedBy: 'renato',
        updatedAt: '2026-06-05T09:30:00Z',
        comment: 'Abertura da RNC criada devido à ausência de APR no local.'
      },
      {
        status: 'PENDING_NOTIFICADO_RECEIPT',
        updatedBy: 'renato',
        updatedAt: '2026-06-05T09:35:00Z',
        comment: 'Enviada para recebimento da Construtora Tech Builder.'
      },
      {
        status: 'PENDING_NOTIFICADO_PROPOSAL',
        updatedBy: 'carlos',
        updatedAt: '2026-06-05T14:10:00Z',
        comment: 'Recebimento assinado por Carlos Oliveira.'
      },
      {
        status: 'PENDING_NOTIFICANTE_EVALUATION',
        updatedBy: 'carlos',
        updatedAt: '2026-06-11T16:00:00Z',
        comment: 'Causas mapeadas e ações corretivas enviadas para avaliação.'
      }
    ],
    createdAt: '2026-06-05T09:30:00Z',
    createdBy: 'renato',
    clienteAssinaturaRequerida: 'sim',
    assinaturaGerenciadoraFinal: { isSigned: false, signerName: '', signerTitle: '', date: '' },
    assinaturaClienteFinal: { isSigned: false, signerName: '', signerTitle: '', date: '' }
  },
  {
    id: 'rnc-002',
    numero: '381_ASC_CS_NC_010',
    construtora: 'Concrete S.A.',
    dataEmissao: '2026-06-10',
    rietNo: 'CRS_CAS_095',
    itemRiet: 'Item 5.1 - Materiais',
    descricaoNaoConformidade: 'Detecção de rachaduras estruturais finas em três vigas do Bloco B durante a desforma precoce de concreto, indicando possível inconformidade no processo de cura úmida obrigatória.',
    evidenciasAbertura: [],
    assinaturaGerenciadoraAbertura: {
      isSigned: true,
      signerName: 'Renato Silva',
      signerTitle: 'Técnico de Segurança do Trabalho - Reg. MTe/SP-406',
      date: '2026-06-10',
      dataUrl: 'SimulatedSignatureGerenciadora'
    },
    assinaturaConstrutoraRecebimento: {
      isSigned: false,
      signerName: '',
      signerTitle: '',
      date: ''
    },
    status: 'PENDING_NOTIFICADO_RECEIPT' as any,
    assinaturaConstrutoraDisposicao: { isSigned: false, signerName: '', signerTitle: '', date: '' },
    assinaturaGerenciadoraDisposicao: { isSigned: false, signerName: '', signerTitle: '', date: '' },
    evidenciasAcoesCorretivas: [],
    assinaturaConstrutoraAcoes: { isSigned: false, signerName: '', signerTitle: '', date: '' },
    assinaturaGerenciadoraAcoes: { isSigned: false, signerName: '', signerTitle: '', date: '' },
    history: [
      {
        status: 'DRAFT',
        updatedBy: 'renato',
        updatedAt: '2026-06-10T10:15:00Z'
      },
      {
        status: 'PENDING_NOTIFICADO_RECEIPT',
        updatedBy: 'renato',
        updatedAt: '2026-06-10T10:20:00Z',
        comment: 'Aguardando termo de recebimento da Concrete S.A.'
      }
    ],
    createdAt: '2026-06-10T10:15:00Z',
    createdBy: 'renato',
    clienteAssinaturaRequerida: 'nao',
    assinaturaGerenciadoraFinal: { isSigned: false, signerName: '', signerTitle: '', date: '' },
    assinaturaClienteFinal: { isSigned: false, signerName: '', signerTitle: '', date: '' }
  }
];
