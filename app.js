(()=>{
const $=id=>document.getElementById(id), file=$('file'), status=$('status'), root=$('printRoot'), gen=$('generate');
let mode='danfe',data=null;
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));mode=b.dataset.mode;status.textContent='';}));
function parse(text){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror'))throw Error('O arquivo não é um XML válido.');
 const nodes=(tag,base=doc)=>base?Array.from(base.getElementsByTagNameNS('*',tag)):[], first=(tag,base=doc)=>nodes(tag,base)[0]||null;
 const val=(tag,base=doc)=>{let n=first(tag,base);return n?(n.textContent||'').trim():''};
 const inf=first('infNFe'), ide=first('ide'),emit=first('emit'),dest=first('dest'),total=first('ICMSTot'),transp=first('transp'),transport=first('transporta',transp),vol=first('vol',transp);
 const addr=n=>n?['xLgr','nro','xCpl','xBairro','xMun','UF','CEP'].map(t=>val(t,n)).filter(Boolean).join(', '):'';
 const products=nodes('det').map(d=>{let p=first('prod',d),im=first('imposto',d),ic=first('ICMS',im),icChild=ic?ic.children[0]:null;return {code:val('cProd',p),desc:val('xProd',p),ncm:val('NCM',p),cst:val('CST',icChild)||val('CSOSN',icChild),cfop:val('CFOP',p),unit:val('uCom',p),qty:val('qCom',p),unitPrice:val('vUnCom',p),total:val('vProd',p),bc:val('vBC',icChild),icms:val('vICMS',icChild),ipi:val('vIPI',im)};});
 const event=first('infEvento'), eventDet=first('detEvento',event);
 return {doc,nodes,first,val,inf,ide,emit,dest,total,transp,transport,vol,products,addr,key:(inf?.getAttribute('Id')||'').replace(/^NFe/,'')||val('chNFe'),protocol:val('nProt'),event,eventDet};
}
function e(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function m(x){if(x==null||x==='')return '';let n=Number(x);return Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):e(x);}
function f(label,value,extra=''){return `<div class="box ${extra}"><div class="label">${e(label)}</div><div class="value">${e(value||'')}</div></div>`;}
function danfe(d){
 const v=d.val,fmt=x=>x?x.slice(0,10).split('-').reverse().join('/'):'', en=d.emit,de=d.dest,ei=d.ide,tt=d.total;
 if(!ei||!en||!tt)throw Error('Este XML não parece ser uma NF-e completa (NF-e modelo 55).');
 if(!d.key||d.key.length!==44)throw Error('Não encontrei a chave de acesso de 44 dígitos no XML.');
 const emitAddr=d.addr(d.first('enderEmit',en)),destAddr=d.addr(d.first('enderDest',de)),tr=d.transport;
 const rows=d.products.map(p=>`<tr><td>${e(p.code)}</td><td>${e(p.desc)}</td><td>${e(p.ncm)}</td><td>${e(p.cst)}</td><td>${e(p.cfop)}</td><td>${e(p.unit)}</td><td>${e(p.qty)}</td><td>${m(p.unitPrice)}</td><td>${m(p.total)}</td><td>${m(p.bc)}</td><td>${m(p.icms)}</td><td>${m(p.ipi)}</td></tr>`).join('');
 return `<div class="danfe">
 <div class="receipt"><b>RECEBEMOS DE ${e(v('xNome',en))} AS MERCADORIAS CONSTANTES DA NOTA FISCAL INDICADA AO LADO.</b><div style="display:flex;justify-content:space-between;margin-top:8px"><span>DATA DO RECEBIMENTO: __________________</span><span>IDENTIFICAÇÃO E ASSINATURA: __________________________</span><b>NF-e Nº ${e(v('nNF',ei))} · SÉRIE ${e(v('serie',ei))}</b></div></div>
 <div class="head">${f('Identificação do emitente',v('xNome',en)+'\\n'+emitAddr+'\\n'+v('fone',d.first('enderEmit',en))+'\\nIE: '+v('IE',en),'issuer')}
 <div class="box issuer"><div class="danfe-title">DANFE</div><b>Documento Auxiliar da<br>Nota Fiscal Eletrônica</b><p>0 - ENTRADA<br>1 - SAÍDA</p><b>${e(v('tpNF',ei)==='1'?'1':'0')}</b><br>Nº ${e(v('nNF',ei))}<br>SÉRIE ${e(v('serie',ei))}<br>FOLHA 1/1</div>
 <div class="box issuer"><div class="label">Chave de acesso</div><div class="key">${e(d.key.replace(/(\d{4})(?=\d)/g,'$1 '))}</div><svg id="barcode" class="barcode"></svg><div class="tiny">Consulte a autenticidade no Portal Nacional da NF-e ou na SEFAZ autorizadora.</div></div></div>
 <div class="row" style="grid-template-columns:1fr 1fr 1fr 1fr">${f('Natureza da operação',v('natOp',ei))}${f('Inscrição estadual',v('IE',en))}${f('CNPJ / CPF',v('CNPJ',en)||v('CPF',en))}${f('Protocolo de autorização',d.protocol)}</div>
 <b>DESTINATÁRIO / REMETENTE</b><div class="row" style="grid-template-columns:2fr 1fr 1fr">${f('Nome / razão social',v('xNome',de))}${f('CNPJ / CPF',v('CNPJ',de)||v('CPF',de))}${f('Data de emissão',fmt(v('dhEmi',ei)||v('dEmi',ei)))}</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr 1fr">${f('Endereço',destAddr)}${f('Inscrição estadual',v('IE',de))}${f('Município / UF',v('xMun',d.first('enderDest',de))+' / '+v('UF',d.first('enderDest',de)))}${f('CEP',v('CEP',d.first('enderDest',de)))}</div>
 <b>CÁLCULO DO IMPOSTO</b><div class="row" style="grid-template-columns:repeat(5,1fr)">${f('Base ICMS',m(v('vBC',tt)))}${f('Valor ICMS',m(v('vICMS',tt)))}${f('Base ICMS ST',m(v('vBCST',tt)))}${f('Valor ICMS ST',m(v('vST',tt)))}${f('Total produtos',m(v('vProd',tt)))}</div>
 <div class="row" style="grid-template-columns:repeat(6,1fr)">${f('Frete',m(v('vFrete',tt)))}${f('Seguro',m(v('vSeg',tt)))}${f('Desconto',m(v('vDesc',tt)))}${f('Outras despesas',m(v('vOutro',tt)))}${f('IPI',m(v('vIPI',tt)))}${f('Total da nota',m(v('vNF',tt)))}</div>
 <b>TRANSPORTADOR / VOLUMES TRANSPORTADOS</b><div class="row" style="grid-template-columns:2fr 1fr 1fr">${f('Nome / razão social',v('xNome',tr))}${f('CNPJ / CPF',v('CNPJ',tr)||v('CPF',tr))}${f('Modalidade do frete',v('modFrete',d.transp))}</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr 1fr">${f('Endereço',d.addr(d.first('enderT',tr)))}${f('Município',v('xMun',d.first('enderT',tr)))}${f('UF',v('UF',d.first('enderT',tr)))}${f('Volumes',v('qVol',d.vol)+' '+v('esp',d.vol))}</div>
 <b>DADOS DOS PRODUTOS / SERVIÇOS</b><div class="products"><table class="items"><thead><tr><th>Cód.</th><th>Descrição</th><th>NCM</th><th>CST</th><th>CFOP</th><th>Un.</th><th>Qtd.</th><th>V. unit.</th><th>V. total</th><th>BC ICMS</th><th>V. ICMS</th><th>IPI</th></tr></thead><tbody>${rows}</tbody></table></div>
 <b>DADOS ADICIONAIS</b><div class="row" style="grid-template-columns:2fr 1fr"><div class="box bottom"><div class="label">Informações complementares</div><div class="tiny">${e(v('infCpl',d.first('infAdic')))}</div></div><div class="box bottom"><div class="label">Reservado ao fisco</div></div></div><p class="tiny" style="text-align:right">Gerado pelo NOVIX a partir do XML fornecido.</p></div>`;
}
function cce(d){
 const v=d.val,ev=d.event||d.first('infEvento'),det=d.eventDet||d.first('detEvento',ev);
 if(!ev)throw Error('Não encontrei o evento de Carta de Correção (CC-e). Envie o XML do evento, não o XML da NF-e.');
 const correction=v('xCorrecao',det)||v('descEvento',det)||'Texto da correção não localizado no XML.';
 return `<div class="cce-page"><h1>CARTA DE CORREÇÃO ELETRÔNICA</h1><p style="text-align:center">Representação do evento informado no XML</p><div class="ccebox"><b>Chave de acesso da NF-e</b><p>${e(v('chNFe',ev)||d.key)}</p><b>Sequência do evento:</b> ${e(v('nSeqEvento',ev))}<br><b>Data do evento:</b> ${e(v('dhEvento',ev))}</div><div class="ccebox"><b>Emitente (CNPJ/CPF)</b><p>${e(v('CNPJ',ev)||v('CPF',ev))}</p></div><div class="ccebox" style="min-height:100mm"><b>Texto da correção</b><p>${e(correction)}</p></div><div class="ccebox"><b>Condições de uso</b><p>A Carta de Correção é disciplinada pela legislação tributária aplicável. Confira a autorização e a vinculação do evento ao documento fiscal original nos sistemas oficiais.</p></div><p style="margin-top:20mm;text-align:center">Gerado pelo NOVIX a partir do XML fornecido.</p></div>`;
}
file.addEventListener('change',async()=>{let f=file.files[0];if(!f)return;$('filename').textContent=f.name;try{data=parse(await f.text());gen.disabled=false;status.textContent='Arquivo carregado. Toque em Gerar PDF.';}catch(err){data=null;gen.disabled=true;status.textContent=err.message;}});
const drop=$('drop');['dragover','dragenter'].forEach(x=>drop.addEventListener(x,ev=>{ev.preventDefault();drop.style.borderColor='#e9802d'}));['drop','dragleave'].forEach(x=>drop.addEventListener(x,ev=>{ev.preventDefault();drop.style.borderColor=''}));drop.addEventListener('drop',ev=>{let f=ev.dataTransfer.files[0];if(f){let dt=new DataTransfer();dt.items.add(f);file.files=dt.files;file.dispatchEvent(new Event('change'));}});
$('clear').addEventListener('click',()=>{file.value='';data=null;gen.disabled=true;$('filename').textContent='Nenhum arquivo selecionado';status.textContent='';root.innerHTML='';});
gen.addEventListener('click',()=>{if(!data)return;try{root.innerHTML=mode==='danfe'?danfe(data):cce(data);if(mode==='danfe'&&window.JsBarcode){try{JsBarcode('#barcode',data.key,{format:'CODE128',displayValue:false,margin:0,height:28,width:1});}catch(barErr){console.warn('Código de barras não gerado',barErr);}}status.textContent='Abrindo impressão. Escolha “Salvar como PDF” para salvar o documento.';setTimeout(()=>window.print(),350);}catch(err){status.textContent=err.message;}});
})();