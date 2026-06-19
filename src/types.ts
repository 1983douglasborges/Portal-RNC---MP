/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'NOTIFICANTE' | 'NOTIFICADO' | 'CLIENTE' | 'ADMIN' | 'FISCAL';

export interface User {
  id: string;
  username: string;
  password?: string;
  name: string;
  role: UserRole;
  organization: string; // e.g. "Gerenciadora", "Tech Builder", "Concrete S.A.", "Cliente Corp"
  avatar?: string;
}

export type RncStatus =
  | 'DRAFT'
  | 'PENDING_NOTIFICADO_RECEIPT'      // Encomatizado ao Notificado, esperando assinar recebimento
  | 'PENDING_NOTIFICADO_PROPOSAL'     // Notificado recebeu, agora preenche Disposição, Ações Corretivas e envia
  | 'PENDING_NOTIFICANTE_EVALUATION'  // Enviou para avaliação do Notificante (Gerenciadora)
  | 'NOTIFICADO_REVISION'             // Recusado por Notificante ou Cliente, aguardando revisão do Notificado
  | 'PENDING_CLIENT_APPROVAL'         // Aprovado pelo Notificante, aguardando Cliente
  | 'CLOSED_APPROVED';                // Totalmente aprovado

export type DisposicaoOption = 'usar_como_esta' | 'reparar' | 'retrabalhar' | 'reprovar';

export interface Attachment {
  id: string;
  url: string; // Base64 or object URL or placeholder
  description: string;
  type: 'image' | 'video';
  uploadedBy: string; // username
  createdAt: string;
}

export interface Signature {
  isSigned: boolean;
  signerName: string;
  signerTitle: string;
  date: string;
  dataUrl?: string; // canvas drawing if they sign, or simulated text seal
}

export interface Rnc {
  id: string;
  numero: string; // e.g. 380_ASC_TB_NC_009
  construtora: string; // Target Construtora organization
  dataEmissao: string;
  rietNo?: string;
  itemRiet?: string;
  descricaoNaoConformidade: string;
  
  // Section 1 evidence (Abertura)
  evidenciasAbertura: Attachment[];
  
  // Signatures on Opening Section
  assinaturaGerenciadoraAbertura: Signature;
  assinaturaConstrutoraRecebimento: Signature;

  // Section 2 - Disposição / Ação Imediata
  disposicaoSelecionada?: DisposicaoOption;
  acaoImediataDescricao?: string;
  
  // Signatures Aceite da Disposição / Ação Imediata
  assinaturaConstrutoraDisposicao: Signature;
  assinaturaGerenciadoraDisposicao: Signature;

  // Section 3 - Causa Raiz
  causaRaizDescricao?: string;

  // Section 4 - Ações Corretivas
  temAcoesCorretivas?: 'sim' | 'nao';
  acoesCorretivasDescricao?: string;
  prazoImplementacao?: string;
  prazoVerificacaoEficacia?: string;
  evidenciasAcoesCorretivas: Attachment[];
  
  // Signatures Ações Corretivas
  assinaturaConstrutoraAcoes: Signature;
  assinaturaGerenciadoraAcoes: Signature;

  // Section 5 - Verificação de Eficácia (by Notificante)
  eficaciaConfirmada?: 'sim' | 'nao';
  eficaciaJustificativa?: string;

  // Section 6 - Necessidades de Mudanças no SG
  mudancaProcedimentos?: 'sim' | 'nao';
  mudancaProcedimentosDetalhes?: string;
  atualizacaoRiscosOportunidades?: 'sim' | 'nao';
  atualizacaoRiscosOportunidadesDetalhes?: string;

  // Section 7 - Encerramento
  encerramentoAprovado?: 'sim' | 'nao';
  encerramentoObservações?: string;
  
  // Final Signatures
  assinaturaGerenciadoraFinal: Signature;
  clienteAssinaturaRequerida: 'sim' | 'nao';
  assinaturaClienteFinal: Signature;

  // Workflow tracking
  status: RncStatus;
  history: {
    status: RncStatus;
    updatedBy: string;
    updatedAt: string;
    comment?: string;
  }[];
  
  createdAt: string;
  createdBy: string;
}

export interface RncWithStatus {
  // Helpers to hold simple types
  id: string;
  status: RncStatus;
}
