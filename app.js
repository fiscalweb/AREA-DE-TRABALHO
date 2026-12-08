(()=>{
const $=id=>document.getElementById(id);
const file=$('xmlFile'), generate=$('generate'), status=$('status'), root=$('printRoot');
let parsed=null;
function parseXml(text){
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror')) throw Error('O arquivo não é um XML válido.');
 const all=(tag,base=doc)=>base?Array.from(base.getElementsByTagNameNS('*',tag)):[];
 const first=(tag,base=doc)=>all(tag,base)[0]||null;
 const val=(tag,base=doc)=>{const n=first(tag,base);return n?(n.textContent||'').trim():''};
 const inf=first('infNFe'),ide=first('ide'),emit=first('emit'),dest=first('dest'),total=first('ICMSTot');
 if(!inf||!ide||!emit||!dest||!total) throw Error('Este arquivo não contém uma NF-e completa. Envie o XML da nota fiscal (modelo 55).');
 const trans=first('transp'),transport=first('transporta',trans),vol=first('vol',trans);
 const addr=n=>n?['xLgr','nro','xCpl','xBairro','xMun','UF','CEP'].map(t=>val(t,n)).filter(Boolean).join(', '):'';
 const products=all('det').map(d=>{
   const p=first('prod',d),tax=first('imposto',d),ic=first('ICMS',tax),icms=ic&&ic.children.length?ic.children[0]:null;
   return {code:val('cProd',p),desc:val('xProd',p),ncm:val('NCM',p),cst:val('CST',icms)||val('CSOSN',icms),cfop:val('CFOP',p),unit:val('uCom',p),qty:val('qCom',p),unitPrice:val('vUnCom',p),total:val('vProd',p),bc:val('vBC',icms),icms:val('vICMS',icms),ipi:val('vIPI',tax)};
 });
 const key=(inf.getAttribute('Id')||'').replace(/^NFe/,'')||val('chNFe');
 if(!products.length) throw Error('Não encontrei produtos no XML da NF-e.');
 return {first,val,ide,emit,dest,total,trans,transport,vol,products,addr,key,protocol:val('nProt')};
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function money(s){if(s==null||s==='')return '';const n=Number(s);return Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):esc(s);}
function field(label,value,extra=''){return `<div class="box ${extra}"><div class="label">${esc(label)}</div><div class="value">${esc(value||'')}</div></div>`;}
function makeDanfe(d){
 const v=d.val,fmtDate=s=>s?s.slice(0,10).split('-').reverse().join('/'):'';
 if(!/^\d{44}$/.test(d.key))throw Error('A chave de acesso não foi encontrada corretamente no XML.');
 const endEmit=d.first('enderEmit',d.emit),endDest=d.first('enderDest',d.dest),endTrans=d.first('enderT',d.transport);
 const rows=d.products.map(p=>`<tr><td>${esc(p.code)}</td><td>${esc(p.desc)}</td><td>${esc(p.ncm)}</td><td>${esc(p.cst)}</td><td>${esc(p.cfop)}</td><td>${esc(p.unit)}</td><td>${esc(p.qty)}</td><td>${money(p.unitPrice)}</td><td>${money(p.total)}</td><td>${money(p.bc)}</td><td>${money(p.icms)}</td><td>${money(p.ipi)}</td></tr>`).join('');
 const issuerName=v('xNome',d.emit),number=v('nNF',d.ide),series=v('serie',d.ide);
 return `<div class="danfe">
 <div class="receipt"><b>RECEBEMOS DE ${esc(issuerName)} AS MERCADORIAS CONSTANTES DA NOTA FISCAL INDICADA AO LADO.</b><div style="display:flex;justify-content:space-between;margin-top:8px"><span>DATA DO RECEBIMENTO: __________________</span><span>IDENTIFICAÇÃO E ASSINATURA DO RECEBEDOR: ________________________</span><b>NF-e Nº ${esc(number)} · SÉRIE ${esc(series)}</b></div></div>
 <div class="head">
 ${field('Identificação do emitente',issuerName+'\n'+d.addr(endEmit)+'\n'+v('fone',endEmit)+'\nIE: '+v('IE',d.emit),'issuer')}
 <div class="box issuer"><div class="danfe-title">DANFE</div><b>Documento Auxiliar da<br>Nota Fiscal Eletrônica</b><p>0 - ENTRADA<br>1 - SAÍDA</p><b>${v('tpNF',d.ide)==='1'?'1':'0'}</b><br>Nº ${esc(number)}<br>SÉRIE ${esc(series)}<br>FOLHA 1/1</div>
 <div class="box issuer"><div class="label">Chave de acesso</div><div class="key">${esc(d.key.replace(/(\d{4})(?=\d)/g,'$1 '))}</div><svg id="novixBarcode" class="barcode"></svg><div class="tiny">Consulta de autenticidade no Portal Nacional da NF-e ou no site da SEFAZ autorizadora.</div></div></div>
 <div class="row" style="grid-template-columns:1fr 1fr 1fr 1fr">${field('Natureza da operação',v('natOp',d.ide))}${field('Inscrição estadual',v('IE',d.emit))}${field('CNPJ / CPF',v('CNPJ',d.emit)||v('CPF',d.emit))}${field('Protocolo de autorização',d.protocol)}</div>
 <b class="section">DESTINATÁRIO / REMETENTE</b><div class="row" style="grid-template-columns:2fr 1fr 1fr">${field('Nome / razão social',v('xNome',d.dest))}${field('CNPJ / CPF',v('CNPJ',d.dest)||v('CPF',d.dest))}${field('Data de emissão',fmtDate(v('dhEmi',d.ide)||v('dEmi',d.ide)))}</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr 1fr">${field('Endereço',d.addr(endDest))}${field('Inscrição estadual',v('IE',d.dest))}${field('Município / UF',v('xMun',endDest)+' / '+v('UF',endDest))}${field('CEP',v('CEP',endDest))}</div>
 <b class="section">CÁLCULO DO IMPOSTO</b><div class="row" style="grid-template-columns:repeat(5,1fr)">${field('Base de cálculo ICMS',money(v('vBC',d.total)))}${field('Valor do ICMS',money(v('vICMS',d.total)))}${field('Base ICMS ST',money(v('vBCST',d.total)))}${field('Valor ICMS ST',money(v('vST',d.total)))}${field('Valor dos produtos',money(v('vProd',d.total)))}</div>
 <div class="row" style="grid-template-columns:repeat(6,1fr)">${field('Frete',money(v('vFrete',d.total)))}${field('Seguro',money(v('vSeg',d.total)))}${field('Desconto',money(v('vDesc',d.total)))}${field('Outras despesas',money(v('vOutro',d.total)))}${field('IPI',money(v('vIPI',d.total)))}${field('Valor total da nota',money(v('vNF',d.total)))}</div>
 <b class="section">TRANSPORTADOR / VOLUMES TRANSPORTADOS</b><div class="row" style="grid-template-columns:2fr 1fr 1fr">${field('Nome / razão social',v('xNome',d.transport))}${field('CNPJ / CPF',v('CNPJ',d.transport)||v('CPF',d.transport))}${field('Frete por conta',v('modFrete',d.trans))}</div>
 <div class="row" style="grid-template-columns:2fr 1fr 1fr 1fr">${field('Endereço',d.addr(endTrans))}${field('Município',v('xMun',endTrans))}${field('UF',v('UF',endTrans))}${field('Volumes',v('qVol',d.vol)+' '+v('esp',d.vol))}</div>
 <b class="section">DADOS DOS PRODUTOS / SERVIÇOS</b><div class="products"><table class="items"><thead><tr><th style="width:8%">Cód.</th><th style="width:27%">Descrição</th><th>NCM</th><th>CST</th><th>CFOP</th><th>Un.</th><th>Qtd.</th><th>V. unit.</th><th>V. total</th><th>BC ICMS</th><th>V. ICMS</th><th>IPI</th></tr></thead><tbody>${rows}</tbody></table></div>
 <b class="section">DADOS ADICIONAIS</b><div class="row" style="grid-template-columns:2fr 1fr"><div class="box bottom"><div class="label">Informações complementares</div><div class="tiny">${esc(v('infCpl',d.first('infAdic')))}</div></div><div class="box bottom"><div class="label">Reservado ao fisco</div></div></div><div class="page-footer">NOVIX · DANFE gerada a partir do XML fornecido</div></div>`;
}
file.addEventListener('change',async()=>{
 const f=file.files[0];if(!f)return;
 $('fileName').textContent=f.name;status.textContent='Lendo arquivo...';
 try{parsed=parseXml(await f.text());generate.disabled=false;status.textContent='XML carregado com sucesso. Agora toque em “Gerar DANFE em PDF”.';}
 catch(err){parsed=null;generate.disabled=true;status.textContent=err.message;}
});
generate.addEventListener('click',()=>{
 if(!parsed)return;
 try{
  root.innerHTML=makeDanfe(parsed);
  if(window.JsBarcode){try{JsBarcode('#novixBarcode',parsed.key,{format:'CODE128',displayValue:false,margin:0,height:27,width:1});}catch(e){console.warn(e);}}
  status.textContent='Na tela de impressão, escolha “Salvar como PDF”.';
  setTimeout(()=>window.print(),400);
 }catch(err){status.textContent=err.message;}
});
$('uploadArea').addEventListener('dragover',e=>{e.preventDefault();$('uploadArea').style.borderColor='#f28a43';});
$('uploadArea').addEventListener('dragleave',()=>{$('uploadArea').style.borderColor='';});
$('uploadArea').addEventListener('drop',e=>{e.preventDefault();$('uploadArea').style.borderColor='';const f=e.dataTransfer.files[0];if(f){const dt=new DataTransfer();dt.items.add(f);file.files=dt.files;file.dispatchEvent(new Event('change'));}});
})();