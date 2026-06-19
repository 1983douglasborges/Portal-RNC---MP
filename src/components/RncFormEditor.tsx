import React, { useState, useEffect } from 'react';
import { Rnc, User, DisposicaoOption, Attachment, Signature } from '../types';
import { SYSTEM_USERS, CONSTRUTORAS } from '../mockData';
import { 
  Building2, Calendar, FileText, Send, CheckCircle, AlertTriangle, AlertCircle, 
  HelpCircle, Image as ImageIcon, Video as VideoIcon, Trash2, ShieldCheck, 
  ChevronRight, Lock, Printer, Download, Eye, FileSpreadsheet, RefreshCw
} from 'lucide-react';
import SignatureModal from './SignatureModal';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

interface RncFormEditorProps {
  rnc: Rnc;
  currentUser: User;
  onUpdateRnc: (updated: Rnc) => void;
  onStatusChange: (newStatus: any, comment?: string) => void;
  onDeleteRnc?: (rncId: string) => void;
}

export default function RncFormEditor({ rnc, currentUser, onUpdateRnc, onStatusChange, onDeleteRnc }: RncFormEditorProps) {
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Clear validation error when RNC switches
  useEffect(() => {
    setValidationError(null);
  }, [rnc?.id]);

  const triggerError = (msg: string) => {
    setValidationError(msg);
    setTimeout(() => {
      const el = document.getElementById('validation-error-banner');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
      }
    }, 50);
  };

  const [activeSignatureField, setActiveSignatureField] = useState<{
    field: string;
    label: string;
    defaultName: string;
    defaultTitle: string;
  } | null>(null);

  // For attachment description edits
  const [newOpeningPhoto, setNewOpeningPhoto] = useState<string>('');
  const [newOpeningDesc, setNewOpeningDesc] = useState<string>('');
  const [newActionPhoto, setNewActionPhoto] = useState<string>('');
  const [newActionDesc, setNewActionDesc] = useState<string>('');

  const [instanceId] = useState(() => 'rnc_inst_' + Math.random().toString(36).substring(2, 9));

  const isAdmin = currentUser.role === 'ADMIN';
  const isNotificante = currentUser.role === 'NOTIFICANTE' || isAdmin;
  const isNotificado = (currentUser.role === 'NOTIFICADO' && rnc.construtora === currentUser.organization) || isAdmin;
  const isClient = currentUser.role === 'CLIENTE' || isAdmin;

  // State checks for fields eligibility
  const canEditOpening = rnc.status === 'DRAFT' && isNotificante;
  
  const canAcknowledgeReceipt = rnc.status === 'PENDING_NOTIFICADO_RECEIPT' && isNotificado;
  
  const canEditProposal = (rnc.status === 'PENDING_NOTIFICADO_PROPOSAL' || rnc.status === 'NOTIFICADO_REVISION') && isNotificado;
  
  const canEditEvaluation = rnc.status === 'PENDING_NOTIFICANTE_EVALUATION' && isNotificante;
  
  const canEditClientApproval = rnc.status === 'PENDING_CLIENT_APPROVAL' && isClient;

  // Sign helper
  const handleOpenSignature = (field: string, label: string) => {
    let name = currentUser.name.split(' (')[0];
    let title = '';
    
    if (currentUser.role === 'NOTIFICANTE') {
      title = 'Técnico / Supervisor (Gerenciadora)';
    } else if (currentUser.role === 'NOTIFICADO') {
      title = 'Responsável Técnico / Engenheiro (Construtora)';
    } else if (currentUser.role === 'CLIENTE') {
      title = 'Representante do Cliente';
    }

    setActiveSignatureField({ field, label, defaultName: name, defaultTitle: title });
  };

  const handleSaveSignature = (dataUrl: string, name: string, title: string) => {
    if (!activeSignatureField) return;

    const signatureObj: Signature = {
      isSigned: true,
      signerName: name,
      signerTitle: title,
      date: new Date().toLocaleDateString('pt-BR'),
      dataUrl
    };

    const updatedRnc = { ...rnc };
    const fieldKey = activeSignatureField.field;

    if (fieldKey === 'assinaturaGerenciadoraAbertura') {
      updatedRnc.assinaturaGerenciadoraAbertura = signatureObj;
    } else if (fieldKey === 'assinaturaConstrutoraRecebimento') {
      updatedRnc.assinaturaConstrutoraRecebimento = signatureObj;
    } else if (fieldKey === 'assinaturaConstrutoraDisposicao') {
      updatedRnc.assinaturaConstrutoraDisposicao = signatureObj;
    } else if (fieldKey === 'assinaturaGerenciadoraDisposicao') {
      updatedRnc.assinaturaGerenciadoraDisposicao = signatureObj;
    } else if (fieldKey === 'assinaturaConstrutoraAcoes') {
      updatedRnc.assinaturaConstrutoraAcoes = signatureObj;
    } else if (fieldKey === 'assinaturaGerenciadoraAcoes') {
      updatedRnc.assinaturaGerenciadoraAcoes = signatureObj;
    } else if (fieldKey === 'assinaturaGerenciadoraFinal') {
      updatedRnc.assinaturaGerenciadoraFinal = signatureObj;
    } else if (fieldKey === 'assinaturaClienteFinal') {
      updatedRnc.assinaturaClienteFinal = signatureObj;
    }

    onUpdateRnc(updatedRnc);
    setActiveSignatureField(null);
  };

  const updateField = (key: keyof Rnc, value: any) => {
    const updated = { ...rnc, [key]: value };
    onUpdateRnc(updated);
  };

  // Base64 file reader helper
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, targetList: 'abertura' | 'acoes') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const resultString = reader.result as string;
      const isVideo = file.type.startsWith('video/');
      const newAttachment: Attachment = {
        id: 'att_' + Date.now(),
        url: resultString,
        description: targetList === 'abertura' ? (newOpeningDesc || 'Evidência em campo') : (newActionDesc || 'Ação executada comprovada'),
        type: isVideo ? 'video' : 'image',
        uploadedBy: currentUser.username,
        createdAt: new Date().toISOString()
      };

      if (targetList === 'abertura') {
        const updatedList = [...(rnc.evidenciasAbertura || []), newAttachment];
        updateField('evidenciasAbertura', updatedList);
        setNewOpeningDesc('');
      } else {
        const updatedList = [...(rnc.evidenciasAcoesCorretivas || []), newAttachment];
        updateField('evidenciasAcoesCorretivas', updatedList);
        setNewActionDesc('');
      }
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = (targetList: 'abertura' | 'acoes', attachmentId: string) => {
    if (targetList === 'abertura') {
      const filtered = rnc.evidenciasAbertura.filter(a => a.id !== attachmentId);
      updateField('evidenciasAbertura', filtered);
    } else {
      const filtered = rnc.evidenciasAcoesCorretivas.filter(a => a.id !== attachmentId);
      updateField('evidenciasAcoesCorretivas', filtered);
    }
  };

  // Workflow Handlers
  const handleNotificanteSubmitToNotificado = () => {
    setValidationError(null);
    if (!rnc.construtora) {
      triggerError('Selecione a Construtora Notificada.');
      return;
    }
    if (!rnc.descricaoNaoConformidade.trim()) {
      triggerError('Descreva a não conformidade encontrada em campo.');
      return;
    }
    if (!rnc.assinaturaGerenciadoraAbertura.isSigned) {
      triggerError('Assine o preenchimento inicial no campo de Gerenciadora (Seção 1).');
      return;
    }
    onStatusChange('PENDING_NOTIFICADO_RECEIPT', 'Nova RNC emitida do campo.');
  };

  const handleNotificadoAcknowledgeReceived = () => {
    setValidationError(null);
    if (!rnc.assinaturaConstrutoraRecebimento.isSigned) {
      triggerError('Por favor, assine digitalmente e registre a data de recebimento da RNC na Seção 2 antes de avançar.');
      return;
    }
    onStatusChange('PENDING_NOTIFICADO_PROPOSAL', 'Recebimento formalizado pela Construtora.');
  };

  const handleNotificadoSubmitProposal = () => {
    setValidationError(null);
    if (!rnc.disposicaoSelecionada) {
      triggerError('Defina a Disposição / Ação Imediata recomendada na Seção 3.');
      return;
    }
    if (!rnc.acaoImediataDescricao?.trim()) {
      triggerError('Descreva detalhadamente a ação imediata realizada na Seção 3.');
      return;
    }
    if (!rnc.causaRaizDescricao?.trim()) {
      triggerError('Defina a Causa Raiz da não conformidade na Seção 4.');
      return;
    }
    if (!rnc.temAcoesCorretivas) {
      triggerError('Indique se há necessidade de Ações Corretivas na Seção 5.');
      return;
    }
    if (rnc.temAcoesCorretivas === 'sim') {
      if (!rnc.acoesCorretivasDescricao?.trim() || rnc.acoesCorretivasDescricao === 'Sem necessidade declarada.') {
        triggerError('Por favor, descreva detalhadamente as ações corretivas planejadas na Seção 5.');
        return;
      }
      if (!rnc.prazoImplementacao) {
        triggerError('Por favor, informe a data/prazo de implementação para o plano de ações corretivas na Seção 5.');
        return;
      }
      if (!rnc.prazoVerificacaoEficacia) {
        triggerError('Por favor, informe a data/prazo de verificação da eficácia das ações corretivas na Seção 5.');
        return;
      }
    } else if (rnc.temAcoesCorretivas === 'nao') {
      if (!rnc.acoesCorretivasDescricao?.trim() || rnc.acoesCorretivasDescricao === 'Sem necessidade declarada.') {
        triggerError('Por favor, descreva detalhadamente o porquê de não ser necessário um plano de ações corretivas na Seção 5 (o campo de descrição se mantém aberto para esta justificativa).');
        return;
      }
    }
    if (!rnc.assinaturaConstrutoraDisposicao.isSigned) {
      triggerError('Forneça a assinatura da Construtora no Aceite da Disposição (Seção 3).');
      return;
    }
    if (!rnc.assinaturaConstrutoraAcoes.isSigned) {
      triggerError('Forneça a assinatura da Construtora no campo de Ações Corretivas (Seção 5).');
      return;
    }

    onStatusChange('PENDING_NOTIFICANTE_EVALUATION', 'Soluções e causas submetidas para avaliação da Gerenciadora.');
  };

  const handleNotificanteEvaluate = (approved: boolean) => {
    setValidationError(null);
    if (approved) {
      if (!rnc.eficaciaConfirmada) {
        triggerError('Confirme se avalia a Eficácia das Ações Corretivas na Seção 6.');
        return;
      }
      if (!rnc.mudancaProcedimentos) {
        triggerError('Indique sobre a Necessidade de Mudanças nos Procedimentos na Seção 6.');
        return;
      }
      if (!rnc.atualizacaoRiscosOportunidades) {
        triggerError('Indique sobre a Atualização de Riscos e Oportunidades na Seção 6.');
        return;
      }
      if (!rnc.encerramentoObservações?.trim()) {
        triggerError('Preencha as observações/parecer de Encerramento na Seção 6.');
        return;
      }
      if (!rnc.assinaturaGerenciadoraFinal.isSigned) {
        triggerError('Por favor, assine eletronicamente o Encerramento como Gerenciadora na Seção 6 antes de aprovar.');
        return;
      }

      // If client signature required
      if (rnc.clienteAssinaturaRequerida === 'sim') {
        onStatusChange('PENDING_CLIENT_APPROVAL', 'Aprovado pela Gerenciadora. Encaminhado para a chancela final do Cliente.');
      } else {
        onStatusChange('CLOSED_APPROVED', 'Aprovado e encerrado diretamente (Assinatura do cliente marcada como não requerida).');
      }
    } else {
      // Rejection
      const reason = prompt('Informe a sua justificativa para a REPROVAÇÃO da resposta (este comentário guiará a revisão do notificado):');
      if (reason === null) return; // cancel
      if (!reason.trim()) {
        triggerError('Justificativa para reprovação é obrigatória.');
        return;
      }
      updateField('encerramentoAprovado', 'nao');
      updateField('encerramentoObservações', `Reprovado. Motivo: ${reason}`);
      onStatusChange('NOTIFICADO_REVISION', `Reprovado por Gerenciadora: ${reason}`);
    }
  };

  const handleClientEvaluate = (approved: boolean) => {
    setValidationError(null);
    if (approved) {
      if (!rnc.assinaturaClienteFinal.isSigned) {
        triggerError('Assine eletronicamente no campo CLIENTE/DATA (Seção 7) antes de concluir a homologação.');
        return;
      }
      onStatusChange('CLOSED_APPROVED', 'Aprovado e chancelado com total eficácia pelo Cliente final.');
    } else {
      const reason = prompt('Informe o motivo para a recusa do Cliente (o relatório retornará para a Construtora em revisão):');
      if (reason === null) return;
      if (!reason.trim()) {
        triggerError('Motivo da recusa é obrigatório.');
        return;
      }
      onStatusChange('NOTIFICADO_REVISION', `Recusado pelo representante do Cliente: ${reason}`);
    }
  };

  // Convert status keys to friendly text
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <span className="bg-gray-100 text-gray-800 border border-gray-300 text-xs px-3 py-1.5 rounded-full font-semibold">Rascunho de Abertura</span>;
      case 'PENDING_NOTIFICADO_RECEIPT':
        return <span className="bg-amber-50 text-amber-800 border border-amber-300 text-xs px-3 py-1.5 rounded-full font-semibold animate-pulse">Aguardando Aculte de Recebimento</span>;
      case 'PENDING_NOTIFICADO_PROPOSAL':
        return <span className="bg-yellow-50 text-yellow-800 border border-yellow-300 text-xs px-3 py-1.5 rounded-full font-semibold">Aguardando Diagnóstico & Ações</span>;
      case 'PENDING_NOTIFICANTE_EVALUATION':
        return <span className="bg-blue-50 text-blue-800 border border-blue-300 text-xs px-3 py-1.5 rounded-full font-semibold animate-pulse">Sob Avaliação da Gerenciadora</span>;
      case 'NOTIFICADO_REVISION':
        return <span className="bg-red-50 text-red-800 border border-red-300 text-xs px-3 py-1.5 rounded-full font-semibold">Reprovado / Em Revisão Tecnológica</span>;
      case 'PENDING_CLIENT_APPROVAL':
        return <span className="bg-purple-50 text-purple-800 border border-purple-300 text-xs px-3 py-1.5 rounded-full font-semibold animate-pulse font-mono">Aprovações do Cliente Final</span>;
      case 'CLOSED_APPROVED':
        return <span className="bg-green-50 text-green-800 border border-green-300 text-xs px-3 py-1.5 rounded-full font-semibold flex items-center gap-1"><ShieldCheck size={14}/> Totalmente Aprovada & Arquivada</span>;
      default:
        return null;
    }
  };

  // Trigger natural print view or high-quality direct PDF download
  const triggerPrintPdf = async () => {
    setValidationError(null);
    setIsGeneratingPdf(true);

    try {
      const element = document.getElementById('excel-document-container');
      if (!element) {
        throw new Error('Elemento do formulário não encontrado (excel-document-container).');
      }

      // Scroll element slightly to the top to avoid cutoff due to scrolled states
      element.scrollIntoView({ block: 'start' });

      // Clean captures with scale 2 for high density/quality text
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (clonedDoc) => {
          // Inside the cloned element, we can adjust visual elements for optimal prints
          const clonedEl = clonedDoc.getElementById('excel-document-container');
          if (clonedEl) {
            clonedEl.style.boxShadow = 'none';
            clonedEl.style.border = '2px solid #1e293b'; 
          }
        }
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      // Create JS PDF Instance using A4 standard format (210mm x 297mm)
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth(); // 210
      const pdfHeight = pdf.internal.pageSize.getHeight(); // 297

      // A4 printable margins: 8mm on left/right
      const margin = 8;
      const imgWidth = pdfWidth - (margin * 2); // 194
      
      // Scale height relative to captured canvas proportion
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      // Add page 1
      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= (pdfHeight - (margin * 2));

      // If document layout is longer than A4 size, segment dynamically in loop
      while (heightLeft > 0) {
        position = heightLeft - imgHeight + margin; 
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= (pdfHeight - (margin * 2));
      }

      const reportNumber = rnc.numero ? rnc.numero.replace(/\//g, '_') : `ID-${rnc.id}`;
      pdf.save(`RNC_${reportNumber}_Relatorio_Auditoria.pdf`);
    } catch (err) {
      console.error('Erro na renderização nativa de PDF. Ativando backup do navegador:', err);
      // Fallback
      window.focus();
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const getProgressWidth = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return '12%';
      case 'PENDING_NOTIFICADO_RECEIPT':
        return '25%';
      case 'PENDING_NOTIFICADO_PROPOSAL':
      case 'NOTIFICADO_REVISION':
        return '50%';
      case 'PENDING_NOTIFICANTE_EVALUATION':
        return '75%';
      case 'PENDING_CLIENT_APPROVAL':
        return '88%';
      case 'CLOSED_APPROVED':
        return '100%';
      default:
        return '12%';
    }
  };

  const isStepActive = (step: number, status: string) => {
    if (step === 1) return true;
    if (step === 2) return status !== 'DRAFT' && status !== 'PENDING_NOTIFICADO_RECEIPT';
    if (step === 3) return status === 'PENDING_NOTIFICANTE_EVALUATION' || status === 'PENDING_CLIENT_APPROVAL' || status === 'CLOSED_APPROVED';
    if (step === 4) return status === 'PENDING_CLIENT_APPROVAL' || status === 'CLOSED_APPROVED';
    return false;
  };

  return (
    <div className="space-y-6">
      
      {/* Action panel at the top (dynamic state steps assistant with embedded progress indicators) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 no-print" id="workflow-assistant-panel">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-base font-bold text-slate-900 font-sans tracking-tight">Gestor de Fluxo de Trabalho</h2>
              {getStatusBadge(rnc.status)}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
              {rnc.status === 'DRAFT' && 'Preencha o incidente com detalhes e fotos iniciais e assine.'}
              {rnc.status === 'PENDING_NOTIFICADO_RECEIPT' && 'A Construtora deve assinar o Recebimento da RNC.'}
              {rnc.status === 'PENDING_NOTIFICADO_PROPOSAL' && 'A Construtora deve mapear Causas, Disposição, Ações Corretivas, assinar e enviar.'}
              {rnc.status === 'NOTIFICADO_REVISION' && 'Houve reprovação. A Construtora deve ajustar os campos, obter novas evidências e reenviar.'}
              {rnc.status === 'PENDING_NOTIFICANTE_EVALUATION' && 'Inspeção de eficácia pelas frentes da Gerenciadora. Valide ou Reprove.'}
              {rnc.status === 'PENDING_CLIENT_APPROVAL' && 'Aguardando o crivo do Cliente Final para o arquivamento definitivo.'}
              {rnc.status === 'CLOSED_APPROVED' && 'Nenhuma ação restante necessária. O PDF completo está disponível para arquivamento ou download.'}
              <span className="block mt-1 font-semibold text-blue-700 bg-blue-50/75 border border-blue-100 rounded-lg px-2.5 py-1.5 w-fit">
                ✦ NOTA: Os botões de submissão, aprovação, reprovação e impressão/exportação de PDF foram movidos para a seção de fechamento no <strong>final da página</strong> para garantir a leitura e preenchimento de todos os dados do relatório antes do envio.
              </span>
            </p>
          </div>
        </div>

        {/* Sleek Progress Flow Track Bar */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <div className="relative max-w-3xl mx-auto px-4">
            {/* Background Line */}
            <div className="absolute top-4 left-4 right-4 h-0.5 bg-slate-100 -translate-y-1/2"></div>
            {/* Active Highlight Line */}
            <div 
              className="absolute top-4 left-4 h-0.5 bg-blue-600 -translate-y-1/2 transition-all duration-500"
              style={{ width: `calc(${getProgressWidth(rnc.status)} - 2rem)` }}
            ></div>

            {/* Steps Bubble triggers */}
            <div className="relative z-10 flex justify-between items-center text-center">
              
              <div className="flex flex-col items-center gap-1.5 bg-white px-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                  isStepActive(1, rnc.status)
                    ? "bg-blue-600 border-blue-600 text-white shadow-sm scale-110"
                    : "bg-white border-slate-200 text-slate-400"
                }`}>
                  1
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-tight ${
                  isStepActive(1, rnc.status) ? "text-blue-900" : "text-slate-400"
                }`}>
                  Emissão
                </span>
                <span className="text-[8px] text-slate-400 font-sans tracking-wide">Notificante</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 bg-white px-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                  isStepActive(2, rnc.status)
                    ? "bg-blue-600 border-blue-600 text-white shadow-sm scale-110"
                    : "bg-white border-slate-200 text-slate-400"
                }`}>
                  2
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-tight ${
                  isStepActive(2, rnc.status) ? "text-blue-900" : "text-slate-400"
                }`}>
                  Solução
                </span>
                <span className="text-[8px] text-slate-400 font-sans tracking-wide">Construtora</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 bg-white px-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                  isStepActive(3, rnc.status)
                    ? "bg-blue-600 border-blue-600 text-white shadow-sm scale-110"
                    : "bg-white border-slate-200 text-slate-400"
                }`}>
                  3
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-tight ${
                  isStepActive(3, rnc.status) ? "text-blue-900" : "text-slate-400"
                }`}>
                  Eficácia
                </span>
                <span className="text-[8px] text-slate-400 font-sans tracking-wide">Gerenciadora</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 bg-white px-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                  isStepActive(4, rnc.status)
                    ? "bg-blue-600 border-blue-600 text-white shadow-sm scale-110"
                    : "bg-white border-slate-200 text-slate-400"
                }`}>
                  4
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-tight ${
                  isStepActive(4, rnc.status) ? "text-blue-900" : "text-slate-400"
                }`}>
                  Homologação
                </span>
                <span className="text-[8px] text-slate-400 font-sans tracking-wide">Cliente</span>
              </div>

            </div>
          </div>
        </div>

        {/* Warning notes helper */}
        <div className="mt-4 pt-4 border-t border-gray-100 flex items-start gap-2.5 text-xs text-gray-500">
          <HelpCircle size={16} className="text-gray-400 shrink-0 mt-0.5" />
          <div>
            <p>
              <strong className="text-gray-700">Privilégios Ativos:</strong> Você está vendo como <strong className="text-gray-700">{currentUser.name}</strong> ({currentUser.role}). 
              As seções correspondentes à sua etapa de aprovação contam com inputs desbloqueados em amarelo pálido. As outras apenas expõem histórico para consulta.
            </p>
          </div>
        </div>
      </div>

      {/* RNC DOCUMENT BOX - EXCELL REPLICA */}
      <div 
        className="bg-white border-2 border-gray-800 shadow-md p-4 md:p-8 max-w-5xl mx-auto font-sans print-page relative overflow-x-auto select-text" 
        id="excel-document-container"
      >
        {/* EXCEL GRID REPLICA HEADERS */}
        <table className="w-full border-collapse border-2 border-gray-800 text-xs table-fixed min-w-[700px]">
          <tbody>
            
            {/* ROW 1: Tuv Logo, Document, Revision info */}
            <tr className="border-b-2 border-gray-800">
              <td colSpan={3} className="border-r-2 border-gray-800 p-3 align-middle bg-white w-1/4">
                <div className="flex flex-col items-start select-none">
                  {/* Stylized TÜV logo block */}
                  <div className="flex items-center gap-1 text-[#009EE3] font-bold text-xl tracking-tight leading-none">
                    <span className="text-[#002060]">▲</span>
                    <span className="text-gray-800 tracking-wide">TÜV</span>
                    <span className="text-gray-600 font-normal">Rheinland</span>
                    <sup className="text-[9px] font-semibold">®</sup>
                  </div>
                  <span className="text-[9px] text-gray-400 font-sans tracking-wide">Precisely Right.</span>
                </div>
              </td>
              <td colSpan={6} className="border-r-2 border-gray-800 p-3 text-center align-middle bg-white w-2/4">
                <div className="font-bold text-sm tracking-wide text-gray-800">
                  Plano de Execução do Projeto - PEP
                </div>
              </td>
              <td colSpan={3} className="p-2 text-right align-middle bg-white w-1/4 space-y-1 font-mono text-[10px]">
                <div><strong>Revisão:</strong> 3</div>
                <div className="border-t border-gray-200 pt-1"><strong>Data:</strong> 24/09/2021</div>
              </td>
            </tr>

            {/* ROW 2: Relatório Title */}
            <tr>
              <td colSpan={12} className="bg-gray-100 p-2.5 text-center font-bold text-xs md:text-sm border-b-2 border-gray-800 text-gray-900 tracking-widest uppercase">
                RELATÓRIO DE NÃO CONFORMIDADE / SAÍDA NÃO CONFORME
              </td>
            </tr>

            {/* ROW 3: Construtora */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-2 bg-white ${canEditOpening ? 'bg-yellow-50/70 border-2 border-dashed border-yellow-400' : ''}`}>
                <div className="flex items-center gap-1">
                  <span className="font-bold text-gray-900 block whitespace-nowrap">Construtora:</span>
                  {canEditOpening ? (
                    <select
                      value={rnc.construtora}
                      onChange={(e) => updateField('construtora', e.target.value)}
                      className="ml-2 w-full md:w-64 px-2 py-1 bg-white border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600 font-semibold"
                      id="input-rnc-construtora"
                    >
                      <option value="">-- Selecionar Construtora --</option>
                      {CONSTRUTORAS.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-gray-800 pl-2 font-bold uppercase">{rnc.construtora || 'Não Definida'}</span>
                  )}
                </div>
              </td>
            </tr>

            {/* ROW 4: Data de emissão | Número */}
            <tr className="border-b border-gray-800">
              <td colSpan={6} className={`p-2 border-r border-gray-800 ${canEditOpening ? 'bg-yellow-50/70' : ''}`}>
                <div className="flex items-center">
                  <span className="font-bold text-gray-900 block whitespace-nowrap">Data da emissão:</span>
                  {canEditOpening ? (
                    <input
                      type="date"
                      value={rnc.dataEmissao}
                      onChange={(e) => updateField('dataEmissao', e.target.value)}
                      className="ml-2 px-2 py-0.5 border border-gray-300 rounded"
                      id="input-rnc-data-emissao"
                    />
                  ) : (
                    <span className="text-gray-800 pl-2">
                      {rnc.dataEmissao ? new Date(rnc.dataEmissao + 'T00:00:00').toLocaleDateString('pt-BR') : '-'}
                    </span>
                  )}
                </div>
              </td>
              <td colSpan={6} className={`p-2 ${canEditOpening ? 'bg-yellow-50/70' : ''}`}>
                <div className="flex items-center">
                  <span className="font-bold text-gray-900 block whitespace-nowrap">Número:</span>
                  {canEditOpening ? (
                    <input
                      type="text"
                      value={rnc.numero}
                      onChange={(e) => updateField('numero', e.target.value)}
                      placeholder="Ex: 380_ASC_TB_NC_009"
                      className="ml-2 w-full px-2 py-0.5 border border-gray-300 rounded font-bold"
                      id="input-rnc-numero"
                    />
                  ) : (
                    <span className="text-gray-800 pl-2 font-bold font-mono">{rnc.numero || '-'}</span>
                  )}
                </div>
              </td>
            </tr>

            {/* ROW 5: RIET Nº | Item do RIET */}
            <tr className="border-b-2 border-gray-800">
              <td colSpan={6} className={`p-2 border-r border-gray-800 ${canEditOpening ? 'bg-yellow-50/70' : ''}`}>
                <div className="flex items-center">
                  <span className="font-bold text-gray-900 block whitespace-nowrap">RIET Nº (se aplicável):</span>
                  {canEditOpening ? (
                    <input
                      type="text"
                      value={rnc.rietNo || ''}
                      onChange={(e) => updateField('rietNo', e.target.value)}
                      className="ml-2 w-full px-2 py-0.5 border border-gray-300 rounded"
                      id="input-rnc-riet-no"
                    />
                  ) : (
                    <span className="text-gray-800 pl-2 font-mono">{rnc.rietNo || '-'}</span>
                  )}
                </div>
              </td>
              <td colSpan={6} className={`p-2 ${canEditOpening ? 'bg-yellow-50/70' : ''}`}>
                <div className="flex items-center">
                  <span className="font-bold text-gray-900 block whitespace-nowrap">Item do RIET (se aplicável):</span>
                  {canEditOpening ? (
                    <input
                      type="text"
                      value={rnc.itemRiet || ''}
                      onChange={(e) => updateField('itemRiet', e.target.value)}
                      className="ml-2 w-full px-2 py-0.5 border border-gray-300 rounded"
                      id="input-rnc-riet-item"
                    />
                  ) : (
                    <span className="text-gray-800 pl-2">{rnc.itemRiet || '-'}</span>
                  )}
                </div>
              </td>
            </tr>

            {/* BAR 1: DESCRIÇÃO DA NÃO CONFORMIDADE */}
            <tr>
              <td colSpan={12} className="bg-[#002060] text-white p-2 text-center font-bold uppercase tracking-wider">
                DESCRIÇÃO DA NÃO CONFORMIDADE / SAÍDA NÃO CONFORME
              </td>
            </tr>

            {/* ROW 6: Descrição text body */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-3 bg-white text-gray-800 text-sm leading-relaxed ${canEditOpening ? 'bg-yellow-50/40' : ''}`}>
                {canEditOpening ? (
                  <textarea
                    rows={4}
                    value={rnc.descricaoNaoConformidade}
                    onChange={(e) => updateField('descricaoNaoConformidade', e.target.value)}
                    placeholder="Descreva detalhadamente a não conformidade identificada em campo, incluindo endereço, frentes de trabalho afetadas e contexto..."
                    className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-600"
                    id="input-rnc-descricao"
                  />
                ) : (
                  <p className="whitespace-pre-wrap font-medium">{rnc.descricaoNaoConformidade || 'Não há descrição preenchida.'}</p>
                )}
              </td>
            </tr>

            {/* ROW 7: Signatures Footer 1 (Abertura e Recebimento) */}
            <tr className="border-b-2 border-gray-800 bg-gray-50/50">
              <td colSpan={6} className="p-3 border-r border-gray-800 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[10px]">GERENCIADORA/DATA:</div>
                {rnc.assinaturaGerenciadoraAbertura.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-gerenc-abertura-signed">
                    {rnc.assinaturaGerenciadoraAbertura.dataUrl && (
                      <img 
                        src={rnc.assinaturaGerenciadoraAbertura.dataUrl} 
                        alt="Rubrica Gerenciadora" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaGerenciadoraAbertura.signerName}</div>
                      <div>{rnc.assinaturaGerenciadoraAbertura.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Assinado em: {rnc.assinaturaGerenciadoraAbertura.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {isNotificante ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaGerenciadoraAbertura', 'Assinatura Inicial da Gerenciadora (Abertura RNC)')}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 font-semibold border border-blue-200 rounded hover:bg-blue-100 transition-colors text-[11px] cursor-pointer"
                        id="btn-sign-gerenc-abertura"
                      >
                        ✍️ Assinar Abertura
                      </button>
                    ) : (
                      <em className="text-gray-400">Pendente assinatura do Notificante</em>
                    )}
                  </div>
                )}
              </td>
              <td colSpan={6} className="p-3 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[10px]">CONSTRUTORA/DATA (CIENTE):</div>
                {rnc.assinaturaConstrutoraRecebimento.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-construt-receipt-signed">
                    {rnc.assinaturaConstrutoraRecebimento.dataUrl && (
                      <img 
                        src={rnc.assinaturaConstrutoraRecebimento.dataUrl} 
                        alt="Rubrica Construtora" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaConstrutoraRecebimento.signerName}</div>
                      <div>{rnc.assinaturaConstrutoraRecebimento.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Ciente em: {rnc.assinaturaConstrutoraRecebimento.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canAcknowledgeReceipt ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaConstrutoraRecebimento', 'Assinatura de Recebimento da Construtora')}
                        className="px-3 py-1.5 bg-amber-50 text-amber-700 font-semibold border border-amber-200 rounded hover:bg-amber-100 transition-colors text-[11px] cursor-pointer animation-pulse"
                        id="btn-sign-construt-receipt"
                      >
                        ✍️ Assinar Termo de Recebimento
                      </button>
                    ) : (
                      <em className="text-gray-400">Aguardando ciente da Construtora</em>
                    )}
                  </div>
                )}
              </td>
            </tr>

            {/* SECTION 2: DISPOSIÇÃO / AÇÃO IMEDIATA */}
            <tr>
              <td colSpan={12} className="bg-[#6699FF] text-gray-900 p-2 text-center font-bold uppercase tracking-wider">
                DISPOSIÇÃO / AÇÃO IMEDIATA
              </td>
            </tr>

            {/* CHECKBOX OPTIONS */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-2 bg-gray-50/50 ${canEditProposal ? 'bg-yellow-50/50 border-2 border-dashed border-yellow-400' : ''}`}>
                <div className="flex flex-wrap justify-around items-center gap-4 py-2 font-semibold">
                  <span>Opção selecionada:</span>
                  {(['usar_como_esta', 'reparar', 'retrabalhar', 'reprovar'] as DisposicaoOption[]).map((opt) => {
                    const hashLabel = {
                      usar_como_esta: 'Usar como está',
                      reparar: 'Reparar',
                      retrabalhar: 'Retrabalhar',
                      reprovar: 'Reprovar'
                    };

                    const isChecked = rnc.disposicaoSelecionada === opt;

                    return (
                      <label key={opt} className="inline-flex items-center gap-2 cursor-pointer">
                        {canEditProposal ? (
                          <input
                            type="radio"
                            name={`disposicao-${instanceId}`}
                            checked={isChecked}
                            onChange={() => updateField('disposicaoSelecionada', opt)}
                            className="text-[#002060] focus:ring-[#002060]"
                            id={`radio-disposicao-${opt}`}
                          />
                        ) : (
                          <span 
                            className={`w-4 h-4 border flex items-center justify-center text-[10px] ${
                              isChecked ? 'bg-[#002060] text-white border-[#002060]' : 'bg-white border-gray-400'
                            }`}
                          >
                            {isChecked ? '✓' : ''}
                          </span>
                        )}
                        <span className="text-gray-800">{hashLabel[opt]}</span>
                      </label>
                    );
                  })}
                </div>
              </td>
            </tr>

            {/* ROW: Ação Imediata Descrição text area */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-3 bg-white text-gray-800 text-sm ${canEditProposal ? 'bg-yellow-50/40' : ''}`}>
                <div className="font-bold text-gray-900 mb-1">Ação Imediata:</div>
                {canEditProposal ? (
                  <textarea
                    rows={3}
                    value={rnc.acaoImediataDescricao || ''}
                    onChange={(e) => updateField('acaoImediataDescricao', e.target.value)}
                    placeholder="Descreva as contenções e medidas mitigatórias imediatas tomadas pela frentes de trabalho..."
                    className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-600 text-xs"
                    id="input-rnc-acao-imediata"
                  />
                ) : (
                  <p className="whitespace-pre-wrap font-sans text-xs italic">{rnc.acaoImediataDescricao || 'Nenhuma ação declarada.'}</p>
                )}
              </td>
            </tr>

            {/* SECT 2 SUB-BANNER: ACEITE DA DISPOSIÇÃO / AÇÃO IMEDIATA */}
            <tr>
              <td colSpan={12} className="bg-[#002060] text-white p-1.5 text-center font-bold uppercase text-[10px] tracking-widest">
                ACEITE DA DISPOSIÇÃO / AÇÃO IMEDIATA
              </td>
            </tr>

            {/* SECT 2 SIGNATURES */}
            <tr className="border-b-2 border-gray-800 bg-gray-50/40">
              <td colSpan={6} className="p-3 border-r border-gray-800 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[9px]">CONSTRUTORA/DATA:</div>
                {rnc.assinaturaConstrutoraDisposicao.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-construt-dispo-signed">
                    {rnc.assinaturaConstrutoraDisposicao.dataUrl && (
                      <img 
                        src={rnc.assinaturaConstrutoraDisposicao.dataUrl} 
                        alt="Rubrica Construtora Disp" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaConstrutoraDisposicao.signerName}</div>
                      <div>{rnc.assinaturaConstrutoraDisposicao.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Assinado em: {rnc.assinaturaConstrutoraDisposicao.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canEditProposal ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaConstrutoraDisposicao', 'Aceite da Construtora - Disposição Imediata')}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 font-semibold border border-blue-200 rounded hover:bg-blue-100 transition-colors text-[11px] cursor-pointer"
                        id="btn-sign-construt-disp"
                      >
                        ✍️ Assinar Aceite (Construtora)
                      </button>
                    ) : (
                      <em className="text-gray-400">Pendente assinatura Construtora</em>
                    )}
                  </div>
                )}
              </td>
              <td colSpan={6} className="p-3 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[9px]">GERENCIADORA/DATA:</div>
                {rnc.assinaturaGerenciadoraDisposicao.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-gerenc-dispo-signed">
                    {rnc.assinaturaGerenciadoraDisposicao.dataUrl && (
                      <img 
                        src={rnc.assinaturaGerenciadoraDisposicao.dataUrl} 
                        alt="Rubrica Gerenciadora Disp" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaGerenciadoraDisposicao.signerName}</div>
                      <div>{rnc.assinaturaGerenciadoraDisposicao.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Assinado em: {rnc.assinaturaGerenciadoraDisposicao.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canEditEvaluation ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaGerenciadoraDisposicao', 'Aceite da Gerenciadora - Disposição Imediata')}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 font-semibold border border-blue-200 rounded hover:bg-blue-100 transition-colors text-[11px] cursor-pointer"
                        id="btn-sign-gerenc-disp"
                      >
                        ✍️ Assinar Aceite (Gerenciadora)
                      </button>
                    ) : (
                      <em className="text-gray-400">Pendente assinatura Gerenciadora</em>
                    )}
                  </div>
                )}
              </td>
            </tr>

            {/* SECTION 3: CAUSA RAIZ */}
            <tr>
              <td colSpan={12} className="bg-[#6699FF] text-gray-900 p-2 text-center font-bold uppercase tracking-wider">
                CAUSA RAIZ DA NÃO CONFORMIDADE
              </td>
            </tr>

            {/* ROW: Caisa Raiz Text Area */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-3 bg-white text-gray-800 text-sm ${canEditProposal ? 'bg-yellow-50/40' : ''}`}>
                <div className="font-bold text-gray-900 mb-1">Descrever as Causas:</div>
                {canEditProposal ? (
                  <textarea
                    rows={3}
                    value={rnc.causaRaizDescricao || ''}
                    onChange={(e) => updateField('causaRaizDescricao', e.target.value)}
                    placeholder="Aplique a metodologia dos 5 Porquês ou Ishikawa para detalhar os gatilhos e a causa raiz do desvio..."
                    className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-600 text-xs"
                    id="input-rnc-causa-raiz"
                  />
                ) : (
                  <p className="whitespace-pre-wrap font-sans text-xs italic">{rnc.causaRaizDescricao || 'Nenhuma causa descrita.'}</p>
                )}
              </td>
            </tr>

            {/* SECTION 4: AÇÕES CORRETIVAS */}
            <tr>
              <td colSpan={12} className="bg-[#6699FF] text-gray-900 p-2 text-center font-bold uppercase tracking-wider">
                AÇÕES CORRETIVAS
              </td>
            </tr>

            {/* SIM / NÃO ACCORD */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-2 bg-gray-50/50 ${canEditProposal ? 'bg-yellow-50/50' : ''}`}>
                <div className="flex items-center gap-6 py-1">
                  <span className="font-bold block ml-4">Há necessidade de implementar ações corretivas sistêmicas?</span>
                  <div className="flex gap-4 font-semibold">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      {canEditProposal ? (
                        <input
                          type="radio"
                          name={`temAcoes-${instanceId}`}
                          checked={rnc.temAcoesCorretivas === 'nao'}
                          onChange={() => {
                            updateField('temAcoesCorretivas', 'nao');
                            if (!rnc.acoesCorretivasDescricao || rnc.acoesCorretivasDescricao === 'Sem necessidade declarada.') {
                              updateField('acoesCorretivasDescricao', '');
                            }
                          }}
                          className="text-[#002060] focus:ring-[#002060]"
                          id="radio-tem-acoes-nao"
                        />
                      ) : (
                        <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.temAcoesCorretivas === 'nao' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                          {rnc.temAcoesCorretivas === 'nao' ? '●' : ''}
                        </span>
                      )}
                      <span>[ ] Não</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      {canEditProposal ? (
                        <input
                          type="radio"
                          name={`temAcoes-${instanceId}`}
                          checked={rnc.temAcoesCorretivas === 'sim'}
                          onChange={() => {
                            updateField('temAcoesCorretivas', 'sim');
                            if (rnc.acoesCorretivasDescricao === 'Sem necessidade declarada.') {
                              updateField('acoesCorretivasDescricao', '');
                            }
                          }}
                          className="text-[#002060] focus:ring-[#002060]"
                          id="radio-tem-acoes-sim"
                        />
                      ) : (
                        <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.temAcoesCorretivas === 'sim' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                          {rnc.temAcoesCorretivas === 'sim' ? '●' : ''}
                        </span>
                      )}
                      <span>[ ] Sim</span>
                    </label>
                  </div>
                </div>
              </td>
            </tr>

            {/* ACTIONS DESCRIÇÃO */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-3 bg-white text-gray-800 text-sm ${canEditProposal ? 'bg-yellow-50/40' : ''}`}>
                <div className="font-bold text-gray-900 mb-1">
                  {rnc.temAcoesCorretivas === 'nao' ? 'Justificar por que não há necessidade de ações corretivas em plano:' : 'Descrever as Ações Corretivas Saneadoras:'}
                </div>
                {canEditProposal ? (
                  <textarea
                    rows={3}
                    value={rnc.acoesCorretivasDescricao || ''}
                    onChange={(e) => updateField('acoesCorretivasDescricao', e.target.value)}
                    placeholder={
                      rnc.temAcoesCorretivas === 'nao'
                        ? "Descreva detalhadamente o porquê de não ser necessário um plano de ações corretivas..."
                        : "Especifique o plano de ação robusto contendo o que será feito, responsabilidades e controles preventivos permanentes..."
                    }
                    className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-600 text-xs disabled:bg-gray-100 disabled:text-gray-400"
                    id="input-rnc-acoes-corretivas"
                  />
                ) : (
                  <p className="whitespace-pre-wrap font-sans text-xs italic">{rnc.acoesCorretivasDescricao || 'Nenhuma ação declarada.'}</p>
                )}
              </td>
            </tr>

            {/* SECT 4 DEADLINES */}
            {rnc.temAcoesCorretivas !== 'nao' && (
              <tr className="border-b border-gray-800">
                <td colSpan={6} className={`p-2 border-r border-gray-800 ${canEditProposal ? 'bg-yellow-50/50' : ''}`}>
                  <div className="flex items-center">
                    <span className="font-bold text-gray-900">Prazo para implementação:</span>
                    {canEditProposal ? (
                      <input
                        type="date"
                        value={rnc.prazoImplementacao || ''}
                        onChange={(e) => updateField('prazoImplementacao', e.target.value)}
                        className="ml-2 px-2 py-0.5 border border-gray-300 rounded text-xs"
                        id="input-rnc-prazo-impl"
                      />
                    ) : (
                      <span className="text-gray-800 pl-2">
                        {rnc.prazoImplementacao ? new Date(rnc.prazoImplementacao + 'T00:00:00').toLocaleDateString('pt-BR') : '-'}
                      </span>
                    )}
                  </div>
                </td>
                <td colSpan={6} className={`p-2 ${canEditProposal ? 'bg-yellow-50/50' : ''}`}>
                  <div className="flex items-center">
                    <span className="font-bold text-gray-900">Prazo para verificação da eficácia:</span>
                    {canEditProposal ? (
                      <input
                        type="date"
                        value={rnc.prazoVerificacaoEficacia || ''}
                        onChange={(e) => updateField('prazoVerificacaoEficacia', e.target.value)}
                        className="ml-2 px-2 py-0.5 border border-gray-300 rounded text-xs"
                        id="input-rnc-prazo-eficacia"
                      />
                    ) : (
                      <span className="text-gray-800 pl-2">
                        {rnc.prazoVerificacaoEficacia ? new Date(rnc.prazoVerificacaoEficacia + 'T00:00:00').toLocaleDateString('pt-BR') : '-'}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            )}

            {/* SECT 4 SIGNATURES */}
            <tr className="border-b-2 border-gray-800 bg-gray-50/40">
              <td colSpan={6} className="p-3 border-r border-gray-800 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[9px]">CONSTRUTORA/DATA:</div>
                {rnc.assinaturaConstrutoraAcoes?.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-construt-acoes-signed">
                    {rnc.assinaturaConstrutoraAcoes.dataUrl && (
                      <img 
                        src={rnc.assinaturaConstrutoraAcoes.dataUrl} 
                        alt="Rubrica Construtora Ações" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaConstrutoraAcoes.signerName}</div>
                      <div>{rnc.assinaturaConstrutoraAcoes.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Assinado em: {rnc.assinaturaConstrutoraAcoes.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canEditProposal ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaConstrutoraAcoes', 'Assinatura Construtora - Plano de Ações Corretivas')}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 font-semibold border border-blue-200 rounded hover:bg-blue-100 transition-colors text-[11px] cursor-pointer"
                        id="btn-sign-construt-acoes"
                      >
                        ✍ border Assinar Plano de Ações
                      </button>
                    ) : (
                      <em className="text-gray-400">Pendente assinatura Construtora</em>
                    )}
                  </div>
                )}
              </td>
              <td colSpan={6} className="p-3 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[9px]">GERENCIADORA/DATA:</div>
                {rnc.assinaturaGerenciadoraAcoes.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-gerenc-acoes-signed">
                    {rnc.assinaturaGerenciadoraAcoes.dataUrl && (
                      <img 
                        src={rnc.assinaturaGerenciadoraAcoes.dataUrl} 
                        alt="Rubrica Gerenciadora Ações" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaGerenciadoraAcoes.signerName}</div>
                      <div>{rnc.assinaturaGerenciadoraAcoes.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Aprovado em: {rnc.assinaturaGerenciadoraAcoes.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canEditEvaluation ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaGerenciadoraAcoes', 'Assinatura Gerenciadora - Avaliação de Ações Corretivas')}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 font-semibold border border-blue-200 rounded hover:bg-blue-100 transition-colors text-[11px] cursor-pointer"
                        id="btn-sign-gerenc-acoes"
                      >
                        ✍️ Assinar Aceite (Gerenciadora)
                      </button>
                    ) : (
                      <em className="text-gray-400">Pendente aprovação Gerenciadora</em>
                    )}
                  </div>
                )}
              </td>
            </tr>

            {/* SECTION 5: VERIFICAÇÃO DA EFICÁCIA DAS AÇÕES CORRETIVAS */}
            <tr>
              <td colSpan={12} className="bg-[#002060] text-white p-2 text-center font-bold uppercase tracking-wider">
                VERIFICAÇÃO DA EFICÁCIA DAS AÇÕES CORRETIVAS
              </td>
            </tr>

            {/* SIM / NÃO EFICACIA */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-2.5 bg-gray-50/50 ${canEditEvaluation ? 'bg-yellow-50/50 border-2 border-dashed border-yellow-400' : ''}`}>
                <div className="flex items-center gap-6 py-1">
                  <span className="font-bold">As Ações Corretivas foram executadas com EFICÁCIA comprovada?</span>
                  <div className="flex gap-4 font-semibold">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      {canEditEvaluation ? (
                        <input
                          type="radio"
                          name={`eficacia-${instanceId}`}
                          checked={rnc.eficaciaConfirmada === 'nao'}
                          onChange={() => updateField('eficaciaConfirmada', 'nao')}
                          className="text-[#002060] focus:ring-[#002060]"
                          id="radio-eficacia-nao"
                        />
                      ) : (
                        <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.eficaciaConfirmada === 'nao' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                          {rnc.eficaciaConfirmada === 'nao' ? '●' : ''}
                        </span>
                      )}
                      <span>[ ] Não (justificar)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      {canEditEvaluation ? (
                        <input
                          type="radio"
                          name={`eficacia-${instanceId}`}
                          checked={rnc.eficaciaConfirmada === 'sim'}
                          onChange={() => updateField('eficaciaConfirmada', 'sim')}
                          className="text-[#002060] focus:ring-[#002060]"
                          id="radio-eficacia-sim"
                        />
                      ) : (
                        <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.eficaciaConfirmada === 'sim' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                          {rnc.eficaciaConfirmada === 'sim' ? '●' : ''}
                        </span>
                      )}
                      <span>[ ] Sim</span>
                    </label>
                  </div>
                </div>

                {/* EFICACIA TEXT COMMENTS */}
                <div className="mt-2 text-xs">
                  <div className="font-bold text-gray-700">Evidência de Validação da Eficácia / Justificativa complementar:</div>
                  {canEditEvaluation ? (
                    <input
                      type="text"
                      value={rnc.eficaciaJustificativa || ''}
                      onChange={(e) => updateField('eficaciaJustificativa', e.target.value)}
                      placeholder="Indique os relatórios adicionais, testes ou evidências auditadas que atestam a eficácia..."
                      className="w-full mt-1 p-2 border border-gray-200 rounded focus:ring-1 focus:ring-blue-600 bg-white"
                      id="input-eficacia-just"
                    />
                  ) : (
                    <p className="mt-1 font-semibold text-gray-800 italic">{rnc.eficaciaJustificativa || '-'}</p>
                  )}
                </div>
              </td>
            </tr>

            {/* SECTION 6: NECESSIDADE DE MUDANÇAS NO SISTEMA DE GESTÃO */}
            <tr>
              <td colSpan={12} className="bg-[#6699FF] text-gray-900 p-2 text-center font-bold uppercase tracking-wider">
                NECESSIDADES DE MUDANÇAS NO SISTEMA DE GESTÃO / ATUALIZAÇÃO DE RISCOS E OPORTUNIDADES
              </td>
            </tr>

            {/* MUDANÇAS ROW BODY */}
            <tr className="border-b border-gray-800">
              <td colSpan={6} className={`p-3 border-r border-gray-800 w-1/2 align-top space-y-2 ${canEditEvaluation ? 'bg-yellow-50/35' : ''}`}>
                <div className="font-bold text-gray-900">MUDANÇAS NOS PROCEDIMENTOS / PROCESSOS?</div>
                <div className="flex gap-4 py-1">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    {canEditEvaluation ? (
                      <input
                        type="radio"
                        name={`mudancaSG-${instanceId}`}
                        checked={rnc.mudancaProcedimentos === 'nao'}
                        onChange={() => {
                          updateField('mudancaProcedimentos', 'nao');
                          updateField('mudancaProcedimentosDetalhes', 'Nenhuma mudança processual requerida.');
                        }}
                        className="text-[#002060] focus:ring-[#002060]"
                        id="radio-proc-nao"
                      />
                    ) : (
                      <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.mudancaProcedimentos === 'nao' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                        {rnc.mudancaProcedimentos === 'nao' ? '●' : ''}
                      </span>
                    )}
                    <span>[ ] Não</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    {canEditEvaluation ? (
                      <input
                        type="radio"
                        name={`mudancaSG-${instanceId}`}
                        checked={rnc.mudancaProcedimentos === 'sim'}
                        onChange={() => updateField('mudancaProcedimentos', 'sim')}
                        className="text-[#002060] focus:ring-[#002060]"
                        id="radio-proc-sim"
                      />
                    ) : (
                      <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.mudancaProcedimentos === 'sim' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                        {rnc.mudancaProcedimentos === 'sim' ? '●' : ''}
                      </span>
                    )}
                    <span>[ ] Sim</span>
                  </label>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold text-gray-500">Detalhe das Mudanças:</div>
                  {canEditEvaluation ? (
                    <input
                      type="text"
                      value={rnc.mudancaProcedimentosDetalhes || ''}
                      disabled={rnc.mudancaProcedimentos === 'nao'}
                      onChange={(e) => updateField('mudancaProcedimentosDetalhes', e.target.value)}
                      placeholder="Ex: Atualizar procedimento PET-03 para revisão v4..."
                      className="w-full mt-1 p-1 border border-gray-200 rounded text-xs bg-white disabled:bg-gray-100 disabled:text-gray-400"
                      id="input-proc-details"
                    />
                  ) : (
                    <p className="text-gray-800 italic">{rnc.mudancaProcedimentosDetalhes || '-'}</p>
                  )}
                </div>
              </td>
              <td colSpan={6} className={`p-3 w-1/2 align-top space-y-2 ${canEditEvaluation ? 'bg-yellow-50/35' : ''}`}>
                <div className="font-bold text-gray-900">ATUALIZAÇÃO DE RISCOS E OPORTUNIDADES?</div>
                <div className="flex gap-4 py-1">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    {canEditEvaluation ? (
                      <input
                        type="radio"
                        name={`atualizaRiscos-${instanceId}`}
                        checked={rnc.atualizacaoRiscosOportunidades === 'nao'}
                        onChange={() => {
                          updateField('atualizacaoRiscosOportunidades', 'nao');
                          updateField('atualizacaoRiscosOportunidadesDetalhes', 'Nenhum risco adicional mapeado.');
                        }}
                        className="text-[#002060] focus:ring-[#002060]"
                        id="radio-riscos-nao"
                      />
                    ) : (
                      <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.atualizacaoRiscosOportunidades === 'nao' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                        {rnc.atualizacaoRiscosOportunidades === 'nao' ? '●' : ''}
                      </span>
                    )}
                    <span>[ ] Não</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    {canEditEvaluation ? (
                      <input
                        type="radio"
                        name={`atualizaRiscos-${instanceId}`}
                        checked={rnc.atualizacaoRiscosOportunidades === 'sim'}
                        onChange={() => updateField('atualizacaoRiscosOportunidades', 'sim')}
                        className="text-[#002060] focus:ring-[#002060]"
                        id="radio-riscos-sim"
                      />
                    ) : (
                      <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.atualizacaoRiscosOportunidades === 'sim' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                        {rnc.atualizacaoRiscosOportunidades === 'sim' ? '●' : ''}
                      </span>
                    )}
                    <span>[ ] Sim</span>
                  </label>
                </div>
                <div className="text-[11px]">
                  <div className="font-bold text-gray-500">Detalhe de Atualização da Matriz de Risco:</div>
                  {canEditEvaluation ? (
                    <input
                      type="text"
                      value={rnc.atualizacaoRiscosOportunidadesDetalhes || ''}
                      disabled={rnc.atualizacaoRiscosOportunidades === 'nao'}
                      onChange={(e) => updateField('atualizacaoRiscosOportunidadesDetalhes', e.target.value)}
                      placeholder="Ex: Refletir desvio de documentação de campo na matriz empresarial..."
                      className="w-full mt-1 p-1 border border-gray-200 rounded text-xs bg-white disabled:bg-gray-100 disabled:text-gray-400"
                      id="input-riscos-details"
                    />
                  ) : (
                    <p className="text-gray-800 italic">{rnc.atualizacaoRiscosOportunidadesDetalhes || '-'}</p>
                  )}
                </div>
              </td>
            </tr>

            {/* SECTION 7: ENCERRAMENTO */}
            <tr>
              <td colSpan={12} className="bg-[#002060] text-white p-2 text-center font-bold uppercase tracking-wider">
                ENCERRAMENTO DO RELATÓRIO
              </td>
            </tr>

            {/* DECISION SELECTOR FOR EVALUATION */}
            {canEditEvaluation && (
              <tr className="border-b border-gray-800 bg-yellow-50/40">
                <td colSpan={12} className="p-3">
                  <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                    <span className="font-bold text-gray-900">Decisão do Parecer de Encerramento (Notificante):</span>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name={`encerramentoRadio-${instanceId}`}
                          checked={rnc.encerramentoAprovado === 'sim'}
                          onChange={() => updateField('encerramentoAprovado', 'sim')}
                          className="text-green-600 focus:ring-green-500"
                          id="radio-enc-aprovado"
                        />
                        <span className="font-semibold text-green-700">Aprovar Resposta e Enviar para Cliente</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name={`encerramentoRadio-${instanceId}`}
                          checked={rnc.encerramentoAprovado === 'nao'}
                          onChange={() => updateField('encerramentoAprovado', 'nao')}
                          className="text-red-600 focus:ring-red-500"
                          id="radio-enc-reprovado"
                        />
                        <span className="font-semibold text-red-700">Recusar Resposta (Retornar para Revisão)</span>
                      </label>
                    </div>
                  </div>
                </td>
              </tr>
            )}

            {/* ENCERRAMENTO TEXT COMMENT */}
            <tr className="border-b border-gray-800">
              <td colSpan={12} className={`p-3 bg-white text-gray-800 text-sm ${canEditEvaluation ? 'bg-yellow-50/40' : ''}`}>
                <div className="font-bold text-gray-900 mb-1">Observações do Encerramento / Descritivo de Aprovação:</div>
                {canEditEvaluation ? (
                  <textarea
                    rows={2}
                    value={rnc.encerramentoObservações || ''}
                    onChange={(e) => updateField('encerramentoObservações', e.target.value)}
                    placeholder="Faça uma síntese final demonstrando se a eficácia e os prazos cumprem as diretrizes do PEP..."
                    className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-600 text-xs"
                    id="input-enc-obs"
                  />
                ) : (
                  <p className="whitespace-pre-wrap font-sans text-xs italic">{rnc.encerramentoObservações || 'Sem observações declaradas.'}</p>
                )}
              </td>
            </tr>

            {/* REQUER ASSINATURA CLIENTE ROW */}
            <tr className="border-b border-gray-800 bg-gray-50/50">
              <td colSpan={12} className={`p-2.5 ${canEditEvaluation ? 'bg-yellow-50/40' : ''}`}>
                <div className="flex items-center gap-6">
                  <span className="font-bold text-gray-900">Assinatura do Cliente requerida para este Encerramento?</span>
                  <div className="flex gap-4">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      {canEditEvaluation ? (
                        <input
                          type="radio"
                          name={`reqCliente-${instanceId}`}
                          checked={rnc.clienteAssinaturaRequerida === 'nao'}
                          onChange={() => updateField('clienteAssinaturaRequerida', 'nao')}
                          className="text-[#002060] focus:ring-[#002060]"
                          id="radio-req-cliente-nao"
                        />
                      ) : (
                        <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.clienteAssinaturaRequerida === 'nao' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                          {rnc.clienteAssinaturaRequerida === 'nao' ? '●' : ''}
                        </span>
                      )}
                      <span>( ) Não</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      {canEditEvaluation ? (
                        <input
                          type="radio"
                          name={`reqCliente-${instanceId}`}
                          checked={rnc.clienteAssinaturaRequerida === 'sim'}
                          onChange={() => updateField('clienteAssinaturaRequerida', 'sim')}
                          className="text-[#002060] focus:ring-[#002060]"
                          id="radio-req-cliente-sim"
                        />
                      ) : (
                        <span className={`w-3.5 h-3.5 border rounded-full flex items-center justify-center text-[8px] ${rnc.clienteAssinaturaRequerida === 'sim' ? 'bg-[#002060] text-white' : 'bg-white border-gray-400'}`}>
                          {rnc.clienteAssinaturaRequerida === 'sim' ? '●' : ''}
                        </span>
                      )}
                      <span>( ) Sim</span>
                    </label>
                  </div>
                </div>
              </td>
            </tr>

            {/* FINAL FOOTER SIGNATURES (Gerenciadora Final | Cliente Final) */}
            <tr className="bg-gray-50/50">
              <td colSpan={6} className="p-3 border-r border-gray-800 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[9px]">GERENCIADORA/DATA:</div>
                {rnc.assinaturaGerenciadoraFinal.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-gerenc-final-signed">
                    {rnc.assinaturaGerenciadoraFinal.dataUrl && (
                      <img 
                        src={rnc.assinaturaGerenciadoraFinal.dataUrl} 
                        alt="Rubrica Gerenciadora Final" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaGerenciadoraFinal.signerName}</div>
                      <div>{rnc.assinaturaGerenciadoraFinal.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Assinado em: {rnc.assinaturaGerenciadoraFinal.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canEditEvaluation ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaGerenciadoraFinal', 'Assinatura Gerenciadora - Encerramento de RNC')}
                        className="px-3 py-1.5 bg-blue-50 text-blue-700 font-semibold border border-blue-200 rounded hover:bg-blue-100 transition-colors text-[11px] cursor-pointer"
                        id="btn-sign-gerenc-final"
                      >
                        ✍️ Assinar Encerramento
                      </button>
                    ) : (
                      <em className="text-gray-400">Pendente assinatura do Notificante</em>
                    )}
                  </div>
                )}
              </td>
              <td colSpan={6} className="p-3 w-1/2 align-top space-y-2">
                <div className="font-bold tracking-wider text-gray-500 uppercase text-[9px]">CLIENTE/DATA:</div>
                {rnc.assinaturaClienteFinal.isSigned ? (
                  <div className="flex items-center gap-3 bg-white p-2 border border-gray-200 rounded" id="sig-cliente-signed">
                    {rnc.assinaturaClienteFinal.dataUrl && (
                      <img 
                        src={rnc.assinaturaClienteFinal.dataUrl} 
                        alt="Rubrica Cliente Final" 
                        className="h-10 object-contain max-w-[140px] bg-white border p-0.5" 
                      />
                    )}
                    <div className="text-[10px] leading-tight text-gray-700">
                      <div className="font-bold">{rnc.assinaturaClienteFinal.signerName}</div>
                      <div>{rnc.assinaturaClienteFinal.signerTitle}</div>
                      <div className="text-gray-500 font-mono text-[9px] mt-0.5">Homologado em: {rnc.assinaturaClienteFinal.date}</div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2">
                    {canEditClientApproval ? (
                      <button
                        type="button"
                        onClick={() => handleOpenSignature('assinaturaClienteFinal', 'Assinatura Representante do Cliente (Homologação)')}
                        className="px-3 py-1.5 bg-purple-50 text-purple-700 font-semibold border border-purple-200 rounded hover:bg-purple-100 transition-colors text-[11px] cursor-pointer animate-pulse"
                        id="btn-sign-client-final"
                      >
                        ✍️ Chancelar como Cliente
                      </button>
                    ) : (
                      <em className="text-gray-400">
                        {rnc.clienteAssinaturaRequerida === 'sim' ? 'Pendente assinatura Cliente' : 'Assinatura opcional / não requerida'}
                      </em>
                    )}
                  </div>
                )}
              </td>
            </tr>

          </tbody>
        </table>

        {/* ========================================== */}
        {/* SECTION 8: EVIDÊNCIAS DE IMAGENS E VÍDEOS */}
        {/* ========================================== */}
        <div className="mt-6 border-t-2 border-gray-800 pt-5 print-card-break" id="evidences-section">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 mb-3 border-b-2 border-[#002060] pb-1">
            Anexos & Evidências Gráficas (Imagens e Vídeos)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* COLLUMN 1: EVIDENCE ABERTURA (Foto 1 & 2) */}
            <div className="border border-gray-300 rounded-lg p-3 space-y-3 bg-gray-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <span className="w-1.5 h-3 bg-blue-600 rounded-sm"></span>
                  Gargalo Inicial (Abertura RNC)
                </span>
                {canEditOpening && (
                  <label className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 px-2 py-1 rounded cursor-pointer font-semibold">
                    📸 Adicionar Evidência
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => handleFileUpload(e, 'abertura')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* INPUT FIELDS HELPER (Temporary title/description for additions) */}
              {canEditOpening && (
                <div className="bg-white p-2 rounded-md border border-gray-200 text-[10px] space-y-1.5">
                  <span className="font-bold text-gray-500">Configuração de Legenda</span>
                  <input
                    type="text"
                    placeholder="Legenda para a foto (Ex: Foto 01: Sem documentação)"
                    value={newOpeningDesc}
                    onChange={(e) => setNewOpeningDesc(e.target.value)}
                    className="w-full px-2 py-1 border rounded text-[10px]"
                  />
                </div>
              )}

              {/* THUMBNAIL LISTS */}
              <div className="space-y-4">
                {rnc.evidenciasAbertura && rnc.evidenciasAbertura.length > 0 ? (
                  rnc.evidenciasAbertura.map((att, i) => (
                    <div key={att.id} className="bg-white border rounded p-2 flex flex-col justify-between space-y-2">
                      <div className="relative aspect-video bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                        {att.type === 'video' ? (
                          <div className="p-3 text-center text-gray-500 text-xs">
                            <VideoIcon size={32} className="mx-auto text-blue-600 mb-1" />
                            [Vídeo do Incidente]
                          </div>
                        ) : (
                          <img 
                            src={att.url} 
                            alt={att.description} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        )}
                        {canEditOpening && (
                          <button
                            type="button"
                            onClick={() => removeAttachment('abertura', att.id)}
                            className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded hover:bg-red-700"
                            id={`btn-remove-ab-att-${att.id}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-gray-800 bg-gray-50 p-1 border rounded min-h-[30px]" id={`att-desc-ab-${att.id}`}>
                        {att.description || `FOTO 0${i+1}:`}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-gray-400 text-xs italic bg-white rounded border border-dashed border-gray-200">
                    Nenhuma foto cadastrada de abertura.
                  </div>
                )}
              </div>
            </div>

            {/* COLLUMN 2: EVIDENCE AÇÕES CORRETIVAS (Foto 3 & 4) */}
            <div className="border border-gray-300 rounded-lg p-3 space-y-3 bg-gray-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
                  <span className="w-1.5 h-3 bg-green-600 rounded-sm"></span>
                  Após Tratamento (Ações Corretivas)
                </span>
                {canEditProposal && (
                  <label className="text-[10px] bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 px-2 py-1 rounded cursor-pointer font-semibold">
                    📸 Adicionar Comprovante
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => handleFileUpload(e, 'acoes')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* INPUT FIELDS HELPER (Temporary title/description for additions) */}
              {canEditProposal && (
                <div className="bg-white p-2 rounded-md border border-gray-200 text-[10px] space-y-1.5">
                  <span className="font-bold text-gray-500">Configuração de Legenda</span>
                  <input
                    type="text"
                    placeholder="Legenda para a foto (Ex: Foto 02: Nova pasta em frentes)"
                    value={newActionDesc}
                    onChange={(e) => setNewActionDesc(e.target.value)}
                    className="w-full px-2 py-1 border rounded text-[10px]"
                  />
                </div>
              )}

              {/* THUMBNAIL LISTS */}
              <div className="space-y-4">
                {rnc.evidenciasAcoesCorretivas && rnc.evidenciasAcoesCorretivas.length > 0 ? (
                  rnc.evidenciasAcoesCorretivas.map((att, i) => (
                    <div key={att.id} className="bg-white border rounded p-2 flex flex-col justify-between space-y-2">
                      <div className="relative aspect-video bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                        {att.type === 'video' ? (
                          <div className="p-3 text-center text-gray-500 text-xs">
                            <VideoIcon size={32} className="mx-auto text-green-600 mb-1" />
                            [Vídeo das Ações]
                          </div>
                        ) : (
                          <img 
                            src={att.url} 
                            alt={att.description} 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        )}
                        {canEditProposal && (
                          <button
                            type="button"
                            onClick={() => removeAttachment('acoes', att.id)}
                            className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded hover:bg-red-700"
                            id={`btn-remove-ac-att-${att.id}`}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-gray-800 bg-gray-50 p-1 border rounded min-h-[30px]" id={`att-desc-ac-${att.id}`}>
                        {att.description || `FOTO 0${i+2}:`}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-gray-400 text-xs italic bg-white rounded border border-dashed border-gray-200">
                    Aguardando comprovações de saneamento do desvio.
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* SECTION C: BOTTOM WORKFLOW ACTIONS PANEL - MOVED TO THE BOTTOM FOR OPTIMAL FILLING FLUX */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-6 md:p-8 space-y-6 no-print mt-6" id="workflow-bottom-actions-panel">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-4 bg-blue-500 rounded-xs"></div>
              <h3 className="text-sm font-bold tracking-tight text-slate-100">Painel de Decisões, Chancelas & Ações do Fluxo</h3>
            </div>
            <p className="text-xs text-slate-400">Verifique os dados preenchidos no relatório, conclua as assinaturas obrigatórias e aplique a sua decisão oficial abaixo.</p>
          </div>
          <div className="shrink-0">
            {getStatusBadge(rnc.status)}
          </div>
        </div>

        {/* Validation Errors State Display */}
        {validationError && (
          <div 
            className="bg-red-950/70 border border-red-700 p-4 rounded-xl flex items-start gap-3 animate-fade-in text-red-200"
            id="validation-error-banner"
          >
            <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1 flex-1">
              <span className="font-bold text-red-400 block">Não foi possível processar a solicitação:</span>
              <p className="font-semibold text-slate-200">{validationError}</p>
              <p className="text-[10px] text-slate-400 leading-relaxed mt-1">
                Todas as assinaturas eletrônicas e campos críticos da sua etapa devem estar devidamente qualificados antes de avançar o status da RNC. Por favor, reveja e preencha os itens faltantes no formulário acima.
              </p>
            </div>
            <button 
              type="button" 
              onClick={() => setValidationError(null)}
              className="text-xs font-bold text-red-400 hover:text-red-300 px-2 py-0.5 rounded border border-red-800/40 hover:border-red-700 bg-red-900/10 cursor-pointer self-start"
            >
              Entendido
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-2">
            {/* DRAFT -> SEND TO NOTIFICADO */}
            {canEditOpening && (
              <button
                type="button"
                onClick={handleNotificanteSubmitToNotificado}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto justify-center shadow-lg hover:shadow-blue-500/10 active:scale-98"
                id="btn-wp-submit-notificado"
              >
                <Send size={16} />
                Submeter para Recebimento (Construtora)
              </button>
            )}

            {/* PENDING RECEIPT -> ACKNOWLEDGE */}
            {canAcknowledgeReceipt && (
              <button
                type="button"
                onClick={handleNotificadoAcknowledgeReceived}
                className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto justify-center shadow-lg hover:shadow-amber-500/10 active:scale-98 animate-pulse"
                id="btn-wp-ack-receipt"
              >
                <CheckCircle size={16} />
                Confirmar Recebimento da RNC
              </button>
            )}

            {/* PENDING PROPOSAL -> SUBMIT EVAL */}
            {canEditProposal && (
              <button
                type="button"
                onClick={handleNotificadoSubmitProposal}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto justify-center shadow-lg hover:shadow-indigo-500/10 active:scale-98"
                id="btn-wp-submit-prop"
              >
                <Send size={16} />
                Submeter Plano & Solução para Avaliação
              </button>
            )}

            {/* PENDING EVALUATION -> APPROVE / REJECT */}
            {canEditEvaluation && (
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleNotificanteEvaluate(false)}
                  className="flex items-center justify-center gap-1.5 px-5 py-3 border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto"
                  id="btn-wp-eval-reject"
                >
                  <Trash2 size={16} className="text-red-400" />
                  Reprovar Resposta da Construtora
                </button>
                <button
                  type="button"
                  onClick={() => handleNotificanteEvaluate(true)}
                  className="flex items-center justify-center gap-1.5 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto shadow-lg hover:shadow-green-500/10 active:scale-98"
                  id="btn-wp-eval-approve"
                >
                  <CheckCircle size={16} />
                  Aprovar Solução & Avançar
                </button>
              </div>
            )}

            {/* CLIENT APPROVAL -> APPROVE / REJECT */}
            {canEditClientApproval && (
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleClientEvaluate(false)}
                  className="flex items-center justify-center gap-1.5 px-5 py-3 border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto"
                  id="btn-wp-client-reject"
                >
                  Retornar para Revisão
                </button>
                <button
                  type="button"
                  onClick={() => handleClientEvaluate(true)}
                  className="flex items-center justify-center gap-1.5 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto shadow-lg hover:shadow-purple-500/10 active:scale-98"
                  id="btn-wp-client-approve"
                >
                  <ShieldCheck size={16} />
                  Aprovar Encerramento Final (Chancela Cliente)
                </button>
              </div>
            )}

            {/* If no workflow actions are available for current role in current status, show a helping lock badge */}
            {!canEditOpening && !canAcknowledgeReceipt && !canEditProposal && !canEditEvaluation && !canEditClientApproval && (
              <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-800/60 border border-slate-700/50 rounded-xl text-slate-400 text-xs font-semibold">
                <Lock size={14} className="text-slate-500 shrink-0" />
                <span>Nenhuma ação de status restante para o seu perfil nesta etapa.</span>
              </div>
            )}
          </div>

          <div className="pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-800 flex items-center justify-end gap-3 flex-wrap">
            {/* Delete RNC (Only for ADMIN profile) */}
            {isAdmin && onDeleteRnc && (
              <button
                type="button"
                onClick={() => onDeleteRnc(rnc.id)}
                className="flex items-center justify-center gap-1.5 px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto shadow-lg hover:shadow-red-500/10 active:scale-98"
                id="btn-wp-delete-rnc"
              >
                <Trash2 size={16} />
                Excluir RNC de Auditoria
              </button>
            )}

            {/* PDF PRINT (Accessible by all profiles for report download) */}
            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={triggerPrintPdf}
              className={`flex items-center justify-center gap-2 px-6 py-3 text-white font-bold rounded-xl text-sm transition-all cursor-pointer w-full sm:w-auto shadow-lg shadow-teal-500/5 active:scale-98 ${
                isGeneratingPdf 
                  ? 'bg-amber-600/80 cursor-wait' 
                  : 'bg-teal-600 hover:bg-teal-700 hover:shadow-teal-500/10'
              }`}
              id="btn-wp-print-pdf-bottom"
            >
              {isGeneratingPdf ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Printer size={16} />
              )}
              {isGeneratingPdf ? 'Gerando Documento PDF...' : 'Exportar / Imprimir Relatório PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Signature Modal instance */}
      <SignatureModal
        isOpen={activeSignatureField !== null}
        onClose={() => setActiveSignatureField(null)}
        onSave={handleSaveSignature}
        defaultName={activeSignatureField?.defaultName || ''}
        defaultTitle={activeSignatureField?.defaultTitle || ''}
        titleLabel={activeSignatureField?.label || 'Rubrica Digital'}
      />
    </div>
  );
}
