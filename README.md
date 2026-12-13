# Canal de Proteção à Autonomia Médica

Formulário mobile para qualquer pessoa registrar fatos que possam contrariar o Código de Ética Médica e as resoluções do CFM (anestesias simultâneas, violação de autonomia, impedimento de atuação etc.). Ao final, o formulário gera **textos sugestivos**, assinados por quem relata, para:

- Diretoria Técnica do hospital
- Comissão de Ética Médica do hospital
- Cremepe
- Núcleo de Segurança do Paciente (opcional)

Quem relata copia, baixa (Word), compartilha ou imprime o texto e envia por conta própria. Nada é enviado às instituições pelo site.

| Parte | Onde roda | Arquivos |
|---|---|---|
| Formulário, aviso de privacidade e painel | GitHub Pages (pasta `docs/`) | `index.html`, `privacidade.html`, `painel.html`, `assets/` |
| Gravação na planilha e fotos no Drive | Google Apps Script | `apps-script/Code.gs`, `apps-script/appsscript.json` |

Sem a URL do Apps Script em `docs/assets/config.js`, o site funciona em **modo demonstração**: gera os textos e o painel mostra dados fictícios, mas nada é gravado.

## Endereços (instalação de teste, conta pessoal)

- Formulário: https://gustavoarouca94.github.io/canal-autonomia-medica/
- Painel: https://gustavoarouca94.github.io/canal-autonomia-medica/painel.html (chave guardada fora do repositório)

## Cuidados de LGPD já embutidos

- **Anonimato perante o canal:** nome, registro e contato ficam no aparelho e só preenchem os textos. Vão para a planilha apenas se a pessoa escolher "pode me identificar".
- **Sem dados de paciente:** avisos no formulário, bloqueio de número de prontuário na descrição e confirmação obrigatória de que as fotos não identificam pacientes.
- **Fotos:** reduzidas a 1600 px e regravadas em JPEG no próprio celular, o que remove metadados (inclusive GPS). O servidor só aceita JPEG, no máximo 4 fotos de 3 MB.
- **Sem IP ou localização:** o Apps Script não recebe o IP de quem envia.
- **Acesso restrito:** planilha e pasta de fotos ficam privadas na conta que implantou o script. O painel exige chave, guardada só na aba aberta.
- **Robôs e abuso:** campo-isca, limite de 30 envios por minuto, bloqueio após 20 chaves erradas em 10 minutos e proteção contra fórmulas na planilha.
- **Retenção:** a função `limparFotosArquivadas()` elimina fotos de registros arquivados há mais de 2 anos (pode ser agendada).

## Instalação (cerca de 15 minutos)

### 1. Backend (Apps Script)

1. Acesse <https://script.google.com> com a conta que vai guardar os dados e clique em **Novo projeto**. Renomeie para "Canal Autonomia Médica".
2. Cole o conteúdo de `apps-script/Code.gs` no arquivo `Código.gs`.
3. Em **Configurações do projeto** (engrenagem), marque "Mostrar arquivo de manifesto appsscript.json no editor". Abra `appsscript.json` e cole o conteúdo do arquivo deste repositório.
4. Selecione a função `setup` e clique em **Executar**. Autorize o acesso (aparece um aviso de "app não verificado"; clique em Avançado > Acessar). O registro de execução mostra:
   - o link da planilha,
   - o link da pasta de evidências,
   - a **chave do painel** (guarde num gerenciador de senhas).
5. Clique em **Implantar > Nova implantação**, tipo **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
6. Copie a URL que termina em `/exec`.

### 2. Site (GitHub Pages)

1. Em `docs/assets/config.js`, cole a URL em `APPS_SCRIPT_URL`. Confira a lista de `HOSPITAIS` e, se houver, preencha `EMAIL_CANAL` e `WHATSAPP_CANAL`.
2. No GitHub: **Settings > Pages > Build and deployment**: Source "Deploy from a branch", Branch `main`, pasta `/docs`.
   - GitHub Pages em repositório **privado** exige plano pago. No plano gratuito, o repositório precisa ser público. O código não contém dados nem segredos (a chave do painel fica no Apps Script), então ser público não expõe os registros.
3. Em 1 ou 2 minutos o site estará em `https://<usuario>.github.io/<repositorio>/`. O painel fica em `.../painel.html`.

### 3. Teste

1. Abra o formulário no celular, faça um registro com uma foto qualquer (sem paciente).
2. Confira a linha na planilha e a foto na pasta do Drive.
3. Abra o painel com a chave e mude o status do registro.

### Atualizar o código do Apps Script

Depois de editar `Code.gs`: **Implantar > Gerenciar implantações > lápis > Versão: Nova versão > Implantar**. A URL `/exec` continua a mesma.

## Migração para o SIMEPE ou escritório de advocacia

Objetivo: que só as pessoas designadas tenham acesso, nem mesmo quem desenvolveu.

1. A instituição cria uma conta Google institucional (de preferência Google Workspace, com verificação em duas etapas).
2. Nessa conta, repita a instalação do backend (passos 1 a 6) e gere uma nova chave do painel.
3. Exporte os registros antigos pelo painel (**Exportar CSV**) e importe na nova planilha, se quiserem manter o histórico. Mova as fotos para a nova pasta (ou compartilhe a pasta antiga e transfira a propriedade).
4. Atualize `APPS_SCRIPT_URL` e `CONTROLADOR` em `config.js`. Opcionalmente, transfira o repositório para a conta da instituição (Settings > Transfer ownership) ou publique o site num domínio dela.
5. Na conta antiga: arquive a implantação (Implantar > Gerenciar implantações > Arquivar), exclua a planilha e a pasta de fotos e esvazie a lixeira.
6. Compartilhe a planilha e a pasta só com os designados (leitura, de preferência) e entregue a chave do painel por canal seguro. Troque a chave com `trocarChavePainel()` sempre que alguém sair da equipe.

## Fundamentos usados nos textos

Conferidos em 13/12/2026. Recomenda-se revisão jurídica antes da divulgação.

- Código de Ética Médica, Resolução CFM nº 2.217/2018: Princípios Fundamentais VII, VIII e XVI; Capítulo II, incisos II e IV; arts. 18, 19, 47, 51, 52, 57 e 58.
- Resolução CFM nº 2.174/2017 (ato anestésico): art. 1º, incisos I, II e IV.
- Resolução CFM nº 2.152/2016 (Comissões de Ética Médica).
- Resolução CFM nº 2.306/2022 (Código de Processo Ético-Profissional).
- RDC Anvisa nº 36/2013 (Núcleo de Segurança do Paciente).

Para ajustar a lista de irregularidades ou o texto dos ofícios, edite `docs/assets/oficios.js`.
