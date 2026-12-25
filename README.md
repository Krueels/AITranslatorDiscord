<p align="center"><img src="assets/logo.svg" width="96" alt="Logo"></p>

# Discord Chat Translator (Claude)

Extensão para Brave e Chrome (Manifest V3) que traduz mensagens no Discord Web em estilo de chat,
usando o Claude Code CLI do próprio usuário, pela assinatura paga, sem API key.

> Requer um plano pago do Claude Code (Pro, Max, Team ou Enterprise). O plano gratuito não funciona.
> Projeto independente, sem vínculo com o Discord ou a Anthropic.

## Recursos

- **Ler:** botão **Traduzir** em cada mensagem, com tradução para português do Brasil e o sentimento
  provável da mensagem (é uma estimativa).
- **Escrever:** idiomas inglês (padrão), espanhol, japonês, francês, alemão e russo, nos tons
  `Caridade`, `Leve`, `Normal` (padrão), `Amigão` e `Agressiva`.
- **Prévia:** substituir no chat, gerar de novo ou fechar.
- **Traduzir ao enviar** (ligado por padrão): o Enter ou o botão de enviar traduz e envia sem revisão.
  Dá para desligar na barra. Se a tradução falhar, nada é enviado.
- **Janela de instalação** em português, inglês ou espanhol, reaberta pelo ícone da extensão.

## Instalação

1. Instale o [Claude Code](https://code.claude.com/docs/en/setup) e faça login com a sua conta.
2. Baixe este repositório (**Code > Download ZIP**) e extraia.
3. Em `brave://extensions` (ou `chrome://extensions`), ligue o **Modo do desenvolvedor**, clique em
   **Carregar sem compactação** e escolha a pasta `extension`.
4. Na janela que abrir, baixe o instalador do seu sistema, rode e clique em **Verificar instalação**.
5. Recarregue o Discord (F5).

Os instaladores não têm assinatura digital, então o Windows e o macOS podem exibir um aviso.

### Desinstalar

Pela janela da extensão, em **Desinstalar**. Manualmente: abra o instalador de novo, digite `R` e
Enter; depois remova a extensão no navegador.

## Como o projeto é organizado

- `extension/`: a extensão e os instaladores compilados.
- `native/`: programa em Go que é o instalador e a ponte entre o navegador e o Claude Code
  (Native Messaging). Aberto sob demanda, fecha após 10 minutos sem uso.
- `build.sh`: recompila os instaladores e os ícones (precisa de Go e `rsvg-convert`).
- `server/`: versão anterior em Python, não usada pela extensão atual. `native/prompts.go` foi
  gerado a partir de `server/server.py`; hoje os dois são mantidos separadamente.

## Limitações

- Testado em Linux, com Brave e uma página que imita o Discord. **As versões de Windows e macOS
  foram compiladas, mas ainda não foram executadas.**
- A barra e os botões dentro do Discord são em português, e as mensagens recebidas são sempre
  traduzidas para português do Brasil.
- O modelo pode errar, inclusive invertendo o sentido de uma frase. Revise conversas importantes.
- Menções substituídas no texto viram texto simples e podem não notificar a pessoa.
- Se o Discord mudar o HTML, os botões podem sumir (seletores no topo de `extension/content.js`).

## IMPORTANTE SABER

- Como funciona: o texto vai para um pequeno programa no seu computador, que chama o seu próprio Claude Code e devolve a tradução.
- Usa o modelo Claude Haiku 5.5 com effort low, sem ferramentas e sem contexto extra, para gastar o mínimo possível da sua cota.
- Só consulta o Claude quando você pede uma tradução ou envia uma mensagem com “Traduzir ao enviar” ligado. Traduções repetidas saem da memória. Se a resposta vier inválida, há uma nova tentativa.
- No computador, o instalador apenas copia o programa para a sua pasta de usuário e o registra no navegador. Não pede administrador e não inicia junto com o sistema.
- O programa só roda durante o uso e fecha após 10 minutos parado. A extensão só atua no site do Discord.
- Não é um vírus: não lê suas senhas nem seu login, não minera, não mostra anúncios e não envia nada ao autor. O código-fonte é aberto para conferência.
- Privacidade: o texto traduzido, inclusive mensagens de outras pessoas, é enviado à Anthropic pela sua conta.
- Modificar o Discord pode contrariar os Termos de Serviço dele. O uso é por sua conta.
