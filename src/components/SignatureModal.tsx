import React, { useRef, useState, useEffect } from 'react';
import { X, RotateCcw, PenTool, Type } from 'lucide-react';

interface SignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (signatureDataUrl: string, name: string, title: string) => void;
  defaultName: string;
  defaultTitle: string;
  titleLabel: string;
}

export default function SignatureModal({
  isOpen,
  onClose,
  onSave,
  defaultName,
  defaultTitle,
  titleLabel,
}: SignatureModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signerName, setSignerName] = useState(defaultName);
  const [signerTitle, setSignerTitle] = useState(defaultTitle);
  const [signatureMode, setSignatureMode] = useState<'draw' | 'typed'>('draw');
  const [typedFont, setTypedFont] = useState<'font-signature-1' | 'font-signature-2' | 'font-signature-3'>('font-signature-1');

  useEffect(() => {
    if (isOpen) {
      setSignerName(defaultName);
      setSignerTitle(defaultTitle);
      // Let's clear and setup canvas after rendering
      setTimeout(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.strokeStyle = '#002060';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // Clear canvas background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        }
      }, 100);
    }
  }, [isOpen, defaultName, defaultTitle]);

  if (!isOpen) return null;

  // Drawing handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Prevent scrolling when drawing on touch screens
    if (e.cancelable) {
      e.preventDefault();
    }

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleSave = () => {
    if (!signerName.trim()) {
      alert('Por favor, informe seu nome.');
      return;
    }

    let signatureDataUrl = '';
    
    if (signatureMode === 'draw') {
      const canvas = canvasRef.current;
      if (canvas) {
        // We will pass the canvas picture
        signatureDataUrl = canvas.toDataURL();
      }
    } else {
      // In typed mode, generate a beautiful text-based signature using a special display
      // Creating a canvas to draw the text preview so we have a standalone image
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 400;
      tempCanvas.height = 120;
      const tCtx = tempCanvas.getContext('2d');
      if (tCtx) {
        tCtx.fillStyle = '#ffffff';
        tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        
        let fontStyle = 'italic 32px Georgia';
        if (typedFont === 'font-signature-1') fontStyle = 'italic 34px "Brush Script MT", cursive, Georgia';
        else if (typedFont === 'font-signature-2') fontStyle = 'bold italic 26px "Palatino", serif';
        else if (typedFont === 'font-signature-3') fontStyle = 'italic 28px "Courier New", monospace';
        
        tCtx.font = fontStyle;
        tCtx.fillStyle = '#002060';
        tCtx.textAlign = 'center';
        tCtx.textBaseline = 'middle';
        tCtx.fillText(signerName, tempCanvas.width / 2, tempCanvas.height / 2);
        
        // Add a signature line below
        tCtx.strokeStyle = 'rgba(0, 32, 96, 0.4)';
        tCtx.lineWidth = 1;
        tCtx.beginPath();
        tCtx.moveTo(50, tempCanvas.height - 20);
        tCtx.lineTo(tempCanvas.width - 50, tempCanvas.height - 20);
        tCtx.stroke();
        
        signatureDataUrl = tempCanvas.toDataURL();
      }
    }

    onSave(signatureDataUrl, signerName.trim(), signerTitle.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" id="signature-modal-backdrop">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100 flex flex-col" id="signature-modal-container">
        
        {/* Header */}
        <div className="bg-[#002060] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg">{titleLabel}</h3>
            <p className="text-xs text-blue-100 mt-1">Insira seus dados e assine eletronicamente</p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/80 hover:text-white"
            id="close-signature-modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Inputs */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 uppercase tracking-wider mb-1">
                Nome do Signatário *
              </label>
              <input
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Ex: Jean Carlos do Nascimento"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm font-medium"
                id="signer-name-input"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 uppercase tracking-wider mb-1">
                Cargo / Registro do Signatário
              </label>
              <input
                type="text"
                value={signerTitle}
                onChange={(e) => setSignerTitle(e.target.value)}
                placeholder="Ex: Técnico de Segurança do Trabalho - Reg. MTe/SP-406"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm"
                id="signer-title-input"
              />
            </div>
          </div>

          {/* Signature Type Toggle */}
          <div className="flex border-b border-gray-200 pt-2">
            <button
              type="button"
              onClick={() => setSignatureMode('draw')}
              className={`flex-1 pb-2 flex items-center justify-center gap-2 border-b-2 text-sm font-medium transition-colors ${
                signatureMode === 'draw'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
              id="tab-mode-draw"
            >
              <PenTool size={16} />
              Desenhar Assinatura
            </button>
            <button
              type="button"
              onClick={() => setSignatureMode('typed')}
              className={`flex-1 pb-2 flex items-center justify-center gap-2 border-b-2 text-sm font-medium transition-colors ${
                signatureMode === 'typed'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
              id="tab-mode-type"
            >
              <Type size={16} />
              Estilo Cursivo
            </button>
          </div>

          {/* Interactive Signature Area */}
          <div>
            {signatureMode === 'draw' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">Desenhe no quadro branco abaixo</span>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                    id="btn-clear-canvas"
                  >
                    <RotateCcw size={12} />
                    Limpar Quadro
                  </button>
                </div>
                <div className="border-2 border-dashed border-gray-300 rounded-lg overflow-hidden bg-gray-50">
                  <canvas
                    ref={canvasRef}
                    width={450}
                    height={150}
                    className="w-full h-[150px] bg-white cursor-crosshair touch-none"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <span className="text-xs text-gray-500 block mb-2">Escolha uma tipografia para representar sua rubrica</span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTypedFont('font-signature-1')}
                      className={`p-3 border rounded-lg text-center transition-all ${
                        typedFont === 'font-signature-1'
                          ? 'border-blue-600 bg-blue-50 text-blue-600 font-bold'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                      style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}
                      id="btn-font-1"
                    >
                      {signerName || 'Assinatura'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTypedFont('font-signature-2')}
                      className={`p-3 border rounded-lg text-center transition-all ${
                        typedFont === 'font-signature-2'
                          ? 'border-blue-600 bg-blue-50 text-blue-600 font-bold'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                      style={{ fontFamily: 'Times New Roman, serif', fontStyle: 'italic', fontWeight: 'bold' }}
                      id="btn-font-2"
                    >
                      {signerName || 'Assinatura'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTypedFont('font-signature-3')}
                      className={`p-3 border rounded-lg text-center transition-all ${
                        typedFont === 'font-signature-3'
                          ? 'border-blue-600 bg-blue-50 text-blue-600'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                      style={{ fontFamily: 'Courier New, monospace', fontStyle: 'italic' }}
                      id="btn-font-3"
                    >
                      {signerName || 'Assinatura'}
                    </button>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-5 bg-gray-50 text-center flex flex-col justify-center items-center min-h-[100px]" id="typed-preview-container">
                  <span className="text-xs text-gray-400 uppercase tracking-widest block mb-2">Pré-visualização</span>
                  <p 
                    className={`text-3xl text-[#002060] select-none ${
                      typedFont === 'font-signature-1' ? 'font-serif italic' :
                      typedFont === 'font-signature-2' ? 'font-serif font-bold italic' :
                      'font-mono italic'
                    }`}
                  >
                    {signerName || 'Insira seu nome'}
                  </p>
                  <div className="w-[80%] border-t border-gray-300 mt-4 mx-auto"></div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 hover:bg-gray-100 rounded-lg text-sm font-medium text-gray-700 transition-colors"
            id="btn-signature-cancel"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 bg-[#002060] hover:bg-[#002F8C] text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
            id="btn-signature-apply"
          >
            Confirmar e Assinar
          </button>
        </div>
      </div>
    </div>
  );
}
