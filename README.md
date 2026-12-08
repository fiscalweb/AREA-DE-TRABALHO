# NOVIX — XML para PDF

Site estático para converter dados de XML de NF-e e CC-e em PDFs auxiliares, diretamente no navegador.

## Publicar gratuitamente no GitHub Pages
1. Crie um repositório público chamado `novix`.
2. Envie o arquivo `index.html` para a raiz do repositório.
3. Abra **Settings / Configurações** > **Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**.
5. Escolha a branch `main` e a pasta `/ (root)`, depois salve.
6. Aguarde a publicação e abra o endereço mostrado pelo GitHub Pages.

## Observações importantes
- A biblioteca jsPDF é carregada por CDN, então é necessária conexão com a internet para gerar PDFs.
- Os arquivos XML são processados localmente no navegador; não são enviados a um servidor.
- A saída de NF-e é uma representação simplificada dos dados e NÃO é um DANFE oficial homologado nem substitui o documento fiscal emitido pelo sistema autorizado.
- A saída de CC-e é uma representação dos campos encontrados no XML; não valida assinatura, protocolo ou autorização junto à SEFAZ.
- Antes de oferecer comercialmente, faça testes com XMLs reais de diferentes versões e valide o leiaute e as obrigações aplicáveis com profissional fiscal/contábil.
