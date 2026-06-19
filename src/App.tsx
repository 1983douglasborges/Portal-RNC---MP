import React, { useState, useEffect, FormEvent } from 'react';
import { User, Rnc, RncStatus, Signature, UserRole } from './types';
import { SYSTEM_USERS, INITIAL_RNCS } from './mockData';
import RncFormEditor from './components/RncFormEditor';
import { 
  Building2, Calendar, FileText, Send, CheckCircle, AlertTriangle, 
  Plus, Search, LogOut, Key, UserCheck, ShieldAlert, RotateCcw, 
  Printer, Download, Layers, CheckSquare, FileSpreadsheet, LockKeyhole
} from 'lucide-react';

export default function App() {
  // Session State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('portal_logged_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        return null;
      }
    }
    return null;
  });
  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  // Persisted Users list
  const [users, setUsers] = useState<User[]>([]);
  const [showUserManagement, setShowUserManagement] = useState<boolean>(false);

  // App Database State
  const [rncs, setRncs] = useState<Rnc[]>([]);
  const [selectedRncId, setSelectedRncId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Create Modal / Trigger State
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [newRncForm, setNewRncForm] = useState({
    numero: '',
    construtora: '',
    rietNo: '',
    itemRiet: '',
    descricaoNaoConformidade: ''
  });

  // Load Database from LocalStorage
  useEffect(() => {
    const savedRncs = localStorage.getItem('portal_rnc_database');
    if (savedRncs) {
      try {
        setRncs(JSON.parse(savedRncs));
      } catch (err) {
        setRncs(INITIAL_RNCS);
      }
    } else {
      setRncs(INITIAL_RNCS);
      localStorage.setItem('portal_rnc_database', JSON.stringify(INITIAL_RNCS));
    }

    // Load custom persistent users database
    const savedUsers = localStorage.getItem('portal_users_database');
    if (savedUsers) {
      try {
        setUsers(JSON.parse(savedUsers));
      } catch (err) {
        setUsers(SYSTEM_USERS);
        localStorage.setItem('portal_users_database', JSON.stringify(SYSTEM_USERS));
      }
    } else {
      setUsers(SYSTEM_USERS);
      localStorage.setItem('portal_users_database', JSON.stringify(SYSTEM_USERS));
    }
  }, []);

  // Sync state to local storage
  const saveToLocalStorage = (newDatabase: Rnc[]) => {
    setRncs(newDatabase);
    localStorage.setItem('portal_rnc_database', JSON.stringify(newDatabase));
  };

  // Sync users database helper
  const saveUsersDatabase = (newUsers: User[]) => {
    setUsers(newUsers);
    localStorage.setItem('portal_users_database', JSON.stringify(newUsers));
  };

  // Login handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      setLoginError('Por favor, digite seu usuário ou e-mail de acesso.');
      return;
    }

    const tUser = users.find(u => u.username.toLowerCase() === usernameInput.trim().toLowerCase());
    if (!tUser) {
      setLoginError('Usuário não cadastrado. Verifique o endereço digitado.');
      return;
    }

    // Check password match
    const isMatched = passwordInput === tUser.password || (!tUser.password && passwordInput === '123') || (tUser.username === 'douglas.borges@br.tuv.com' && passwordInput === 'TUV@2026');
    if (isMatched) {
      setCurrentUser(tUser);
      localStorage.setItem('portal_logged_user', JSON.stringify(tUser));
      setPasswordInput('');
      setUsernameInput('');
      setLoginError('');
      // Reset view context
      setShowUserManagement(false);
    } else {
      setLoginError('Senha inválida para o usuário informado.');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('portal_logged_user');
    setSelectedRncId(null);
    setShowCreateForm(false);
    setShowUserManagement(false);
  };

  // Reset database state to mock
  const handleResetDatabase = () => {
    if (window.confirm('Deseja resetar o banco de dados para os dados originais do relatório da Excel?')) {
      saveToLocalStorage(INITIAL_RNCS);
      setSelectedRncId(null);
      setShowCreateForm(false);
      setShowUserManagement(false);
    }
  };

  // User management states & handlers
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    username: '',
    password: '',
    role: 'NOTIFICANTE' as UserRole,
    organization: 'TÜV Rheinland (Gerenciadora)'
  });

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.name.trim() || !newUserForm.username.trim() || !newUserForm.password.trim()) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    if (users.some(u => u.username.toLowerCase() === newUserForm.username.trim().toLowerCase())) {
      alert('Este usuário/e-mail de acesso já está cadastrado no sistema.');
      return;
    }

    const newUser: User = {
      id: 'usr_' + Date.now(),
      name: newUserForm.name,
      username: newUserForm.username.trim(),
      password: newUserForm.password,
      role: newUserForm.role,
      organization: newUserForm.organization,
      avatar: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 900000)}?w=100&h=100&fit=crop&crop=faces`
    };

    const updatedUsers = [newUser, ...users];
    saveUsersDatabase(updatedUsers);

    // Reset Form
    setNewUserForm({
      name: '',
      username: '',
      password: '',
      role: 'NOTIFICANTE',
      organization: 'TÜV Rheinland (Gerenciadora)'
    });
    alert('Usuário cadastrado com sucesso!');
  };

  const handleDeleteUser = (userId: string, userUsername: string) => {
    if (userUsername === 'douglas.borges@br.tuv.com') {
      alert('Não é permitido deletar o Administrador master.');
      return;
    }
    if (window.confirm(`Deseja realmente remover o usuário "${userUsername}"?`)) {
      const updatedUsers = users.filter(u => u.id !== userId);
      saveUsersDatabase(updatedUsers);
    }
  };

  const handleResetUserPassword = (userId: string, userUsername: string) => {
    const newPassword = window.prompt(`Digite a nova senha para o usuário "${userUsername}":`, 'TUV@123');
    if (newPassword === null) return; // User cancelled
    if (newPassword.trim() === '') {
      alert('A senha não pode ser vazia.');
      return;
    }
    const updatedUsers = users.map(u => {
      if (u.id === userId) {
        return { ...u, password: newPassword.trim() };
      }
      return u;
    });
    saveUsersDatabase(updatedUsers);
    alert(`Senha do usuário "${userUsername}" redefinida com sucesso para: ${newPassword.trim()}`);
  };

  const handleDeleteRnc = (rncId: string) => {
    if (!currentUser || currentUser.role !== 'ADMIN') return;
    if (window.confirm('Tem certeza que deseja EXCLUIR definitivamente esta RNC? Esta ação é irreversível.')) {
      const updatedDatabase = rncs.filter(r => r.id !== rncId);
      saveToLocalStorage(updatedDatabase);
      setSelectedRncId(null);
      alert('RNC excluída com sucesso.');
    }
  };

  // Update RNC instance inside local database
  const handleUpdateRnc = (updatedRnc: Rnc) => {
    const updatedDatabase = rncs.map(item => item.id === updatedRnc.id ? updatedRnc : item);
    saveToLocalStorage(updatedDatabase);
  };

  // Change RNC status with custom audit history comment
  const handleStatusChange = (newStatus: RncStatus, comment?: string) => {
    if (!selectedRncId || !currentUser) return;
    
    const targetRnc = rncs.find(r => r.id === selectedRncId);
    if (!targetRnc) return;

    // Check if transition signature rules were compiled
    const updatedHistory = [
      ...(targetRnc.history || []),
      {
        status: newStatus,
        updatedBy: currentUser.name,
        updatedAt: new Date().toISOString(),
        comment: comment || `Status alterado para ${newStatus}`
      }
    ];

    const updatedRnc: Rnc = {
      ...targetRnc,
      status: newStatus,
      history: updatedHistory
    };

    handleUpdateRnc(updatedRnc);
  };

  // Create Rnc Instance handler
  const handleCreateRnc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!newRncForm.numero.trim()) {
      alert('Por favor, informe o número sequencial da RNC.');
      return;
    }
    if (!newRncForm.construtora) {
      alert('Por favor, selecione a Construtora Notificada.');
      return;
    }
    if (!newRncForm.descricaoNaoConformidade.trim()) {
      alert('Descrição da não conformidade é obrigatória.');
      return;
    }

    const blankSignature: Signature = {
      isSigned: false,
      signerName: '',
      signerTitle: '',
      date: ''
    };

    const newRnc: Rnc = {
      id: 'rnc_' + Date.now(),
      numero: newRncForm.numero,
      construtora: newRncForm.construtora,
      dataEmissao: new Date().toISOString().split('T')[0],
      rietNo: newRncForm.rietNo,
      itemRiet: newRncForm.itemRiet,
      descricaoNaoConformidade: newRncForm.descricaoNaoConformidade,
      evidenciasAbertura: [],
      assinaturaGerenciadoraAbertura: blankSignature,
      assinaturaConstrutoraRecebimento: blankSignature,
      disposicaoSelecionada: undefined,
      acaoImediataDescricao: '',
      assinaturaConstrutoraDisposicao: blankSignature,
      assinaturaGerenciadoraDisposicao: blankSignature,
      causaRaizDescricao: '',
      temAcoesCorretivas: undefined,
      acoesCorretivasDescricao: '',
      prazoImplementacao: '',
      prazoVerificacaoEficacia: '',
      evidenciasAcoesCorretivas: [],
      assinaturaConstrutoraAcoes: blankSignature,
      assinaturaGerenciadoraAcoes: blankSignature,
      eficaciaConfirmada: undefined,
      eficaciaJustificativa: '',
      mudancaProcedimentos: undefined,
      mudancaProcedimentosDetalhes: '',
      atualizacaoRiscosOportunidades: undefined,
      atualizacaoRiscosOportunidadesDetalhes: '',
      encerramentoAprovado: undefined,
      encerramentoObservações: '',
      assinaturaGerenciadoraFinal: blankSignature,
      clienteAssinaturaRequerida: 'sim',
      assinaturaClienteFinal: blankSignature,
      status: 'DRAFT',
      history: [
        {
          status: 'DRAFT',
          updatedBy: currentUser.name,
          updatedAt: new Date().toISOString(),
          comment: 'Criação do rascunho de RNC no Portal.'
        }
      ],
      createdAt: new Date().toISOString(),
      createdBy: currentUser.username
    };

    const newDatabase = [newRnc, ...rncs];
    saveToLocalStorage(newDatabase);
    setSelectedRncId(newRnc.id);
    setShowCreateForm(false);
    
    // reset form fields
    setNewRncForm({
      numero: '',
      construtora: '',
      rietNo: '',
      itemRiet: '',
      descricaoNaoConformidade: ''
    });
  };

  // Filter lists based on role privileges
  // "Os notificados só podem ver notificações direcionadas para eles. Os notificantes podem ver todas."
  const filteredRncs = rncs.filter(r => {
    // Search query matches number or description or conbany name
    const matchesSearch = r.numero.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.construtora.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          r.descricaoNaoConformidade.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (!currentUser) return false;
    
    if (currentUser.role === 'NOTIFICANTE' || currentUser.role === 'ADMIN' || currentUser.role === 'FISCAL' || currentUser.role === 'CLIENTE') {
      return true; // Sees all RNCs
    } else if (currentUser.role === 'NOTIFICADO') {
      // Matches they target organization
      return r.construtora.toLowerCase() === currentUser.organization.toLowerCase();
    }
    return false;
  });

  const activeRnc = rncs.find(r => r.id === selectedRncId);

  // Status text converters
  const getStatusText = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'Rascunho Inicial';
      case 'PENDING_NOTIFICADO_RECEIPT': return 'Pendente Recebimento (Construtora)';
      case 'PENDING_NOTIFICADO_PROPOSAL': return 'Pendente Plano de Ação';
      case 'PENDING_NOTIFICANTE_EVALUATION': return 'Pendente Verificação';
      case 'NOTIFICADO_REVISION': return 'Sob Revisão Técnica';
      case 'PENDING_CLIENT_APPROVAL': return 'Pendente Cliente Final';
      case 'CLOSED_APPROVED': return 'Totalmente Aprovado';
      default: return status;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return <span className="bg-gray-100 text-gray-800 border border-gray-300 text-[10px] px-2.5 py-1 rounded-full font-semibold">Rascunho</span>;
      case 'PENDING_NOTIFICADO_RECEIPT':
        return <span className="bg-amber-50 text-amber-800 border border-amber-300 text-[10px] px-2.5 py-1 rounded-full font-semibold">Ciente Pendente</span>;
      case 'PENDING_NOTIFICADO_PROPOSAL':
        return <span className="bg-yellow-50 text-yellow-800 border border-yellow-300 text-[10px] px-2.5 py-1 rounded-full font-semibold">Ações Pendentes</span>;
      case 'PENDING_NOTIFICANTE_EVALUATION':
        return <span className="bg-blue-50 text-blue-800 border border-blue-300 text-[10px] px-2.5 py-1 rounded-full font-semibold">Sob Avaliação</span>;
      case 'NOTIFICADO_REVISION':
        return <span className="bg-red-50 text-red-800 border border-red-300 text-[10px] px-2.5 py-1 rounded-full font-semibold">Em Revisão</span>;
      case 'PENDING_CLIENT_APPROVAL':
        return <span className="bg-purple-50 text-purple-800 border border-purple-300 text-[10px] px-2.5 py-1 rounded-full font-semibold font-mono">Aprovação Cliente</span>;
      case 'CLOSED_APPROVED':
        return <span className="bg-green-50 text-green-800 border border-green-300 text-[10px] px-2.5 py-1 rounded-full font-semibold">Aprovado & Arquivado</span>;
      default:
        return null;
    }
  };

  // Dynamic automatic mock download for internal archiving
  const handleMockDownloadJson = (r: Rnc) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(r, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `RNC_${r.numero || r.id}_Aprovado_Portal.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // If user is not logged in, render beautiful login portal
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8" id="login-body">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          
          {/* Logo brand and subtitle */}
          <div className="flex items-center justify-center gap-1.5 text-[#009EE3] font-bold text-3xl tracking-tight select-none">
            <span className="text-[#002060]">▲</span>
            <span className="text-gray-800 font-sans tracking-wide">TÜV</span>
            <span className="text-gray-500 font-normal">Rheinland</span>
            <sup className="text-xs">®</sup>
          </div>
          <p className="mt-1.5 text-xs text-gray-500 tracking-widest font-mono uppercase">
            Plano de Execução do Projeto - PEP
          </p>

          <h2 className="mt-6 text-2xl font-bold tracking-tight text-gray-900 font-sans">
            Portal Digital de RNCs
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Preenchimento, Tratamento e Assinatura Eletrônica de Não Conformidades
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-xl rounded-2xl border border-slate-100 space-y-6">
            
            {/* Standard Credentials inputs */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  E-mail / Usuário de Acesso
                </label>
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Ex: douglas.borges@br.tuv.com"
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-1 focus:ring-[#002060] focus:border-[#002060] text-sm"
                  id="input-username"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Senha de Acesso
                </label>
                <div className="relative rounded-md shadow-sm mt-1">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Key size={16} />
                  </span>
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Digite sua senha de acesso"
                    className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#002060] focus:border-[#002060] text-sm font-mono placeholder:text-slate-300"
                    id="input-password"
                    required
                  />
                </div>
                {loginError && (
                  <p className="text-xs text-red-600 mt-2 flex items-center gap-1 bg-red-50 p-2 rounded-md border border-red-200">
                    <ShieldAlert size={12} className="shrink-0" /> <span className="font-medium">{loginError}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-[#002060] hover:bg-[#002F8C] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 shadow-sm transition-colors cursor-pointer"
                id="btn-login-submit"
              >
                Acessar Portal Seguro
              </button>
            </form>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col md:flex-row overflow-x-hidden">
      
      {/* Sidebar - Sleek Interface Dark Theme */}
      <div className="w-full md:w-64 bg-slate-900 flex flex-col shrink-0 no-print border-b md:border-b-0 md:border-r border-slate-800">
        
        {/* Sidebar Header / Brand */}
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-md">
            ▲
          </div>
          <div className="flex flex-col">
            <span className="text-white font-bold tracking-tight text-md italic">TÜV Portal</span>
            <span className="text-[9px] text-blue-400 font-mono tracking-widest uppercase font-semibold">PEP - ISO 9001</span>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 p-4 space-y-5">
          <div>
            <div className="text-slate-500 text-[10px] uppercase font-bold px-3 mb-2 tracking-widest">Painéis</div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => { setSelectedRncId(null); setShowCreateForm(false); setShowUserManagement(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left font-semibold text-xs cursor-pointer ${
                  !selectedRncId && !showCreateForm && !showUserManagement
                    ? "bg-blue-600/10 text-blue-400 border border-blue-600/20"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent"
                }`}
                id="sidebar-nav-all"
              >
                <Layers size={15} />
                <span>Visão Geral</span>
              </button>

              {(currentUser.role === 'NOTIFICANTE' || currentUser.role === 'ADMIN') && (
                <button
                  type="button"
                  onClick={() => { setShowCreateForm(true); setSelectedRncId(null); setShowUserManagement(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left font-semibold text-xs cursor-pointer ${
                    showCreateForm
                      ? "bg-blue-600/10 text-blue-400 border border-blue-600/20"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent"
                  }`}
                  id="sidebar-nav-create"
                >
                  <Plus size={15} />
                  <span>Emitir Nova RNC</span>
                </button>
              )}
            </div>
          </div>

          {currentUser.role === 'ADMIN' && (
            <div>
              <div className="text-slate-500 text-[10px] uppercase font-bold px-3 mb-2 tracking-widest">Administração</div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => { setShowUserManagement(true); setSelectedRncId(null); setShowCreateForm(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left font-semibold text-xs cursor-pointer ${
                    showUserManagement
                      ? "bg-blue-600/10 text-blue-400 border border-blue-600/20"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent"
                  }`}
                  id="sidebar-nav-users"
                >
                  <UserCheck size={15} />
                  <span>Gestão de Usuários</span>
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="text-slate-500 text-[10px] uppercase font-bold px-3 mb-2 tracking-widest">Configuração</div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={handleResetDatabase}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent text-xs transition-colors cursor-pointer"
                id="sidebar-reset-db"
              >
                <RotateCcw size={15} />
                <span>Resetar Originais</span>
              </button>
            </div>
          </div>
        </nav>

        {/* Sidebar Footer Partner / Profile Badge */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/20">
          <div className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-800/40 border border-slate-800/35">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-700 shrink-0 bg-slate-800 shadow-inner">
              <img src={currentUser.avatar} alt="Current User" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate leading-tight">{currentUser.name.split(' (')[0]}</p>
              <p className="text-[9px] text-slate-500 truncate mt-0.5 tracking-wider uppercase font-mono">{currentUser.organization}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-500 hover:text-red-400 p-1 rounded transition-colors self-center"
              title="Sair do Portal"
              id="sidebar-logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>

      </div>

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50 min-h-screen">
        
        {/* Top Header Persistent Bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-8 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider hidden sm:inline-block">Plano PEP</span>
            <span className="text-slate-300 hidden sm:inline-block">/</span>
            <h1 className="text-sm md:text-base font-bold text-slate-800 tracking-tight">
              {activeRnc ? `Planilha RNC: ${activeRnc.numero}` : showCreateForm ? "Nova RNC de Campo" : "Painel Central de Ocorrências"}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            
            {/* Quick Profile readout for mobile view */}
            <div className="text-right block md:hidden">
              <div className="text-[10px] font-bold text-gray-900">{currentUser.name.split(' (')[0]}</div>
              <div className="text-[8px] text-gray-500 font-mono tracking-wider uppercase">{currentUser.organization}</div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 text-slate-500 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                id="btn-logout-header"
              >
                <LogOut size={13} />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 px-4 md:px-8 py-6 max-w-7xl w-full mx-auto space-y-6 no-print">
          
          {/* Section: Interactive Banner Notification info */}
          <div className="bg-[#002060]/5 border border-blue-100 rounded-xl p-4 flex gap-3.5 items-start no-print">
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-[#002060] flex items-center justify-center shrink-0">
              <ShieldAlert size={18} />
            </div>
            <div className="text-xs leading-relaxed text-slate-700">
              <span className="font-bold text-slate-900 block mb-0.5">Sessão Digital Ativa:</span>
              Você está chancelando como <strong className="font-bold underline text-blue-900">{currentUser.name}</strong> ({currentUser.organization}).
              {currentUser.role === 'NOTIFICANTE' && " Com privilégios de Gerenciadora para emitir novos desvios, avaliar eficácia e auditar."}
              {currentUser.role === 'NOTIFICADO' && ` Com privilégios de Construtora (${currentUser.organization}) para detalhar planos imediatos, causas raiz e corretivas.`}
              {currentUser.role === 'CLIENTE' && " Com privilégios de chancela e homologação final do relatório de encerramento."}
              <span className="block mt-1 font-medium text-[11px] text-slate-500">Realize Logout no rodapé à esquerda para alternar de perfil a qualquer momento. Os dados do navegador são mantidos locais!</span>
            </div>
          </div>

          {/* SECTION A: DETAILED WORKSPACE EDIT VIEW */}
          {activeRnc ? (
            <div className="space-y-6 animate-fade-in" id="active-workspace-panel">
              
              {/* Back navigation buttons */}
              <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 no-print">
                <button
                  type="button"
                  onClick={() => setSelectedRncId(null)}
                  className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer transition-colors"
                  id="btn-workspace-return"
                >
                  ← Voltar para Todos os Registros
                </button>

                <div className="flex gap-2">
                  <span className="bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-semibold px-2.5 py-1 rounded">
                    Visualização de Planilha Cruzada
                  </span>
                </div>
              </div>

              {/* RncFormEditor Form Workspace */}
              <RncFormEditor
                rnc={activeRnc}
                currentUser={currentUser}
                onUpdateRnc={handleUpdateRnc}
                onStatusChange={handleStatusChange}
                onDeleteRnc={handleDeleteRnc}
              />

              {/* AUDIT LOG TRAIL IN DESKTOP VIEW */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm" id="rnc-comments-audit-timeline">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                  <div className="w-2.5 h-4 bg-slate-950 rounded-xs"></div>
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Histórico de Tramitação de Auditoria ISO 9001
                  </h3>
                </div>
                <div className="relative pl-5 border-l-2 border-slate-200 space-y-5">
                  {activeRnc.history && activeRnc.history.length > 0 ? (
                    activeRnc.history.map((log, i) => (
                      <div key={i} className="text-xs space-y-1 relative">
                        {/* Timeline indicator circle */}
                        <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full border-2 border-white bg-blue-600"></div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-800">{getStatusText(log.status)}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{new Date(log.updatedAt).toLocaleDateString('pt-BR')} às {new Date(log.updatedAt).toLocaleTimeString('pt-BR')}</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">
                          Processado por: <strong className="text-slate-800">{log.updatedBy}</strong>
                          {log.comment && <span className="block mt-1.5 bg-slate-50 p-2.5 border border-slate-200 rounded italic text-slate-500 font-medium">"{log.comment}"</span>}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic">Nenhum evento registrado de histórico.</p>
                  )}
                </div>
              </div>

            </div>
          ) : showUserManagement ? (
            /* SECTION D: USER MANAGEMENT CONTROL PANEL */
            <div className="space-y-6 animate-fade-in" id="user-management-panel">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-slate-900 text-white px-6 py-5 border-b border-slate-800 flex justify-between items-center flex-wrap gap-2 animate-fade-in">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2.5 h-4 bg-teal-500 rounded-sm"></div>
                      <h2 className="text-base font-bold tracking-tight">Cadastro & Gestão de Usuários do Portal</h2>
                    </div>
                    <p className="text-[11px] text-slate-400">Gerencie contas, credenciais de acesso e configure permissões de chancelas</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowUserManagement(false)}
                    className="text-xs bg-slate-850 hover:bg-slate-800 text-slate-200 font-bold px-3 py-1.5 rounded-lg border border-slate-700 transition-colors cursor-pointer"
                  >
                    Voltar ao Portal
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                  
                  {/* Form Box - Create User */}
                  <div className="p-6 space-y-4 lg:col-span-1 bg-slate-50/60">
                    <h3 className="text-xs font-bold text-[#002060] uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-200 pb-2">
                      <span>✦ Adicionar Novo Perfil</span>
                    </h3>

                    <form onSubmit={handleCreateUser} className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          Nome Completo *
                        </label>
                        <input
                          type="text"
                          value={newUserForm.name}
                          onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                          placeholder="Ex: Carlos Alberto"
                          className="w-full px-3 py-2 bg-white border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-semibold placeholder:text-gray-300"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          E-mail / Usuário de Acesso *
                        </label>
                        <input
                          type="text"
                          value={newUserForm.username}
                          onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                          placeholder="Ex: carlos.alberto@br.tuv.com"
                          className="w-full px-3 py-2 bg-white border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-mono placeholder:text-gray-300"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          Senha de Entrada *
                        </label>
                        <input
                          type="text"
                          value={newUserForm.password}
                          onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                          placeholder="Ex: TUV@2026 ou 123"
                          className="w-full px-3 py-2 bg-white border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-mono placeholder:text-gray-300"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          Perfil de Acesso / Função *
                        </label>
                        <select
                          value={newUserForm.role}
                          onChange={(e) => {
                            const selectedRole = e.target.value as UserRole;
                            let defaultOrg = 'TÜV Rheinland (Gerenciadora)';
                            if (selectedRole === 'NOTIFICADO') defaultOrg = 'Tech Builder';
                            if (selectedRole === 'CLIENTE') defaultOrg = 'Cliente S.A. (PetroCorp)';
                            if (selectedRole === 'ADMIN') defaultOrg = 'TÜV Rheinland (Administrador)';
                            if (selectedRole === 'FISCAL') defaultOrg = 'TÜV Rheinland (Fiscalização)';
                            
                            setNewUserForm({
                              ...newUserForm,
                              role: selectedRole,
                              organization: defaultOrg
                            });
                          }}
                          className="w-full px-2.5 py-2 bg-white border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-semibold cursor-pointer"
                        >
                          <option value="NOTIFICANTE">Gerenciadora (Notificante)</option>
                          <option value="NOTIFICADO">Construtora (Notificado)</option>
                          <option value="CLIENTE">Cliente Final (Chancela Final)</option>
                          <option value="FISCAL">Fiscal de Campo (Apenas Visualização)</option>
                          <option value="ADMIN">Administrador (Douglas)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          Empresa / Organização *
                        </label>
                        {newUserForm.role === 'NOTIFICADO' ? (
                          <select
                            value={newUserForm.organization}
                            onChange={(e) => setNewUserForm({ ...newUserForm, organization: e.target.value })}
                            className="w-full px-2.5 py-2 bg-white border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-semibold cursor-pointer"
                          >
                            <option value="Tech Builder">Tech Builder</option>
                            <option value="Concrete S.A.">Concrete S.A.</option>
                            <option value="Construtora Souza">Construtora Souza</option>
                            <option value="Mendes Engenharia">Mendes Engenharia</option>
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={newUserForm.organization}
                            onChange={(e) => setNewUserForm({ ...newUserForm, organization: e.target.value })}
                            placeholder="Nome da empresa"
                            className="w-full px-3 py-2 bg-white border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-semibold placeholder:text-gray-300"
                            required
                          />
                        )}
                      </div>

                      <button
                        type="submit"
                        className="w-full mt-2 flex justify-center py-2 px-4 border border-transparent rounded-lg text-xs font-bold text-white bg-[#002060] hover:bg-[#001A4C] shadow-sm transition-colors cursor-pointer"
                      >
                        Cadastrar Perfil
                      </button>
                    </form>
                  </div>

                  {/* List View Box */}
                  <div className="p-6 lg:col-span-2 space-y-4 bg-white">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                        Usuários Ativos ({users.length})
                      </h3>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Base Local Ativa
                      </div>
                    </div>

                    <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                      {users.map((usr) => (
                        <div key={usr.id} className="p-3.5 bg-slate-50 border border-slate-205 rounded-xl flex items-center justify-between gap-3 shadow-xs hover:border-slate-350 transition-all">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                              <img src={usr.avatar} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-slate-800 text-xs truncate max-w-[150px]">{usr.name}</span>
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  usr.role === 'ADMIN' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                  usr.role === 'NOTIFICANTE' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                  usr.role === 'FISCAL' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                                  usr.role === 'CLIENTE' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' :
                                  'bg-green-100 text-green-700 border border-green-200'
                                }`}>
                                  {usr.role === 'ADMIN' ? 'Administrador' :
                                   usr.role === 'NOTIFICANTE' ? 'Notificante' :
                                   usr.role === 'FISCAL' ? 'Fiscal de Campo' :
                                   usr.role === 'CLIENTE' ? 'Cliente Final' :
                                   'Notificado / Construtora'}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                                Emp: <strong className="text-slate-705 font-bold">{usr.organization}</strong>
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                                <span>User: {usr.username}</span>
                                <span>•</span>
                                <span>Senha: <strong className="text-[#002060] font-sans font-semibold">{usr.password || '123'}</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleResetUserPassword(usr.id, usr.username)}
                              className="text-[10px] font-bold text-slate-600 hover:text-blue-600 hover:bg-blue-50 px-2 py-1.5 rounded-lg border border-transparent hover:border-blue-250 transition-all cursor-pointer"
                            >
                              Resetar Senha
                            </button>

                            {usr.username !== 'douglas.borges@br.tuv.com' ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(usr.id, usr.username)}
                                className="text-[10px] font-bold text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1.5 rounded-lg border border-transparent hover:border-red-200 transition-all cursor-pointer"
                              >
                                Remover
                              </button>
                            ) : (
                              <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider select-none px-2">
                                Master
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          ) : showCreateForm ? (

            /* SECTION B: CREATION FORM VIEW */
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden max-w-2xl mx-auto animate-fade-in" id="creation-form-box">
              <div className="bg-slate-900 text-white px-6 py-5 border-b border-slate-800">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2.5 h-4 bg-blue-500 rounded-xs"></div>
                  <h2 className="text-base font-bold tracking-tight">Nova Não Conformidade (RNC)</h2>
                </div>
                <p className="text-[11px] text-slate-400">Preenchimento inicial do incidente com abertura no Portal Seguro pelo Notificante</p>
              </div>

              <form onSubmit={handleCreateRnc} className="p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">
                      Número Sequencial RNC *
                    </label>
                    <input
                      type="text"
                      value={newRncForm.numero}
                      onChange={(e) => setNewRncForm({ ...newRncForm, numero: e.target.value })}
                      placeholder="Ex: 380_ASC_TB_NC_009"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-bold"
                      id="new-rnc-numero"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">
                      Construtora Notificada *
                    </label>
                    <select
                      value={newRncForm.construtora}
                      onChange={(e) => setNewRncForm({ ...newRncForm, construtora: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-semibold"
                      id="new-rnc-construtora"
                      required
                    >
                      <option value="">-- Selecionar Construtora --</option>
                      <option value="Tech Builder">Tech Builder</option>
                      <option value="Concrete S.A.">Concrete S.A.</option>
                      <option value="Construtora Souza">Construtora Souza</option>
                      <option value="Mendes Engenharia">Mendes Engenharia</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">
                      RIET №
                    </label>
                    <input
                      type="text"
                      value={newRncForm.rietNo}
                      onChange={(e) => setNewRncForm({ ...newRncForm, rietNo: e.target.value })}
                      placeholder="Ex: CRS_CAS_081"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs font-mono"
                      id="new-rnc-riet"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">
                      Item do RIET
                    </label>
                    <input
                      type="text"
                      value={newRncForm.itemRiet}
                      onChange={(e) => setNewRncForm({ ...newRncForm, itemRiet: e.target.value })}
                      placeholder="Ex: Item 4.1.2"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                      id="new-rnc-riet-item"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5 tracking-wider">
                    Descrição do Incidente ou Saída Não Conforme *
                  </label>
                  <textarea
                    rows={4}
                    value={newRncForm.descricaoNaoConformidade}
                    onChange={(e) => setNewRncForm({ ...newRncForm, descricaoNaoConformidade: e.target.value })}
                    placeholder="Especifique o desvio observado de forma objetiva..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                    id="new-rnc-desc"
                    required
                  />
                </div>

                <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl space-y-1.5">
                  <span className="font-bold text-[10px] text-slate-500 uppercase tracking-wider block">Regras de Abertura:</span>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    A RNC será inicializada como <strong className="text-slate-800">Rascunho Inicial (DRAFT)</strong>. 
                    Você poderá anexar fotos de evidência locais e efetuar a primeira assinatura oficial antes de transferir a responsabilidade de diagnóstico à Construtora correspondente.
                  </p>
                </div>

                <div className="flex gap-2 justify-end pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 border border-slate-350 text-slate-700 bg-white hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer select-none"
                    id="btn-create-cancel"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs cursor-pointer select-none"
                    id="btn-create-submit"
                  >
                    Confirmar e Criar RNC
                  </button>
                </div>

              </form>
            </div>
          ) : (

            /* SECTION C: GENERAL PORTAL MASTER LIST VIEW WITH SLEEK INTERFACE THEME */
            <div className="space-y-6 animate-fade-in" id="portal-directory">
              
              {/* Filter controls */}
              <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="relative w-full md:w-96">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Search size={14} />
                  </span>
                  <input
                    type="text"
                    placeholder="Pesquisar por RNC, Construtora ou detalhes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-250 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                    id="search-input"
                  />
                </div>

                <div className="text-xs text-slate-500 font-medium">
                  Mostrando <strong className="text-slate-800">{filteredRncs.length}</strong> de <strong className="text-slate-800">{rncs.length}</strong> relatórios ativos.
                </div>
              </div>

              {/* RNC Card Table List */}
              {filteredRncs.length > 0 ? (
                <div className="grid grid-cols-1 gap-4" id="rnc-directory-grid">
                  {filteredRncs.map((r) => {
                    
                    const needsMySignature = 
                      (r.status === 'DRAFT' && currentUser?.role === 'NOTIFICANTE' && !r.assinaturaGerenciadoraAbertura.isSigned) ||
                      (r.status === 'PENDING_NOTIFICADO_RECEIPT' && currentUser?.role === 'NOTIFICADO' && r.construtora === currentUser?.organization && !r.assinaturaConstrutoraRecebimento.isSigned) ||
                      ((r.status === 'PENDING_NOTIFICADO_PROPOSAL' || r.status === 'NOTIFICADO_REVISION') && currentUser?.role === 'NOTIFICADO' && r.construtora === currentUser?.organization && (!r.assinaturaConstrutoraDisposicao.isSigned || !r.assinaturaConstrutoraAcoes.isSigned)) ||
                      (r.status === 'PENDING_NOTIFICANTE_EVALUATION' && currentUser?.role === 'NOTIFICANTE' && !r.assinaturaGerenciadoraFinal.isSigned) ||
                      (r.status === 'PENDING_CLIENT_APPROVAL' && currentUser?.role === 'CLIENTE' && !r.assinaturaClienteFinal.isSigned);

                    return (
                      <div 
                        key={r.id} 
                        className={`bg-white rounded-xl border p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-md transition-all relative overflow-hidden ${
                          needsMySignature ? "border-amber-400 border-l-4 bg-amber-50/5" : "border-slate-200"
                        }`}
                        id={`rnc-card-${r.id}`}
                      >
                        
                        {/* Left block Info */}
                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-800 bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
                              {r.numero}
                            </span>
                            <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                              <Calendar size={12} /> {r.dataEmissao ? new Date(r.dataEmissao + "T00:00:00").toLocaleDateString("pt-BR") : "-"}
                            </span>
                            {needsMySignature && (
                              <span className="bg-amber-100 text-amber-800 text-[9px] px-2 py-0.5 rounded font-black uppercase animate-pulse">
                                Requer Ação
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-slate-600">
                            Para Construtora: <strong className="text-slate-800 font-semibold uppercase">{r.construtora}</strong>
                          </div>

                          <p className="text-xs text-slate-500 line-clamp-2 md:line-clamp-1 italic font-medium leading-relaxed">
                            "{r.descricaoNaoConformidade}"
                          </p>

                          <div className="flex flex-wrap gap-4 text-[10px] text-slate-400 font-sans mt-2">
                            {r.rietNo && <span>RIET: <strong>{r.rietNo}</strong></span>}
                            {r.itemRiet && <span>Item: <strong>{r.itemRiet}</strong></span>}
                            <span>Evidências: <strong>{(r.evidenciasAbertura?.length || 0) + (r.evidenciasAcoesCorretivas?.length || 0)} anexo(s)</strong></span>
                          </div>
                        </div>

                        {/* Right block Actions/Status */}
                        <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-3 w-full md:w-auto shrink-0 pt-3 md:pt-0 border-t md:border-0 border-slate-100">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Status da RNC:</span>
                            {getStatusBadge(r.status)}
                          </div>

                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => setSelectedRncId(r.id)}
                              className="flex items-center justify-center gap-1.5 px-4 py-2 border border-blue-600 text-blue-600 bg-white hover:bg-blue-50/50 hover:border-blue-700 hover:text-blue-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                              id={`btn-open-rnc-${r.id}`}
                            >
                              <FileSpreadsheet size={13} />
                              Abrir RNC
                            </button>

                            {r.status === "CLOSED_APPROVED" && currentUser.role === "NOTIFICANTE" && (
                              <button
                                type="button"
                                onClick={() => handleMockDownloadJson(r)}
                                className="p-2 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-lg transition-colors cursor-pointer"
                                title="Download de Arquivamento Digital"
                                id={`btn-download-json-${r.id}`}
                              >
                                <Download size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white rounded-xl border-dashed border-2 border-slate-200 py-16 px-4 text-center" id="empty-rnc-view">
                  <ShieldAlert size={44} className="mx-auto text-slate-300 mb-3" />
                  <h3 className="font-bold text-slate-700 text-base">Nenhum Registro Inicial</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Não existem relatórios de não conformidades elegíveis no painel para os filtros indicados.
                  </p>
                  {currentUser.role === 'NOTIFICANTE' && (
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(true)}
                      className="mt-4 inline-flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors"
                      id="btn-empty-trigger-create"
                    >
                      <Plus size={14} /> Emitir Primeira RNC
                    </button>
                  )}
                </div>
              )}

              {/* Portal Stats Summary Section  */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-summary-footer">
                <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total de Relatórios</span>
                  <span className="text-2xl font-black text-slate-800 font-mono mt-1.5 block">{rncs.length}</span>
                </div>
                <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider block">Pendente Construtora</span>
                  <span className="text-2xl font-black text-amber-600 font-mono mt-1.5 block">
                    {rncs.filter(r => r.status === 'PENDING_NOTIFICADO_RECEIPT' || r.status === 'PENDING_NOTIFICADO_PROPOSAL' || r.status === 'NOTIFICADO_REVISION').length}
                  </span>
                </div>
                <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wider block">Sob Avaliação</span>
                  <span className="text-2xl font-black text-blue-600 font-mono mt-1.5 block">
                    {rncs.filter(r => r.status === 'PENDING_NOTIFICANTE_EVALUATION').length}
                  </span>
                </div>
                <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs">
                  <span className="text-[10px] font-bold text-green-500 uppercase tracking-wider block">Encerradas e Aprovadas</span>
                  <span className="text-2xl font-black text-green-600 font-mono mt-1.5 block">
                    {rncs.filter(r => r.status === 'CLOSED_APPROVED').length}
                  </span>
                </div>
              </div>

            </div>
          )}

        </main>

        <footer className="bg-white border-t border-slate-200 h-11 px-6 md:px-8 flex items-center justify-between shrink-0 no-print text-[10px] text-slate-400 font-medium">
          <div>
            <span>Sistema PEP Interativo</span>
            <span className="mx-2 text-slate-300">|</span>
            <span>TÜV Rheinland Brasil Presets</span>
          </div>
          <div className="font-mono text-[9px] uppercase tracking-wider">
            Conexão Auditoria ISO 9001
          </div>
        </footer>

      </div>

      {/* PRINT-ONLY MASTER EXCEL VIEW (Required for print/PDF rendering with high-contrast exact replica) */}
      {activeRnc && (
        <div className="print-only hidden pt-0 bg-white" id="print-only-container">
          <div className="max-w-7xl mx-auto p-2">
            <RncFormEditor
              rnc={activeRnc}
              currentUser={currentUser}
              onUpdateRnc={handleUpdateRnc}
              onStatusChange={handleStatusChange}
              onDeleteRnc={handleDeleteRnc}
            />
          </div>
        </div>
      )}

    </div>
  );
}
