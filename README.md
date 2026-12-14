# OS GURIS

OS GURIS é uma aplicação web de competição saudável para transformar tarefas do cotidiano em pontos, desafios e recompensas combinadas.

## O que já existe nesta primeira versão

- Interface responsiva para celular e computador.
- Identidade visual neutra, sem cor fixa: tema claro/escuro e cor de destaque personalizável.
- Modos de competição: diário, semanal e misto.
- Estrutura para grupos de amigos (até 8 participantes), casal e uso individual.
- Catálogo inicial de atividades por categoria e criação de atividades personalizadas.
- Registro de atividades, pontuação e ranking.
- Recompensas não monetárias configuráveis.
- Histórico local de registros.

## Executar

Não há etapa de build. Abra `index.html` no navegador ou publique a pasta em um serviço de hospedagem estática.

## Estado dos dados e Firebase

Esta versão inicial é uma demonstração local: os dados ficam no armazenamento do navegador (`localStorage`) e não são sincronizados entre dispositivos ou participantes.

A integração com Firebase ainda não foi configurada. Quando as credenciais e a configuração do projeto forem fornecidas, será necessário implementar:
- Firebase Authentication para contas e sessões.
- Cloud Firestore para grupos, participantes, atividades, registros, recompensas e temporadas.
- Regras de segurança para limitar leitura e escrita aos membros autorizados de cada grupo.
- Convites por código/link e sincronização em tempo real.
- Validação no servidor para impedir alterações indevidas de pontuação e registros duplicados.

**Não coloque chaves privadas ou credenciais administrativas no frontend.** A configuração web do Firebase pode ser pública, mas o acesso aos dados precisa ser protegido por regras do Firestore e autenticação.

## Publicação

Pode ser publicado como site estático. O Firebase será conectado numa próxima etapa, depois que a configuração do projeto for enviada.
