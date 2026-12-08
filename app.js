const fileInput=document.getElementById('xmlFile');
const generateBtn=document.getElementById('generate');
const message=document.getElementById('message');
const fileName=document.getElementById('fileName');
const printRoot=document.getElementById('printRoot');
let mode='danfe', xmlText='', parsed=null;

document.querySelectorAll('.tab').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b===btn));
  mode=btn.dataset.mode;
  message.textContent=mode==='cce'?'Selecione o XML do evento de Carta de Correção (CC-e).':'Selecione o XML da NF-e para gerar a DANFE.';
}));
fileInput.addEventListener('change',async()=>{
  const f=fileInput.files[0]; if(!f)return;
  fileName.textContent=f.name; message.textContent='';
  try{xmlText=await f.text();parsed=parseXml(xmlText);generateBtn.disabled=false;}
  catch(e){xmlText='';parsed=null;generateBtn.disabled=true;message.textContent='Não foi possível ler esse XML. Verifique se o arquivo é válido.';}
});
const drop=document.getElementById('dropArea');
['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.style.borderColor='#e9802d'}));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.style.borderColor=''}));
drop.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f){const dt=new DataTransfer();dt.items.add(f);fileInput.files=dt.files;fileInput.dispatchEvent(new Event('change'));}});
document.getElementById('clear').addEventListener('click',()=>{fileInput.value='';xmlText='';parsed=null;generateBtn.disabled=true;fileName.textContent='Nenhum arquivo selecionado';message.textContent='';printRoot.innerHTML='';});
generateBtn.addEventListener('click',()=>{
  if(!parsed)return;
  try{
    printRoot.innerHTML=mode==='danfe'?buildDanfe(parsed):buildCce(parsed);
    if(mode==='danfe'&&window.JsBarcode){const key=parsed.key.replace(/\D/g,'');if(key.length===44)JsBarcode('#accessBarcode',key,{format:'CODE128',displayValue:false,margin:0,height:32,width:1.25});}
    setTimeout(()=>window.print(),250);
  }catch(e){message.textContent='Não foi possível montar o documento: '+e.message;}
});
function parseXml(s){
 const doc=new DOMParser().parseFromString(s,'text/xml');
 if(doc.querySelector('parsererror'))throw Error('XML inválido');
 const all=(tag,root=doc)=>Array.from(root.getElementsByTagNameNS('*',tag));
 const one=(tag,root=doc)=>all(tag,root)[0]||null;
 const val=(tag,root=doc)=>{const n=one(tag,root);return n?(n.textContent||'').trim():''};
 const inf=one('infNFe')||one('infNFeSupl');
 const ide=one('ide'),emit=one('emit'),dest=one('dest'),total=one('ICMSTot'),transp=one('transporta'),vol=one('vol');
 const addr=(node)=>node?['xLgr','nro','xCpl','xBairro','xMun','UF','CEP'].map(t=>val(t,node)).filter(Boolean).join(', '):'';
 const products=all('det').map(d=>{const p=one('prod',d),tax=one('imposto',d),icms=tax?one('ICMS',tax):null;return {code:val('cProd',p),desc:val('xProd',p),ncm:val('NCM',p),cst:val('CST',icms)||val('CSOSN',icms),cfop:val('CFOP',p),unit:val('uCom',p),qty:val('qCom',p),unitPrice:val('vUnCom',p),total:val('vProd',p),bc:val('vBC',tax),icms:val('vICMS',tax),ipi:val('vIPI',tax)};});
 const key=(inf?.getAttribute('Id')||'').replace(/^NFe/,'')||val('chNFe');
 return {doc,all,one,val,ide,emit,dest,total,transp,vol,products,key,addr,protocol:val('nProt'),dhRecbto:val('dhRecbto'),inf};
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function money(v){if(!v)return '';const n=Number(v);return Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):v;}
function field(label,value,extra=''){return `<div class="box ${extra}"><div class="label">${esc(label)}</div><div class="value">${esc(value||'')}</div></div>`;}
function buildDanfe(d){
 const v=d.val, emit=d.emit,dest=d.dest,ide=d.ide,t=d.total,fmtDate=x=>x?x.slice(0,10).split('-').reverse().join('/'):'';
 const emitName=v('xNome',emit), emitAddr=d.addr(d.one('enderEmit',emit));
 const destAddr=d.addr(d.one('enderDest',dest));
 const key=d.key||'';
 const prodRows=d.products.map(p=>`<tr><td>${esc(p.code)}</td><td>${esc(p.desc)}</td><td>${esc(p.ncm)}</td><td>${esc(p.cst)}</td><td>${esc(p.cfop)}</td><td>${esc(p.unit)}</td><td>${esc(p.qty)}</td><td>${money(p.unitPrice)}</td><td>${money(p.total)}</td><td>${money(p.bc)}</td><td>${money(p.icms)}</td><td>${money(p.ipi)}</td></tr>`).join('');
 const nfeNum=v('nNF',ide),serie=v('serie',ide);
 return `<div class="danfe">
 <div class="receipt"><b>RECEBEMOS DE ${esc(emitName)} AS MERCADORIAS CONSTANTES DA NOTA FISCAL INDICADA AO LADO.</b><div style="display:flex;justify-content:space-between;margin-top:8px"><span>DATA DO RECEBIMENTO: __________________</span><span>IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR: __________________________</span><b>NF-e Nº ${esc(nfeNum)} · SÉRIE ${esc(serie)}</b></div></div>
 <div class="head">
 ${field('Identificação do emitente',emitName+'\\n'+emitAddr+'\\n'+v('fone',d.one('enderEmit',emit))+'\\n'+v('IE',emit),'issuer')}
 <div class="box issuer"><div class="danfe-title">DANFE</div><b>Documento Auxiliar da<br>Nota Fiscal Eletrônica</b><p>0 - ENTRADA<br>1 - SAÍDA</p><b>${v('tpNF',ide)==='1'?'1':'0'}</b><br>Nº ${esc(nfeNum)}<br>SÉRIE ${esc(serie)}<br>FOLHA 1/1</div>
 <div class="box issuer"><div class="label">Chave de acesso</div><div class="key">${esc(key.replace(/(\d{4})(?=\d)/g,'$1 '))}</div><svg id="accessBarcode" class="barcode"></svg><div class="tiny">Consulta de autenticidade no portal nacional da NF-e ou no site da Sefaz autorizadora</div></div>
 </div>
 <div class="row" style="grid-template-columns:1fr 1fr 1fr 1fr">${field('Natureza da operação',v('natOp',ide),'')}${field('Inscrição estadual',v('IE',emit))}${field('CNPJ',v('CNPJ',emit)||v('CPF',emit))}${field('Protocolo de autorização',d.protocol+' '+d.dhRecbto)}</div>
 <div class="label" style="font-weight:bold;margin:4px 0">DESTINATÁRIO / REMETENTE</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr">${field('Nome / razão social',v('xNome',dest))}${field('CNPJ / CPF',v('CNPJ',dest)||v('CPF',dest))}${field('Data de emissão',fmtDate(v('dhEmi',ide)||v('dEmi',ide)))}</div>
 <div class="row" style="grid-template-columns:2fr .45fr 1fr 1fr">${field('Endereço',destAddr)}${field('Município',v('xMun',d.one('enderDest',dest)))}${field('CEP',v('CEP',d.one('enderDest',dest)))}${field('UF',v('UF',d.one('enderDest',dest)))}</div>
 <div class="label" style="font-weight:bold;margin:4px 0">CÁLCULO DO IMPOSTO</div>
 <div class="row" style="grid-template-columns:repeat(5,1fr)">${field('Base de cálculo ICMS',money(v('vBC',t)))}${field('Valor do ICMS',money(v('vICMS',t)))}${field('Base ICMS ST',money(v('vBCST',t)))}${field('Valor ICMS ST',money(v('vST',t)))}${field('Valor dos produtos',money(v('vProd',t)))}</div>
 <div class="row" style="grid-template-columns:repeat(6,1fr)">${field('Frete',money(v('vFrete',t)))}${field('Seguro',money(v('vSeg',t)))}${field('Desconto',money(v('vDesc',t)))}${field('Outras despesas',money(v('vOutro',t)))}${field('IPI',money(v('vIPI',t)))}${field('Valor total da nota',money(v('vNF',t)))}</div>
 <div class="label" style="font-weight:bold;margin:4px 0">TRANSPORTADOR / VOLUMES TRANSPORTADOS</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr">${field('Nome / razão social',v('xNome',d.transp))}${field('CNPJ / CPF',v('CNPJ',d.transp)||v('CPF',d.transp))}${field('Frete por conta',v('modFrete'))}</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr 1fr">${field('Endereço',d.addr(d.one('enderT',d.transp)))}${field('Município',v('xMun',d.one('enderT',d.transp)))}${field('UF',v('UF',d.one('enderT',d.transp)))}${field('Quantidade / espécie',v('qVol',d.vol)+' '+v('esp',d.vol))}</div>
 <div class="label" style="font-weight:bold;margin:4px 0">DADOS DOS PRODUTOS / SERVIÇOS</div>
 <div class="products"><table class="items"><thead><tr><th style="width:8%">Cód.</th><th style="width:29%">Descrição</th><th>NCM</th><th>CST</th><th>CFOP</th><th>Un.</th><th>Qtd.</th><th>V. unit.</th><th>V. total</th><th>BC ICMS</th><th>V. ICMS</th><th>IPI</th></tr></thead><tbody>${prodRows}</tbody></table></div>
 <div class="label" style="font-weight:bold;margin:4px 0">DADOS ADICIONAIS</div>
 <div class="row" style="grid-template-columns:2fr 1fr"><div class="box bottom"><div class="label">Informações complementares</div><div class="tiny">${esc(v('infCpl',d.one('infAdic')))}</div></div><div class="box bottom"><div class="label">Reservado ao fisco</div></div></div>
 <p class="tiny" style="text-align:right">Documento gerado a partir do XML fornecido · NOVIX</p></div>`;
}
function buildCce(d){
 const v=d.val, inf=d.one('infEvento')||d.one('evento')||d.doc.documentElement;
 const det=v('detEvento',inf)||v('xCorrecao',inf)||v('descEvento',inf);
 const key=v('chNFe',inf)||d.key;
 const seq=v('nSeqEvento',inf), date=v('dhEvento',inf);
 const issuer=v('CNPJ',inf)||v('CPF',inf);
 return `<div class="cce-page"><h1>CARTA DE CORREÇÃO ELETRÔNICA</h1><p style="text-align:center">CC-e · Documento auxiliar para conferência</p>
 <div class="ccebox"><b>Chave de acesso da NF-e</b><p>${esc(key)}</p><b>Sequência do evento:</b> ${esc(seq)}　 <b>Data do evento:</b> ${esc(date)}</div>
 <div class="ccebox"><b>Emitente (CNPJ/CPF)</b><p>${esc(issuer)}</p></div>
 <div class="ccebox" style="min-height:100mm"><b>Texto da correção</b><p>${esc(det)}</p></div>
 <div class="ccebox"><b>Condições de uso</b><p>A Carta de Correção é disciplinada pela legislação tributária aplicável. Confira a validade e a vinculação do evento ao documento fiscal original no ambiente oficial da NF-e.</p></div>
 <p style="margin-top:25mm;text-align:center">Gerado a partir do XML fornecido · NOVIX</p></div>`;
}